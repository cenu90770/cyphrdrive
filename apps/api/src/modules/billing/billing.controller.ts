import { pool } from "../../config/db";
import { Request, Response } from "express";
import { InvoiceService } from "./invoice.service";

export class BillingController {
  /**
   * GET /api/v1/admin/booking/:id/invoice
   * Retrieves or auto-generates invoice for booking (FR-4.3)
   */
  public static async getBookingInvoice(
    req: Request,
    res: Response,
  ): Promise<void> {
    try {
      const { id } = req.params;
      const invoice = await InvoiceService.getOrCreateBookingInvoice(id);
      res.status(200).json({ invoice });
    } catch (err: any) {
      console.error("[BillingController] Invoice Error: ", err);
      res.status(500).json({ error: err.message });
    }
  }

  /**
   * GET /api/v1/admin/invoices
   * Lists all invoices for the agency
   * @param req
   * @param res
   */
  public static async getAgencyInvoices(
    req: Request,
    res: Response,
  ): Promise<void> {
    try {
      const query = `
        SELECT 
          i.*,
          b.booking_reference,
          v.make as vehicle_make, v.model as vehicle_model, v.license_plate
        FROM invoices i
        JOIN bookings b ON i.booking_id = b.id
        JOIN vehicles v ON b.vehicle_id = v.id
        ORDER BY i.created_at DESC;
      `;

      const result = await pool.query(query);
      res.status(200).json({ count: result.rowCount, invoices: result.rows });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  }
}
