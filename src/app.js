import { GeocodingService } from "./services/GeocodingService.js";
import { PlacesService } from "./services/PlacesService.js";
import { MapView } from "./ui/MapView.js";
import { PlaceListView } from "./ui/PlaceListView.js";

class TravelMapApp {
  constructor() {
    this.geocoder = new GeocodingService();
    this.placesService = new PlacesService();
    this.location = { lat: 35.6595, lon: 139.7005, name: "Shibuya, Tokyo" };
    this.radiusKm = 2;
    this.categories = new Set(["restaurant", "shop", "tourism", "leisure"]);
    this.sortBy = "nearby";
    this.requestId = 0;
    this.searchController = null;
    this.map = new MapView("map", (lat, lon) => this.exploreMapPoint(lat, lon));
    this.list = new PlaceListView({
      list: document.querySelector("#place-list"),
      count: document.querySelector("#result-count"),
      status: document.querySelector("#status-message"),
      location: document.querySelector("#active-location"),
      onPlaceSelect: (id) => this.map.focusPlace(id),
    });
    this.bindEvents();
    this.searchNearby();
  }

  bindEvents() {
    document.querySelector("#search-form").addEventListener("submit", (event) => {
      event.preventDefault();
      this.searchLocation(document.querySelector("#location-search").value);
    });

    document.querySelector("#category-filters").addEventListener("click", (event) => {
      const button = event.target.closest("[data-category]");
      if (!button) return;
      const category = button.dataset.category;
      if (this.categories.has(category)) this.categories.delete(category);
      else this.categories.add(category);
      button.classList.toggle("is-selected", this.categories.has(category));
      button.setAttribute("aria-pressed", String(this.categories.has(category)));
      this.searchNearby();
    });

    document.querySelector("#clear-categories").addEventListener("click", () => {
      this.categories.clear();
      document.querySelectorAll("[data-category]").forEach((button) => {
        button.classList.remove("is-selected");
        button.setAttribute("aria-pressed", "false");
      });
      this.searchNearby();
    });

    document.querySelector("#radius-slider").addEventListener("input", (event) => {
      this.radiusKm = Number(event.target.value);
      document.querySelector("#radius-output").textContent = this.radiusKm;
      document.querySelector("#map-radius-label").textContent = `${this.radiusKm} KM`;
      event.target.style.background = `linear-gradient(to right, #799a83 0%, #799a83 ${((this.radiusKm - 0.5) / 9.5) * 100}%, #e5e9e3 ${((this.radiusKm - 0.5) / 9.5) * 100}%, #e5e9e3 100%)`;
      this.map.setRadius(this.radiusKm);
    });
    document.querySelector("#radius-slider").addEventListener("change", () => this.searchNearby());
    document.querySelector("#sort-select").addEventListener("change", (event) => {
      this.sortBy = event.target.value;
      this.list.render(this.list.places, this.sortBy);
    });

    document.querySelector("#use-location").addEventListener("click", () => this.useCurrentLocation());
    document.querySelector("#map-locate").addEventListener("click", () => this.useCurrentLocation());
    document.querySelector("#mobile-panel-toggle").addEventListener("click", (event) => {
      const panel = document.querySelector("#explore-panel");
      const isOpen = panel.classList.toggle("is-open");
      event.currentTarget.setAttribute("aria-expanded", String(isOpen));
    });
  }

  async searchLocation(query) {
    const input = document.querySelector("#location-search");
    const requestId = ++this.requestId;
    this.list.showLoading();
    try {
      input.setAttribute("aria-busy", "true");
      const result = await this.geocoder.findLocation(query);
      if (requestId !== this.requestId) return;
      this.location = result;
      this.list.setLocation(result.name);
      this.map.showArea({ ...this.location, radiusKm: this.radiusKm });
      this.searchNearby();
    } catch (error) {
      if (requestId === this.requestId) this.list.showError(error.message);
    } finally {
      input.removeAttribute("aria-busy");
    }
  }

  exploreMapPoint(lat, lon) {
    this.location = { lat, lon, name: `${lat.toFixed(4)}, ${lon.toFixed(4)}` };
    this.list.setLocation(this.location.name);
    this.map.showArea({ ...this.location, radiusKm: this.radiusKm });
    this.searchNearby();
    document.querySelector("#explore-panel").classList.add("is-open");
    document.querySelector("#mobile-panel-toggle").setAttribute("aria-expanded", "true");
  }

  useCurrentLocation() {
    if (!navigator.geolocation) {
      this.list.showError("Your browser doesn't support location sharing. Search for a place instead.");
      return;
    }

    this.list.showLoading();
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        this.location = { lat: coords.latitude, lon: coords.longitude, name: "Your location" };
        this.list.setLocation(this.location.name);
        this.map.showArea({ ...this.location, radiusKm: this.radiusKm, zoom: 15 });
        this.searchNearby();
      },
      (error) => {
        const message = error.code === error.PERMISSION_DENIED
          ? "Location access was denied. Allow it in your browser settings or search for a place."
          : "We couldn't get your location. Please try again or search for a place.";
        this.list.showError(message);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    );
  }

  async searchNearby() {
    const requestId = ++this.requestId;
    this.searchController?.abort();
    const controller = new AbortController();
    this.searchController = controller;
    this.map.showArea({ ...this.location, radiusKm: this.radiusKm });
    this.map.showPlaces([]);
    this.list.showLoading();
    try {
      const places = await this.placesService.findNearby({
        ...this.location,
        radiusKm: this.radiusKm,
        categories: [...this.categories],
        signal: controller.signal,
      });
      if (requestId !== this.requestId) return;
      this.map.showPlaces(places);
      this.list.render(places, this.sortBy);
    } catch (error) {
      if (requestId === this.requestId && !controller.signal.aborted) this.list.showError(error.message);
    }
  }
}

new TravelMapApp();
