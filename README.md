# Weather PWA

An installable weather app concept: live forecasts for famous cities, and an animated sky that dissolves from one city to the next. Plain static files, no build step, no dependencies. Works offline with the last forecast. The first city can follow the phone's location, which is only read after a tap in Settings.

- `npm run serve`: http://localhost:8080
- `npm test`: tests, no dependencies
- On every deploy, bump `CACHE_VERSION` in `sw.js` and the version in `package.json` and `src/app.js`. Installed copies then offer the update in Settings.

Install on an iPhone: open the page in Safari → Share → Add to Home Screen.

Weather data by [Open-Meteo.com](https://open-meteo.com/) (CC BY 4.0). Map images © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors; place names from its Nominatim service. Not affiliated with Apple.
