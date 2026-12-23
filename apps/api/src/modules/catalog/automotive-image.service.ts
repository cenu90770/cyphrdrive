import fs from "fs";
import path from "path";

export class AutomotiveImageService {
  private static readonly LOCAL_ASSETS_DIR = path.join(
    __dirname,
    "../../../public/vehicles",
  );
  private static readonly BASE_URL =
    process.env.PUBLIC_API_URL || "http://localhost:3000";

  /**   
   * Generates a normalized model slug (e.g. "Kia Picanto" -> "kia-picanto")
   */
  public static getModelSlug(make: string, model: string): string {
    const combined = `${make}-${model}`.toLowerCase();
    return combined.replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  }

  /**
   * Resolves the high-resolution studio photo URL from the self-hosted asset repository
   */
  public static async queryAutomotivePhoto(
    make: string,
    model: string,
  ): Promise<string> {
    const slug = this.getModelSlug(make, model);
    const localFilePath = path.join(this.LOCAL_ASSETS_DIR, `${slug}.png`);

    // 1. Direct Model Match
    if (fs.existsSync(localFilePath)) {
      return `${this.BASE_URL}/assets/vehicles/${slug}.png`;
    }

    // 2. Keyword fallback (e.g. "kia-picanto-gt" -> "kia-picanto")
    if (slug.includes("picanto"))
      return `${this.BASE_URL}/assets/vehicles/kia-picanto.png`;
    if (slug.includes("baleno"))
      return `${this.BASE_URL}/assets/vehicles/suzuki-baleno.png`;
    if (slug.includes("zs"))
      return `${this.BASE_URL}/assets/vehicles/mg-zs.png`;
    if (slug.includes("i4"))
      return `${this.BASE_URL}/assets/vehicles/bmw-i4.png`;
    if (slug.includes("q5"))
      return `${this.BASE_URL}/assets/vehicles/audi-q5.png`;
    if (slug.includes("golf"))
      return `${this.BASE_URL}/assets/vehicles/volkswagen-golf-8-life.png`;
    if (slug.includes("runner"))
      return `${this.BASE_URL}/assets/vehicles/blade-runner.png`;
    if (slug.includes("zx"))
      return `${this.BASE_URL}/assets/vehicles/thunderbolt-zx.png`;

    // 3. Fallback default
    return `${this.BASE_URL}/assets/vehicles/suzuki-baleno.png`;
  }
}
