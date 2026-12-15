# Development Log

Format: **Prompt** (my real prompt, word for word) / **Problem** / **Solving**.

---

## Phase 1: Backend (package.json, server.js, NeDB, seeding, 4 API endpoints)

### Prompt

> Read @BRIEF.md and plan phase 1 only. Ask me about anything unclear first.

Follow-up answer, when asked what to do about placeholder stalls 9–11:

> can you no find real stalls your self and put in the correct information

(I also chose async/await for NeDB and Express 5 from the options offered.)

### Problem

1. Stalls 9–11 in the brief were placeholder names, and I wanted real shops with real information instead.
2. The server needs two NeDB databases, seeding that never duplicates, and four endpoints with proper validation and status codes (400 / 404).
3. While testing, a request with no JSON body at all could have crashed the route, because in Express 5 `req.body` is `undefined` when nothing was parsed.

### Solving

1. Searched the web for real shops. Found 鉄板伍味 一中店 (Yizhong), 小時厚牛排 逢甲店 and 一心素食臭豆腐 (Fengjia) and used the prices and hours from their blog posts. These are sample data and may be out of date, so the frontend keeps the "Sample data" note. Differences from the brief's placeholders:
   - No real wagyu-nigiri or mala stinky-tofu hot-pot stall turned up, so stalls 10 and 11 are different dishes.
   - All three are in the Snacks category because none is open past midnight.
   - Only stalls 9 (NT$195) and 10 (NT$190) are above the NT$150 budget limit, so the Budget filter hides two stalls, not three.
   - Coordinates are approximate: OpenStreetMap's Nominatim could not find the exact house numbers, so I used street-level positions.
2. `server.js` is one file, top to bottom: constants → databases → seed data → helpers → middleware → routes → error handler → start.
   - `data/` is created with `fs.mkdirSync` because it is git-ignored.
   - `seedIfEmpty()` counts the stalls and only inserts when the count is 0.
   - Points are never stored; `buildPassportResponse()` calculates `stampedStallIds.length * 25` every time.
   - The stamp endpoint toggles with `includes` / `filter` and saves with `upsert: true`, so a passport only exists after the first stamp.
   - `cleanUsername()` and a `typeof` check on `stallId` make sure only strings reach NeDB queries, so a body like `{"$ne": ""}` cannot be used as a query operator.
3. The queue and stamp routes read `req.body` through a safe fallback (`req.body ? ... : undefined`, `req.body || {}`). A bad or missing body now returns a clean 400 instead of a 500.

Tested with `curl` (all as expected): 11 stalls seeded; queue OK / bad status / missing status / no body / unknown stall / malformed JSON; new passport; 21-character and blank usernames; stamp, second stamp, toggle off; unknown stall; missing username; operator-injection attempts; unknown `/api/` route. Restarting kept the data without re-seeding; deleting `data/` re-seeded.

---

## Phase 2: Page skeleton (index.html, style.css, category SVG placeholders)

### Prompt

> this is a school website so if data is wiped the data that readers input is wiped it should be fine and i dont understadn 1 and 3 checkoff questions

> if there are no problems proceed with phase 2

### Problem

1. I did not understand check-off questions 1 (why points are not stored) and 3 (why `stallId` must be a string). Wiped data on Render is accepted, since this is a class project.
2. The page needs a structure that later phases can fill in without rewriting: Bootstrap, Vue, GSAP and Leaflet from a CDN with exact versions, and the palette from the brief.
3. **Bug:** while creating the three stub JS files, my shell command did `cd public/js && printf ... > map.js`. `public/js` did not exist yet, so the `cd` failed. Only the first `printf` was chained with `&&`; the other two ran in the project root and left stray `app.js` and `animations.js` files there.

### Solving

1. Explained both in plain English: points are derived data, so storing them as well as the stamps could make them disagree; and `stallId` comes from user input, so if it were an object like `{ "$ne": "" }` NeDB would treat it as a query operator and match the wrong stall.
2. Built the skeleton:
   - `index.html` has the navbar (collapses below 768px), the hero with five empty decorative layers, three story cards, and empty map / directory / passport sections. The Vue mount point `#app` wraps the directory and the passport, because both use the same stalls and passport data. The map section stays outside it, because Leaflet manages its own DOM.
   - `style.css` defines the palette as CSS variables, adds amber and chili button styles, and gives `#food-map` a height (Leaflet draws nothing without one).
   - Four SVG placeholders in `public/images/`, one per category, each in the category colour.
   - Pinned versions: Bootstrap 5.3.9, Vue 3.5.47, GSAP 3.15.1, Leaflet 1.9.4. I checked that each CDN URL returns HTTP 200.
   - Three stub JS files so the browser does not log 404 errors for the script tags.
3. Noticed the `git status` output showed `app.js` and `animations.js` in the root, deleted those two stray files, created `public/js/` first, and re-ran the commands. Lesson: chain every step with `&&`, or create the folder before using it.

Checked with `curl`: every file the page references returns 200 with the right content type, all four seed image paths resolve, the SVGs are valid XML, and the HTML tags balance. **Not checked:** how the page actually looks in a browser, which only you can do.

---

## Local AI

<!-- To be filled in by me: notes on the local model work (opencode + Ollama). -->
