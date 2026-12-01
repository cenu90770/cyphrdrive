import { Request, Response } from "express";
import { VehicleCatalogService } from "./catalog.service";

export class CatalogController {
  public static async getMakes(req: Request, res: Response): Promise<void> {
    try {
      const makes = await VehicleCatalogService.getMakes();
      res.status(200).json({ makes });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  }

  public static async getModels(req: Request, res: Response): Promise<void> {
    try {
      const { make } = req.query;
      if (!make) {
        res.status(400).json({ error: "Make query parameter is required." });
        return;
      }
      const models = await VehicleCatalogService.getModels(make.toString());
      res.status(200).json({ make, models });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  }

  public static async getSpecifications(
    req: Request,
    res: Response,
  ): Promise<void> {
    try {
      const { make, model } = req.query;
      if (!make || !model) {
        res
          .status(400)
          .json({ error: "Both make and model parmeters are required." });
        return;
      }
      const specs = await VehicleCatalogService.getSpecifications(
        make.toString(),
        model.toString(),
      );
      res.status(200).json(specs);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  }
}
