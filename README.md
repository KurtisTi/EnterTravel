# Wayfarer

Wayfarer is a mobile-friendly travel map for finding nearby places to eat, shop, and explore. Search for a location, choose categories and a search radius, or click the map to explore somewhere new.

## Run locally

Serve this folder over HTTP (ES modules and map tiles need a local web server), then open the printed local URL:

```powershell
python -m http.server 8000
```

## Data sources

- Map tiles, place listings, and location search use OpenStreetMap, Overpass API, and Nominatim.
- Places link to Google Maps searches for current reviews. Google review scores are not copied into this site; displaying them directly requires a Google Maps Platform API key and a billing-enabled project.
- OpenStreetMap community ratings are shown only when a place has an explicit `rating` tag. Most places do not have one.

The public OpenStreetMap services have usage limits and depend on network availability. For a production deployment, use appropriately configured providers and comply with their usage policies.

## Project layout

- `src/models/` — place domain model and distance calculations
- `src/services/` — location search and nearby-place data providers
- `src/ui/` — map and place-list presentation
- `src/app.js` — application orchestration and user interactions
- `styles.css` — responsive desktop and mobile styling
