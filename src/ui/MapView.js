import { Place } from "../models/Place.js";

export class MapView {
  constructor(containerId, onMapClick) {
    this.map = L.map(containerId, { zoomControl: false }).setView([35.6595, 139.7005], 14);
    L.control.zoom({ position: "bottomleft" }).addTo(this.map);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(this.map);

    this.placeLayer = L.layerGroup().addTo(this.map);
    this.radiusCircle = null;
    this.markers = new Map();
    this.map.on("click", (event) => onMapClick(event.latlng.lat, event.latlng.lng));
  }

  showArea({ lat, lon, radiusKm, zoom = 14 }) {
    this.map.setView([lat, lon], zoom, { animate: true });
    if (this.radiusCircle) this.map.removeLayer(this.radiusCircle);
    this.radiusCircle = L.circle([lat, lon], {
      radius: radiusKm * 1000,
      color: "#73927b",
      weight: 1,
      opacity: 0.65,
      fillColor: "#89a58c",
      fillOpacity: 0.08,
      dashArray: "5 6",
    }).addTo(this.map);
  }

  setRadius(radiusKm) {
    if (this.radiusCircle) this.radiusCircle.setRadius(radiusKm * 1000);
  }

  showPlaces(places) {
    this.placeLayer.clearLayers();
    this.markers.clear();
    places.forEach((place) => {
      const marker = L.marker([place.lat, place.lon], {
        icon: L.divIcon({
          className: "place-pin-wrap",
          html: `<div class="place-pin"><span>${Place.categoryDetails(place.category).emoji}</span></div>`,
          iconSize: [28, 28],
          iconAnchor: [14, 25],
        }),
      }).bindPopup(`<div class="popup-title">${this.escapeHtml(place.name)}</div><div class="popup-detail">${this.escapeHtml(place.detail)} · ${place.distance.toFixed(1)} km away</div>`);
      marker.addTo(this.placeLayer);
      this.markers.set(place.id, marker);
    });
  }

  focusPlace(placeId) {
    const marker = this.markers.get(placeId);
    if (marker) {
      this.map.panTo(marker.getLatLng(), { animate: true });
      marker.openPopup();
    }
  }

  escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (character) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
    })[character]);
  }
}
