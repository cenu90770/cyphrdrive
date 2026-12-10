import { Request, Response } from "express";
import { GeoValidationService } from "./geo-validation.service";

export class GeoController {
  /**
   * GET /api/v1/geo/autocomplete?q=...
   * Public endpoint for real-time address autocomplete
   */
  public static async autocomplete(req: Request, res: Response): Promise<void> {
    try {
      const q = ((req.query.q as string) || "").trim();
      const city = ((req.query.city as string) || "").trim();
      const results = await GeoValidationService.searchAddressSuggestions(
        q,
        city,
      );
      res.status(200).json({ results });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  }

  /**
   * GET /api/v1/geo/validate?address=...&city=...
   */
  public static async validate(req: Request, res: Response): Promise<void> {
    try {
      const address = ((req.query.address as string) || "").trim();
      const city = ((req.query.city as string) || "").trim();
      const verification = await GeoValidationService.validateAddress(
        address,
        city,
      );
      res.status(200).json(verification);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  }
}
