import fs from "fs";
import path from "path";
import { pool } from "../../config/db";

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

/**
 * Splits a CSV line by comma, respecting quoted values containing commas
 */
function parseCsvLine(line: string): string[] {
  // Regex splits on commas only when they are outside quotation marks
  const tokens = line.split(/,(?=(?:(?:[^"]*"){2})*[^"]*$)/);
  return tokens.map((t) => t.trim().replace(/^"|"$/g, "").replace(/""/g, '"'));
}

export async function runFleetCsvImport(
  customFilePath?: string,
): Promise<number> {
  // Resolve physical CSV file on disk
  const defaultPath = path.join(
    __dirname,
    "../../data/fleet_pool_export_2026-11-26.csv",
  );
  const filePath = customFilePath || defaultPath;

  if (!fs.existsSync(filePath)) {
    throw new Error(`CSV file not found at path: ${filePath}`);
  }

  console.log(`📄 Reading physical CSV from disk: ${filePath}`);
  const fileContent = fs.readFileSync(filePath, "utf-8");
  const lines = fileContent.split(/\r?\n/).filter((l) => l.trim().length > 0);

  if (lines.length < 2) {
    throw new Error("CSV file is empty or missing data rows.");
  }

  // 1. Resolve Primary Branch in Database
  const branchRes = await pool.query("SELECT id FROM branches LIMIT 1;");
  if (branchRes.rows.length === 0) {
    throw new Error("No branch found to assign imported vehicles.");
  }
  const branchId = branchRes.rows[0].id;

  // 2. Parse Lines into Structured Objects (skip header line 0)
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

  console.log(
    `Parsed ${rows.length} vehicle rows from CSV. Persisting to PostgreSQL...`,
  );

  let count = 0;

  for (const car of rows) {
    const numericRate = parseFloat(car.price.split(" ")[0].replace(",", "."));
    const year = parseInt(car.firstReg.split(".")[1] || "2026", 10);

    let dbStatus = "AVAILABLE";
    if (car.status === "booked" || car.status === "picked-up")
      dbStatus = "BOOKED";
    if (car.status === "service") dbStatus = "UNDER_MAINTENANCE";
    if (car.status === "issue") dbStatus = "OUT_OF_SERVICE";

    const transmission = car.transmission.toLowerCase().includes("auto")
      ? "AUTOMATIC"
      : "MANUAL";
    const fuelType = car.fuel.toLowerCase().includes("diesel")
      ? "DIESEL"
      : "GASOLINE";
    const isSuv = ["ZX", "XT3", "ZS", "Strider"].includes(car.model);
    const category = isSuv ? "SUV" : "Compact";

    // Strictly 17-character VIN
    const vin = `TN${car.id}${car.ref}2026`.padEnd(17, "0").slice(0, 17);
    const plateArabic = car.licensePlate.replace("TUN", "تونس");

    // Self-hosted studio model asset URL
    const modelSlug = `${car.brand}-${car.model}`
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-");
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
      leasing: {
        provider: "Tunisie Leasing SA",
        contractRef: `LS-${car.id.slice(-4)}`,
        start: "01.01.2026",
        end: "01.01.2029",
        type: "Full amortisation",
        amount: "85.000,00 TND",
        downPayment: "17.000,00 TND (20%)",
        monthlyCharge: "1.850,00 TND",
      },
      insurance: {
        provider: "Tunisie Assurance SA",
        contractRef: `TAL-${car.id.slice(-4)}`,
        start: "01.01.2026",
        end: "-",
        type: "Liability coverage",
        damageCoverage: "10.000.000 TND",
        monthlyCharge: "850,00 TND",
      },
    };

    const query = `
      INSERT INTO vehicles (
        branch_id, reference, vin, license_plate, make, model, year, category, 
        transmission, fuel_type, base_daily_rate, specs, photos, status
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14
      )
      ON CONFLICT (license_plate) DO UPDATE SET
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

  console.log(
    `✅ Successfully imported and updated ${count} vehicles from CSV file!`,
  );
  return count;
}
