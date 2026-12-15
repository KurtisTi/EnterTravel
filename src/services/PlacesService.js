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

export class PlacesService {
  constructor() {
    this.endpoint = "https://overpass-api.de/api/interpreter";
  }

  async findNearby({ lat, lon, radiusKm, categories }) {
    if (!categories.length) return [];

    const radiusMeters = Math.round(radiusKm * 1000);
    const selectors = categories.flatMap((category) => CATEGORY_QUERIES[category] || []);
    const query = `[out:json][timeout:25];(${selectors
      .map((selector) => `${selector}(around:${radiusMeters},${lat},${lon});`)
      .join("")});out center tags;`;

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30000);
    let response;
    try {
      response = await fetch(this.endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8" },
        body: new URLSearchParams({ data: query }),
        signal: controller.signal,
      });
    } catch (error) {
      if (error.name === "AbortError") throw new Error("Nearby places are taking too long to load. Please try again.");
      throw new Error("Nearby places are temporarily unavailable. Please check your connection and try again.");
    } finally {
      clearTimeout(timeout);
    }

    if (!response.ok) {
      throw new Error("Nearby places are temporarily unavailable. Please try again in a moment.");
    }

    const data = await response.json();
    const seen = new Set();
    return data.elements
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
