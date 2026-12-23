# Project Brief: 集章台中 Taichung Stamp Trail

University web design final project. Read this file and `PLAN.md` before writing
any code. Figma wireframes: https://www.figma.com/design/qQXGWKNL2fCMSqUQpEIbGx

## 1. The idea

A map of the free commemorative ink stamps (紀念章) in Taichung. Collectors can
travel to a spot and find the ink pad dry or the stamp gone, so visitors report
its condition and others check before going. Each visitor keeps a stamp passport.
People stamp their own notebook at the real place; the site only records it.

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

## 4. Data

Two NeDB files in `data/` (git-ignored, created and seeded at startup).

**spots.db**: `_id`, `name` (Chinese), `englishName`, `type` (`Station` |
`Metro` | `Heritage` | `Park`), `address`, `stampLocation` (where inside the
building), `hours`, `lat`, `lng`, `image`, `description`, `inkStatus` (`Unknown` |
`Good` | `Faded` | `Dry` | `Missing`), `inkUpdated` (ISO time or `null`).

New spots start as `Unknown`: the site never invents a report.

**passports.db**: `username`, `collectedSpotIds`. Points (25 per stamp) are
calculated when the passport is returned, not stored.

**Only real, checked spots are seeded.** Every spot needs a source for its stamp,
address, hours and map position, listed in `REFERENCES.md`. The names in the
wireframes are unchecked samples.

Images: our own photos, our own drawings, or free-licence pictures with credit.
Real stamp designs belong to their owners, so do not copy them.

## 5. API

| Method and path | Body | Does | Errors |
| --- | --- | --- | --- |
| `GET /api/spots` | none | All spots | none |
| `POST /api/spots/:id/ink` | `{ inkStatus }` | Saves an ink report and its time | 400 bad status, 404 unknown spot |
| `GET /api/passport/:username` | none | `{ username, collectedSpotIds, points }` | 400 bad username |
| `POST /api/passport/collect` | `{ username, spotId }` | Toggles the spot as collected | 400 bad username, 404 unknown spot |

A visitor cannot report `Unknown`. Usernames are trimmed, 1 to 20 characters.

## 6. Page sections

1. **Hero:** headline, stamp shapes with parallax, buttons to map and passport.
2. **Map:** Leaflet, pins coloured by ink status, popups, jump buttons.
3. **Featured stamps:** sideways CSS scroll-snap carousel with arrow buttons.
4. **Stamp spots:** cards with search (Chinese and English), type filter,
   "ink good only", "not yet collected", report ink, locate, Google Maps link.
5. **Passport:** nickname, progress bar, points, rank, stamp grid.

Ranks by thirds of the number of spots: 集章新手 Stamp Beginner, 集章達人 Stamp
Collector, 集章大師 Stamp Master.

**Look:** paper cream `#F4EFE4`, card `#FFFDF8`, ink navy `#23395B`, stamp red
`#C8402F`, green `#2F6B4F`, amber `#8A5A00`. Ink status is always shown in words,
not only colour. Phone 1 column, tablet 2, desktop 3. Respect reduced motion.

**Language:** English interface with Chinese names and headings. A full
Chinese/English toggle is optional and comes last.

## 7. Known limits

- No login: anyone can use any nickname or send a report.
- Render's free tier wipes `data/` on restart, so reports and passports reset.
