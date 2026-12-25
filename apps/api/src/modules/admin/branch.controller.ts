import { Request, Response } from "express";
import { pool } from "../../config/db";

export class BranchController {
  /**
   * Helper: Resolves the agency_id of the authenticated user
   */
  private static async resolveUserAgencyId(
    userId: string,
    tokenAgencyId?: string,
  ): Promise<string | null> {
    if (tokenAgencyId) return tokenAgencyId;
    const res = await pool.query(
      `SELECT b.agency_id 
       FROM branches b 
       JOIN fleet_admin_branches fab ON b.id = fab.branch_id 
       WHERE fab.user_id = $1 
       LIMIT 1;`,
      [userId],
    );
    return res.rows[0]?.agency_id || null;
  }

  /**
   * GET /api/v1/admin/branches/network
   * Returns only branches belonging to the authenticated manager's agency (Multi-Tenant)
   */
  public static async getNetworkBranches(
    req: Request,
    res: Response,
  ): Promise<void> {
    try {
      const user = req.user!;
      let agencyFilter = "";
      const params: any[] = [];

      // Agency Managers and Fleet Admins only see their own agency's branches
      if (user.role !== "SUPER_ADMIN") {
        const agencyId = await BranchController.resolveUserAgencyId(
          user.userId,
          user.agencyId,
        );
        if (agencyId) {
          params.push(agencyId);
          agencyFilter = `WHERE b.agency_id = $${params.length}`;
        }
      }

      const query = `
        SELECT 
          b.id,
          b.name,
          b.code,
          b.address,
          b.city,
          b.country,
          b.contact_phone as phone,
          b.contact_email as email,
          b.capacity,
          b.status,
          b.operating_hours as "operatingHours",
          ROUND(ST_Y(b.location::geometry)::numeric, 4) as latitude,
          ROUND(ST_X(b.location::geometry)::numeric, 4) as longitude,
          COUNT(DISTINCT v.id)::int as total_vehicles,
          COUNT(DISTINCT CASE WHEN v.status = 'AVAILABLE' THEN v.id END)::int as available_vehicles,
          COUNT(DISTINCT CASE WHEN v.status = 'BOOKED' THEN v.id END)::int as booked_vehicles,
          COUNT(DISTINCT fab.user_id)::int as assigned_staff
        FROM branches b
        LEFT JOIN vehicles v ON b.id = v.branch_id
        LEFT JOIN fleet_admin_branches fab ON b.id = fab.branch_id
        ${agencyFilter}
        GROUP BY b.id
        ORDER BY b.created_at ASC;
      `;

      // Resolve agency name
      const agencyInfoRes = await pool.query(
        `SELECT a.name 
         FROM agencies a 
         WHERE a.id = (
           SELECT COALESCE(
             (SELECT b2.agency_id FROM branches b2 JOIN fleet_admin_branches fab ON b2.id = fab.branch_id WHERE fab.user_id = $1 LIMIT 1),
             (SELECT a2.id FROM agencies a2 WHERE a2.contact_email = (SELECT email FROM users WHERE id = $1) LIMIT 1),
             (SELECT id FROM agencies LIMIT 1)
           )
         ) LIMIT 1;`,
        [user.userId],
      );
      const agencyName = agencyInfoRes.rows[0]?.name || "n.a";

      const result = await pool.query(query, params);

      res.status(200).json({
        count: result.rowCount,
        agencyName,
        branches: result.rows.map((row) => ({
          ...row,
          utilizationPercent:
            row.capacity > 0
              ? Math.round((row.total_vehicles / row.capacity) * 100)
              : 0,
        })),
      });
    } catch (err: any) {
      console.error("[BranchController] Get Branches Error:", err);
      res.status(500).json({ error: err.message });
    }
  }

  /**
   * POST /api/v1/admin/branches
   * Automatically binds newly created branch to the creator's agency_id
   */
  public static async createBranch(req: Request, res: Response): Promise<void> {
    try {
      const user = req.user!;
      const agencyId = await BranchController.resolveUserAgencyId(
        user.userId,
        user.agencyId,
      );

      const {
        name,
        code,
        address,
        city,
        country = "Tunisia",
        phone,
        email,
        capacity = 50,
        latitude = 36.852,
        longitude = 10.228,
        operatingHours = { mon_fri: "08:00 - 20:00", sat_sun: "09:00 - 18:00" },
      } = req.body;

      if (!name || !address || !city || !phone || !email) {
        res.status(400).json({
          error: "Name, address, city, phone, and email are required.",
        });
        return;
      }

      const finalCode =
        code && code.trim().length > 0
          ? code.toUpperCase().trim()
          : await BranchController.generateUniqueBranchCode(name, city);

      const insertQuery = `
        INSERT INTO branches (
          agency_id, name, code, address, city, country, location, contact_phone, contact_email, capacity, operating_hours
        ) VALUES (
          $1, $2, $3, $4, $5, $6, ST_SetSRID(ST_MakePoint($7, $8), 4326), $9, $10, $11, $12
        ) RETURNING id, name, code;
      `;

      const result = await pool.query(insertQuery, [
        agencyId, // Multi-tenant link
        name,
        finalCode,
        address,
        city,
        country,
        parseFloat(longitude),
        parseFloat(latitude),
        phone,
        email.toLowerCase().trim(),
        parseInt(capacity, 10),
        JSON.stringify(operatingHours),
      ]);

      // Audit Log (NFR-7.1)
      await pool.query(
        `INSERT INTO audit_logs (actor_id, actor_role, action, resource_type, resource_id, ip_address, changes)
         VALUES ($1, $2, 'AGENCY_BRANCH_CREATED', 'BRANCH', $3, '127.0.0.1', $4);`,
        [
          user.userId,
          user.role,
          result.rows[0].id,
          JSON.stringify({ name, code: finalCode, capacity }),
        ],
      );

      res.status(201).json({ success: true, branch: result.rows[0] });
    } catch (err: any) {
      console.error("[BranchController] Create Branch Error:", err);
      res.status(500).json({ error: err.message });
    }
  }

  /**
   * Helper: Generates unique branch code
   */
  public static async generateUniqueBranchCode(
    name: string,
    city?: string,
  ): Promise<string> {
    const cleanName = (name || "Branch").trim();
    const keywords = cleanName
      .replace(/[^a-zA-Z0-9\s]/g, "")
      .split(/\s+/)
      .filter(
        (w) =>
          !["hub", "branch", "office", "station", "the"].includes(
            w.toLowerCase(),
          ),
      );

    let baseCode = "";
    if (keywords.length >= 2) {
      baseCode = `${keywords[0]}-${keywords[1]}`.toUpperCase().slice(0, 16);
    } else if (keywords.length === 1) {
      baseCode = city
        ? `${city.replace(/[^a-zA-Z0-9]/g, "")}-${keywords[0]}`
            .toUpperCase()
            .slice(0, 16)
        : keywords[0].toUpperCase().slice(0, 16);
    } else {
      baseCode = "BRANCH-01";
    }

    const existing = await pool.query(
      `SELECT code FROM branches WHERE code LIKE $1 ORDER BY code DESC;`,
      [`${baseCode}%`],
    );

    if (existing.rows.length === 0) return baseCode;
    return `${baseCode}-${existing.rows.length + 1}`;
  }

  /**
   * GET /api/v1/admin/branches/generate-code
   */
  public static async getGeneratedBranchCode(
    req: Request,
    res: Response,
  ): Promise<void> {
    try {
      const { name = "", city = "" } = req.query;
      const code = await BranchController.generateUniqueBranchCode(
        name.toString(),
        city.toString(),
      );
      res.status(200).json({ code });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  }

  /**
   * PUT /api/v1/admin/branches/:id
   */
  public static async updateBranch(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { name, address, phone, email, capacity, status } = req.body;

      const updateQuery = `
        UPDATE branches
        SET name = COALESCE($1, name),
            address = COALESCE($2, address),
            contact_phone = COALESCE($3, contact_phone),
            contact_email = COALESCE($4, contact_email),
            capacity = COALESCE($5, capacity),
            status = COALESCE($6, status),
            updated_at = NOW()
        WHERE id = $7
        RETURNING *;
      `;

      const result = await pool.query(updateQuery, [
        name,
        address,
        phone,
        email,
        capacity ? parseInt(capacity, 10) : null,
        status,
        id,
      ]);

      if (result.rows.length === 0) {
        res.status(404).json({ error: "Branch not found." });
        return;
      }

      res.status(200).json({ success: true, branch: result.rows[0] });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  }
}
