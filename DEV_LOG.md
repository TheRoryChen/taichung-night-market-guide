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

## Simplicity review (after Phase 2)

### Prompt

> Review the code we've written so far (server.js, public/index.html, public/css/style.css, public/js/app.js) for simplicity and explainability. I must explain every line to my professor at check-off, so simpler beats clever.
>
> Check for and plan fixes to:
>
> Anything not required by @BRIEF.md (extra features, libraries, helpers, config). Remove it.
> Vue: use the Options API (data, computed, methods, mounted), not the Composition API.
> Use fetch with async/await, not axios or long .then() chains.
> Functions longer than ~30 lines or doing more than one job: split them into clearly named steps.
> Unclear names, clever one-liners, nested ternaries, or chained array tricks: rewrite them plainly.
> Missing or "what"-only comments: each file starts with what it's responsible for, and comments explain WHY.
> Duplicated code that could be one simple function.
>
> Rules:
>
> Do NOT change what the site does: same features, same API, same look.
> If something must stay complex, keep it and tell me why.
> Show me the plan as a list: file → what you'll change → why it's simpler. Wait for my approval.

### Problem

The code worked, but some of it was harder to explain than it needed to be:
- The stamp route did four jobs in about 37 lines, and the "no passport means no stamps" ternary was repeated in two routes.
- Spread syntax (`...stall`, `[...oldIds, id]`), `.map`, a `.then().catch()` chain, and a ternary on `req.body` were all clever one-liners.
- The same username error message was written out twice.
- A few things were not required by the brief: a catch-all JSON 404 for unknown `/api/` URLs, a `<meta name="description">`, and some unused leftovers (`data-speed` attributes, a `story-reveal` class, four `--cat-*` colour variables).
- Several comments only said what the code does, and one was out of date ("SVG files are created in Phase 2").
- `public/js/app.js` is still only a stub, so there was no Vue or `fetch` code yet to review. The Options API and async/await `fetch` rules apply when Phase 3 is written.

### Solving

I wrote the plan as a list (file → change → why it is simpler), got it approved, then made these changes:
- **`server.js`:**
  - `buildStallDocument` (spread + `.map`) became `addDefaultFields`, which sets each field with a plain assignment, called from a `for` loop.
  - New `getStampedStallIds(username)` replaces the repeated ternary.
  - New `toggleStamp(stampedStallIds, stallId)` with a plain if/else, using `filter` and `concat`, so the stamp route is now short.
  - `USERNAME_ERROR` is defined once.
  - The queue route reads the body the same way as the stamp route (`req.body || {}`), with a comment explaining why.
  - The startup `.then().catch()` chain became `async function startServer()`.
  - Removed the catch-all `/api` 404. Unknown URLs now get Express's normal 404 page (HTML, not JSON).
  - Comments now explain why.
- **`index.html`:** removed `data-speed`, `story-reveal` and the meta description, and made the comments not depend on a phase number.
- **`style.css`:** removed the four `--cat-*` variables (Phase 4 adds colours where the markers need them) and added WHY comments for `inline-flex`, `pointer-events: none` and the focus outline.

Kept on purpose:
- **The four-argument error handler.** The brief requires clear JSON errors, and Express only treats a function as an error handler when it has exactly four parameters.
- **`.sort({ market: 1, name: 1 })`.** Without it the directory order would be unpredictable.
- **`cleanUsername()` and the `typeof stallId` check.** They are the input validation the brief asks for.
- **The seed array.** It is data, and the brief requires all 11 stalls.

Checked with `curl`: after deleting `data/`, 11 stalls were seeded, and all 16 API test cases returned the same status codes and bodies as Phase 1. The only difference is `/api/nope`. A restart kept the stamps and queue reports without re-seeding. All static files return 200, the HTML tags still balance, and a grep finds none of the removed items. **Not checked:** how the page looks in a browser.

---

## Phase 3: Vue stall directory, filters and queue reporter

### Prompt

> next

(This follows my simplicity-review request above, which set the rules for this phase: Vue Options API, `fetch` with async/await, short single-job functions, and comments that explain why.)

### Problem

The page needed a stall directory that loads the stalls from the API, filters them, shows loading and error states, refreshes every 30 seconds without resetting my filters, and lets visitors report how long the line is.

### Solving

- **`public/js/app.js`** is one Vue app using the Options API.
  - `data()` holds the stalls, the loading/error flags, the filter choices and the report message.
  - The `filteredStalls` computed property returns the stalls that pass every filter. It calls `matchesFilters()` (early `return false` checks) and `matchesSearch()` (checks the Chinese and the lower-cased English name).
  - `loadStalls()` uses `fetch` with async/await. It checks `response.ok` itself, because `fetch` only fails by itself when the network is down.
  - `mounted()` loads the stalls once and then calls `setInterval` every 30 seconds. A refresh replaces only the `stalls` array, so the filters live on.
  - `reportWait()` sends `POST /api/stalls/:id/queue` and swaps the updated stall into the array.
- **`public/index.html`**: the directory section now has the search box, market tabs, category pills, three checkboxes, the loading / error / "no match" states and a card grid (`row-cols-1 row-cols-md-2 row-cols-xl-3`). The wait options are a Bootstrap dropdown on each card, so there is no per-card state to keep. `#app` has `v-cloak` so raw `{{ }}` text is never shown.
- **`public/css/style.css`**: the wait pill colours (green, amber, chili), the active filter state in chili red, badges, and the fixed message that shows the result of a report.

Left out on purpose, because they depend on later phases (a button that does nothing would be worse than none):
- **"Locate on Map"** arrives in Phase 4.
- **"Stamp Passport"** arrives in Phase 5.
- **The stall `description`** is not shown on the cards, because the brief's card list does not include it.

**Tested in a real browser** (driving Chrome from a script, so this checks behaviour but not looks):
- 11 cards render and no raw `{{ }}` is left on the page.
- Market tabs give 6 Fengjia and 5 Yizhong; Snacks gives 6.
- Budget gives 9, Vegetarian 6 and Open Past Midnight 5. Search finds "TAKO" and "地瓜", and "zzzz" shows the "no match" message.
- The dropdown opens, reporting "15 min" turns the pill amber and shows "Updated just now" with a green message, and the dropdown closes.
- A report made through `curl` (another visitor) appeared by itself within one refresh, with the Fengjia filter still active.
- A simulated network failure shows the red error message.
- The console showed no errors, other than the one I caused with that simulated failure.

**Not checked:** how the page looks (spacing, colours, phone layout) and any real phone or touch behaviour. Those are for you to check.

---

## Change: English-only interface (Chinese toggle postponed)

### Prompt

> yes it should be fine but i want to change something instead of it being bilingual with chinese and english next or under it I want to have a toggle where it toggles between chinese and english if possible and if it makes things easy if not just keep it english for now i can implement the chinese toggle late after everything is done

### Problem

The brief asks for Traditional Chinese with English subtitles. I wanted one language at a time, switched with a toggle. A toggle is not cheap here: much of the text is static HTML outside the Vue app (navbar, hero, story cards, footer, the map section), and the map popups (Phase 4) and passport ranks (Phase 5) would each need two versions of their text. So I chose the fallback from my own prompt: English only for now, and add the toggle at the end.

### Solving

- Removed every Chinese label, heading and subtitle from `index.html` and `app.js`. The page language is now `lang="en"`, and the unused `.subtitle-en` CSS rule is gone.
- Stall cards show `englishName` as the heading. The Chinese `name` stays in the database and the API (unchanged), and search still matches it, as the brief requires, so typing 地瓜 still finds the sweet-potato balls.
- Because the filter labels now equal the values stored in the database, `marketTabs` and `categoryPills` became plain arrays of strings, which is simpler than lists of `{ value, label }` objects.
- `server.js` and the API were not touched.

How the toggle can be added later (not built):
- Mount the Vue app around the whole page, not only the directory and passport.
- Add a `language` value (`"en"` or `"zh"`) and one object of texts per language.
- Show `name` or `englishName` by language, and make the map popups and passport ranks read from the same texts.

The brief's Section 3 still says "Traditional Chinese with English subtitles"; I have not edited `BRIEF.md`, since it is my file to change.

Tested in Chrome by script: no Chinese text on the page, same filter counts as before (6 Fengjia, 5 Yizhong, 6 Snacks, 11 after reset), Chinese and English search both work, and the console showed no errors. **Not checked:** how the page looks, such as whether the longer button labels wrap well on a phone.

---

## Phase 4: Leaflet map, markers, popups, fly-to, window.FoodMap

### Prompt

> next

(Before this phase I also answered the layout question with: "a is probably cleaner". That means the map and the stall directory stay as two separate full-width sections, instead of the brief's "map and filters side by side" at 1200px and wider. This is a deliberate change from the brief.)

### Problem

The page needed an interactive map of all the stalls, with these parts working together with the Vue directory but without the two libraries knowing about each other:
- Colour-coded markers.
- A popup per stall.
- The three quick-jump buttons.
- "Locate on Map" on every card.
- Popups that stay current when someone reports a wait time.

**Bug found while testing:** "Locate on Map" flew to the right place but the popup did not open the first time. I wrote `flyTo(...)` first and `map.once("moveend", openPopup)` on the next line. In a browser with reduced motion switched on, the flight is skipped and the map jumps instantly, so `moveend` had already happened before my listener existed.

### Solving

- **`public/js/map.js`** (the only file that talks to Leaflet):
  - `createMap()` builds the map with OpenStreetMap tiles and the required attribution.
  - `addMarker()` makes one coloured `divIcon` per stall. The CSS class comes from the category, e.g. `marker-late-night`.
  - `buildPopupHtml()` builds the popup (image, name, must-order, price, hours, wait pill).
  - `connectJumpButtons()` wires the three quick-jump buttons.
  - The only way in is `window.FoodMap = { init, updateStall, focusStall }`. `map.js` never calls Vue. The connection is commented in both files.
- **`public/js/app.js`**:
  - `syncMap()` runs after every successful load: the first time it calls `FoodMap.init`, afterwards `FoodMap.updateStall` for each stall, so other visitors' reports reach the map.
  - `reportWait()` also calls `FoodMap.updateStall`.
  - `locateOnMap()` scrolls to `#map`, then calls `FoodMap.focusStall`.
- **Wait pill without duplicated code:** the colour now comes from a `data-wait` attribute plus three CSS rules, so the cards and the map popups share it. This replaced the `waitPillClass()` method in `app.js`, which map.js would otherwise have needed a copy of.
- **Reduced motion:** `flyTo()` in `map.js` turns the animation off when the visitor prefers less motion.
- **Safe before the map exists:** `updateStall` and `focusStall` do nothing until `init` has run, so a map that failed to start (for example Leaflet could not load) cannot break sending a wait-time report.
- **Popup flicker:** `updateStall` only replaces the popup text when it really changed.
- **Bug fix:** the `moveend` listener is now registered before the map moves. The comment in `focusStall` says why.
- **Not in the brief, added on purpose:** a small colour key under the map, because colour-coded markers mean nothing without one.

Tested in Chrome by script:
- The map has 11 markers in the four category colours, tiles load, and the OpenStreetMap attribution shows.
- A popup shows the correct details with a working image and a coloured pill.
- The three jump buttons land on the right centre and zoom.
- Locate on Map opens the popup in three cases: reduced motion on, an animated flight (no popup mid-flight, popup at the end), and a stall the map is already centred on.
- Reporting a wait from a card updates the map popup straight away.
- Another visitor's report (sent with `curl`) reached an open popup on the next refresh, and an unchanged popup was not rebuilt.
- The console showed no errors.

**Not checked:** how the map section looks (spacing, marker size on a phone, popup size), pinch-zoom and touch on a real phone, and the animated flight in the real world, because my test browser has reduced motion on and I faked the setting for that one test.

---

## Phase 5: Foodie passport

### Prompt

> Next

### Problem

Visitors needed a passport: a nickname (remembered between visits), stamps for the stalls they have tried, points, a progress bar and a rank. The "Stamp Passport" button, which I left out of Phase 3, also had to work. Two things I noticed while planning:
- `app.js` was about to contain the "send a request, check `response.ok`, read the JSON" steps a fourth time.
- The red/green message at the bottom of the screen was named after wait reports (`reportMessage`), but now also reports stamps and passport errors.

### Solving

- **`public/js/app.js`**:
  - **State and methods:** `nicknameInput` is the text box, and `activeUsername`, `stampedStallIds` and `points` are the open passport. `openPassport()` reads the form, `loadPassport()` asks the server, `applyPassport()` puts the server's answer into the page (one place, used by both loading and stamping), and `stampStall()` posts to the toggle endpoint.
  - **Points:** shown exactly as the server calculated them (stamps × 25). The page never calculates points itself.
  - **Remembering the nickname:** saved with `localStorage.setItem` only after the server accepted it, and read back in `mounted()`, so a returning visitor's passport opens by itself.
  - **Rank:** the computed property `rankName` splits the number of stalls into thirds, so it still works if stalls are added or removed. With 11 stalls it gives 0–3 Rookie, 4–7 Foodie, 8–11 Legend, the same as the brief.
  - **Progress bar:** `progressPercent` is a computed property too.
  - **Less duplication:** two small functions, `callApi()` and `postJson()`, replace the repeated fetch code. The `response.ok` check now lives in one place instead of four. `loadStalls()` and `reportWait()` were changed to use them.
  - **Renamed:** `reportMessage`, `reportFailed`, `showReportMessage` and `clearReportMessage` became `noticeMessage`, `noticeIsError`, `showNotice` and `clearNotice`, and the CSS class `.report-message` became `.notice`. The message box moved to the end of the Vue app so it belongs to both sections.
- **`public/index.html`**:
  - **Nickname form:** uses `@submit.prevent`, so the button and the Enter key both work. The input has `maxlength="20"` to match the server's limit.
  - **Passport view:** a rank badge, points, a Bootstrap progress bar and a grid of 11 stamp tiles.
  - **Stamp button:** each card gets one that toggles to "Stamped ✓ (tap to undo)".
- **`public/css/style.css`**: styles for the rank badge, the amber progress bar and the stamp tiles (dashed = not stamped, solid amber = stamped). The unused `.phase-note` rule was deleted.
- **Known limitation, shown on the page:** there is no password, so anyone can open any nickname's passport. This is the brief's accepted limitation. The passport section says so in one line.
- **Stamping without a passport:** the button shows a red message and scrolls to the passport section.

Tested in Chrome by script:
- A first-time visitor sees the prompt and no stamp grid, and gets a message if they stamp without a passport or submit an empty nickname.
- Opening "rory" gives 0 points and 11 empty tiles.
- Stamping 1 to 11 stalls shows the rank at each step: Rookie up to 3, Foodie from 4 to 7, Legend from 8. Points go up by 25 each time, and the server holds the same totals.
- Un-stamping works. The card buttons, the stamp tiles, the progress bar and the points all agree.
- After a reload the nickname was remembered and the passport reopened with its 10 stamps.
- A nickname with Chinese characters, a space and "&" works, and each nickname has its own passport.
- The stamp grid always shows all stalls, even when the directory is filtered.
- Re-checked the earlier features after the refactor: the filter counts, search, wait reports, the map popup, Locate on Map and the failure messages are all unchanged.
- The only console errors were the ones I caused by switching `fetch` off to test the failure messages.

**Not checked:** how the passport section looks (the tilted stamp, the tile sizes, the layout on a phone) and real touch use. Those are for you to look at.

---

## Phase 6: GSAP + ScrollTrigger animations

### Prompt

> Next

### Problem

The brief asks for scrubbed parallax on the hero layers and staggered scroll reveals for the story cards and the passport badges, with these rules:
- No hand-written scroll listeners.
- GSAP must never animate the Vue-rendered stall cards, because filtering could leave a card stuck at `opacity: 0`.
- `prefers-reduced-motion` must skip the animations.

Two difficulties:
1. The passport had no static "badges". The rank badge and the stamp tiles are drawn by Vue, so the rule forbids animating them.
2. ScrollTrigger measures where things are when the page loads, but the directory grows when the stalls arrive and changes size with every filter, which moves the passport section further down.

### Solving

- **`public/js/animations.js`** (about 80 lines, loaded last, after Vue has built the page):
  - `gsap.registerPlugin(ScrollTrigger)` at the top.
  - `addHeroParallax()` gives each of the five hero layers its own distance from the `HERO_LAYERS` list. Each uses `scrub: true`, so the layer follows the scrollbar and runs backwards when scrolling up. ScrollTrigger watches the scrolling, so no scroll listener is written.
  - `revealOnScroll(selector)` hides the elements with `gsap.set`, then uses `ScrollTrigger.batch` to fade in the ones that come into view together, one after another (`stagger: 0.15`). It is used for `.story-card` and `.rank-step`.
  - `remeasureWhenDirectoryChangesSize()` uses a `ResizeObserver` on `#directory` to call `ScrollTrigger.refresh()` whenever the directory changes size.
  - If `prefers-reduced-motion` is on, none of this runs. Nothing was hidden, so the page is simply visible and still.
- **My choice, not in the brief: a "rank ladder".** I added three static boxes to the passport section (Night-Market Rookie, Taichung Foodie, Midnight Legend, with plain descriptions such as "More than a third of the stalls") so there are real passport badges that GSAP is allowed to reveal. They also explain the ranks to visitors. It is easy to delete if it is not wanted: three `col` blocks in `index.html`, one `.rank-step` CSS rule, and one `revealOnScroll(".rank-step")` line.
- The stall cards and the stamp tiles are left alone by GSAP, as the brief says.
- **Removed earlier:** the `data-speed` attributes I deleted in the simplicity review. The speeds now live only in `HERO_LAYERS`.

Tested in Chrome by script. My test browser has reduced motion switched on, so I tested both paths:
- **Reduced motion (the browser's real setting):** zero ScrollTrigger triggers, nothing hidden, and the five hero layers have no transform.
- **Animations on** (made by faking "no preference" and re-running `animations.js`): 11 triggers (5 parallax, 6 reveal).
  - **Parallax:** the layers moved by exactly their share of distance. At 0.417 of the hero's scroll range they had moved 0.417 of each distance, and they returned to 0 on the way back up.
  - **Story cards:** they start hidden and fade in staggered (opacity 0.4 / 0 / 0, then 0.72 / 0.4 / 0, then up to 1 / 1 / 1).
  - **Rank boxes:** they stay hidden until the passport is reached, then fade in.
  - **Vue redraws:** opening a passport, stamping and filtering do not undo any reveal. No stall card or stamp tile ever got an inline opacity or transform from GSAP.
  - **Re-measuring:** when the directory changed height by 2,173px, the passport trigger moved by 2,172px (rounding).
- The console showed no errors.

**Not checked:** how the animations look and feel (speed, distances), and anything at phone width or on a real phone. My brief says to resize to phone width, which is for you to do.

---

## Phase 7: Polish, README and final references check

### Prompt

> Next

### Problem

The last phase: check the whole site at phone width, fix rough edges, write the README, and make sure `REFERENCES.md` is complete. Rough edges I knew about:
1. On a phone, tapping a link in the collapsed menu left the menu open on top of the section it had just scrolled to.
2. The browser asks for `/favicon.ico`, which does not exist, so every page load produced a 404.
3. Two comments still said "Phase 6 will…", which is no longer true.

I also could not resize the real browser window (it reported success but the page still saw a 1200px-wide viewport), so I needed another way to test small screens.

### Solving

- **Phone menu:** `closeMenuWhenLinkIsTapped()` at the bottom of `app.js` closes the Bootstrap menu when one of its links is clicked. On wide screens the menu is never open, so it does nothing there. It lives in `app.js` because the navbar is plain HTML outside Vue, so it has its own comment saying so.
- **Favicon:** a lantern emoji inside a tiny inline SVG in a `<link rel="icon">`. There is no file and the 404 is gone.
- **Stale comments:** reworded.
- **README.md:** what the site is, the features, the tech stack, how to run it locally, the project layout, the API, the known limitations, and a short Render note. The live URL is a placeholder to fill in after deploying.
- **REFERENCES.md final check:** every library (name, version, link), the images, the map tile provider and licence, the stall data sources, the geocoder, the fonts and emoji, plus a statement that nothing was copied and an "AI assistance" note. The "Local AI" bullet only points to my own notes section, because I do not know what is in it.
- **Testing small screens:** since the window would not shrink, I loaded the page inside an iframe at 390, 768, 1100 and 1280px wide. An iframe has its own viewport, so Bootstrap's breakpoints respond to it exactly as on a real device.

Tested in Chrome by script and screenshots:
- **Phone width (390px):** there is no sideways overflow, one column of cards, the navbar is a menu button, and every button and input is at least 40px tall.
- **Breakpoints:** 768px and 1100px give two columns, and 1200px and up gives three, as the brief asks. The map is 420px tall (560px at 1200px and up).
- **Screenshots at 390px:** the hero, the map with jump buttons and colour key, a stall card with its three buttons, the passport with the rank ladder, stats, progress bar and stamp tiles, and the open menu all looked correct.
- **Menu:** a real tap on "Food Map" scrolled to the map and closed the menu.
- **Network and console:** all requests were 200 or 304, with no `/favicon.ico` request and no console errors.

**Not checked:** a real phone (touch, pinch-zoom, the on-screen keyboard), other browsers (only Chrome), screen readers, and the deployed Render site.

---

## Addition: sideways-scrolling carousel (course requirement)

### Prompt

> and i need to add a carousel type thing where you scroll left and right I remember my teacher said that was a requirement its part of css so can you add that somewhere with something you see fits

### Problem

My teacher's requirements include a carousel you scroll left and right, done in CSS. The brief did not mention one, so it needed a place on the page and some content that makes sense. It also had to be simple enough for me to explain, and it must not use a library (Bootstrap's own carousel is a JavaScript component with a different job, and the brief wants CSS).

### Solving

I chose a **"Late-Night Picks"** row between the map and the directory: every stall that is open past midnight, as cards you scroll sideways. It fits the night-market theme and reuses the stall data that is already loaded.

- **The carousel is pure CSS (`.carousel-row` in `style.css`):**
  - `display: flex` puts the cards in one row.
  - `overflow-x: auto` makes the row scroll sideways when the cards do not fit, by swiping on a phone or with a scrollbar or trackpad on a computer.
  - `scroll-snap-type: x mandatory` plus `scroll-snap-align: start` on each card makes it settle exactly on a card.
  - Each card is `flex: 0 0 78%` of the row on phones, `45%` from 768px up and `31%` from 1200px up, so on a phone the next card peeks out as a hint.
  - `scroll-behavior: smooth` is turned off for people who prefer less motion. `scroll-padding-inline` keeps the row's small inner padding when a card snaps.
- **`public/js/app.js`:** a computed property `lateNightStalls` (`stalls` that have `openLate`) and a small method `scrollLateNightRow(direction)` for the left and right arrow buttons. It only says how far to scroll (`scrollBy`); the CSS does the snapping and the smooth movement.
- **`public/index.html`:** the new section sits inside the Vue app, because it uses the same stall data. The row has `tabindex="0"`, so keyboard users can scroll it with the arrow keys. The cards have the wait pill and a "Locate on Map" button.
- **GSAP:** it is not used on this section. The cards are drawn by Vue from the data, which `animations.js` is told never to touch.
- **README.md:** one line added to the features.

Tested in Chrome by script and screenshot:
- Five stalls are in the row, and the computed styles are what the CSS says (`display: flex`, `overflow-x: auto`, `scroll-snap-type: x mandatory`).
- The row scrolls (`scrollWidth` is bigger than `clientWidth`) while the page itself does not (no sideways overflow).
- The right arrow moves to the next card, and a card sits at the left edge after each press. The left arrow comes back to the start, and a scroll that stops between two cards settles on the nearest one.
- A wait report made in the directory changes the pill in the carousel (they share the data), and filtering the directory does not change the carousel.
- "Locate on Map" from a carousel card opens that stall's popup.
- At 390px wide, 67px of the next card shows as a hint, and the arrow buttons are 43×44px.
- The console showed no errors.

**Not checked:** swiping with a real finger on a real phone, and how the row feels with a mouse wheel on other browsers. My test browser has reduced motion switched on, so I did not see the smooth scrolling animation, only the final positions.

---

## Addition: "Open in Google Maps" links

### Prompt

> is it possible to have actual locations like a open in google maps option is that complex if not add it

(I was warned that `BRIEF.md` lists Google Maps as forbidden, and I chose "Google Maps link (Recommended)". The warning was about the options: a plain link, an OpenStreetMap link, or both.)

### Problem

I wanted visitors to be able to open a stall's real location in Google Maps, for example for directions on a phone. But my brief says not to use Google Maps, and the coordinates in my data are only approximate (stalls 1 to 8 come from the brief, and 9 to 11 from street-level geocoding), so a pin at those coordinates could point at the wrong place.

### Solving

- **A link, not an integration.** The brief's rule is about using Google Maps, so I used only a plain hyperlink that opens Google Maps in a new tab (`target="_blank"` with `rel="noopener"`). No Google script, API, key or embedded map is loaded; the map on the page is still Leaflet with OpenStreetMap tiles. The README and `REFERENCES.md` say so. **I should still confirm with my teacher that a plain link is allowed.** It is a single link in three places, so it is easy to remove if they say no.
- **Searching by name instead of coordinates.** The link is a Google Maps search for the Chinese name plus 台中 (`https://www.google.com/maps/search/?api=1&query=...`, with the words run through `encodeURIComponent`). A name search finds the real shop, while the coordinates are approximate.
- **Where it appears:** the stall cards in the directory and the Late-Night Picks carousel (a link under the hours, in `index.html`), and the map popups (in `buildPopupHtml` in `map.js`).
- **One small duplicated function.** `googleMapsUrl(stall)` exists in both `app.js` (a Vue method) and `map.js`. I kept two copies on purpose: the brief says `map.js` shares only `window.FoodMap` with `app.js`, and adding a fourth item to it, or a new shared file, would be a bigger change than a 3-line function. Each copy has a comment pointing to the other.
- **CSS:** `.maps-link` has enough padding to be a 44px tap target. In popups it gets its own line and overrides Leaflet's default blue link colour.

Tested in Chrome by script and screenshot:
- All 11 directory cards, all 5 carousel cards and the map popup have a link with the right host (`www.google.com`), path, `api=1`, the stall's own name plus 台中 as the search, `target="_blank"` and `rel="noopener"`. The popup link matches the card link for the same stall.
- The page loads resources from only the jsDelivr CDN, `localhost` and the OpenStreetMap tile server, with no Google scripts or frames, and a search of the code finds no Google API references.
- Tap area is 45px, the link is on its own line in the popup, and the console showed no errors.

**Not checked:** I did not click the links, so I have not seen what Google shows for each stall. Stalls 1 to 8 are sample data from my brief, and some of those names may not exist in Google Maps, in which case Google shows search results instead of one shop.

---

## Other prompts (added so the log has every prompt)

Some of my questions did not start a phase or a bug fix, so they had no entry. They are recorded here, word for word.

### Prompt 1

> wouldnt it be more beneficial to have them start a passport with an email and password or is the nick name suffiecient for a neddb data base showcasing that i understand it and is the data base in place what is something that i havent done yet that i still need to do to complete my homework

**Problem:** I was not sure whether a nickname-only passport was enough to show I understand NeDB, whether the database was really in place, and what was left to do.

**Solving:** The answer was to keep the nickname. The brief says there is no login, passwords would need hashing and sessions (a second project), email is personal data, and Render wipes `data/` anyway. The NeDB skills already shown are two datastores with `autoload`, `_id`, `countAsync`, `findAsync` with `sort`, `findOneAsync`, `updateAsync` with `$set`, `returnUpdatedDocs` and `upsert`. The database is in place: `stalls.db` and `passports.db` in `data/`, seeded on first start, tested with `curl`. I also got a to-do list: push to GitHub, deploy to Render, fill in "Local AI", check `REFERENCES.md`, and verify the stall data.

### Prompt 2

> how do i test it in my browser

**Problem:** I did not know how to run and test the site locally.

**Solving:** Run `node server.js` in the project folder, open http://localhost:3000, open the browser console (`Cmd+Option+J`) to see errors, and go through the filters, the wait-time reporter, the stamps and the phone layout.

### Prompt 3

> the brief is something gemini and i wrote together it is not direct instuctions

**Problem:** The assistant had treated `BRIEF.md`, including its "Forbidden" list, as if it were my teacher's rules, and had warned that the Google Maps link might break one.

**Solving:** I explained that `BRIEF.md` is my own plan, written with Gemini, not the teacher's instructions. The assistant saved a note about that for later sessions and asked for the real assignment text.

### Prompt 4

> these are the instuctions from my teacher

(followed by the teacher's assignment text, which I pasted in.)

**Problem:** I needed to know whether the finished project meets the real requirements, not only my own brief.

**Solving:** The assistant compared the project with the teacher's list (Express, NeDB, Bootstrap, Vue.js, GSAP + ScrollTrigger, the Leaflet bonus, the AI log, the references and the Render deployment). The result is in the assistant's reply to that message. The points I still have to do myself are: confirm my proposal was approved, check the map coordinates, fill in "Local AI", and deploy.

---

## Fix: exact map coordinates (teacher's requirement)

### Prompt

> can you not fix the coordinates yourself with claude in chrome?

### Problem

My teacher's instructions say to look up the *exact* latitude and longitude for the Leaflet map. Mine were not exact:
- Stalls 1 to 8 came from the brief I wrote with Gemini, and were guesses.
- Stalls 9 to 11 were street-level results from Nominatim, because it could not find the house numbers.

The map pins could sit on the wrong spot, and I had no check that the shops exist.

### Solving

Claude searched for each stall in Google Maps, using Claude in Chrome (the browser extension), and read the exact pin position from each shop's place page. It was a read-only lookup done in the browser: only the shop names were typed, and no Google code, API or key was added to the site.

- **Updated:** the coordinates of ten stalls in the seed list in `server.js` (6 decimals). The three quick-jump centres in `map.js` now sit in the middle of each group of stalls, so each button frames the real positions.
- **Not changed:** stall 4's position (it was not found) and every stall's other data. No stalls were deleted or replaced.
- **What the lookup showed about the data.**
  - Stalls 1, 2, 6, 7, 8, 9, 10 and 11 are real. For stalls 10 and 11 (from the blog posts), the Google address matches the blog's address exactly. Stall 8's name is generic, so I used the most-reviewed match.
  - **Stall 3** (老虎堂, Yizhong St) and **stall 5** (鉄板伍味 一中店) are shown as **permanently closed**.
  - **Stall 4** (一中深夜炭烤豆干與甜不辣) has **no matching shop**, so it is a placeholder from the brief.
- **Where this is recorded:** comments next to those stalls in `server.js`, a table in `REFERENCES.md` ("Map coordinates") listing what Google Maps showed for every stall, and the README's limitations.
- **Still my decision:** whether to keep, replace or remove stalls 3, 4 and 5. If I replace them, I need the new shop's name, address and hours, and a new pin from its Google Maps page.

Tested in Chrome by script:
- The API returns exactly the new coordinates for all 11 stalls.
- For each quick-jump button, every stall of that market is inside the map view: Yizhong 5 of 5, Fengjia 6 of 6, and all 11 at "All Taichung". I checked this both in a desktop-width window and at 390px wide.
- The console showed no errors.

**Not checked:** the hours and prices of any stall (still sample data), and that "Feng Chia sweet potato ball" is the stall I meant for stall 8. I also did not look at how the new pins look on the map.

Side effect to know about: Chrome was signed in to my Google account, so those searches may appear in my Google Maps history ("Recently viewed" showed some). They can be deleted in my Google account's Maps activity.

---

## Change: real hours and prices, a real stall 5, and real food photos

### Prompt

> replace the dummy time and prices with real ones if possible and change out stall five with a real stall and if possible find real images that actaully look appetizing and put it in the svg place holders

### Problem

Three things in my data were still made up:
- The opening hours and prices came from the brief I wrote with Gemini, not from the real shops.
- Stall 5 (鉄板伍味 一中店) turned out to be permanently closed on Google Maps.
- Every card used one of four simple SVG drawings as its picture. I wanted real photos of food that looks appetizing, but photos of these particular shops belong to bloggers and Google users, so they cannot just be copied.

### Solving

- **Hours:** read from each shop's Google Maps place page (Claude in Chrome), for eight of the real shops and for the new stall. They are the real weekly hours, so some are longer, for example "Tue–Fri 15:00–23:00, Sat 12:30–23:00, closed Sun & Mon". The "Open Past Midnight" flag was recalculated from them, and the page still shows the hours as one line of text.
- **Prices:** the price of each stall's must-order dish, from the newest source I could find: a Fengjia food guide dated 2026-11-17 (stalls 6 to 9 and 11), blogs from 2024 (stalls 1 and 2), a 2022 blog (the new stall 5, the oldest and weakest source), and articles for the steak. Every source is listed in `REFERENCES.md`. Where sources disagreed (for example 一中豐仁冰 at NT$40 versus NT$45) I used the newer one and wrote the difference in a comment.
- **New stall 5:** 艾得咖啡 一中總店 (ADD coffee), a Yizhong Street drinks shop open for over ten years, found by web search and confirmed on Google Maps (open, Taiping Rd, exact pin and hours). I chose a drinks shop because the only other Yizhong drink stall is closed, and because milk-tea photos are easy to find under a free licence.
- **Real names:** where my first version used a generic name, I switched to the shop's real name and checked it on Google Maps (for example 逢甲地瓜球 became 溫家地瓜球; there is a second 溫家 branch in Longjing District, so I made sure the pin and link are for the Fengjia one).
- **Photos:** I searched Wikimedia Commons for photos of each dish, downloaded candidates into a scratch folder, checked that they were real JPEGs, and looked at every one before choosing. The eleven chosen photos are CC0, CC BY or CC BY-SA. Each was resized to at most 900 pixels wide and recompressed (1.7 MB in total).
  - The SVG placeholders are gone. Each stall now has its own `image` path in the seed list (so `CATEGORY_IMAGES` and the per-category rule were removed from `server.js`).
  - CSS crops every photo to a 4:3 box (`object-fit: cover`), on the cards and in the map popups, so tall photos cannot stretch a card or a popup.
  - The licences require crediting the photographers, so there is a "Photo credits" list in the footer (a plain `<details>` element, closed by default) and a table in `REFERENCES.md`.
- **Still made up:** stall 3 (the Yizhong Tiger Sugar branch is closed) and stall 4 (no such shop), so their hours and prices are still samples, and their photos are just examples of the dish. I did not delete or replace them, because that is my decision.

Tested in Chrome by script and screenshots:
- The API returns the 11 stalls with the new data, and all 11 image files return 200 as JPEGs.
- 16 of 16 card and carousel photos load, the map popup photo loads and is 4:3, and the footer has 11 credits, each with a licence link.
- The filters still work on the new data: Drinks gives 2 stalls, Budget gives 10 and Open Past Midnight gives 5. The carousel still has 5 cards.
- The cards stay aligned even when the longer hours wrap, and the console showed no errors.
- Screenshots of all ten cards I looked at show photos that match their dishes and look appetizing.

**Not checked:**
- The hours and prices against the shops themselves (I only compared written sources; shops change prices and hours).
- That the photo credits are formatted the way each licence wants (I followed the usual pattern of title, photographer and licence, each linked).
- The phone layout of the longer hours text and of the credits list.

---

## Change: replace the last made-up stalls (3 and 4) with real ones

### Prompt

> replace the sample data with actual stalls it doesnt have to be the exact same shop but at least the information is real

### Problem

After the previous change, two stalls were still made up:
- **Stall 3**, the Yizhong Street branch of 老虎堂 (Tiger Sugar), is permanently closed on Google Maps.
- **Stall 4**, 一中深夜炭烤豆干與甜不辣, is a name from my first brief that no shop actually has.

Both still had sample hours and prices. The replacement for stall 4 also had to be open past midnight, otherwise the "Late-Night" category and the "Open Past Midnight" filter would have nothing real to show on Yizhong Street.

### Solving

I searched Google Maps (Claude in Chrome) for real, open shops near Yizhong Street and read their hours and exact pins, then looked up prices with web searches.

- **Stall 3 is now 一中鳳梅冰** (No. 83-1 Yizhong St): a retro drink stall, open every day 09:00 to 22:30. Price NT$40 for a large pearl or grass-jelly milk tea, from the newest article I found. Older articles said NT$25 (a long-running special), so the price may differ from what the shop charges now. It keeps the existing bubble tea photo.
- **Stall 4 is now 鍋湯滙24H (台中一中)** (No. 30 Yucai N Rd): a single-person hot pot restaurant that is **open 24 hours**, so it really is a late-night stall. Price NT$170 for the original pork hot pot (recent Uber Eats menu; 2024 reviews said NT$140 to 160), including the free self-serve bar of noodles, rice, drinks, ice cream and popcorn. It is about 450 m north of the middle of Yizhong Street, which I wrote in the code comment and the description ("just north of Yizhong Street").
- **Candidates I rejected:** 柒壹肆 (a noodle stall that closes at 23:00) and 一中老攤鹹酥雞 (closes at midnight, about 1.3 km away). Neither is open *past* midnight.
- **Photo:** a new CC0 photo of a single-person Taiwanese hot pot set (`hot-pot.jpg`, no credit legally required, but it is listed anyway). The old grilled-skewers photo is deleted. `REFERENCES.md` and the footer credits now list 11 photos again.
- **Map:** the Yizhong quick-jump button now zooms out one step (zoom 16) and re-centres, so all five Yizhong stalls fit, including the new hot pot restaurant.
- **Docs:** the sources table in `REFERENCES.md` has real rows for stalls 3 and 4 and a note about the three stalls that were replaced. The README's "sample data" line now says all eleven stalls are real shops. The page keeps its "Sample data" note because prices and hours change.

Tested in Chrome by script and screenshot:
- The API returns 11 stalls, and all 16 card and carousel photos load.
- Filters still work: Drinks gives 2 stalls (the two real drink shops), Late-Night gives 2, Budget gives 9, Open Past Midnight gives 5, Vegetarian gives 6.
- The Yizhong and Fengjia buttons frame every stall of their market (5 of 5 and 6 of 6), both at desktop width and at 390px wide.
- The two new "Open in Google Maps" links open straight to the right shop.
- The new cards look right in screenshots, and the console showed no errors.

**Not checked:** the hours and prices against the shops themselves (only against Google Maps and written sources), and whether the NT$40 and NT$170 prices are what the shops charge today.

---

## Bug and change: images not loading, then photos that are accurate for Taiwan

### Prompt 1 (a bug report, with a screenshot)

> the images are not loading

### Problem

The carousel cards showed broken pictures and the old names and hours ("Crispy Takoyaki", 15:30–00:30), not the data I had just changed.

### Solving

The cause was not the images. The server I had started the night before (`node server.js`, started 2026-12-15 23:35) was still running the old code. The server only puts the starting stalls into the database when the database is empty, so it kept serving the old stalls, and those pointed at the SVG placeholder files that I had already deleted. The fix was to stop the server, delete the `data/` folder, and start it again. This will happen again whenever the stall list changes during local testing. It does not matter on Render, where `data/` is wiped on every deploy.

### Prompt 2

> are the pictures of the food from the actual places?

### Solving

No. The photos are real, freely licensed photos of the same kinds of dish, but none was taken at these shops. For example the fried chicken photo is the Hot-Star chain, and the milk tea photo is Chun Shui Tang. The footer says "They show the dish, not the shop itself", but the cards did not make that clear.

### Prompt 3

> can you look and try to find real pictures of the food from said store if not just put a generic photo of the food that is accurate in taiwan becuase taiwanese steak does not look like that

### Problem

I wanted photos from the actual shops, or, failing that, generic photos that look like the real Taiwanese dish. The steak photo was a backyard charcoal barbecue, which is not what a Taiwanese steakhouse serves. The sausage photo showed plain grilled sausages, not the 大腸包小腸 sandwich.

### Solving

- **Photos of the actual shops:** I searched Wikimedia Commons for each of the eleven shops and for the two markets, by Chinese and English names. There is nothing of their food. The only hits were a night-time photo of the 一中豐仁冰 storefront (CC BY-SA, real but not food, so I did not use it) and a storefront of a different 日船 branch in Taipei. Photos on Google Maps, blogs and social media belong to their owners, so I cannot copy them.
- **Steak (小時厚牛排):** replaced with "Taiwanese-Style Steak" (CC BY 2.0), two sizzling iron plates of steak on noodles with an egg and broccoli, with bread rolls and soup on the tray. That is the style of a Taiwanese steakhouse set. I also found a CC0 photo of a night-market steak in Taichung and a close-up from Taipei, and kept them as backups.
- **Sausage (官芝霖大腸包小腸):** replaced with "Dachang Bao Xiaochang (大腸包小腸 Small Sausage in Big Sausage)" (CC BY 2.0), a close-up of the grilled pork sausage inside a sticky-rice sausage, in its wrapper. I rejected a photo of the Guan stall in Shilin (Taipei), because it is a queue and not food and not this stall.
- **The other photos** are of Taiwanese dishes already (Hot-Star fried chicken cutlet, Chun Shui Tang milk tea, stinky tofu from Daxi, Taiwanese egg crepe, Taiwanese hot pot). The takoyaki photo is a generic takoyaki dish; takoyaki is the same snack in Taiwan and Japan, and I found no Taiwan-specific one that looked better.
- **Credits:** the two footer credits and two `REFERENCES.md` table rows were updated, and the Images section now says plainly what I searched and that none of the photos was taken at these shops.

Tested in Chrome by screenshot: all 16 card and carousel photos load, and the steak and sausage cards show the new photos correctly.

**Not checked:** whether the photos would also fit on a phone (the steak photo is tall and is cropped to 4:3 from the middle).

**A mistake I made while testing, worth knowing:** my test server and your server both use the same `data/` folder. Several times I deleted and re-seeded that folder while your server was running. Your running server keeps its own copy in memory, but the file on disk may no longer match it, so after the next restart you could see duplicate or missing stalls. Restart with a clean folder: stop the server, run `rm -rf data`, then start it again.

---

## Check: proposal PDF against the website

### Prompt

> /Users/rorymac/repos/taichung-night-market-guide-proposal.pdf
>
> can you read this proposal pdf and see if there is anything that doesnt match and fix it it should be the proposal that i have to give in before the website is even built

(After the assistant asked what to change, I interrupted it by accident and wrote "carry on i pressed escape by accident". I chose "Change the proposal text" instead of changing the website.)

### Problem

The proposal I wrote for my teacher describes a plan, and the finished website had drifted from it in some places. The differences I found when reading all five pages:
- **Desktop layout:** the proposal puts the map and the filter panel side by side; the site has them as separate sections.
- **Home page:** the proposal promises floating Taiwanese street-food visuals and intro text that moves at different speeds; the hero has lanterns and shapes, and its text does not move.
- **Queue reporter:** the proposal says one-tap quick-report buttons; the site uses a button that opens a list (two taps).
- **Map anchors:** the proposal gives the coordinates (24.1471, 120.6858) and (24.1759, 120.6455); the quick-jump buttons are centred slightly differently, on the real stall groups.
- **Sources:** the proposal says the coordinates come from OpenStreetMap; the exact pins came from Google Maps place pages, the photos from Wikimedia Commons and the prices from blogs.
- Features that are in the site but not in the proposal: the "Late-Night Picks" carousel, the "Open in Google Maps" link, and the category filter.

The proposal does not contradict itself.

### Solving

I did not edit my original PDF. I wrote a revised copy next to it (`taichung-night-market-guide-proposal-revised.html` and `.pdf`, outside the repository), which is dated **2026-12-16** and says at the top that it is a revision. It updates Sections 3, 4, 5 and 7 to describe the website as built; Sections 1, 2 and 6 are word for word the same.

I deliberately did **not** change these promises, because only I can make them true:
- the Figma wireframes (§3), which I have not made
- trying a local AI model such as Ollama and documenting it (§6), which my "Local AI" section does not yet show
- using a public GitHub repository (§6)
- the sentence that AI tools are used only after the professor approves the proposal (§6)

That last sentence is only honest if I really got approval before the code was generated. If I did not, I should tell my teacher instead of leaving it as it is.

Checked by reading the revised PDF back: all seven pages render, the Chinese text is correct, and every changed statement matches the code (the hero parallax, the reveals, the two-tap reporter, the carousel, the coordinates, the 44px filter buttons and the references).

---

## Bug: "Server running" was printed even when the server had not started

### Prompt

> and can i stop and start the server with no issues

### Problem

I wanted to know whether stopping and starting the server is safe. The assistant tested it on a temporary copy of the project (so my own running server and `data/` were not touched) and found:
- **Stop and start is safe.** After a restart the stalls are not seeded again (the log says "already has 11 stalls, skipping seed"), no duplicates appear, and wait reports and stamps are kept (they live in `data/`). Deleting `data/` gives fresh stalls and resets reports and passports.
- **One real bug.** When I started a second copy while the first was still running, the second copy printed "Server running on http://localhost:3000" and then quietly exited. The old copy, possibly with old code, kept answering. This is very likely what happened with my earlier "images not loading" problem: an old server from the night before was still running.

### Solving

Express 5 passes an error to the callback of `app.listen` when the server cannot start (for example the port is already in use). My callback ignored it. In `server.js`, `startServer()` now checks the error, prints the real reason plus a hint ("an older copy of the server is probably still running, stop it first"), and exits with code 1; the "Server running" message only appears when the server really started.

Tested on the temporary copy: the first copy runs; a second copy prints `listen EADDRINUSE: address already in use` and exits with code 1 while the first copy keeps answering (HTTP 200); after the first copy is stopped a normal start works again. Nothing changes on Render, where there is only ever one copy.

**To stop the server safely:** press `Ctrl+C` in the terminal where it is running. If that terminal is lost, `lsof -nP -iTCP:3000 -sTCP:LISTEN` shows the process number and `kill <number>` stops it.

---

## Other prompts (explanations and checks)

These were questions rather than changes, recorded word for word.

> and u have to explain the code to the teacher so can you tell me what each thing is and explain it to me

The assistant gave a walkthrough: how the files fit together (server, database, API, Vue, Leaflet, GSAP, CSS), `server.js` and its four routes in order, how Vue's data, computed and methods work, the three data flows (page load, wait report, stamp), and a list of questions a teacher might ask.

> what animations do i have and where do i see the databases data i dont think i see any animations

The animations are the hero parallax, the story-card reveal and the passport rank-box reveal (GSAP and ScrollTrigger), plus smooth scrolling and the map fly-to. I saw none because my Mac's "Reduce motion" setting was on, and the code switches all animation off for visitors who prefer less motion. The database is the two text files `data/stalls.db` and `data/passports.db` (one JSON record per line, new changes are appended), or the API at `/api/stalls` and `/api/passport/<name>`.

> check if its still on

I had turned Reduce motion off. The assistant checked: the Mac setting reads 0, Chrome reports no reduced-motion preference, and on my site ScrollTrigger created all 11 triggers and the hero layers moved when scrolled.

---

## Change: wireframes as a Figma file

### Prompt

> can you give me a figcraft like file of the websites preview i need to show that before i show the website

Then, while the assistant was working:

> I have a figma account

> can i not just connect it with a connector to figma then you do it

> i connected figma i signed in

### Problem

My proposal promises wireframes made in Figma, and I wanted a Figma file to show my teacher before I show the live site. The assistant cannot open Figma on its own account, and a Figma file needs my login.

### Solving

- The assistant wrote a small Python generator that draws wireframes of the finished layout at three screen sizes (desktop 1440 px, tablet 820 px, mobile 390 px) as SVG files, using the same sections, texts and colours as the website. It also made an A3 PDF overview (palette, breakpoints, table of sections and the technology behind each). Fixing the first drawings took one round: the mobile headline ran off the edge, stacked cards overlapped, and some text was clipped.
- I connected my Figma account to Claude Code myself by opening the sign-in link and clicking Allow. The assistant did not approve anything for me.
- Through that connection the assistant created a new Figma design file in my drafts, "Taichung Night-Market Food Guide - Wireframes", and imported the three SVGs with Figma's asset upload. They arrive as editable layers: the desktop frame has 219 text layers, 218 vector shapes and no pictures. The three frames sit side by side on a page named "Wireframes". A screenshot from Figma shows the layout rendered correctly.
- Files are in `taichung-night-market-guide-wireframes/` (outside the repository): `wireframe-desktop.svg`, `wireframe-tablet.svg`, `wireframe-mobile.svg`, `wireframes-overview.pdf`.

**Honest note for check-off:** these wireframes were drawn on 2026-12-16 from the **finished** layout, not before the build. The overview PDF says so on its first page. I should present them as the design overview of the site, and not claim I made them before coding. Figma shows the creation date of the file.

---

## Alternative idea: Taichung Stamp Trail (2026-12-23)

### Prompt

> can you create another folder inside the repo and create a new figma design because i think the teacher might say that the idea is not unique enough so we need to think of a more unique website it doesnt have to do with night markets any idea is fine as long as its niche and still has something to do with the plan md and the bried

### Problem

The night-market guide might be judged not unique enough.

### Solving

- The assistant proposed a map of Taichung's commemorative ink stamps where visitors report the ink pad's condition, keeping the same stack and features as the brief.
- Two web searches found blog lists of stamp spots but no dedicated map with ink reports (not proof none exists).
- It built editable desktop, tablet and mobile wireframes in a new Figma file and added `stamp-trail-concept/` with a description and preview images. No website code was written, and spot details are unverified sample data.

---

## Switch to Taichung Stamp Trail: brief and plan (2026-12-23)

### Prompt

> this idea is approved can you delete my night market idea and first make a plan md and brief md before we build anything

### Problem

The approved idea needed its own brief and plan before any code.

### Solving

- The assistant rewrote `BRIEF.md` for the stamp trail (the old one stays in git history) and added `PLAN.md`.
- Nothing from the night-market build has been deleted yet: most of it was never committed, so the assistant asked first how to keep a copy.

---

## Save point and clearing the night-market build (2026-12-23)

### Prompt

> yes commit it locally as a save point but the trail stamp idea has been reviewed and accepted

### Problem

The night-market code had to go without losing uncommitted work.

### Solving

- Committed everything locally as `6e12f6e` (not pushed).
- Then deleted `server.js`, `public/` and `data/`. The code can be recovered from that commit; `data/` (saved passports and queue reports) is git-ignored and cannot.
- Replaced `README.md` with a short Stamp Trail one and noted in the brief that the idea is accepted.

---

## Going worldwide: scrapbook, 3D stamp and opening animation (2026-12-24)

### Prompts

> THe plan was approved but the teacher wants it to not just be taichung but multiple countries including the whole of taiwan can you do some research and plan how to implement it i was thinking of rendering like a world map and then it uses web browser data to zoom into your country and then you can start to collect the stamps there and then another feature would be that I would scan the stamps and have a 2d render and then people can have like a scrap book in the website where they upload their images of the stamp so when you open the scrapbook and click on the stamp it opens up the image some people also collect train tickets and pictures i want to incoperate that too and I want like a 3d stamp animation for each time someone collects a stamp it would stamp and show them the stamp like a game reward achievement we could probably use a blender mcp to create the animations and objects

> Its fine if there are clashing products hes already approved it as long as its a stamp collection and photo scrapbook it should be okay and yes use auto mode should i set up the blender mcp if you can stetup it yourself do that I want the openign animation to be the world in space and it zooms in to taiwan and  then we get to see the stamp locations

> You dont have to include the three similar products as refferences its okay and yes do it in auto mode and also the scrap book should have an opening animation the scapbook should look like a semi new scrap book and as theres more stamps it gets more worn in it should be a leather scrap book

### Problem

The approved idea had to cover several countries and gain new features.

### Solving

- The assistant researched sources for real spots, hosting limits and the Blender MCP, then asked four questions (countries, photo storage, scans, time left).
- The approved plan is in `PLAN.md`; `BRIEF.md` was rewritten to match.

---

## Phases 1 to 3: documents, Blender MCP, stamp spots, design (2026-12-24)

### Prompt

The three prompts in the entry above (plan approval was given in the app).

### Problem

The new features needed documents, a 3D tool, real spot data and a design before any code.

### Solving

- Rewrote `BRIEF.md`, `PLAN.md` and the README title.
- Set up MCP for Blender (project only, telemetry off), installed and enabled its add-on. The first install failed with "Could not find a Blender user addons directory" because Blender had never made one; fixed by creating it and setting `BLENDERMCP_ADDONS_DIR`.
- Gathered 35 spots into `seed/spots.json` (20 Taiwan, 5 Japan, 5 Korea, 5 USA). Bugs on the way: some official sites did not load (nps.gov timeouts, a Korean site returning errors), so search results and blogs filled the gaps; three map lookups failed and one matched a shop instead of the station, fixed with different search words.
- Added a "Worldwide version" page to the Figma file: space opening, map, leather scrapbook (semi-new and worn), open scrapbook, stamp reward. These are schematic placeholders.

---

## Realistic Earth and phase 4, the server (2026-12-24)

### Prompt

> I want the world more realistic like a nasa image 3 d if that was part of the plan yes continue

### Problem

The Earth in the Figma design was cartoon circles, and the new site had no server.

### Solving

- Downloaded NASA's Blue Marble image and rendered a 3D preview in Blender with a script (the Blender MCP tools had not loaded yet). Put it in the Figma opening frame.
- Wrote `server.js`: spots, ink reports, passport and scrapbook uploads, with `multer` for files.
- Tested all routes and error cases in a temporary copy: they passed, including a non-JPEG, a file over 2 MB, a 31st item, and a restart keeping data.

---

## Opening animation, first map and browser testing (2026-12-24)

### Prompt

> I'm not at my computer now so can you test it yourself in a loop and make sure it works ideally when the animation zooms in to the country the stars also move can you restart Claude code yourself or do you mean I need to open and close nvim

### Problem

The opening animation (Earth, zoom to the visitor's country, moving stars) had to be built and checked without me.

### Solving

- Built `index.html`, `style.css`, `map.js` (pins, country buttons) and `globe.js` (Three.js globe, star streaks, GSAP timeline).
- Tested in a hidden Chrome with a script: six time zones, skip, replay, Escape, reduced motion, phone size, slow network and blocked files. The full set passed five times in a row.
- Bug: every pin sat in the top-left corner, because the drop animation used CSS `transform`, which Leaflet uses to place pins. Fixed with the `translate` property.
- Bug (found reading the code): Skip pressed before the Earth image loaded would not stick. Fixed with a `skipRequested` flag.
- Bug: a reload flashed a dark screen. `map.js` now uncovers the page at once.
- Bug: on a phone the map ran past the screen and hid the map credit. Fixed with a flex column layout.
- My test server created `data/` in the repository; it held only seed data and was removed.

---

## Page, passport, scroll animations and scrapbook (2026-12-24, overnight)

### Prompt

> Ive restarted claude I am about to sleep so I want you to a lot of the heavy work when i sleep keep in mind usage though I ll sleep about 8 hours so feel free to run as long as usage is fine and if usage resets you can carry on

### Problem

The spot list, passport and scrapbook did not exist yet, and the teacher requires Vue, Bootstrap, GSAP ScrollTrigger and a sideways CSS carousel.

### Solving

- `app.js` (Vue): spot cards, search and filters, ink reports, Locate, Google Maps link, nickname passport with points and ranks.
- `animations.js`: parallax shapes and fade-ins with ScrollTrigger.
- `scrapbook.js` (Vue component): scroll-snap pages, tabs, picture shrunk to JPEG in the browser, large view, delete.
- `stamp-art.js` draws a stamp for each spot until a scan is added.
- A `demo` nickname is seeded with drawn sample pictures, clearly labelled as not real.
- Tested in a hidden Chrome: collect, open the book, upload, open and delete.

---

## Leather cover, map outlines, Near me and 3D stamp (2026-12-24, overnight)

### Prompt

> Ive restarted claude I am about to sleep so I want you to a lot of the heavy work when i sleep keep in mind usage though I ll sleep about 8 hours so feel free to run as long as usage is fine and if usage resets you can carry on

### Problem

The plan's leather scrapbook, country outlines, "Near me" and 3D stamp reward were still missing.

### Solving

- Covers: `3d/make_cover.py` builds the leather in Blender (through the Blender MCP) and renders a semi-new and a worn picture. The page fades the worn one in as stamps are collected.
- Bug: the first worn cover looked like wood. The scratches all ran the same way because one Mapping node stretches before it turns. Fixed with two nodes (turn, then stretch).
- Bug: Blender refused `read_factory_settings` because it would disable the add-on; used `read_homefile(use_empty=True)`.
- Map: outlines and spot counts from Natural Earth (public domain) on the world view; "Near me" shows the three closest spots. The location stays in the browser.
- 3D reward: `3d/make_stamp.py` makes the stamp and ink pad (`stamp.glb`); `stamp3d.js` moves them with a GSAP timeline.
- Bugs: Blender's `join` and glTF export failed without a window context (grouped under empties, and gave the export a window).
- On phones the world view and header needed their own sizes.

---

## Testing, fixes and documents (2026-12-24, overnight)

### Prompt

> Ive restarted claude I am about to sleep so I want you to a lot of the heavy work when i sleep keep in mind usage though I ll sleep about 8 hours so feel free to run as long as usage is fine and if usage resets you can carry on

### Problem

Everything had to be tested together, and the documents still described the night-market version.

### Solving

- Full scripted tests in a hidden Chrome (opening, every button and form, phone, reduced motion, blocked files) and against the server, three rounds with no failures.
- Bug: on phones the header plus map was taller than the screen. A `.first-screen` flex column fixed it.
- Bug: the world view showed only Europe on a phone; it now zooms further out.
- Two test failures were mistakes in the test (checking before the page had loaded), not in the site.
- Rewrote `README.md` and `REFERENCES.md` for Stamp Trail and added `CHECKOFF.md`.

---

## Polish: lost stamps and accessibility (2026-12-24, overnight)

### Prompt

> Ive restarted claude I am about to sleep so I want you to a lot of the heavy work when i sleep keep in mind usage though I ll sleep about 8 hours so feel free to run as long as usage is fine and if usage resets you can carry on

### Problem

Reviewing the finished code showed that quick clicks could lose stamps, and some keyboard and screen reader gaps.

### Solving

- Bug: eight "collect" requests sent at once saved only three stamps, because each saved the whole list and overwrote the others. The server now changes one stamp at a time (`$addToSet` / `$pull`); the same test keeps all eight.
- The page also updates only the clicked stamp, so late answers cannot undo newer ones.
- Tab now stays inside the large picture view, messages are announced to screen readers, and a replaced 3D reward frees its old picture.

---

## Visual overhaul (2026-12-24)

### Prompt

> Can you carry on with more work I want the website to be as high res and realistic it should be very visually polarising and complete not basic cards

Follow-up messages:

> Just try to find as much work and polish it as much as you can I'm going to sleep

> I'll give you changes when I wake up

### Problem

The page worked but looked like plain cards, with no pictures of the places.

### Solving

- New design: one place fills the screen with its photo, a paper ticket and a station name sign (previous and next place); a sideways photo strip; vermilion and indigo sections.
- 35 freely licensed photos from Wikimedia Commons, each checked by eye and credited. Permission to download was asked first.
- Real leather and wood textures (Poly Haven, CC0): new cover renders, desk background, and a 3D stamp with shadows, wood grain and paper. Sharper NASA Earth picture.
- Stamp drawings now have the name round the ring, a picture for the kind of place and patchy ink.
- Bugs: the Commons search kept answering "too busy", so photos are found through article and category pages instead. A NASA download hung and was stopped. The stamp lifted out of view. On phones the map buttons covered the headline, and on desktop the headline hid America in the world view.

---

## 3D scrapbook, page turning and smoother map (2026-12-26)

**Prompt:** "I want you to do some more research and see if there are anythings that i can improve I also want to make the scrapbook more 3d and is it possible for me to have the map work smoother maybe a page turn animation"

**Problem:** The book looked flat and its pages only slid sideways. The map zoomed in jumps.

**Solving:**
- The closed book is now a CSS 3D box (cover, page edges, back) that tips towards the mouse.
- `pageturn.js` cuts the turning page into 10 hinged strips so it bends. Pages can be dragged.
- The map has its own mouse-wheel zoom that glides to the new level around the mouse.
- Added more stamps to the demo so it has pages to turn.
- The sideways pages are gone, so the CSS carousel requirement now rests on the photo strip.

## Visit notes, passport picture and stamp scans (2026-12-26)

**Prompt:** "I want one 3 and 5" (from the suggestions: visit date and note on each stamp, a shareable picture of the passport, and my own stamp scans)

**Problem:** A stamp did not record when or how I got it, there was nothing to share, and a phone photo of a stamp would have shown as a white rectangle.

**Solving:**
- The passport stores a date and note per stamp, with a new route `POST /api/passport/visit`.
- `share.js` draws the passport on a canvas, to download or share.
- `stamp-art.js` removes the paper from a scan and crops to the ink. Scans can be `.jpg` or `.png`.
- Tested with a fake scan. My own scans are still to be added.

## Smoother book opening and arrows on the carousel (2026-12-27)

**Prompt:** "with the scrapbook animation i think we could make the opening into the scrapbook more more seemless and smooth and with the carousel of the locations i think we could add a tasteful desgined arrow or next on the desktop website version so that people can scroll easier too"

**Problem:** The cover swung open and then a different book grew in, which looked like a jump. On desktop the photo strip could only be moved with a trackpad or the thin scrollbar.

**Solving:**
- The open book is now placed exactly where the closed one was, and a lid that looks like the cover swings over to become the left page. Closing runs it backwards.
- Round arrows at both ends of the strip (desktop only). Each hides when there is nothing more that way.

## Scrapbook: an "All" section, sorted by date and less tidy (2026-12-27)

**Prompt:** "another thing about the scrapbook i want it to be able to show all of it too so an all option stamps tickets and photos since it should feel like a scrap book organised by date and it shouldnt be too neat"

**Problem:** Each kind was on its own tab in a neat grid, so it did not feel like a diary of the trip.

**Solving:**
- New "All" tab, shown first. Everything is sorted by date, with the month written at the top of each page.
- Items sit crooked and staggered, photos and tickets are taped in, dates and notes are in a handwriting font (Caveat).
- The upload form has a date, so an old ticket goes in the right place.

## Local AI

<!-- To be filled in by me: notes on the local model work (opencode + Ollama). -->
