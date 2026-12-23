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
| Vue.js (global build) | 3.5.47 | https://vuejs.org/ | Rendering stalls, filters, passport |
| GSAP | 3.15.1 | https://gsap.com/ | Scroll animation |
| GSAP ScrollTrigger plugin | 3.15.1 | https://gsap.com/docs/v3/Plugins/ScrollTrigger/ | Parallax and scroll reveals |
| Leaflet | 1.9.4 | https://leafletjs.com/ | Interactive map |

## Fonts

No web fonts are downloaded. The page uses the visitor's system fonts (Noto Sans TC, PingFang TC, Microsoft JhengHei, then the default sans-serif). Emoji icons in the page (including the lantern in the browser-tab icon, which is an emoji inside a tiny inline SVG) are the system's own emoji, so there is no image file and no external source.

## Images

Real photos of Taiwanese dishes, all from **Wikimedia Commons** and freely licensed. **None of them was taken at these particular shops.** I searched Commons for photos of each shop and market (by Chinese and English name) and found none that show their food. The only hits were a night-time photo of the 一中豐仁冰 storefront (not used because it does not show the food) and a storefront of a different 日船 branch in Taipei. Photos of the actual shops on Google Maps, blogs or social media belong to their owners, so I did not copy them. Instead I chose photos of the same dish as it is served in Taiwan; for example the steak is a Taiwanese-style iron-plate steak set (sizzling plate, noodles, egg, with bread and soup), and the sausage photo shows 大腸包小腸 itself. Each photo was resized to at most 900 pixels wide and recompressed as a JPEG; the page crops them to a 4:3 box with CSS. CC BY and CC BY-SA licences require crediting the photographer, so the same list is also on the site (footer, "Photo credits"). The page also says that the photos show the dish, not the shop.

| File | Used for | Original photo (Commons page) | Photographer | Licence |
| --- | --- | --- | --- | --- |
| `public/images/fried-chicken.jpg` | 一中豪大雞排 | [2009-03-21 Jipai by Hot-Star Large Fried Chicken.jpg](https://commons.wikimedia.org/wiki/File:2009-03-21_Jipai_by_Hot-Star_Large_Fried_Chicken.jpg) | Banzai Hiroaki | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0) |
| `public/images/shaved-ice.jpg` | 一中豐仁冰 | [Shaved ice with condensed milk and red beans.jpg](https://commons.wikimedia.org/wiki/File:Shaved_ice_with_condensed_milk_and_red_beans.jpg) | Andy Tsai | [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0) |
| `public/images/boba-milk.jpg` | 一中鳳梅冰 | [Classic bubble tea.jpg](https://commons.wikimedia.org/wiki/File:Classic_bubble_tea.jpg) | Oqmilteashop | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0) |
| `public/images/milk-tea.jpg` | 艾得咖啡 一中總店 | [Pearl Milk Tea in Chun Shui Tang.jpg](https://commons.wikimedia.org/wiki/File:Pearl_Milk_Tea_in_Chun_Shui_Tang.jpg) | Battlesnake1 | [CC0](https://creativecommons.org/publicdomain/zero/1.0/deed.en) |
| `public/images/hot-pot.jpg` | 鍋湯滙24H (台中一中) | [Taiwanese hot-pot.jpg](https://commons.wikimedia.org/wiki/File:Taiwanese_hot-pot.jpg) | 御輿大命 | [CC0](https://creativecommons.org/publicdomain/zero/1.0/deed.en) |
| `public/images/egg-crepe.jpg` | 明倫蛋餅 | [Dan Bing (Taiwanese egg crepe).jpg](https://commons.wikimedia.org/wiki/File:Dan_Bing_(Taiwanese_egg_crepe).jpg) | Joy | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0) |
| `public/images/takoyaki.jpg` | 日船章魚小丸子 | [Takoyaki dish.jpg](https://commons.wikimedia.org/wiki/File:Takoyaki_dish.jpg) | sayo ts | [CC0](https://creativecommons.org/publicdomain/zero/1.0/deed.en) |
| `public/images/sweet-potato-balls.jpg` | 溫家地瓜球 | [地瓜球.jpg](https://commons.wikimedia.org/wiki/File:%E5%9C%B0%E7%93%9C%E7%90%83.jpg) | Ianbu | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| `public/images/sausage.jpg` | 官芝霖大腸包小腸 | [Dachang Bao Xiaochang (大腸包小腸 Small Sausage in Big Sausage) (8446244651).jpg](https://commons.wikimedia.org/wiki/File:Dachang_Bao_Xiaochang_(%E5%A4%A7%E8%85%B8%E5%8C%85%E5%B0%8F%E8%85%B8_Small_Sausage_in_Big_Sausage)_(8446244651).jpg) | istolethetv | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0) |
| `public/images/steak.jpg` | 小時厚牛排 逢甲店 | [Taiwanese-Style Steak.jpg](https://commons.wikimedia.org/wiki/File:Taiwanese-Style_Steak.jpg) | midnightbreakfastcafe | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0) |
| `public/images/stinky-tofu.jpg` | 一心素食臭豆腐 | [Stinky Tofu in Daxi.jpg](https://commons.wikimedia.org/wiki/File:Stinky_Tofu_in_Daxi.jpg) | Andrewhaimerl | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |

The four SVG placeholders that were used before (simple shapes written by Claude for this project) have been removed.

## Map tiles

Map images (tiles) come from OpenStreetMap's standard tile server, `https://tile.openstreetmap.org/{z}/{x}/{y}.png`. Map data © OpenStreetMap contributors, licensed under the ODbL: https://www.openstreetmap.org/copyright. The attribution is shown in the corner of the map, as the licence requires. Tile usage policy: https://operations.osmfoundation.org/policies/tiles/ (light use only, which fits a class project). No Google Maps is used.

## Link to Google Maps

The "Open in Google Maps" links on the stall cards and map popups are plain hyperlinks to a Google Maps search, in the documented URL format `https://www.google.com/maps/search/?api=1&query=...` (https://developers.google.com/maps/documentation/urls/get-started). They open Google Maps in a new browser tab. **No Google Maps JavaScript, API, API key or embedded map is used**; the map on the page is Leaflet with OpenStreetMap tiles. The search is the stall's name plus 台中, so it finds the real shop.

## Stall data (hours, prices, map positions)

All eleven stalls are real shops, but the page still carries a "Sample data" note because prices and hours change. I checked them on 2026-12-16:

- **Hours and map positions:** read by hand from each shop's Google Maps place page (the weekly opening hours in the panel, the exact pin in the page address). **No Google code, API or key is used in the site**; the map on the page is Leaflet with OpenStreetMap tiles.
- **Prices:** the price of each stall's "must order" dish, from the sources below. Prices change often and sources disagree, so treat them as approximate.

| # | Stall | Price (NT$) | Source for the price | Hours and position from Google Maps |
| --- | --- | --- | --- | --- |
| 1 | 一中豪大雞排 | 90 | Blog posts from 2024 found by web search, e.g. https://feliz.tw/20240306/ and the Fooday listing https://fooday.app/zh-TW/spots/CyHDiTGZC27pYokT2tZ2vK | Real, No. 49 Yizhong St. |
| 2 | 一中豐仁冰 | 45 | Blog from July 2024 https://www.jamiemarble.com/blog/post/fengren (a 2020 blog, https://apoarea.tw/fengren1946/, said 40) | Real, Lane 3 Yucai St. Closed Tuesdays. |
| 3 | 一中鳳梅冰 | 40 | The newest article I found (about 4 months old): https://orange-dog.com/1meidrink/ . Older articles, e.g. https://orange-dog.com/1pineappleice/, said 25, a long-running special | Real, No. 83-1 Yizhong St. Open daily 09:00 to 22:30. |
| 4 | 鍋湯滙24H (台中一中) | 170 for the original pork hot pot | Uber Eats menu (recent): https://www.ubereats.com/tw-en/store/%E9%8D%8B%E6%B9%AF%E5%8C%AF24h-%E5%8F%B0%E4%B8%AD%E4%B8%80%E4%B8%AD%E5%BA%97/XuPUByEZVomEsgD3DfW7dQ ; the free self-serve bar is described in https://misshuan.tw/taichung-profile-2024-0723/ . Other 2024 reviews said NT$140 to 160 | Real, No. 30 Yucai N Rd, about 450 m north of the middle of Yizhong Street. **Open 24 hours.** |
| 5 | 艾得咖啡 一中總店 (ADD coffee) | 60 | Blog from November 2022 https://maxfoodfun.com/add-coffee/ (the oldest source, so it may have gone up) | Real, No. 81-1 Taiping Rd. |
| 6 | 明倫蛋餅 | 50 | Fengjia food guide dated 2026-11-17 (below) | Real, No. 546 Fuxing Rd. |
| 7 | 日船章魚小丸子 | 60 for 6 pieces | Fengjia food guide dated 2026-11-17 (below) | Real, the Fengjia flagship, No. 13 Wenhua Rd. |
| 8 | 溫家地瓜球 | 50 for 10 balls | Fengjia food guide dated 2026-11-17 (below) | Real, opposite No. 81 Wenhua Rd (listed as "Feng Chia sweet potato ball"). A second 溫家 branch in Longjing District is not this one. |
| 9 | 官芝霖大腸包小腸 | 75 | Fengjia food guide dated 2026-11-17 (below); also 食尚玩家 and uptogo.com.tw | Real, 逢甲路22號. |
| 10 | 小時厚牛排 逢甲店 | 190 + about 130 salad-bar fee | https://niniandblue.com/blog/sahansi, and news articles from 2024 to 2025 found by web search (e.g. https://supertaste.tvbs.com.tw/food/348669) | Real, address matches (河南路二段241之5號). |
| 11 | 一心素食臭豆腐 | 70 | Fengjia food guide dated 2026-11-17 (below); also https://almablog.tw/blog/post/1shintofu and https://blake.com.tw/blog/post/yixin-sushi-chou-doufu | Real, address matches (福星路461巷2號). Closed Mondays. |

Fengjia food guide dated 2026-11-17 (好好玩FUNIT, 逢甲夜市美食): https://gofunit.com/%E3%80%8A%E9%80%A2%E7%94%B2%E5%A4%9C%E5%B8%82%E7%BE%8E%E9%A3%9F%E3%80%8B%E5%90%83%E4%B8%8D%E8%86%A9%E7%9A%84%E9%80%A2%E7%94%B2%E5%A4%9C%E5%B8%82%E7%BE%8E%E9%A3%9F%E6%8E%92%E8%A1%8C%E6%A6%9C-top10/

**History of the replaced stalls:** three stalls from my first version are gone from the site. The old stall 5, 鉄板伍味 一中店 (price and hours from https://sunnylife.tw/tbww02/), is shown as permanently closed on Google Maps, so it was replaced by 艾得咖啡. The old stall 3, the Yizhong Street branch of 老虎堂 (Tiger Sugar), is also permanently closed on Google Maps, so it was replaced by 一中鳳梅冰. The old stall 4, 一中深夜炭烤豆干與甜不辣, was a made-up name from my first brief (no such shop on Google Maps), so it was replaced by the 24-hour 鍋湯滙. Earlier map positions for some stalls had come from Nominatim (the OpenStreetMap geocoder) or from guesses; they have all been replaced with the Google Maps pins. Nominatim data is © OpenStreetMap contributors, ODbL 1.0: https://www.openstreetmap.org/copyright.

Some stall names were changed to the shop's real name where my first version used a generic one (for example 逢甲地瓜球 became 溫家地瓜球).

## Sites or tutorials used for inspiration

None. No code or design was copied from another website or tutorial. The code was written with Claude (an AI assistant); how, step by step, is recorded in [DEV_LOG.md](DEV_LOG.md).

## AI assistance

- **Claude (Anthropic)** wrote the code in this repository and the SVG placeholders, following my project brief.
- My own notes on local-model work (opencode + Ollama) are in the "Local AI" section at the end of [DEV_LOG.md](DEV_LOG.md).

## Stamp Trail concept (stamp-trail-concept/)
- Figma (wireframes, made with the Figma MCP server): https://www.figma.com/design/qQXGWKNL2fCMSqUQpEIbGx
- Read while checking the idea; only place names were used, as sample data:
  - https://flower0616.com/post-226914667/
  - https://flower0616.com/post-226934086/
  - https://flower0616.com/post-226950988/
  - https://www.mrmantter.com/post/taichung-prefectural-hall-reopening-october-2026-guide

## Added for Stamp Trail

- multer 2.5.0 (file uploads): https://github.com/expressjs/multer
- Bootstrap 5.3.9: https://getbootstrap.com
- Leaflet 1.9.4: https://leafletjs.com
- GSAP 3.15.1: https://gsap.com
- Three.js 0.188.0: https://threejs.org
- Map tiles: OpenStreetMap, https://www.openstreetmap.org/copyright
- Earth image (`public/images/earth.jpg`): NASA Earth Observatory, Blue Marble: Next Generation,
  topography and bathymetry, August 2004, resized to 4096×2048.
  https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/
  Also used for the preview render `stamp-trail-concept/opening-earth.png` (Blender 5.3).
- MCP for Blender (development tool): https://github.com/ahujasid/blender-mcp

## Stamp spot data (`seed/spots.json`, gathered 2026-12-24)

- Keelung Station, Taipei Station, Banqiao Station, Taoyuan Station, Hsinchu Station, Miaoli Station, Taichung Station, Changhua Station, Douliu Station, Chiayi Station, Tainan Station, Kaohsiung Station, Pingtung Station, Taitung Station, Chishang Station, Hualien Station, Yilan Station, Ruifang Station, Shifen Station, Jiji Station: https://www.railway.gov.tw/tra-tip-web/tip/file/e58b6c12-3d4f-4807-870b-ceba80b82082
- Tokyo Station, Shibuya Station: https://justgonewandering.com/how-to-find-eki-stamps-japan/
- Kyoto Station: https://justgonewandering.com/eki-stamps-kyoto/
- Osaka Station: https://justgonewandering.com/eki-stamps-osaka/
- Hiroshima Station: https://miastravelmemoirs.com/the-ultimate-guide-to-collecting-eki-stamps-in-japan/
- Gyeongbokgung Palace, Changdeokgung Palace, Jongmyo Shrine, Daereungwon Tomb Park, Cheomseongdae Observatory: https://launshae.com/blog/where-to-find-stamps-in-korea/
- Statue of Liberty: https://www.nps.gov/thingstodo/liberty-info-center.htm
- Washington Monument: https://www.nps.gov/places/nama-250-stamp-locations.htm
- Grand Canyon South Rim: https://www.nps.gov/grca/planyourvisit/visitorcenters.htm
- Golden Gate Bridge: https://www.nps.gov/prsf/planyourvisit/bridge-pavilion.htm
- Yosemite Valley: https://www.nps.gov/yose/planyourvisit/upload/Yosemite-Guide-52-1-508V3.pdf
- Map positions: OpenStreetMap, via the Nominatim search service (data © OpenStreetMap contributors, ODbL).
  The Golden Gate pin uses the cafe next to the Welcome Center.

Caveats: the Taiwan Railway list is for a 2022 campaign stamp, so stamps may have moved. Japan and Korea
come from travel blogs. None of these spots has been visited to confirm.
