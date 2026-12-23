# Build Plan: 集章之旅 Stamp Trail

See `BRIEF.md` for what is being built. Phases 1 to 3 run without stopping. From
phase 4, one phase at a time: the assistant explains what was built, asks me 3
check-off questions, updates `DEV_LOG.md` and `REFERENCES.md`, and waits for
"next".

## Phases

Phase 9 (space opening) was built early, on 2026-12-24, with a first version of the
map from phase 6. Country outlines and "Near me" are still to do.

| # | Build | You do |
| --- | --- | --- |
| 1 | Rewrite `BRIEF.md` and `PLAN.md`. Name: **集章之旅 Stamp Trail** unless you want another | Nothing |
| 2 | Set up the Blender MCP | Restart Claude Code once |
| 3 | Find and check about 35 real spots with sources; add the space opening, map, leather scrapbook (new and worn) and stamp reward to Figma | Approve the list and look, start scanning |
| 4 | Server, database, all 7 routes (demo scrapbook moves to phase 8, when there are images) | Test |
| 5 | Page layout, spot cards, filters, ink reports, passport | Test |
| 6 | Map, countries, Near me | Test |
| 7 | **First Render deploy**, early so problems show up in time | GitHub and Render sign-ins |
| 8 | Leather scrapbook: Blender covers, opening, wear, uploads | Test with real photos |
| 9 | Space opening | Test |
| 10 | Blender stamp and 3D stamp reward | Test |
| 11 | Scroll animations, phone check, credits, final deploy, check-off practice | Full walkthrough |

Aim to finish phases 1 to 7 in the first week and 8 to 11 in the second.

**If time runs short, cut in this order:** ink pad model, Near me, Tickets and Photos tabs. Never cut Vue, Bootstrap, GSAP, the carousel or the AI log, because they are required.

## Files

- **New:** `server.js`, `seed/spots.json`, `public/index.html`, `public/css/style.css`, `public/js/{globe,map,app,stamp3d,animations}.js`, `public/images/{earth,cover-new,cover-worn}.jpg`, `public/data/countries.geojson`, `public/models/stamp.glb`, `3d/{stamp,scrapbook}.blend`
- **Changed:** `BRIEF.md`, `PLAN.md`, `README.md`, `REFERENCES.md`, `DEV_LOG.md`, `package.json`
- **Reused from commit `6e12f6e`:**
  - `server.js`: `cleanUsername`, `toggleStamp`, `buildPassportResponse`, `seedIfEmpty`, `startServer`, error handler
  - `map.js`: the `window.FoodMap` pattern and its reduced-motion `flyTo`
  - `app.js`: `callApi`, `postJson`, the filters and carousel arrows
  - `animations.js`: hero parallax and `revealOnScroll`

Code rules stay the same: simple code, Vue Options API, no build step, pinned versions, comments that say why.

## Verification

- **Server:** `curl` all 7 routes, including a bad nickname, unknown spot, non-JPEG file, file over 2 MB and a 31st item. Test in a temporary copy so your data is untouched.
- **Restart:** data stays after a normal restart; deleting `data/` brings back the spots and demo scrapbook.
- **Opening:** plays once, Skip works, ends exactly on the map, reduced motion goes straight to the map.
- **Map:** set Chrome to Taipei, Tokyo, Seoul, New York and Paris time zones. The first four land on their own country; Paris lands on Taiwan. Also test with location refused.
- **Blender MCP:** `claude mcp list` shows it connected, and it can read an empty scene.
- **Scrapbook:** upload a stamp, a ticket and a photo, reload, open each, delete one.
- **Scrapbook wear:** check the cover at 0, half and all stamps, and that it opens and closes on phone and desktop.
- **3D stamp:** correct picture is printed, Skip works, reduced motion works, runs smoothly on a phone.
- **Spots:** every one has a source link, and its pin is on the right place.
- **Live site:** repeat the main steps on the Render link.

## Progress (overnight, 2026-12-24)

- [x] 0 commit
- [x] 1 page, spot cards, passport
- [x] 2 scroll animations
- [x] 3 scrapbook
- [x] 4 leather cover
- [x] 5 map outlines, Near me
- [x] 6 3D stamp reward
- [x] 7 finish, tests, CHECKOFF.md
- [x] 8 polish

## Progress (visual overhaul)

Direction: full-screen photo stage per spot with a station name sign for previous/next, sideways photo strip, washi white + indigo + vermilion, large CJK lettering, real textures, stamps inked onto paper.

- [x] A spot photos (Wikimedia Commons, credited)
- [x] B textures and sharper Earth
- [x] C new page design and spot stage
- [x] D realistic stamps, scrapbook, passport
- [x] E realistic cover and 3D stamp
- [x] F tests, documents, polish
