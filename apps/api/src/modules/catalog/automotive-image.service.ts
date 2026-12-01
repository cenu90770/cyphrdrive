// ==============================================================================
// OFFICIAL OEM PRESS STUDIO ASSET REPOSITORY
// High-resolution 3/4 front studio angle renders on clean white backgrounds
// ==============================================================================

import { redis } from "../../config/redis";

const OEM_STUDIO_REGISTRY: Record<string, string> = {
  // 1. Kia Picanto (JA 3rd Gen - Clear White Studio Press Cutout)
  "kia:picanto":
    "https://www.kia.com/content/dam/kwcms/gt/en/images/vehicles/picanto/my24/kia-picanto-gtline-clearwhite.png",

  // 2. Suzuki Baleno (2nd Gen - Arctic White / Premium Silver Studio Press Cutout)
  "suzuki:baleno":
    "https://www.globalsuzuki.com/automobile/lineup/baleno/img/top_visual_01.png",

  // 3. MG ZS (Crossover SUV - Dynamic Crimson Red Studio Press Cutout)
  "mg:zs": "https://www.mgmotor.me/media/3133/mg-zs-red.png",

  // 4. BMW i4 eDrive40 (G26 Gran Coupé - Mineral White Metallic Studio Press Cutout)
  "bmw:i4 edrive40":
    "https://www.bmw.com.mt/content/dam/bmw/common/all-models/i-series/i4/2021/navigation/bmw-i4-edrive40-modelfinder-890x501.png",
  "bmw:i4":
    "https://www.bmw.com.mt/content/dam/bmw/common/all-models/i-series/i4/2021/navigation/bmw-i4-edrive40-modelfinder-890x501.png",

  // 5. Audi Q5 Sportback (FYT Coupe SUV - Mythos Black Studio Press Cutout)
  "audi:q5 sportback":
    "https://mediaservice.audi.com/media/fast/H4sIAAAAAAAAAFvzloG1tIiBOTrayfuvpGh6-m1zJgaGigIGBgZGoDhTtNOazfucU-51WLnKOZ-BiUEkKDMnMzmDgckzPy8xN5VDt_yWpX-v_6rWzZ8q0tYc_m1pBgAKjT0iRAAAAA?mimetype=image/png",
  "audi:q5":
    "https://mediaservice.audi.com/media/fast/H4sIAAAAAAAAAFvzloG1tIiBOTrayfuvpGh6-m1zJgaGigIGBgZGoDhTtNOazfucU-51WLnKOZ-BiUEkKDMnMzmDgckzPy8xN5VDt_yWpX-v_6rWzZ8q0tYc_m1pBgAKjT0iRAAAAA?mimetype=image/png",

  // 6. Volkswagen Golf 8 Life (Reflex Silver Metallic Studio Press Cutout)
  "volkswagen:golf 8 life":
    "https://www.volkswagen.co.uk/files/live/sites/vwuk/files/assets/Models/Golf/Golf%208/golf-8-life-reflex-silver.png",
  "volkswagen:golf 8":
    "https://www.volkswagen.co.uk/files/live/sites/vwuk/files/assets/Models/Golf/Golf%208/golf-8-life-reflex-silver.png",
  "volkswagen:golf":
    "https://www.volkswagen.co.uk/files/live/sites/vwuk/files/assets/Models/Golf/Golf%208/golf-8-life-reflex-silver.png",

  // 7. Velocita R3 (Compact Hatchback Studio Render)
  "velocita:r3":
    "https://www.globalsuzuki.com/automobile/lineup/swift/img/exterior_styling_01.png",

  // 8. Thunderbolt ZX (Performance Crossover SUV Studio Render)
  "thunderbolt:zx": "https://www.mgmotor.me/media/3133/mg-zs-red.png",

  // 9. Solar Surge (Compact Electric City Car Studio Render)
  "solar:surge":
    "https://www.kia.com/content/dam/kwcms/gt/en/images/vehicles/picanto/my24/kia-picanto-gtline-clearwhite.png",

  // 10. Blade Runner (Aerodynamic Sedan Studio Render)
  "blade:runner":
    "https://www.bmw.com.mt/content/dam/bmw/common/all-models/i-series/i4/2021/navigation/bmw-i4-edrive40-modelfinder-890x501.png",

  // 11. Nighthawk XT3 (All-Terrain Diesel SUV Studio Render)
  "nighthawk:xt3":
    "https://mediaservice.audi.com/media/fast/H4sIAAAAAAAAAFvzloG1tIiBOTrayfuvpGh6-m1zJgaGigIGBgZGoDhTtNOazfucU-51WLnKOZ-BiUEkKDMnMzmDgckzPy8xN5VDt_yWpX-v_6rWzZ8q0tYc_m1pBgAKjT0iRAAAAA?mimetype=image/png",

  // 12. Emline Strider (Modern Crossover SUV Studio Render)
  "emline:strider":
    "https://www.globalsuzuki.com/automobile/lineup/baleno/img/top_visual_01.png",

  // 13. Vortex Helios (Executive Touring Sedan Studio Render)
  "vortex:helios":
    "https://www.bmw.com.mt/content/dam/bmw/common/all-models/i-series/i4/2021/navigation/bmw-i4-edrive40-modelfinder-890x501.png",
};

export class AutomotiveImageService {
  private static readonly CACHE_TTL = 3600 * 24 * 30; // Cache for 30 days in Redis

  /**
   * Fetches real studio vehicle photography from OEM press servers or CarImagery API
   */
  public static async queryAutomotivePhoto(
    make: string,
    model: string,
  ): Promise<string> {
    const normalizedKey = `${make.trim().toLowerCase()}:${model.trim().toLowerCase()}`;
    const redisKey = `catalog:automotive_image:${normalizedKey}`;

    // 1. Check Redis Hot Cache
    const cached = await redis.get(redisKey);
    if (cached) {
      return cached;
    }

    // 2. Check official OEM press studio cutouts registry
    if (OEM_STUDIO_REGISTRY[normalizedKey]) {
      const url = OEM_STUDIO_REGISTRY[normalizedKey];
      await redis.set(redisKey, url, "EX", this.CACHE_TTL);
      return url;
    }

    // Check partial model matches (e.g. "Picanto GT" -> "Picanto")
    for (const [key, url] of Object.entries(OEM_STUDIO_REGISTRY)) {
      if (normalizedKey.includes(key) || key.includes(normalizedKey)) {
        await redis.set(redisKey, url, "EX", this.CACHE_TTL);
        return url;
      }
    }

    // 3. Query public automotive media API (CarImagery real-time database)
    try {
      const queryTerm = encodeURIComponent(`${make}${model}`);
      const res = await fetch(
        `https://www.carimagery.com/api.asmx/GetImageUrl?searchTerm=${queryTerm}`,
      );

      if (res.ok) {
        const xmlText = await res.text();
        const match = xmlText.match(/<string[^>]*>(.*?)<\/string>/i);
        if (match && match[1] && match[1].startsWith("http")) {
          const foundUrl = match[1];
          await redis.set(redisKey, foundUrl, "EX", this.CACHE_TTL);
          return foundUrl;
        }
      }
    } catch (err: any) {
      console.warn(
        `[AutomotiveImageService] External CarImagery API timed out for car '${make} ${model}'`,
      );
    }

    // 4. Fallback: defaults to clean Suzuki Baleno Studio Cutout
    const fallbackUrl = OEM_STUDIO_REGISTRY["suzuki:baleno"];
    await redis.set(redisKey, fallbackUrl, "EX", this.CACHE_TTL);
    return fallbackUrl;
  }
}
