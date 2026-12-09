import { Request, Response } from "express";
import { AuthService } from "./auth.service";
import { pool } from "../../config/db";
import argon2 from "argon2";
import jwt from "jsonwebtoken";

const JWT_SECRET =
  process.env.JWT_SECRET || "cyphrdrive_ultra_secure_jwt_secret_key_2026";

export class AuthController {
  public static async register(req: Request, res: Response): Promise<void> {
    try {
      const result = await AuthService.register(req.body);
      res.status(201).json(result);
    } catch (err: any) {
      res.status(400).json({ error: err.message });
    }
  }

  public static async login(req: Request, res: Response): Promise<void> {
    try {
      const { email, password } = req.body;
      const result = await AuthService.login(email, password);
      res.status(200).json(result);
    } catch (err: any) {
      res.status(401).json({ error: err.message });
    }
  }

  public static async verifyOtp(req: Request, res: Response): Promise<void> {
    try {
      const { userId, otp } = req.body;
      const isValid = await AuthService.verifyOtp(userId, otp);
      if (!isValid) {
        res.status(400).json({ error: "Invalid or expired OTP code" });
        return;
      }
      res.status(200).json({ verified: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  }

  /**
   * POST /api/v1/auth/agency-signup
   * Self-service registration for new car rental agencies
   */
  public static async agencySignup(req: Request, res: Response): Promise<void> {
    const client = await pool.connect();

    try {
      const {
        agencyName,
        agencyCode,
        taxId,
        contactEmail,
        contactPhone,
        subscriptionPlan = "GROWTH",
        managerFirstName,
        managerLastName,
        managerEmail,
        managerPassword,
        managerPhone,
        primaryBranchName,
        primaryBranchCity = "Tunis",
        primaryBranchAddress,
        primaryBranchCapacity = 50,
        latitude = 36.852,
        longitude = 10.228,
      } = req.body;

      if (
        !agencyName ||
        !taxId ||
        !managerEmail ||
        !managerPassword ||
        !primaryBranchName
      ) {
        res
          .status(400)
          .json({
            error:
              "Agency name, tax ID, manager email, password, and primary branch name are required.",
          });
        return;
      }

      // Safe normalization (single 'm' in trim())
      const cleanManagerEmail = String(managerEmail).toLowerCase().trim();
      const cleanAgencyName = String(agencyName).trim();
      const cleanTaxId = String(taxId).trim();
      const cleanContactEmail = String(contactEmail || managerEmail)
        .toLowerCase()
        .trim();
      const cleanContactPhone = String(
        contactPhone || managerPhone || "+216 71 000 000",
      ).trim();
      const cleanManagerFirstName = String(
        managerFirstName || "Manager",
      ).trim();
      const cleanManagerLastName = String(managerLastName || "Admin").trim();
      const cleanPrimaryBranchName = String(primaryBranchName).trim();
      const cleanCode = (
        agencyCode ||
        `${cleanAgencyName
          .replace(/[^a-zA-Z]/g, "")
          .slice(0, 8)
          .toUpperCase()}-TN`
      ).trim();

      await client.query("BEGIN");

      // 1. Check if user email already exists
      const userCheck = await client.query(
        "SELECT id FROM users WHERE email = $1;",
        [cleanManagerEmail],
      );
      if (userCheck.rows.length > 0) {
        await client.query("ROLLBACK");
        res
          .status(409)
          .json({
            error: "An account with this email address already exists.",
          });
        return;
      }

      // Configure plan quotas
      const planQuotas: Record<
        string,
        { maxVehicles: number; commission: number }
      > = {
        STARTER: { maxVehicles: 15, commission: 5.0 },
        GROWTH: { maxVehicles: 50, commission: 3.5 },
        ENTERPRISE: { maxVehicles: 100, commission: 2.75 },
      };
      const quota = planQuotas[subscriptionPlan] || planQuotas.GROWTH;

      // 2. Create the Agency (Tenant)
      const agencyInsert = await client.query(
        `INSERT INTO agencies (
          name, code, tax_id, contact_email, contact_phone, 
          subscription_plan, subscription_status, max_vehicles, platform_commission_pct
        ) VALUES ($1, $2, $3, $4, $5, $6, 'TRIAL', $7, $8)
        RETURNING *;`,
        [
          cleanAgencyName,
          cleanCode,
          cleanTaxId,
          cleanContactEmail,
          cleanContactPhone,
          subscriptionPlan,
          quota.maxVehicles,
          quota.commission,
        ],
      );
      const agency = agencyInsert.rows[0];

      // 3. Hash Manager Password with Argon2id
      const passwordHash = await argon2.hash(managerPassword, {
        type: argon2.argon2id,
        memoryCost: 65536,
        timeCost: 3,
        parallelism: 4,
      });

      // 4. Create the Agency Manager User
      const userInsert = await client.query(
        `INSERT INTO users (
          email, phone_number, password_hash, first_name, last_name, role, kyc_status
        ) VALUES ($1, $2, $3, $4, $5, 'AGENCY_MANAGER', 'VERIFIED')
        RETURNING id, email, first_name, last_name, role;`,
        [
          cleanManagerEmail,
          cleanContactPhone,
          passwordHash,
          cleanManagerFirstName,
          cleanManagerLastName,
        ],
      );
      const managerUser = userInsert.rows[0];

      // 5. Create the Primary Branch Hub
      const branchCode = `${cleanCode.replace("-TN", "")}-MAIN`.slice(0, 16);
      const branchInsert = await client.query(
        `INSERT INTO branches (
          agency_id, name, code, address, city, country, location, contact_phone, contact_email, capacity, status
        ) VALUES (
          $1, $2, $3, $4, $5, 'Tunisia', ST_SetSRID(ST_MakePoint($6, $7), 4326), $8, $9, $10, 'ACTIVE'
        ) RETURNING id, name, code;`,
        [
          agency.id,
          cleanPrimaryBranchName,
          branchCode,
          primaryBranchAddress || "City Center",
          primaryBranchCity,
          parseFloat(longitude),
          parseFloat(latitude),
          cleanContactPhone,
          cleanManagerEmail,
          parseInt(primaryBranchCapacity, 10),
        ],
      );
      const branch = branchInsert.rows[0];

      // 6. Allocate Manager to Branch
      await client.query(
        `INSERT INTO fleet_admin_branches (user_id, branch_id) VALUES ($1, $2);`,
        [managerUser.id, branch.id],
      );

      // 7. Commit Transaction
      await client.query("COMMIT");

      // 8. Generate Signed JWT for Instant Login
      const accessToken = jwt.sign(
        {
          userId: managerUser.id,
          email: managerUser.email,
          role: managerUser.role,
          branchIds: [branch.id],
        },
        JWT_SECRET,
        { expiresIn: "7d" },
      );

      res.status(201).json({
        success: true,
        accessToken,
        user: {
          id: managerUser.id,
          email: managerUser.email,
          firstName: managerUser.first_name,
          lastName: managerUser.last_name,
          role: managerUser.role,
          branches: [branch.id],
        },
        agency: {
          id: agency.id,
          name: agency.name,
          code: agency.code,
          plan: agency.subscription_plan,
          status: agency.subscription_status,
        },
      });
    } catch (err: any) {
      await client.query("ROLLBACK");
      console.error("[AuthController] Agency Signup Error:", err);
      res.status(500).json({ error: err.message });
    } finally {
      client.release();
    }
  }
}
