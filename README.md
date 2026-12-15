# Wayfarer

Wayfarer is a mobile-friendly travel map for finding nearby places to eat, shop, and explore. Search for a location, choose categories and a search radius, or click the map to explore somewhere new.

## Run locally

Serve this folder over HTTP (ES modules and map tiles need a local web server), then open the printed local URL:

```powershell
python -m http.server 8000
```

For a standalone check of the nearby-place API, open `/test-api.html` on the same local server.

## Host on GitHub Pages

This is a static site and does not need a build step. To publish it:

1. Push the repository to GitHub.
2. In the repository, open **Settings → Pages** and set the build and deployment source to **GitHub Actions**.
3. Push to the `main` branch, or manually run the **Deploy to GitHub Pages** workflow from the **Actions** tab.
4. Open the published URL shown in the workflow run or **Settings → Pages**.

The workflow publishes the site files from the repository root. Search and map features still rely on the public OpenStreetMap services described below.

## Data sources

- Map tiles and location search use OpenStreetMap and Nominatim. Nearby places use public Overpass instances as best-effort providers; availability varies.
- Places link to Google Maps searches for current reviews. Google review scores are not copied into this site; displaying them directly requires a Google Maps Platform API key and a billing-enabled project.
- OpenStreetMap community ratings are shown only when a place has an explicit `rating` tag. Most places do not have one.

The public OpenStreetMap services have usage limits and depend on network availability. Wayfarer tries more than one Overpass instance, but cannot guarantee worldwide results while those public services are unavailable. For a production deployment, use an appropriately configured provider and comply with its usage policies.

## Project layout

- `src/models/` — place domain model and distance calculations
- `src/services/` — location search and nearby-place data providers
- `src/ui/` — map and place-list presentation
- `src/app.js` — application orchestration and user interactions
- `styles.css` — responsive desktop and mobile styling
