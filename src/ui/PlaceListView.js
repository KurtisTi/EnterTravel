import { Place } from "../models/Place.js";

export class PlaceListView {
  constructor({ list, count, status, location, onPlaceSelect }) {
    this.list = list;
    this.count = count;
    this.status = status;
    this.location = location;
    this.onPlaceSelect = onPlaceSelect;
    this.places = [];
    this.list.addEventListener("click", (event) => {
      const card = event.target.closest("[data-place-id]");
      if (card && !event.target.closest(".review-link")) this.onPlaceSelect(card.dataset.placeId);
    });
  }

  setLocation(name) {
    this.location.textContent = `⌖ ${name}`;
  }

  showLoading() {
    this.status.className = "status-message";
    this.status.innerHTML = '<span class="status-spinner"></span> Finding lovely places nearby…';
    this.status.hidden = false;
    this.list.replaceChildren();
    this.count.textContent = "…";
  }

  showError(message) {
    this.status.className = "status-message is-error";
    this.status.textContent = message;
    this.status.hidden = false;
    this.count.textContent = "—";
  }

  render(places, sortBy = "nearby") {
    this.places = [...places];
    if (sortBy === "name") this.places.sort((a, b) => a.name.localeCompare(b.name));
    if (sortBy === "rated") this.places.sort((a, b) => (b.rating || 0) - (a.rating || 0) || a.distance - b.distance);
    if (sortBy === "nearby") this.places.sort((a, b) => a.distance - b.distance);

    this.status.hidden = this.places.length > 0;
    this.status.className = "status-message";
    this.status.textContent = this.places.length
      ? ""
      : "No places found this time. Try widening your search or choosing more categories.";
    this.count.textContent = this.places.length;
    this.list.innerHTML = this.places.map((place) => this.renderCard(place)).join("");
  }

  renderCard(place) {
    const details = Place.categoryDetails(place.category);
    const rating = place.rating
      ? `<span class="place-rating">★ ${place.rating.toFixed(1)} <span class="sr-only">Open Google Maps reviews</span></span>`
      : '<span class="place-rating no-rating">No community rating</span>';
    return `<article class="place-card">
      <button class="place-select" type="button" data-place-id="${this.escapeHtml(place.id)}" aria-label="Show ${this.escapeHtml(place.name)} on map">
        <span class="place-card-top">
          <span class="place-symbol" aria-hidden="true">${details.symbol}</span>
          <span class="place-info">
            <span class="place-name">${this.escapeHtml(place.name)}</span>
            <span class="place-category">${this.escapeHtml(place.detail || details.label)}</span>
          </span>
          <span class="place-distance">${place.distance < 1 ? `${Math.round(place.distance * 1000)} m` : `${place.distance.toFixed(1)} km`}</span>
        </span>
      </button>
      <div class="place-meta">${rating}<a class="review-link" href="${place.reviewUrl}" target="_blank" rel="noreferrer">Google Maps reviews ↗</a></div>
    </article>`;
  }

  escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (character) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
    })[character]);
  }
}
