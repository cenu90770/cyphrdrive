import fs from 'fs';
import path from 'path';
import { pool } from '../../config/db';

interface ParsedVehicleCsv {
  id: string;
  ref: string;
  brand: string;
  model: string;
  transmission: string;
  fuel: string;
  power: string;
  firstReg: string;
  mileage: string;
  nextMaint: string;
  status: string;
  baySlot: string;
  price: string;
  licensePlate: string;
}

function parseCsvLine(line: string): string[] {
  const tokens = line.split(/,(?=(?:(?:[^"]*"){2})*[^"]*$)/);
  return tokens.map((t) => t.trim().replace(/^"|"$/g, '').replace(/""/g, '"'));
}

export async function runFleetCsvImport(
  customFilePath?: string,
  preferredBranchId?: string,
  agencyId?: string
): Promise<number> {
  const defaultPath = path.join(__dirname, '../../data/fleet_pool_export_2026-11-26.csv');
  const filePath = customFilePath || defaultPath;

  if (!fs.existsSync(filePath)) {
    throw new Error(`CSV file not found at path: ${filePath}`);
  }

  const fileContent = fs.readFileSync(filePath, 'utf-8');
  const lines = fileContent.split(/\r?\n/).filter((l) => l.trim().length > 0);

  if (lines.length < 2) {
    throw new Error('CSV file is empty or missing data rows.');
  }

  // 1. Resolve Target Branch Scoped to the Importing Agency (Multi-Tenant Fix)
  let branchId = preferredBranchId;

  if (!branchId && agencyId) {
    // Find the primary branch belonging to the agency
    const agencyBranchRes = await pool.query(
      `SELECT id FROM branches WHERE agency_id = $1 ORDER BY created_at ASC LIMIT 1;`,
      [agencyId]
    );
    branchId = agencyBranchRes.rows[0]?.id;
  }

  if (!branchId) {
    // Fallback: First branch in database
    const fallbackRes = await pool.query('SELECT id FROM branches ORDER BY created_at ASC LIMIT 1;');
    if (fallbackRes.rows.length === 0) {
      throw new Error('No branch found to assign imported vehicles.');
    }
    branchId = fallbackRes.rows[0].id;
  }

  console.log(`📍 [CSV Import] Assigning fleet to branch UUID: ${branchId}`);

  // 2. Parse Lines
  const rows: ParsedVehicleCsv[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = parseCsvLine(lines[i]);
    if (cols.length >= 14) {
      rows.push({
        id: cols[0],
        ref: cols[1],
        brand: cols[2],
        model: cols[3],
        transmission: cols[4],
        fuel: cols[5],
        power: cols[6],
        firstReg: cols[7],
        mileage: cols[8],
        nextMaint: cols[9],
        status: cols[10],
        baySlot: cols[11],
        price: cols[12],
        licensePlate: cols[13],
      });
    }
  }

  let count = 0;

  for (const car of rows) {
    const numericRate = parseFloat(car.price.split(' ')[0].replace(',', '.'));
    const year = parseInt(car.firstReg.split('.')[1] || '2026', 10);

    let dbStatus = 'AVAILABLE';
    if (car.status === 'booked' || car.status === 'picked-up') dbStatus = 'BOOKED';
    if (car.status === 'service') dbStatus = 'UNDER_MAINTENANCE';
    if (car.status === 'issue') dbStatus = 'OUT_OF_SERVICE';

    const transmission = car.transmission.toLowerCase().includes('auto') ? 'AUTOMATIC' : 'MANUAL';
    const fuelType = car.fuel.toLowerCase().includes('diesel') ? 'DIESEL' : 'GASOLINE';
    const isSuv = ['ZX', 'XT3', 'ZS', 'Strider'].includes(car.model);
    const category = isSuv ? 'SUV' : 'Compact';

    // 17-character VIN
    const vin = `TN${car.id}${car.ref}2026`.padEnd(17, '0').slice(0, 17);
    const plateArabic = car.licensePlate.replace('TUN', 'تونس');
    const modelSlug = `${car.brand}-${car.model}`.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const photoUrl = `http://localhost:3000/assets/vehicles/${modelSlug}.png`;

    const specs = {
      displayId: car.id,
      vehicleRef: car.ref,
      baySlot: car.baySlot,
      power: car.power,
      firstReg: car.firstReg,
      mileage: car.mileage,
      nextMaintenance: car.nextMaint,
      csvStatus: car.status,
      seats: isSuv ? 5 : 4,
      largeBags: isSuv ? 2 : 1,
      smallBags: 1,
    };

    const query = `
      INSERT INTO vehicles (
        branch_id, reference, vin, license_plate, make, model, year, category, 
        transmission, fuel_type, base_daily_rate, specs, photos, status
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14
      )
      ON CONFLICT (license_plate) DO UPDATE SET
        branch_id = EXCLUDED.branch_id, -- Updates branch to the importing agency!
        reference = EXCLUDED.reference,
        make = EXCLUDED.make,
        model = EXCLUDED.model,
        base_daily_rate = EXCLUDED.base_daily_rate,
        specs = EXCLUDED.specs,
        status = EXCLUDED.status,
        photos = EXCLUDED.photos,
        updated_at = NOW()
      RETURNING id;
    `;

    await pool.query(query, [
      branchId,
      car.ref,
      vin,
      plateArabic,
      car.brand,
      car.model,
      year,
      category,
      transmission,
      fuelType,
      numericRate,
      JSON.stringify(specs),
      [photoUrl],
      dbStatus,
    ]);

    count++;
  }

  return count;
}