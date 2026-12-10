import { redis } from "../../config/redis";

export interface VerifiedAddressResult {
  formattedAddress: string;
  street: string;
  city: string;
  state?: string;
  country: string;
  postcode?: string;
  latitude: number;
  longitude: number;
}

// French-Localized Verified Landmarks in Tunisia (Guaranteed Fallback)
const VERIFIED_TUNISIA_PRESETS_FR: VerifiedAddressResult[] = [];

export class GeoValidationService {
  private static readonly CACHE_TTL = 86400 * 14;

  /**
   * Search real-world address suggestions localized in French, scoped to city
   */
  public static async searchAddressSuggestions(
    query: string,
    city?: string,
  ): Promise<VerifiedAddressResult[]> {
    const cleanQuery = query.trim().toLowerCase();
    const cleanCity = (city || "").trim().toLowerCase();
    if (!cleanQuery || cleanQuery.length < 2) return [];

    // 1. Check Redis Cache with City Namespace
    const cacheKey = `geo:search:fr:${cleanCity}:${cleanQuery}`;
    try {
      const cached = await redis.get(cacheKey);
      if (cached) return JSON.parse(cached);
    } catch (e) {}

    let results: VerifiedAddressResult[] = [];

    // 2. Primary Engine: Photon API with City and Country Scoping (lang=fr)
    try {
      const searchQuery = [cleanQuery, cleanCity, "Tunisie"]
        .filter(Boolean)
        .join(" ");
      const photonUrl = `https://photon.komoot.io/api/?q=${encodeURIComponent(
        searchQuery,
      )}&lang=fr&limit=6`;

      const res = await fetch(photonUrl, {
        headers: {
          Accept: "application/json",
          "Accept-Language": "fr,fr-FR;q=0.9,en;q=0.8",
        },
      });

      if (res.ok) {
        const data: any = await res.json();
        if (data?.features && Array.isArray(data.features)) {
          results = data.features.map((f: any) => {
            const props = f.properties || {};
            const [lon, lat] = f.geometry.coordinates;
            const resCity =
              props.city || props.town || props.state || cleanCity || "Tunis";
            const street = props.street || props.name || cleanQuery;

            return {
              formattedAddress: [
                props.name,
                props.street,
                resCity,
                props.country || "Tunisie",
              ]
                .filter(Boolean)
                .join(", "),
              street,
              city: resCity,
              country: props.country || "Tunisie",
              postcode: props.postcode,
              latitude:
                typeof lat === "number"
                  ? lat
                  : parseFloat(String(lat)) || 36.852,
              longitude:
                typeof lon === "number"
                  ? lon
                  : parseFloat(String(lon)) || 10.228,
            };
          });
        }
      }
    } catch (e) {
      console.warn(
        "[GeoService] French Photon lookup failed, trying Nominatim...",
      );
    }

    // 3. Secondary Engine: OpenStreetMap Nominatim with City Scoping
    if (results.length === 0) {
      try {
        const fullNominatimQuery = [cleanQuery, cleanCity]
          .filter(Boolean)
          .join(", ");
        const nominatimUrl = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(
          fullNominatimQuery,
        )}&format=json&addressdetails=1&limit=6&countrycodes=tn&accept-language=fr`;

        const res = await fetch(nominatimUrl, {
          headers: {
            "User-Agent":
              "CyphrDrive-AddressValidator/1.0 (contact@cyphrdrive.io)",
            Accept: "application/json",
            "Accept-Language": "fr,fr-FR;q=0.9,en;q=0.8",
          },
        });

        if (res.ok) {
          const data: any[] = await res.json();
          results = data.map((item) => {
            const addr = item.address || {};
            const resCity =
              addr.city ||
              addr.town ||
              addr.municipality ||
              cleanCity ||
              "Tunis";
            return {
              formattedAddress: item.display_name,
              street: addr.road || addr.suburb || cleanQuery,
              city: resCity,
              country: addr.country || "Tunisie",
              postcode: addr.postcode,
              latitude: parseFloat(item.lat) || 36.852,
              longitude: parseFloat(item.lon) || 10.228,
            };
          });
        }
      } catch (e) {}
    }

    // 4. Tertiary Engine: Match against verified French Tunisian presets (Filtered by city if provided)
    const presetMatches = VERIFIED_TUNISIA_PRESETS_FR.filter((p) => {
      const matchesCity = cleanCity
        ? p.city.toLowerCase().includes(cleanCity)
        : true;
      const matchesText =
        p.formattedAddress.toLowerCase().includes(cleanQuery) ||
        p.street.toLowerCase().includes(cleanQuery);
      return matchesCity && matchesText;
    });

    const combined = [...results, ...presetMatches].slice(0, 6);

    // 5. Cache in Redis
    if (combined.length > 0) {
      try {
        await redis.set(
          cacheKey,
          JSON.stringify(combined),
          "EX",
          this.CACHE_TTL,
        );
      } catch (e) {}
    }

    return combined;
  }

  public static async validateAddress(
    address: string,
    city: string,
  ): Promise<{ valid: boolean; location?: VerifiedAddressResult }> {
    const suggestions = await this.searchAddressSuggestions(
      `${address} ${city}`,
    );
    if (suggestions.length > 0) {
      return { valid: true, location: suggestions[0] };
    }
    return { valid: false };
  }
}
