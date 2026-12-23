# References and Credits

Updated whenever something is added. References for the earlier night-market
version of this project are in Git history (commit `6e12f6e`).

## Libraries

| Name | Version | Link | Used for |
| --- | --- | --- | --- |
| Express | 5.3.0 | https://expressjs.com | Web server and REST API |
| @seald-io/nedb | 4.1.2 | https://www.npmjs.com/package/@seald-io/nedb | Database (maintained fork of `nedb`) |
| multer | 2.5.0 | https://github.com/expressjs/multer | File uploads |
| Bootstrap (CSS) | 5.3.9 | https://getbootstrap.com | Responsive grid and controls |
| Vue.js | 3.5.47 | https://vuejs.org | Drawing cards, scrapbook, passport |
| GSAP and ScrollTrigger | 3.15.1 | https://gsap.com | Animation and scroll effects |
| Leaflet | 1.9.4 | https://leafletjs.com | Map |
| Three.js (with GLTFLoader) | 0.188.0 | https://threejs.org | Globe and 3D stamp |

Frontend libraries come from the jsDelivr CDN (https://www.jsdelivr.com).

## Map, images and models

- Map tiles: OpenStreetMap standard tile server. Map data © OpenStreetMap contributors (ODbL):
  https://www.openstreetmap.org/copyright. No Google Maps code or API is used.
- "Google Maps" links on the cards are plain links in the documented search URL format:
  https://developers.google.com/maps/documentation/urls/get-started
- Earth image (`public/images/earth.jpg`): NASA Earth Observatory, Blue Marble: Next Generation,
  topography and bathymetry, August 2004, resized to 4096×2048.
  https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/
- Country outlines (`public/data/countries.geojson`): Natural Earth 1:50m countries (public domain),
  four countries kept, coordinates rounded. https://www.naturalearthdata.com
  File from https://github.com/nvkelso/natural-earth-vector
- Made for this project: leather covers, rubber stamp and ink pad (Blender 5.3, scripts in `3d/`),
  drawn stamp designs (`public/js/stamp-art.js`) and the demo ticket and picture (`seed/demo/`).
  The drawings are samples and do not copy any real stamp or ticket.
- Fonts and emoji: the visitor's system fonts. None are downloaded.

## Tools

- MCP for Blender (lets the AI assistant control Blender): https://github.com/ahujasid/blender-mcp
- Figma with its MCP server (wireframes): https://www.figma.com/design/qQXGWKNL2fCMSqUQpEIbGx

## Stamp spot data (`seed/spots.json`, gathered 2026-12-24)

- The 20 Taiwan stations: https://www.railway.gov.tw/tra-tip-web/tip/file/e58b6c12-3d4f-4807-870b-ceba80b82082
- Tokyo Station, Shibuya Station: https://justgonewandering.com/how-to-find-eki-stamps-japan/
- Kyoto Station: https://justgonewandering.com/eki-stamps-kyoto/
- Osaka Station: https://justgonewandering.com/eki-stamps-osaka/
- Hiroshima Station: https://miastravelmemoirs.com/the-ultimate-guide-to-collecting-eki-stamps-in-japan/
- The five Korean heritage sites: https://launshae.com/blog/where-to-find-stamps-in-korea/
- Statue of Liberty: https://www.nps.gov/thingstodo/liberty-info-center.htm
- Washington Monument: https://www.nps.gov/places/nama-250-stamp-locations.htm
- Grand Canyon South Rim: https://www.nps.gov/grca/planyourvisit/visitorcenters.htm
- Golden Gate Bridge: https://www.nps.gov/prsf/planyourvisit/bridge-pavilion.htm
- Yosemite Valley: https://www.nps.gov/yose/planyourvisit/upload/Yosemite-Guide-52-1-508V3.pdf
- Map positions: OpenStreetMap through the Nominatim search service (ODbL).
  The Golden Gate pin uses the cafe next to the Welcome Center.

Caveats: the Taiwan Railway list is for a 2022 campaign stamp, so stamps may have moved. Japan and
Korea come from travel blogs. None of these spots has been visited to confirm.

## Read while checking the idea (only place names were used, as sample data)

- https://flower0616.com/post-226914667/
- https://flower0616.com/post-226934086/
- https://flower0616.com/post-226950988/
- https://www.mrmantter.com/post/taichung-prefectural-hall-reopening-october-2026-guide

## Sites or tutorials used for inspiration

No code or design was copied from another website or tutorial.

## AI assistance

Claude (Anthropic) wrote the code, the Blender scripts and the sample drawings, following my brief.
Prompts, bugs and fixes are recorded in [DEV_LOG.md](DEV_LOG.md). My own notes on local-model work
are in its "Local AI" section.
