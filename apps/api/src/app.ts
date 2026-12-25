import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import path from "path";
import { AuthController } from "./modules/auth/auth.controller";
import { VehicleController } from "./modules/vehicle/vehicle.controller";
import { BookingController } from "./modules/booking/booking.controller";
import { authenticateToken, requireRole } from "./middlewares/auth.middleware";
import { AdminController } from "./modules/admin/admin.controller";
import { CatalogController } from "./modules/catalog/catalog.conroller";
import { BranchController } from "./modules/admin/branch.controller";
import { SuperAdminController } from "./modules/super-admin/super-admin.controller";
import { GeoController } from "./modules/geo/geo.controller";
import { BillingController } from "./modules/billing/billing.controller";

export const app = express();

// 1. CORS MUST be at the top to allow frontend port 5174/5173
app.use(
  cors({
    origin: "*",
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  }),
);

// 2. Helmet with cross-origin allowed
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
  }),
);

app.use(morgan("dev"));
app.use(express.json({ limit: "15mb" }));
app.use(express.urlencoded({ extended: true, limit: "15mb" }));

// --- PUBLIC ROUTES ---
app.get("/health", (req, res) =>
  res.status(200).json({ status: "UP", service: "CyphrDrive API" }),
);
app.post("/api/v1/auth/register", AuthController.register);
app.post("/api/v1/auth/agency-signup", AuthController.agencySignup);
app.post("/api/v1/auth/login", AuthController.login);
app.post("/api/v1/auth/verify-otp", AuthController.verifyOtp);
app.get("/api/v1/vehicles/search", VehicleController.searchVehicles);

// --- REAL-WORLD GEOCODING & ADDRESS VALIDATION (PUBLIC) ---
app.get("/api/v1/geo/autocomplete", GeoController.autocomplete);
app.get("/api/v1/geo/validate", GeoController.validate);

// --- PROTECTED RENTER ROUTES ---
app.post(
  "/api/v1/bookings/hold",
  authenticateToken,
  BookingController.createHold,
);
app.post(
  "/api/v1/bookings/:reference/confirm",
  authenticateToken,
  BookingController.confirmBooking,
);
app.get(
  "/api/v1/bookings/my-bookings",
  authenticateToken,
  BookingController.getMyBookings,
);

// --- PROTECTED FLEET ADMIN & SUPER ADMIN ROUTES (FR-11.1, FR-8.1, FR-12)

app.get(
  "/api/v1/admin/fleet/branches",
  authenticateToken,
  requireRole(["SUPER_ADMIN", "AGENCY_MANAGER", "FLEET_ADMIN"]),
  AdminController.getBranchLocations,
);

app.get(
  "/api/v1/admin/fleet/vehicles",
  authenticateToken,
  requireRole(["SUPER_ADMIN", "AGENCY_MANAGER", "FLEET_ADMIN"]),
  AdminController.getFleetVehicles,
);

app.post(
  "/api/v1/admin/fleet/vehicles",
  authenticateToken,
  requireRole(["SUPER_ADMIN", "AGENCY_MANAGER", "FLEET_ADMIN"]),
  AdminController.createVehicle,
);

app.delete(
  "/api/v1/admin/fleet/empty-pool",
  authenticateToken,
  requireRole(["SUPER_ADMIN", "AGENCY_MANAGER", "FLEET_ADMIN"]),
  AdminController.emptyFleetPool,
);

app.get(
  "/api/v1/admin/fleet/generate-ref",
  authenticateToken,
  requireRole(["SUPER_ADMIN", "AGENCY_MANAGER", "FLEET_ADMIN"]),
  AdminController.getNextVehicleRef,
);

app.get(
  "/api/v1/admin/fleet/live-map",
  authenticateToken,
  requireRole(["SUPER_ADMIN", "AGENCY_MANAGER", "FLEET_ADMIN"]),
  AdminController.getLiveFleetMap,
);

app.post(
  "/api/v1/admin/fleet/:vehicleId/command",
  authenticateToken,
  requireRole(["SUPER_ADMIN", "AGENCY_MANAGER", "FLEET_ADMIN"]),
  AdminController.dispatchCommand,
);

app.get(
  "/api/v1/admin/customers/search",
  authenticateToken,
  requireRole(["SUPER_ADMIN", "AGENCY_MANAGER", "FLEET_ADMIN"]),
  AdminController.searchCustomers,
);

app.post(
  "/api/v1/admin/bookings",
  authenticateToken,
  requireRole(["SUPER_ADMIN", "AGENCY_MANAGER", "FLEET_ADMIN"]),
  AdminController.createAdminBooking,
);

app.get(
  "/api/v1/admin/bookings",
  authenticateToken,
  requireRole(["SUPER_ADMIN", "AGENCY_MANAGER", "FLEET_ADMIN"]),
  AdminController.getAdminBookings,
);

app.post(
  "/api/v1/admin/bookings/:id/handover",
  authenticateToken,
  requireRole(["SUPER_ADMIN", "AGENCY_MANAGER", "FLEET_ADMIN"]),
  AdminController.handoverVehicle,
);

app.post(
  "/api/v1/admin/bookings/:id/return",
  authenticateToken,
  requireRole(["SUPER_ADMIN", "AGENCY_MANAGER", "FLEET_ADMIN"]),
  AdminController.processReturnInspection,
);

app.get(
  "/api/v1/admin/fleet/:vehicleId/trajectory",
  authenticateToken,
  requireRole(["SUPER_ADMIN", "AGENCY_MANAGER", "FLEET_ADMIN"]),
  AdminController.getVehicleTrajectory,
);

app.put(
  "/api/v1/admin/fleet/vehicles/:id/branch",
  authenticateToken,
  requireRole(["FLEET_ADMIN", "AGENCY_MANAGER", "SUPER_ADMIN"]),
  AdminController.reassignVehicleBranch,
);

app.get(
  "/api/v1/admin/dashboard/kpis",
  authenticateToken,
  requireRole(["SUPER_ADMIN", "AGENCY_MANAGER", "FLEET_ADMIN"]),
  AdminController.getDashboardKpis,
);

app.get(
  "/api/v1/admin/analytics/reports",
  authenticateToken,
  requireRole(["SUPER_ADMIN", "AGENCY_MANAGER", "FLEET_ADMIN"]),
  AdminController.getAnalyticsReports,
);

app.get(
  "/api/v1/admin/settings/branch",
  authenticateToken,
  requireRole(["SUPER_ADMIN", "AGENCY_MANAGER", "FLEET_ADMIN"]),
  AdminController.getBranchSettings,
);

app.put(
  "/api/v1/admin/settings/branch",
  authenticateToken,
  requireRole(["SUPER_ADMIN", "AGENCY_MANAGER", "FLEET_ADMIN"]),
  AdminController.updateBranchSettings,
);

app.get(
  "/api/v1/admin/notifications",
  authenticateToken,
  requireRole(["SUPER_ADMIN", "AGENCY_MANAGER", "FLEET_ADMIN"]),
  AdminController.getNotifications,
);

app.put(
  "/api/v1/admin/notifications/:id/read",
  authenticateToken,
  requireRole(["SUPER_ADMIN", "AGENCY_MANAGER", "FLEET_ADMIN"]),
  AdminController.markNotificationRead,
);

app.put(
  "/api/v1/admin/notifications/mark-all-read",
  authenticateToken,
  requireRole(["SUPER_ADMIN", "AGENCY_MANAGER", "FLEET_ADMIN"]),
  AdminController.markAllNotificationsRead,
);

// --- INVOICE & BILLING AUTOMATION ---
app.get(
  "/api/v1/admin/bookings/:id/invoice",
  authenticateToken,
  requireRole(["SUPER_ADMIN", "AGENCY_MANAGER", "FLEET_ADMIN"]),
  BillingController.getBookingInvoice,
);

app.get(
  "/api/v1/admin/invoices",
  authenticateToken,
  requireRole(["SUPER_ADMIN", "AGENCY_MANAGER", "FLEET_ADMIN"]),
  BillingController.getAgencyInvoices,
);

// --- AGENCY MANAGER BRANCH MANAGEMENT (EXCLUSIVELY ROLE-GATED) ---

// Read network branches: Allowed for Fleet Admins, Agency Managers, and Super Admins
app.get(
  "/api/v1/admin/branches/network",
  authenticateToken,
  requireRole(["FLEET_ADMIN", "AGENCY_MANAGER", "SUPER_ADMIN"]),
  BranchController.getNetworkBranches,
);

// Creation and modification remain strictly for Agency Managers & Super Admins
app.post(
  "/api/v1/admin/branches",
  authenticateToken,
  requireRole(["AGENCY_MANAGER", "SUPER_ADMIN"]),
  BranchController.createBranch,
);

app.put(
  "/api/v1/admin/branches/:id",
  authenticateToken,
  requireRole(["AGENCY_MANAGER", "SUPER_ADMIN"]),
  BranchController.updateBranch,
);

app.get(
  "/api/v1/admin/branches/generate-code",
  authenticateToken,
  requireRole(["AGENCY_MANAGER", "SUPER_ADMIN"]),
  BranchController.getGeneratedBranchCode,
);

// --- OEM VEHICLE CATALOG API ---
app.get(
  "/api/v1/admin/catalog/makes",
  authenticateToken,
  requireRole(["SUPER_ADMIN", "AGENCY_MANAGER", "FLEET_ADMIN"]),
  CatalogController.getMakes,
);

app.get(
  "/api/v1/admin/catalog/models",
  authenticateToken,
  requireRole(["SUPER_ADMIN", "AGENCY_MANAGER", "FLEET_ADMIN"]),
  CatalogController.getModels,
);

app.get(
  "/api/v1/admin/catalog/specs",
  authenticateToken,
  requireRole(["SUPER_ADMIN", "AGENCY_MANAGER", "FLEET_ADMIN"]),
  CatalogController.getSpecifications,
);

app.get(
  "/api/v1/admin/catalog/vehicle-image",
  authenticateToken,
  requireRole(["SUPER_ADMIN", "AGENCY_MANAGER", "FLEET_ADMIN"]),
  CatalogController.getVehicleImage,
);

// --- STATIC FILE SERVING (for future admin dashboard) ---
app.use(
  "/assets/vehicles",
  (req, res, next) => {
    res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
    res.setHeader("Access-Control-Allow-Origin", "*");
    next();
  },
  express.static(path.join(__dirname, "../public/vehicles"), {
    maxAge: "30d",
    immutable: true,
  }),
);

app.post(
  "/api/v1/admin/fleet/import-csv",
  authenticateToken,
  requireRole(["SUPER_ADMIN", "AGENCY_MANAGER", "FLEET_ADMIN"]),
  AdminController.importFleetCsv,
);

// --- SUPER ADMIN PLATFORM MANAGEMENT (STRICTLY ROLE-GATED) ---
app.get(
  "/api/v1/super/agencies",
  authenticateToken,
  requireRole(["SUPER_ADMIN"]),
  SuperAdminController.getAgencies,
);

app.post(
  "/api/v1/super/agencies",
  authenticateToken,
  requireRole(["SUPER_ADMIN"]),
  SuperAdminController.createAgency,
);

app.put(
  "/api/v1/super/agencies/:id/subscription",
  authenticateToken,
  requireRole(["SUPER_ADMIN"]),
  SuperAdminController.updateAgencySubscription,
);

app.get(
  "/api/v1/super/catalog/models",
  authenticateToken,
  requireRole(["SUPER_ADMIN"]),
  SuperAdminController.getMasterCatalog,
);

app.post(
  "/api/v1/super/catalog/models",
  authenticateToken,
  requireRole(["SUPER_ADMIN"]),
  SuperAdminController.createMasterModel,
);

app.get(
  "/api/v1/super/metrics/global",
  authenticateToken,
  requireRole(["SUPER_ADMIN"]),
  SuperAdminController.getGlobalMetrics,
);

app.get(
  "/api/v1/super/agencies/generate-code",
  authenticateToken,
  requireRole(["SUPER_ADMIN"]),
  SuperAdminController.getGeneratedTenantCode,
);

app.post(
  "/api/v1/super/catalog/upload-cutout",
  authenticateToken,
  requireRole(["SUPER_ADMIN"]),
  SuperAdminController.uploadModelCutout,
);

app.put(
  "/api/v1/super/catalog/models/:id",
  authenticateToken,
  requireRole(["SUPER_ADMIN"]),
  SuperAdminController.updateMasterModel,
);

app.delete(
  "/api/v1/super/catalog/models/:id",
  authenticateToken,
  requireRole(["SUPER_ADMIN"]),
  SuperAdminController.deleteMasterModel,
);

app.get(
  "/api/v1/super/audit-logs",
  authenticateToken,
  requireRole(["SUPER_ADMIN"]),
  SuperAdminController.getAuditLogs,
);
