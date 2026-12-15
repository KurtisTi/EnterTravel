export class GeocodingService {
  constructor() {
    this.endpoint = "https://nominatim.openstreetmap.org/search";
  }

  async findLocation(query) {
    const term = query.trim();
    if (!term) throw new Error("Enter a place name to search.");

    const url = new URL(this.endpoint);
    url.search = new URLSearchParams({ q: term, format: "jsonv2", limit: "1" });
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    let response;
    try {
      response = await fetch(url, { headers: { Accept: "application/json" }, signal: controller.signal });
    } catch (error) {
      if (error.name === "AbortError") throw new Error("Location search took too long. Please try again.");
      throw new Error("Location search is temporarily unavailable. Please check your connection and try again.");
    } finally {
      clearTimeout(timeout);
    }
    if (!response.ok) throw new Error("Location search is temporarily unavailable. Please try again.");

    const results = await response.json();
    if (!results.length) throw new Error(`We couldn't find “${term}”. Try a city or landmark name.`);

    return {
      lat: Number(results[0].lat),
      lon: Number(results[0].lon),
      name: results[0].display_name.split(",").slice(0, 2).join(","),
    };
  }
}
