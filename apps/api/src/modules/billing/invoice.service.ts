import { pool } from "../../config/db";

export interface InvoiceLineItem {
  description: string;
  quantity: number;
  unitPrice: number;
  total: number;
}

export class InvoiceService {
  private static readonly VAT_RATE = 0.19; // Tunisian VAT 19%

  /**
   * Generates or retrieves an existing fiscal invoice for a confirmed reservation (FR-4.3)
   */
  public static async getOrCreateBookingInvoice(
    bookingId: string,
  ): Promise<any> {
    // 1. Check if invoice was already generated for this booking
    const invoices = await pool.query(
      `SELECT * FROM invoices WHERE booking_id = $1 LIMIT 1;`,
      [bookingId],
    );

    if (invoices.rows.length > 0) {
      return invoices.rows[0];
    }

    // 2. Fetch full booking, vehicle, customer, and agency context
    const query = `
      SELECT 
        b.id, b.booking_reference, b.start_time, b.end_time, b.total_price, 
        b.base_price, b.add_ons, b.security_deposit, b.created_at,
        u.id as user_id, CONCAT(u.first_name, ' ', u.last_name) as customer_name,
        u.email as customer_email, u.phone_number as customer_phone,
        v.make as vehicle_make, v.model as vehicle_model, v.license_plate, v.reference as vehicle_ref,
        v.base_daily_rate,
        br.id as branch_id, br.name as branch_name, br.address as branch_address,
        COALESCE(ag.name, 'Europcar Tunisia') as agency_name,
        COALESCE(ag.tax_id, 'MF-1428599/A') as agency_tax_id,
        COALESCE(ag.contact_phone, '+216 71 888 222') as agency_phone,
        COALESCE(ag.contact_email, 'billing@europcar.com.tn') as agency_email,
        ag.id as agency_id
      FROM bookings b
      JOIN users u ON b.renter_id = u.id
      JOIN vehicles v ON b.vehicle_id = v.id
      JOIN branches br ON b.pickup_branch_id = br.id
      LEFT JOIN agencies ag ON br.agency_id = ag.id
      WHERE b.id = $1;
    `;

    const res = await pool.query(query, [bookingId]);
    if (res.rows.length === 0) {
      throw new Error(`Booking ${bookingId} not found.`);
    }

    const b = res.rows[0];
    const durationDays = Math.max(
      1,
      Math.ceil(
        (new Date(b.end_time).getTime() - new Date(b.start_time).getTime()) /
          (1000 * 60 * 60 * 24),
      ),
    );

    const baseDaily = parseFloat(b.base_daily_rate || "119.00");
    const baseSubtotal = parseFloat((baseDaily * durationDays).toFixed(2));

    // Construct detailed line items
    const lineItems: InvoiceLineItem[] = [
      {
        description: `Vehicle Rental: ${b.vehicle_make} ${b.vehicle_model} (${b.vehicle_ref})`,
        quantity: durationDays,
        unitPrice: baseDaily,
        total: baseSubtotal,
      },
    ];

    // Check for optional extras in JSONB
    if (Array.isArray(b.add_ons)) {
      b.add_ons.forEach((item: any) => {
        if (item.cost && item.cost > 0) {
          lineItems.push({
            description: item.type.replace(/_/g, " ") || "Rental Extra Add-on",
            quantity: 1,
            unitPrice: parseFloat(item.cost),
            total: parseFloat(item.cost),
          });
        }
      });
    }

    // Check for incidental captures settled at return (FR-4.5)
    const incidentalsRes = await pool.query(
      `SELECT amount, metadata FROM payment_transactions WHERE booking_id = $1 AND type = 'INCIDENTAL_CAPTURE';`,
      [bookingId],
    );

    if (incidentalsRes.rows.length > 0) {
      incidentalsRes.rows.forEach((inc) => {
        const amt = parseFloat(inc.amount);
        lineItems.push({
          description: `Incidental Settlement (Fuel / Return adjustments)`,
          quantity: 1,
          unitPrice: amt,
          total: amt,
        });
      });
    }

    const itemsSubtotal = lineItems.reduce((acc, curr) => acc + curr.total, 0);
    const vatAmount = parseFloat((itemsSubtotal * this.VAT_RATE).toFixed(2));
    const grandTotal = parseFloat((itemsSubtotal + vatAmount).toFixed(2));

    // Generate fiscal sequential invoice number
    const countRes = await pool.query(
      "SELECT COUNT(*)::int as count FROM invoices;",
    );
    const nextSeq = String(countRes.rows[0].count + 101).padStart(5, "0");
    const invoiceNumber = `INV-CD-${new Date().getFullYear()}-${nextSeq}`;

    // Insert invoice record
    const insertRes = await pool.query(
      `INSERT INTO invoices (
        invoice_number, invoice_type, agency_id, booking_id, user_id,
        recipient_name, recipient_email, recipient_phone,
        currency, subtotal, tax_amount, total_amount, status, line_items, metadata
      ) VALUES ($1, 'RENTAL_RECEIPT', $2, $3, $4, $5, $6, $7, 'TND', $8, $9, $10, 'PAID', $11, $12)
      RETURNING *;`,
      [
        invoiceNumber,
        b.agency_id,
        b.id,
        b.user_id,
        b.customer_name,
        b.customer_email,
        b.customer_phone,
        itemsSubtotal,
        vatAmount,
        grandTotal,
        JSON.stringify(lineItems),
        JSON.stringify({
          bookingReference: b.booking_reference,
          licensePlate: b.license_plate,
          agencyName: b.agency_name,
          agencyTaxId: b.agency_tax_id,
          agencyAddress: b.branch_address,
          startDate: b.start_time,
          endDate: b.end_time,
        }),
      ],
    );

    return insertRes.rows[0];
  }
}
