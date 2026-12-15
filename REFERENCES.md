# References and Credits

Updated whenever something is added.

## Libraries (npm, backend)

| Name | Version | Link | Used for |
| --- | --- | --- | --- |
| Express | 5.3.0 | https://www.npmjs.com/package/express | Web server and REST API routes |
| @seald-io/nedb | 4.1.2 | https://www.npmjs.com/package/@seald-io/nedb | Embedded database (maintained fork of `nedb`) |

## Libraries (CDN, frontend)

All loaded from the jsDelivr CDN (https://www.jsdelivr.com/) with exact versions.

| Name | Version | Link | Used for |
| --- | --- | --- | --- |
| Bootstrap (CSS + JS bundle) | 5.3.9 | https://getbootstrap.com/ | Responsive grid, cards, navbar |
| Vue.js (global build) | 3.5.47 | https://vuejs.org/ | Rendering stalls, filters, passport (from Phase 3) |
| GSAP | 3.15.1 | https://gsap.com/ | Scroll animation (from Phase 6) |
| GSAP ScrollTrigger plugin | 3.15.1 | https://gsap.com/docs/v3/Plugins/ScrollTrigger/ | Parallax and scroll reveals (from Phase 6) |
| Leaflet | 1.9.4 | https://leafletjs.com/ | Interactive map (from Phase 4) |

## Fonts

No web fonts are downloaded. The page uses the visitor's system fonts (Noto Sans TC, PingFang TC, Microsoft JhengHei, then the default sans-serif). Emoji icons in the page are the system's own emoji.

## Images

| File | Source | Licence |
| --- | --- | --- |
| `public/images/snacks.svg`, `drinks.svg`, `desserts.svg`, `late-night.svg` | Simple vector shapes written as SVG code by Claude (AI assistant) for this project; placeholders until real photos are added | Created for this project, no external image source and nothing copied; no third-party licence applies |

## Map tiles

None yet. Phase 4 will use OpenStreetMap tiles (© OpenStreetMap contributors).

## Stall data sources (sample data, not verified by me)

Stalls 1–8 come from the project brief. Stalls 9–11 are real shops found in blog posts; hours and prices are from those posts and may be out of date.

| Stall | What was taken | Source |
| --- | --- | --- |
| 鉄板伍味 一中店 | Address (一中街25-3號), hours 11:00–21:30, NT$195 pork-cutlet set price | https://sunnylife.tw/tbww02/ |
| 小時厚牛排 逢甲店 | Address (河南路二段241之5號), hours 11:00–23:00, NT$190 starting price, about NT$130 salad-bar fee | https://niniandblue.com/blog/sahansi |
| 一心素食臭豆腐 | Address (福星路461巷2號), hours, NT$70 price, menu (stinky tofu, vermicelli, kimchi) | https://almablog.tw/blog/post/1shintofu and https://blake.com.tw/blog/post/yixin-sushi-chou-doufu |

## Geocoding

Approximate latitude/longitude for stalls 9–11 came from Nominatim (OpenStreetMap geocoder), at street level only. Data © OpenStreetMap contributors, ODbL 1.0: https://www.openstreetmap.org/copyright

## Sites or tutorials used for inspiration

None yet.
