import { redis } from "../../config/redis";

export interface VerifiedAddressResult {
  formattedAddress: string;
  street: string;
  city: string;
  country: string;
  latitude: number;
  longitude: number;
  postcode?: string;
  state?: string;
}

export class GeoValidationService {
  private static readonly CACHE_TTL = 86400 * 14; // Cache physical addresses in Redis for 14 days

  /**
   * Autocomplete real-world addresses as the user types
   */
  public static async searchAddressSuggestions(
    query: string,
  ): Promise<VerifiedAddressResult[]> {
    const cleanQuery = query.trim();
    if (!cleanQuery || cleanQuery.length < 3) return [];

    const cacheKey = `geo:search:${cleanQuery.toLowerCase()}`;
    const cached = await redis.get(cacheKey);
    if (cached) return JSON.parse(cached);

    try {
      // Query OpenStreetMap Nominatim Geocoding API (prioritizing Tunisia for demo purpose)
      const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(
        cleanQuery,
      )}&format=json&addressdetails=1&limit=5&countrycodes=tn`;

      const res = await fetch(url, {
        headers: {
          "User-Agent":
            "CyphrDrive-AddressValidator/1.0 (contact@cyphrdrive.io)",
          Accept: "application/json",
        },
      });

      if (!res.ok) return [];

      const data: any[] = await res.json();

      const suggestions: VerifiedAddressResult[] = data.map((item) => {
        const addr = item.address || {};
        const city =
          addr.city ||
          addr.town ||
          addr.municipality ||
          addr.village ||
          addr.state;
        const street = addr.road || addr.suburb || cleanQuery;

        return {
          formattedAddress: item.display_name,
          street,
          city,
          state: addr.state,
          country: addr.country,
          postcode: addr.postcode,
          latitude: parseFloat(addr.latitude),
          longitude: parseFloat(addr.longitude),
        };
      });

      // Cache result in Redis
      if (suggestions.length > 0) {
        await redis.set(
          cacheKey,
          JSON.stringify(suggestions),
          "EX",
          this.CACHE_TTL,
        );
      }

      return suggestions;
    } catch (err: any) {
      console.warn(
        "[GeoValidationService] Geocoding lookup failed:",
        err.message,
      );
      return [];
    }
  }

  /**
   * Validates if a physical address resolves to a verified location on the map
   */
  public static async validateAddress(
    address: string,
    city: string,
  ): Promise<{ valid: boolean; location?: VerifiedAddressResult }> {
    const query = `${address}, ${city}, Tunisia`;
    const suggestions = await this.searchAddressSuggestions(query);

    if (suggestions.length > 0) {
      return { valid: true, location: suggestions[0] };
    }

    return { valid: false };
  }
}
