import { pool } from '../../config/db';
import { redis } from '../../config/redis';

export interface NormalizedOemSpecs {
  brand: string;
  model: string;
  type: string;
  transmission: string;
  fuel: string;
  power: string;
  cylinders: string;
  doorCount: string;
  seats: number;
  climatisation: string;
  airbags: string;
  colour: string;
  interior: string;
  bags: string;
  features: string[];
  suggestedRate: string;
  image: string;
}

export class VehicleCatalogService {
  private static readonly CACHE_TTL_SECONDS = 3600 * 24; // 24-hour cache in Redis

  /**
   * 1. Get List of Authorized Makes from Master Vehicle Catalog
   */
  public static async getMakes(): Promise<string[]> {
    const cacheKey = 'catalog:master_makes';
    try {
      const cached = await redis.get(cacheKey);
      if (cached) return JSON.parse(cached);
    } catch (e) {}

    const result = await pool.query(
      `SELECT DISTINCT make 
       FROM master_vehicle_catalog 
       WHERE is_active = TRUE 
       ORDER BY make ASC;`
    );

    const makes = result.rows.map((r) => r.make);

    try {
      await redis.set(cacheKey, JSON.stringify(makes), 'EX', this.CACHE_TTL_SECONDS);
    } catch (e) {}

    return makes;
  }

  /**
   * 2. Get Authorized Models for a specific Make from Master Vehicle Catalog
   */
  public static async getModels(make: string): Promise<string[]> {
    const cleanMake = make.trim();
    const cacheKey = `catalog:master_models:${cleanMake.toLowerCase()}`;

    try {
      const cached = await redis.get(cacheKey);
      if (cached) return JSON.parse(cached);
    } catch (e) {}

    const result = await pool.query(
      `SELECT model 
       FROM master_vehicle_catalog 
       WHERE make ILIKE $1 AND is_active = TRUE 
       ORDER BY model ASC;`,
      [cleanMake]
    );

    const models = result.rows.map((r) => r.model);

    try {
      await redis.set(cacheKey, JSON.stringify(models), 'EX', this.CACHE_TTL_SECONDS);
    } catch (e) {}

    return models;
  }

  /**
   * 3. Fetch Master Specifications & Official Studio Cutout for Make & Model
   */
  public static async getSpecifications(make: string, model: string): Promise<NormalizedOemSpecs> {
    const cleanMake = make.trim();
    const cleanModel = model.trim();

    const result = await pool.query(
      `SELECT * 
       FROM master_vehicle_catalog 
       WHERE make ILIKE $1 AND model ILIKE $2 AND is_active = TRUE 
       LIMIT 1;`,
      [cleanMake, cleanModel]
    );

    if (result.rows.length === 0) {
      throw new Error(
        `Model "${cleanMake} ${cleanModel}" is not registered in the Master Vehicle Catalog. Contact platform administrator.`
      );
    }

    const row = result.rows[0];
    const isSuv = row.category.toUpperCase().includes('SUV');
    const isElectric = row.fuel_type.toUpperCase().includes('ELEC');

    return {
      brand: row.make,
      model: row.model,
      type: isSuv ? 'SUV' : 'Car',
      transmission: row.transmission,
      fuel: row.fuel_type,
      power: row.power,
      cylinders: String(row.cylinders || 4),
      doorCount: row.door_count || '4/5',
      seats: row.seats || 5,
      climatisation: isSuv || isElectric ? 'Automatic Climate Control' : 'Automatic Air Conditioning',
      airbags: isSuv || isElectric ? 'Front, Side & Curtain Airbags' : 'Front Airbags',
      colour: 'White',
      interior: isSuv ? 'Leatherette, Black' : 'Cloth, Other',
      bags: isSuv ? '3x Large, 2x Small' : '1x Large, 1x Small',
      features: isElectric
        ? ['ABS', 'Ambient lighting', 'Central locking', 'Isofix', 'Bluetooth', 'Keyless entry', 'Cruise control']
        : isSuv
        ? ['ABS', 'Ambient lighting', 'Central locking', 'Isofix', 'Bluetooth', 'Cruise control']
        : ['ABS', 'Ambient lighting', 'Central locking', 'Isofix', 'Bluetooth', 'CD player'],
      suggestedRate: parseFloat(row.suggested_daily_rate).toFixed(2).replace('.', ','),
      image: row.studio_photo_url,
    };
  }

  /**
   * 4. Validation Guard: Check if a make and model is approved in the master catalog
   */
  public static async isModelAuthorized(make: string, model: string): Promise<boolean> {
    const result = await pool.query(
      `SELECT id 
       FROM master_vehicle_catalog 
       WHERE make ILIKE $1 AND model ILIKE $2 AND is_active = TRUE 
       LIMIT 1;`,
      [make.trim(), model.trim()]
    );
    return result.rows.length > 0;
  }
}