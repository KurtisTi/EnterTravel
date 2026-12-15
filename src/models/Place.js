const CATEGORY_DETAILS = {
  restaurant: { label: "Eat & drink", symbol: "EAT" },
  shop: { label: "Shop", symbol: "SHOP" },
  tourism: { label: "Sight", symbol: "SEE" },
  leisure: { label: "Things to do", symbol: "PLAY" },
};

export class Place {
  constructor({ id, name, lat, lon, category, detail, rating, tags = {} }) {
    this.id = String(id);
    this.name = name;
    this.lat = Number(lat);
    this.lon = Number(lon);
    this.category = category;
    this.detail = detail;
    this.rating =
      rating !== null && rating !== undefined && rating !== "" && Number.isFinite(Number(rating))
        ? Number(rating)
        : null;
    this.tags = tags;
    this.distance = 0;
  }

  static categoryDetails(category) {
    return CATEGORY_DETAILS[category] || { label: "Place", symbol: "MAP" };
  }

  distanceFrom(latitude, longitude) {
    const radians = (degrees) => (degrees * Math.PI) / 180;
    const deltaLat = radians(this.lat - latitude);
    const deltaLon = radians(this.lon - longitude);
    const startLat = radians(latitude);
    const endLat = radians(this.lat);
    const value =
      Math.sin(deltaLat / 2) ** 2 +
      Math.cos(startLat) * Math.cos(endLat) * Math.sin(deltaLon / 2) ** 2;
    this.distance = 6371 * 2 * Math.atan2(Math.sqrt(value), Math.sqrt(1 - value));
    return this.distance;
  }

  get reviewUrl() {
    const query = encodeURIComponent(`${this.name} ${this.lat},${this.lon}`);
    return `https://www.google.com/maps/search/?api=1&query=${query}`;
  }
}
