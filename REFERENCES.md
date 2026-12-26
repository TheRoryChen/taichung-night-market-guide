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
  topography and bathymetry, August 2004, 5400×2700.
  https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/
- Country outlines (`public/data/countries.geojson`): Natural Earth 1:50m countries (public domain),
  four countries kept, coordinates rounded. https://www.naturalearthdata.com
  File from https://github.com/nvkelso/natural-earth-vector
- Made for this project: the cover renders, rubber stamp and ink pad (Blender 5.3, scripts in `3d/`; the covers use the Poly Haven leather),
  drawn stamp designs (`public/js/stamp-art.js`) and the demo ticket and picture (`seed/demo/`).
  The drawings are samples and do not copy any real stamp or ticket.

## Place photos (`public/images/spots/`, downloaded 2026-12-24)

All from Wikimedia Commons, resized to at most 1920 pixels (thumbnails 520). CC BY and CC BY-SA
photos are credited here, on each ticket and under "Photo credits" on the page. They show the place,
not the stamp, and may be out of date.

| File | Original | Author | Licence |
| --- | --- | --- | --- |
| `tw-keelung-station.jpg` | [TRA Keelung Station South 20190413.jpg](https://commons.wikimedia.org/wiki/File:TRA_Keelung_Station_South_20190413.jpg) | Solomon203 | CC BY-SA 4.0 |
| `tw-taipei-station.jpg` | [台北車站正門夜景.jpg](https://commons.wikimedia.org/wiki/File:%E5%8F%B0%E5%8C%97%E8%BB%8A%E7%AB%99%E6%AD%A3%E9%96%80%E5%A4%9C%E6%99%AF.jpg) | Kiyoteru Awaji | CC BY-SA 4.0 |
| `tw-banqiao-station.jpg` | [板橋車站 Banqiao Station - panoramio (2).jpg](https://commons.wikimedia.org/wiki/File:%E6%9D%BF%E6%A9%8B%E8%BB%8A%E7%AB%99_Banqiao_Station_-_panoramio_(2).jpg) | Foxy Who \(^∀^)/ | CC BY-SA 3.0 |
| `tw-taoyuan-station.jpg` | [臺鐵桃園臨時車站（後站出口）.jpg](https://commons.wikimedia.org/wiki/File:%E8%87%BA%E9%90%B5%E6%A1%83%E5%9C%92%E8%87%A8%E6%99%82%E8%BB%8A%E7%AB%99%EF%BC%88%E5%BE%8C%E7%AB%99%E5%87%BA%E5%8F%A3%EF%BC%89.jpg) | 寺人孟子 | CC BY-SA 4.0 |
| `tw-hsinchu-station.jpg` | [Main entrance building of TRA Hsinchu Station 01.jpg](https://commons.wikimedia.org/wiki/File:Main_entrance_building_of_TRA_Hsinchu_Station_01.jpg) | Lokseng01 | CC BY-SA 4.0 |
| `tw-miaoli-station.jpg` | [Miaoli Station east 20150426.jpg](https://commons.wikimedia.org/wiki/File:Miaoli_Station_east_20150426.jpg) | Rsa | CC BY-SA 3.0 |
| `tw-taichung-station.jpg` | [臺中車站.jpg](https://commons.wikimedia.org/wiki/File:%E8%87%BA%E4%B8%AD%E8%BB%8A%E7%AB%99.jpg) | Fcuk1203 | CC BY-SA 4.0 |
| `tw-changhua-station.jpg` | [20210326臺鐵彰化車站夜景.jpg](https://commons.wikimedia.org/wiki/File:20210326%E8%87%BA%E9%90%B5%E5%BD%B0%E5%8C%96%E8%BB%8A%E7%AB%99%E5%A4%9C%E6%99%AF.jpg) | 鐵路1 | CC BY-SA 4.0 |
| `tw-douliu-station.jpg` | [TRA Douliu Station Front Exit 2017-07-16.jpg](https://commons.wikimedia.org/wiki/File:TRA_Douliu_Station_Front_Exit_2017-07-16.jpg) | Subscriptshoe9 | CC BY-SA 4.0 |
| `tw-chiayi-station.jpg` | [嘉義車站之美-張利聰.jpg](https://commons.wikimedia.org/wiki/File:%E5%98%89%E7%BE%A9%E8%BB%8A%E7%AB%99%E4%B9%8B%E7%BE%8E-%E5%BC%B5%E5%88%A9%E8%81%B0.jpg) | Cpc3711 | CC BY-SA 4.0 |
| `tw-tainan-station.jpg` | [Tainan Taiwan TRA-Tainan-Station-01.jpg](https://commons.wikimedia.org/wiki/File:Tainan_Taiwan_TRA-Tainan-Station-01.jpg) | CEphoto, Uwe Aranas | CC BY-SA 3.0 |
| `tw-kaohsiung-station.jpg` | [Kaohsiung Main Station April 2026 3.jpg](https://commons.wikimedia.org/wiki/File:Kaohsiung_Main_Station_April_2026_3.jpg) | 4300streetcar | CC BY 4.0 |
| `tw-pingtung-station.jpg` | [Pingtung Railway Station New20150901.jpg](https://commons.wikimedia.org/wiki/File:Pingtung_Railway_Station_New20150901.jpg) | Rsa | CC BY-SA 3.0 |
| `tw-taitung-station.jpg` | [TRA Taitung Station 20180502.jpg](https://commons.wikimedia.org/wiki/File:TRA_Taitung_Station_20180502.jpg) | Rsa | CC BY-SA 3.0 |
| `tw-chishang-station.jpg` | [New Chishang Station building.jpg](https://commons.wikimedia.org/wiki/File:New_Chishang_Station_building.jpg) | Bevis Chen | CC BY-SA 2.0 |
| `tw-hualien-station.jpg` | [花蓮新火車站.jpeg](https://commons.wikimedia.org/wiki/File:%E8%8A%B1%E8%93%AE%E6%96%B0%E7%81%AB%E8%BB%8A%E7%AB%99.jpeg) | 雅婕 | CC BY-SA 4.0 |
| `tw-yilan-station.jpg` | [Yilan Station 宜蘭車站 - panoramio (3).jpg](https://commons.wikimedia.org/wiki/File:Yilan_Station_%E5%AE%9C%E8%98%AD%E8%BB%8A%E7%AB%99_-_panoramio_(3).jpg) | lienyuan lee | CC BY 3.0 |
| `tw-ruifang-station.jpg` | [Rufiang station 20240113.jpg](https://commons.wikimedia.org/wiki/File:Rufiang_station_20240113.jpg) | Cypp0847 | CC BY-SA 4.0 |
| `tw-shifen-station.jpg` | [Shihfen 20240113.jpg](https://commons.wikimedia.org/wiki/File:Shihfen_20240113.jpg) | Cypp0847 | CC BY-SA 4.0 |
| `tw-jiji-station.jpg` | [Jiji station.JPG](https://commons.wikimedia.org/wiki/File:Jiji_station.JPG) | Takoradee~commonswiki | CC BY 2.5 |
| `jp-tokyo-station.jpg` | [Tokyo-STA Marunouchi-Entrance 2023.jpg](https://commons.wikimedia.org/wiki/File:Tokyo-STA_Marunouchi-Entrance_2023.jpg) | MaedaAkihiko | CC BY-SA 4.0 |
| `jp-shibuya-station.jpg` | [渋谷駅全景2025.jpg](https://commons.wikimedia.org/wiki/File:%E6%B8%8B%E8%B0%B7%E9%A7%85%E5%85%A8%E6%99%AF2025.jpg) | かなえゆうじん | CC0 |
| `jp-kyoto-station.jpg` | [130609 Kyoto Station Kyoto Japan03s3.jpg](https://commons.wikimedia.org/wiki/File:130609_Kyoto_Station_Kyoto_Japan03s3.jpg) | 663highland | CC BY-SA 4.0 |
| `jp-osaka-station.jpg` | [JR Osaka Station 20151226.JPG](https://commons.wikimedia.org/wiki/File:JR_Osaka_Station_20151226.JPG) | KishujiRapid | CC BY-SA 4.0 |
| `jp-hiroshima-station.jpg` | [Hiroshima Station South 04.jpg](https://commons.wikimedia.org/wiki/File:Hiroshima_Station_South_04.jpg) | ノボホショコロトソ | CC BY 4.0 |
| `kr-gyeongbokgung.jpg` | [20241114 changing.jpg](https://commons.wikimedia.org/wiki/File:20241114_changing.jpg) | Wombatjpw | CC BY-SA 4.0 |
| `kr-changdeokgung.jpg` | [A coner of Changdeok-gung to have a well.jpg](https://commons.wikimedia.org/wiki/File:A_coner_of_Changdeok-gung_to_have_a_well.jpg) | Jjw | CC BY-SA 4.0 |
| `kr-jongmyo.jpg` | [Jongmyo-Jeongjeon.jpg](https://commons.wikimedia.org/wiki/File:Jongmyo-Jeongjeon.jpg) | João Trindade | CC BY 2.0 |
| `kr-daereungwon.jpg` | [GyeongjuBurialMounds.JPG](https://commons.wikimedia.org/wiki/File:GyeongjuBurialMounds.JPG) | Amy Elise Keel | CC BY-SA 3.0 |
| `kr-cheomseongdae.jpg` | [Korea-Gyeongju-Cheomseongdae-04.jpg](https://commons.wikimedia.org/wiki/File:Korea-Gyeongju-Cheomseongdae-04.jpg) | by Junho Jung at Flickr from South Korea | CC BY-SA 3.0 |
| `us-statue-of-liberty.jpg` | [Statue of Liberty and a sightseeing boat, Liberty Island, New York.jpg](https://commons.wikimedia.org/wiki/File:Statue_of_Liberty_and_a_sightseeing_boat,_Liberty_Island,_New_York.jpg) | Christian David | CC BY-SA 4.0 |
| `us-washington-monument.jpg` | [Washington Monument 2022.jpg](https://commons.wikimedia.org/wiki/File:Washington_Monument_2022.jpg) | Greyfiveys | CC BY-SA 4.0 |
| `us-grand-canyon.jpg` | [Canyon River Tree (165872763).jpeg](https://commons.wikimedia.org/wiki/File:Canyon_River_Tree_(165872763).jpeg) | Lennart Sikkema | CC BY 3.0 |
| `us-golden-gate.jpg` | [GoldenGateBridge-001.jpg](https://commons.wikimedia.org/wiki/File:GoldenGateBridge-001.jpg) | Rich Niewiroski Jr. | CC BY 2.5 |
| `us-yosemite.jpg` | [1 yosemite national park swinging bridge panorama 2010.jpg](https://commons.wikimedia.org/wiki/File:1_yosemite_national_park_swinging_bridge_panorama_2010.jpg) | chensiyuan | CC BY-SA 4.0 |

## Textures and fonts

- Leather (`brown_leather`) and wood (`wood_table_001`) textures: Poly Haven, CC0 (public domain).
  https://polyhaven.com/a/brown_leather and https://polyhaven.com/a/wood_table_001
- Fonts from Google Fonts (SIL Open Font License): Archivo, Caveat, Noto Serif TC, JP and KR.
  https://fonts.google.com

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
