# Project Brief: 集章之旅 Stamp Trail

University web design final project. **The idea has been reviewed and accepted.**
Read this file and `PLAN.md` before writing any code.

## 1. The idea

A stamp collection and photo scrapbook for the free commemorative ink stamps of
Taiwan and other countries. Visitors find stamp spots on a map, check whether the
ink pad is working, collect stamps in a passport, and keep scans, tickets and
photos in a leather scrapbook. People stamp their own notebook at the real place;
the site only records it, on trust.

Audience: local collectors and foreign visitors.

## 2. Teacher's requirements

- Node.js + Express backend, `server.js` in the root, frontend in `public/`.
- NeDB database. No PHP, MySQL or SQL Server.
- Bootstrap for responsive layout.
- Vue.js, rendering on the client from data fetched from the backend.
- GSAP + ScrollTrigger for scroll / parallax animation.
- A sideways-scrolling CSS carousel.
- Bonus: Leaflet map (not Google Maps) with markers, popups and zoom.
- AI log: exact prompts, bugs and fixes. Prefer local AI and note how it was used.
- List every reference. Copying an existing site scores zero.
- Push to GitHub and deploy on Render (branch `main`, build `npm install`,
  start `node server.js`).
- Proposal approved before generating code. I must be able to explain the code.

## 3. My rules for the code

- Simple, beginner-readable code: plain functions, clear names, no clever tricks.
- Vue Options API. `fetch` with async/await.
- No build step: plain `<script>` tags, pinned CDN versions.
- Comments explain WHY. Each file starts with what it is responsible for.
- Validate all API input; clear JSON errors (400 bad input, 404 unknown spot).
- Do not use React, Vite, TypeScript or Tailwind.

## 4. Scope

- Real, checked spots: about 20 in Taiwan and 5 each in Japan, Korea and the USA.
  The map shows the whole world so more countries can be added.
- Every spot has a source link. New spots start with ink status `Unknown`: the
  site never invents a report.
- My scans are the official stamp pictures. Unscanned spots use a simple design
  we draw. Stamp designs belong to their owners, so each is credited, and
  charging money would need their permission.
- Scrapbook photos are uploaded to the server. Render is only a showcase.

## How each feature works

### 1. Opening animation (`globe.js`, Three.js + GSAP)
- Earth turns slowly in space with stars, then the camera flies down to Taiwan. It fades into the real map at the same place, and the stamp pins drop in.
- About 5 seconds, with a Skip button. Plays once per visit, so reloading is not annoying.
- The Earth picture is NASA's Blue Marble (free to use, credited), shrunk so it loads fast.
- With reduced motion on, or no 3D support, the page opens straight on the map.

### 2. Map and countries (`map.js`, Leaflet)
- Visitors in Japan, Korea or the USA land on their own country instead, as you first asked. The browser's time zone (e.g. `Asia/Tokyo`) tells us, with no permission pop-up. Everyone else lands on **Taiwan**.
- Buttons for World, Taiwan, Japan, Korea and USA. In the world view the four countries are outlined and show their number of spots (outlines from Natural Earth, public domain).
- "Near me" asks for exact location and shows the closest spots. The location stays in the browser.
- Pins are coloured by ink status, as in the current brief.

### 3. Scrapbook (`scrapbook.js`, Vue)
- **Leather cover, closed at first.** Click it and the cover swings open in 3D (CSS 3D moved by GSAP, about 1.5 seconds), showing the pages. A Close button shuts it again. With reduced motion on, it opens at once.
- **It ages with your collection.** Blender renders two pictures of the same cover: semi-new, and well-worn (scratches, faded edges, darker creases). The worn picture lies on top and gets more visible with each stamp: `stamps collected / total spots`. The page edges yellow the same way. Removing a stamp reverses it.
- Inside is a 3D open book. Pages bend as they turn: drag them, or use the arrows. (The required CSS carousel is the photo strip under the places.)
- Tabs: Stamps, Tickets, Photos. Collected stamps appear automatically.
- Clicking an item opens the large image with its title, date and note. A collected stamp can also hold the visitor's own photo of it.
- The browser shrinks each photo to a JPEG (max 1600 px) before upload. That is faster and also removes hidden GPS data.
- A short note by the upload button: "Anyone with your nickname can see this. Cover names on tickets."

### 4. Your scans
- You scan at 300 dpi or more, one file per stamp. I crop, clean the background and save it as `public/images/stamps/<spot-id>.png`.
- The same picture is used on the card, in the scrapbook and by the 3D stamp.
- Stamp designs belong to the railways and parks, so each is credited. If you later charge money for the site, get their permission first.

### 5. 3D stamp reward (`stamp3d.js`, Three.js, which is also a bonus feature)
- On Collect: a full-screen scene where the stamp drops, presses, lifts, and your scan is left printed on the paper. Then "New stamp!", points, and any new rank.
- About 3 seconds, with a Skip button. Only plays for a new stamp, not when removing one.
- The stamp and ink pad are made in Blender and exported as one small `.glb` file. **GSAP** moves them, so the movement stays in code you can explain.
- With reduced motion on, or no 3D support, it shows the finished stamp without animation.

## Server and data

NeDB: `spots.db`, `passports.db`, and new `scrapbook.db`. Seed spots move to `seed/spots.json`. Each spot gets a readable fixed `_id` (e.g. `tw-taichung-station`), which also names its image. Spot fields are those in `seed/spots.json` plus `inkStatus` and `inkUpdated`.

| Method and path | Does |
| --- | --- |
| `GET /api/spots` | All spots |
| `POST /api/spots/:id/ink` | Ink report |
| `GET /api/passport/:username` | Collected spots and points |
| `POST /api/passport/collect` | Collect or remove a stamp |
| `POST /api/passport/visit` | Save the date and note for a collected stamp |
| `GET /api/scrapbook/:username` | That person's items |
| `POST /api/scrapbook` | Upload one image with `username`, `kind`, `title`, `note`, optional `spotId` |
| `DELETE /api/scrapbook/:id` | Remove an item and its file (`?username=` must match the owner) |

Upload rules: JPEG only, max 2 MB, max 30 items per nickname, and the server picks the file name. Files go in `data/uploads/` (git-ignored). One new package: `multer`, the usual Express upload tool.

Collecting works on trust: nobody has to be at the place, so your teacher can try it in class.

## Page sections and look

Opening animation, full-screen map with a headline, "the places" (one place fills
the screen with its photo, a ticket and a station name sign; a sideways photo
strip; search, country and type filters, ink report, show on map, Google Maps
link), leather scrapbook, passport (nickname,
progress, points at 25 per stamp, rank by thirds).

Look: washi white `#F6F7F3`, indigo `#14235C`, vermilion `#E2331A`, brass
`#D2A857`, moss `#1F6B4C`. Archivo for English, Noto Serif for local names. Real
photos, leather and wood; stamps look inked onto paper. Ink status is always
shown in words. Phone, tablet and desktop. Respect reduced motion. English
interface with local names; a Chinese/English toggle is optional.

## Known limits

- No login: anyone who knows a nickname can see and change that scrapbook.
- Render's free tier wipes `data/` on restart or after idle time, so reports,
  passports and uploads reset. A demo scrapbook is re-seeded.
