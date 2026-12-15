import { Place } from "../models/Place.js";

const CATEGORY_QUERIES = {
  restaurant: [
    'nwr["amenity"~"^(restaurant|cafe|bar|fast_food|pub|food_court|ice_cream)$"]',
  ],
  shop: ['nwr["shop"]'],
  tourism: ['nwr["tourism"~"^(attraction|museum|gallery|viewpoint|artwork|zoo|aquarium|theme_park)$"]'],
  leisure: [
    'nwr["leisure"~"^(park|garden|sports_centre|stadium|amusement_arcade|water_park|bowling_alley)$"]',
    'nwr["amenity"~"^(cinema|theatre|arts_centre|nightclub)$"]',
  ],
};
const OVERPASS_ENDPOINTS = [
  "https://overpass.private.coffee/api/interpreter",
  "https://overpass.nextgis.com/my-3RWvMCjPuQRqO2jA9BwDS26GCvjPb8xP/api/interpreter",
];
const RETRYABLE_STATUSES = new Set([429, 502, 503, 504]);

export class PlacesService {
  async findNearby({ lat, lon, radiusKm, categories, signal }) {
    if (!categories.length) return [];

    const radiusMeters = Math.round(radiusKm * 1000);
    const selectors = categories.flatMap((category) => CATEGORY_QUERIES[category] || []);
    const query = `[out:json][timeout:10];(${selectors
      .map((selector) => `${selector}(around:${radiusMeters},${lat},${lon});`)
      .join("")});out center tags;`;
    const failures = [];

    for (const endpoint of OVERPASS_ENDPOINTS) {
      const controller = new AbortController();
      const abortRequest = () => controller.abort();
      signal?.addEventListener("abort", abortRequest, { once: true });
      const timeout = setTimeout(() => controller.abort(), 12000);
      let response;
      let responseBody;

      try {
        response = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8" },
          body: new URLSearchParams({ data: query }),
          signal: controller.signal,
        });
        responseBody = await response.text();
      } catch (error) {
        if (signal?.aborted) throw error;
        const reason = error.name === "AbortError" ? "request timed out" : "could not connect";
        failures.push(`${new URL(endpoint).hostname}: ${reason}`);
        continue;
      } finally {
        clearTimeout(timeout);
        signal?.removeEventListener("abort", abortRequest);
      }

      if (!response.ok) {
        if (RETRYABLE_STATUSES.has(response.status)) {
          failures.push(`${new URL(endpoint).hostname}: HTTP ${response.status}`);
          continue;
        }
        const detail = this.responseDetail(responseBody);
        throw new Error(`Nearby-place search was rejected (HTTP ${response.status}${detail ? `: ${detail}` : ""}).`);
      }

      let data;
      try {
        data = JSON.parse(responseBody);
      } catch {
        failures.push(`${new URL(endpoint).hostname}: ${this.responseDetail(responseBody) || "invalid response"}`);
        continue;
      }
      if (data && data.remark) {
        failures.push(`${new URL(endpoint).hostname}: ${this.responseDetail(data.remark)}`);
        continue;
      }
      if (!data || !Array.isArray(data.elements)) {
        failures.push(`${new URL(endpoint).hostname}: ${this.responseDetail(responseBody) || "invalid response"}`);
        continue;
      }
      return this.toPlaces(data.elements, lat, lon, radiusKm);
    }

    throw new Error(`Nearby-place servers are busy or unreachable (${failures.join("; ")}). Please try again in a moment.`);
  }

  responseDetail(value) {
    return String(value)
      .replace(/<[^>]*>/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 180);
  }

  toPlaces(elements, lat, lon, radiusKm) {
    const seen = new Set();
    return elements
      .map((element) => this.toPlace(element, lat, lon))
      .filter((place) => {
        if (!place || seen.has(place.id)) return false;
        seen.add(place.id);
        place.distanceFrom(lat, lon);
        return place.distance <= radiusKm;
      });
  }

  toPlace(element, searchLat, searchLon) {
    const tags = element.tags || {};
    const name = tags.name || tags.brand || tags.operator;
    const lat = element.lat ?? element.center?.lat ?? searchLat;
    const lon = element.lon ?? element.center?.lon ?? searchLon;
    if (!name || !Number.isFinite(Number(lat)) || !Number.isFinite(Number(lon))) return null;

    const category = this.classify(tags);
    if (!category) return null;
    const detail = tags.cuisine || tags.shop || tags.tourism || tags.leisure || tags.amenity || "Local favorite";
    const rating = Number(tags.rating);

    return new Place({
      id: `${element.type}-${element.id}`,
      name,
      lat,
      lon,
      category,
      detail: this.formatDetail(detail),
      rating: Number.isFinite(rating) && rating > 0 && rating <= 5 ? rating : null,
      tags,
    });
  }

  classify(tags) {
    if (tags.shop) return "shop";
    if (tags.tourism && CATEGORY_QUERIES.tourism.some((query) => query.includes(tags.tourism))) return "tourism";
    if (tags.leisure && CATEGORY_QUERIES.leisure.some((query) => query.includes(tags.leisure))) return "leisure";
    if (tags.amenity && /^(restaurant|cafe|bar|fast_food|pub|food_court|ice_cream)$/.test(tags.amenity)) return "restaurant";
    if (tags.amenity && /^(cinema|theatre|arts_centre|nightclub)$/.test(tags.amenity)) return "leisure";
    return null;
  }

  formatDetail(value) {
    return String(value).replace(/_/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
  }
}
