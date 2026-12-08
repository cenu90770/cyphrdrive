import { Request, Response } from "express";
import { pool } from "../../config/db";

export class SuperAdminController {
  /**
   * GET /api/v1/super/agencies
   * Lists all car rental agencies with branch and fleet allocation counts
   */
  public static async getAgencies(req: Request, res: Response): Promise<void> {
    try {
      const selectQuery = `
        SELECT 
          a.id,
          a.name,
          a.code,
          a.tax_id as "taxId",
          a.contact_email as "contactEmail",
          a.contact_phone as "contactPhone",
          a.subscription_plan as "subscriptionPlan",
          a.subscription_status as "subscriptionStatus",
          a.max_vehicles as "maxVehicles",
          a.platform_commission_pct as "platformCommissionPct",
          a.billing_cycle as "billingCycle",
          a.created_at as "createdAt",
          COUNT(DISTINCT b.id)::int as "branchCount",
          COUNT(DISTINCT v.id)::int as "totalVehicles",
          COUNT(DISTINCT CASE WHEN v.status = 'AVAILABLE' THEN v.id END)::int as "availableVehicles",
          COUNT(DISTINCT CASE WHEN v.status = 'BOOKED' THEN v.id END)::int as "activeVehicles"
        FROM agencies a
        LEFT JOIN branches b ON a.id = b.agency_id
        LEFT JOIN vehicles v ON b.id = v.branch_id
        GROUP BY a.id
        ORDER BY a.created_at ASC;
      `;

      const result = await pool.query(selectQuery);
      res.status(200).json({ count: result.rowCount, agencies: result.rows });
    } catch (err: any) {
      console.error("[SuperAdminController] Get Agencies Error:", err);
      res.status(500).json({ error: err.message });
    }
  }

  /**
   * POST /api/v1/super/agencies
   * Onboards a new rental agency tenant onto the platform
   */
  public static async createAgency(req: Request, res: Response): Promise<void> {
    try {
      const {
        name,
        code,
        taxId,
        contactEmail,
        contactPhone,
        subscriptionPlan = "TRIAL",
        maxVehicles = 20,
        platformCommissionPct = 7.5,
      } = req.body;

      if (!name || !code || !taxId || !contactEmail || !contactPhone) {
        res.status(400).json({
          error: "Name, code, tax ID, email, and phone are required.",
        });
        return;
      }

      // Automatically derive unique tenant code if not provided
      const finalCode =
        code && code.trim().length > 0
          ? code.toUpperCase().trim()
          : await SuperAdminController.generateUniqueTenantCode(name);

      const insertQuery = `
        INSERT INTO agencies (
          name, code, tax_id, contact_email, contact_phone, subscription_plan, max_vehicles, platform_commission_pct
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        RETURNING *;
      `;

      const result = await pool.query(insertQuery, [
        name,
        finalCode, // Clean platform-assigned tenant code
        taxId,
        contactEmail.toLowerCase().trim(),
        contactPhone,
        subscriptionPlan,
        parseInt(maxVehicles, 10),
        parseFloat(platformCommissionPct),
      ]);

      // Audit Log (NFR-7.1)
      await pool.query(
        `INSERT INTO audit_logs (actor_id, actor_role, action, resource_type, resource_id, ip_address, changes)
         VALUES ($1, 'SUPER_ADMIN', 'ONBOARD_AGENCY_TENANT', 'AGENCY', $2, '127.0.0.1', $3);`,
        [
          req.user!.userId,
          result.rows[0].id,
          JSON.stringify({ name, code, subscriptionPlan }),
        ],
      );

      res.status(200).json({ success: true, agency: result.rows[0] });
    } catch (err: any) {
      console.error("[SuperAdminController] Create Agency Error:", err);
      res.status(500).json({ error: err.message });
    }
  }

  /**
   * PUT /api/v1/super/agencies/:subscription
   * Updates agency subscription tier, limits, or status (e.g. SUSPENDED)
   */
  public static async updateAgencySubscription(
    req: Request,
    res: Response,
  ): Promise<void> {
    try {
      const { id } = req.params;
      const {
        subscriptionPlan,
        subscriptionStatus,
        maxVehicles,
        platformCommissionPct,
      } = req.body;

      const updateQuery = `
        UPDATE agencies
        SET subscription_plan = COALESCE($1, subscription_plan),
            subscription_status = COALESCE($2, subscription_status),
            max_vehicles = COALESCE($3, max_vehicles),
            platform_commission_pct = COALESCE($4, platform_commission_pct),
            updated_at = NOW()
        WHERE id = $5
        RETURNING *;
      `;

      const result = await pool.query(updateQuery, [
        subscriptionPlan,
        subscriptionStatus,
        maxVehicles ? parseInt(maxVehicles, 10) : null,
        platformCommissionPct ? parseInt(platformCommissionPct, 10) : null,
        id,
      ]);

      if (result.rowCount === 0) {
        res.status(400).json({ error: "Agency not found." });
        return;
      }

      res.status(200).json({ success: true, agency: result.rows[0] });
    } catch (err: any) {
      console.error("[SuperAdminController] Update Subscription Error:", err);
      res.status(500).json({ error: err.message });
    }
  }

  /**
   * GET /api/v1/super/catalog/models
   * Returns all global master OEM models with official studio cutouts
   */
  public static async getMasterCatalog(
    req: Request,
    res: Response,
  ): Promise<void> {
    try {
      const selectQuery = `
        SELECT 
          id, make, model, category, transmission, fuel_type as "fuelType",
          power, cylinders, door_count as "doorCount", seats,
          studio_photo_url as "studioPhotoUrl", suggested_daily_rate as "suggestedDailyRate",
          is_active as "isActive", created_at as "createdAt"
         FROM master_vehicle_catalog
         ORDER BY make ASC, model ASC;`;

      const result = await pool.query(selectQuery);
      res.status(200).json({ count: result.rowCount, models: result.rows });
    } catch (err: any) {
      console.error("[SuperAdminController] Get Master Catalog Error:", err);
      res.status(500).json({ error: err.message });
    }
  }

  /**
   * POST /api/v1/super/catalog/models
   * Adds or updates a global master vehicle model and studio asset.
   */
  public static async createMasterModel(
    req: Request,
    res: Response,
  ): Promise<void> {
    try {
      const {
        make,
        model,
        category = "Compact",
        transmission = "Manual gearbox",
        fuelType = "Petrol",
        power = "66 KW (90 hp)",
        cylinders = 4,
        doorCount = "4/5",
        seats = 5,
        studioPhotoUrl,
        suggestedDailyRate = 99.0,
      } = req.body;

      if (!make || !model || !studioPhotoUrl) {
        res
          .status(400)
          .json({ error: "Make, model, and studio cutout URL are required." });
      }

      const insertQuery = `
        INSERT INTO master_vehicle_catalog (
          make, model, category, transmission, fuel_type, power, cylinders, door_count, seats, studio_photo_url, suggested_daily_rate
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
        ON CONFLICT (make, model) DO UPDATE SET
          studio_photo_url = EXCLUDED.studio_photo_url,
          suggested_daily_rate = EXCLUDED.suggested_daily_rate,
          power = EXCLUDED.power,
          updated_at = NOW()
        RETURNING *;
      `;

      const result = await pool.query(insertQuery, [
        make,
        model,
        category,
        transmission,
        fuelType,
        power,
        parseInt(cylinders, 10),
        doorCount,
        parseInt(seats, 10),
        studioPhotoUrl,
        parseFloat(suggestedDailyRate),
      ]);
      res.status(201).json({ success: true, model: result.rows[0] });
    } catch (err: any) {
      console.error("[SuperAdminController] Create Model Error:", err);
      res.status(500).json({ error: err.message });
    }
  }

  /**
   * GET /api/v1/super/metrics/global
   * Cross-tenant platform metrics
   */
  public static async getGlobalMetrics(
    req: Request,
    res: Response,
  ): Promise<void> {
    try {
      const agenciesRes = await pool.query(`
        SELECT COUNT(*)::int as total, COUNT(CASE WHEN subscription_status = 'ACTIVE' THEN 1 END)::int as active
        FROM agencies;
      `);
      const fleetRes = await pool.query(`
        SELECT COUNT(*)::int as total, COUNT(CASE WHEN status = 'BOOKED' THEN 1 END)::int as on_road
        FROM vehicles;
      `);

      const revRes = await pool.query(`
        SELECT 
          COALESCE(SUM(total_price), 0)::numeric as gross,
          COALESCE(SUM(total_price * 0.035), 0)::numeric as commission
         FROM bookings 
         WHERE status IN ('CONFIRMED', 'ACTIVE', 'COMPLETED');
      `);

      res.status(200).json({
        totalAgencies: agenciesRes.rows[0].total,
        activeAgencies: agenciesRes.rows[0].active,
        globalFleetSize: fleetRes.rows[0].total,
        globalActiveRentals: fleetRes.rows[0].on_road,
        globalMonthlyRevenue: `${parseFloat(revRes.rows[0].gross).toLocaleString()} TND`,
        platformCommissionMRR: `${parseFloat(revRes.rows[0].commission).toLocaleString()} TND`,
      });
    } catch (err: any) {
      console.error("[SuperAdminController] Global Metrics Error:", err);
      res.status(500).json({ error: err.message });
    }
  }

  /**
   * Helper: Generates a clean, unique tenant code from agency name (e.g. HERTZ-TN)
   */
  public static async generateUniqueTenantCode(
    name: string,
    suffix: string = "TN",
  ): Promise<string> {
    const cleanName = (name || "Agency").trim().toLowerCase();

    // Remove common commercial filler words
    const filteredWords = cleanName
      .replace(/[^a-z0-9\s]/g, "")
      .split(/\s+/)
      .filter(
        (w) =>
          ![
            "tunisia",
            "tunisie",
            "car",
            "rental",
            "rent",
            "agency",
            "sarl",
            "sa",
            "the",
            "company",
            "group",
          ].includes(w),
      );

    const brandSlug =
      filteredWords.length > 0
        ? filteredWords[0].toUpperCase().slice(0, 14)
        : "AGENCY";

    const baseCode = `${brandSlug}-${suffix.toUpperCase()}`; // e.g. HERTZ-TN

    // Check PostgreSQL for code uniqueness
    const existing = await pool.query(
      `SELECT code FROM agencies WHERE code LIKE $1 ORDER BY code DESC;`,
      [`${baseCode}%`],
    );

    if (existing.rows.length === 0) {
      return baseCode;
    }

    const nextSeq = existing.rows.length + 1;
    return `${baseCode}-${nextSeq}`; // e.g. HERTZ-TN-2
  }

  /**
   * GET /api/v1/super/agencies/generate-code?name=Hertz+Tunisia
   */
  public static async getGeneratedTenantCode(
    req: Request,
    res: Response,
  ): Promise<void> {
    try {
      const { name = "" } = req.query;
      const code = await SuperAdminController.generateUniqueTenantCode(
        name.toString(),
      );
      res.status(200).json({ code });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  }
}
