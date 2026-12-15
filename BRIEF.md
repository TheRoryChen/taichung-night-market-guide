# Project Brief: Taichung Night-Market & Hidden Gems Food Guide

University web design final project. Read this whole file before planning or
writing any code.

## 1. Context & Grading Rules

I am building a full-stack web app for a Taiwanese university web design course.
My professor will inspect BOTH my GitHub repository and my live Render.com
deployment, and will ask me technical questions at check-off to verify I
understand my own code. **Every line must be something I can explain.**

### 1.1 Forbidden

Do NOT use React, Next.js, Vite, TypeScript, Tailwind CSS, PHP, MySQL, SQL
Server, Google Maps, or any bundler / build step.

### 1.2 Required stack

| Part                  | Tool                                                       |
| --------------------- | ---------------------------------------------------------- |
| Backend               | Node.js + Express (`server.js` in the project root)        |
| Database              | NeDB via `@seald-io/nedb` (maintained fork of `nedb`)      |
| Responsive layout     | Bootstrap 5 (CDN)                                          |
| Dynamic rendering     | Vue.js 3 (CDN, global build, client-side rendering from JSON APIs) |
| Scroll animation      | GSAP 3 + ScrollTrigger (CDN; no hand-written scroll listeners for parallax) |
| Map (bonus)           | Leaflet.js (CDN) with OpenStreetMap tiles                  |

### 1.3 Render.com free tier

- Build Command `npm install`, Start Command `node server.js`.
- `const PORT = process.env.PORT || 3000;`
- Static files served from `/public` via `express.static('public')`.
- Render's free tier has no persistent disk: files in `data/` are wiped on every
  restart, redeploy or wake-up. Therefore `data/` is git-ignored, created on
  startup if missing, and the stalls are re-seeded when empty. Queue reports and
  passports resetting is a known, documented limitation.

### 1.4 Code style (for explainability)

- Simple, beginner-readable code over clever code: plain functions, descriptive
  names, no unnecessary abstractions or helper layers.
- No build step: plain `<script>` tags in `index.html`.
- Pin exact CDN versions (e.g. `vue@3.x.y`), never "latest".
- Comments explain WHY, not just what. Each file starts with a short comment
  saying what the file is responsible for.
- Validate all API input and return clear JSON errors with proper status codes
  (400 for bad input, 404 for unknown stall).

### 1.5 Academic integrity files

- `DEV_LOG.md`: entries in **Prompt / Problem / Solving** format. "Prompt" is my
  real prompt, word for word. Add an entry at the end of every phase and for
  every bug. Keep a **Local AI** section at the end for my notes on the local
  model work (opencode + Ollama); leave it as a heading for me to fill in.
- `REFERENCES.md`: every library (name, version, link), every image (source and
  licence), the map tile provider, and any site or tutorial used for
  inspiration with what was taken from it. Update it whenever something is added.

---

## 2. Directory Structure

    taichung-night-market-guide/
    ├── package.json
    ├── server.js            # Express server, NeDB setup, seeding, REST APIs
    ├── BRIEF.md             # This file
    ├── DEV_LOG.md           # Prompt / Problem / Solving log
    ├── REFERENCES.md        # All references and credits
    ├── README.md            # What it is, how to run locally, live URL
    ├── .gitignore           # node_modules/, data/, .env, .DS_Store
    ├── data/                # NeDB files (created at runtime, git-ignored)
    └── public/
        ├── index.html       # Single page: Bootstrap, Vue, GSAP, Leaflet via CDN
        ├── images/          # Local images only (own photos, free-licence, or SVG placeholders)
        ├── css/
        │   └── style.css    # Palette variables, typography, parallax layers, map styling
        └── js/
            ├── map.js        # Leaflet map; exposes window.FoodMap
            ├── app.js        # Vue app: API calls, filters, queue reporter, passport
            └── animations.js # GSAP + ScrollTrigger parallax and reveals

Script load order in `index.html`: libraries, then `map.js`, then `app.js`,
then `animations.js`.

---

## 3. Visual Design

- **Theme:** warm, vibrant, high-contrast night market. Traditional Chinese with
  English subtitles.
- **Palette** (CSS variables in `style.css`):
  - `--bg-paper: #FAF9F6;` main background
  - `--bg-midnight: #1A1B2E;` navbar, hero, footer, dark sections
  - `--accent-amber: #FFB703;` buttons, badges, highlights
  - `--accent-chili: #E63946;` wait alerts, must-order badges, active states
  - `--text-dark: #1E1E24;`
- **Responsive (Bootstrap 5):**
  - `xl` and up (1200px+): 3-column stall grid, map and filters side by side.
  - `md` to `lg` (768–1199px): 2-column grid, full-width map.
  - Below `md` (<768px): 1-column cards, collapsible navbar, large tap-friendly buttons.

---

## 4. Database & Seeding (`server.js`)

Two NeDB datastores in `./data/`:

1. `stalls.db`: night-market stalls.
2. `passports.db`: foodie passports, one per `username`.

Use NeDB's automatic `_id` as each stall's identifier. Do not add a separate
`id` field.

### 4.1 Stall fields

`_id` (automatic), `name`, `englishName`, `market` (`"Yizhong Street"` |
`"Fengjia Night Market"`), `category` (`"Snacks"` | `"Drinks"` | `"Desserts"` |
`"Late-Night"`), `priceNum` (number), `priceDisplay` (e.g. `"NT$50"`), `hours`,
`vegetarian` (boolean), `openLate` (boolean), `lat`, `lng`, `image` (local path
under `/images/`), `mustOrder`, `description`, `waitStatus` (`"No Wait"` |
`"15 min"` | `"30+ min"` | `"Sold Out"`, default `"No Wait"`), `lastUpdated`
(ISO timestamp).

### 4.2 Seed data

On startup, if `stalls.db` is empty, insert these 11 stalls. **These values are
sample data that I am still verifying.** Show a small "Sample data, may not
reflect current hours or prices" note under the stall directory.

Use a local SVG placeholder per category (`/images/snacks.svg`, etc.) until I
add real photos. Images must never break.

**Yizhong Street (map centre about 24.1471, 120.6858):**

| # | name | englishName | category | price | hours | veg | openLate | lat, lng |
|---|------|-------------|----------|-------|-------|-----|----------|----------|
| 1 | 一中豪大雞排 | Crispy Giant Fried Chicken | Snacks | 90 | 15:00–23:30 | false | false | 24.1492, 120.6851 |
| 2 | 一中豐仁冰 | Pineapple & Red Bean Shaved Ice | Desserts | 55 | 10:00–22:30 | true | false | 24.1485, 120.6844 |
| 3 | 老虎堂黑糖波霸厚鮮奶 | Brown Sugar Boba Milk | Drinks | 65 | 11:00–22:30 | true | false | 24.1497, 120.6855 |
| 4 | 一中深夜炭烤豆干與甜不辣 | Midnight Charcoal Grilled Tofu & Tempura | Late-Night | 80 | 18:00–01:30 | true | true | 24.1476, 120.6860 |
| 9 | 一中炭烤牛排 * | Charcoal-Grilled Night-Market Steak | Late-Night | 220 | 17:00–00:30 | false | true | 24.1480, 120.6865 |

**Fengjia Night Market (map centre about 24.1759, 120.6455):**

| # | name | englishName | category | price | hours | veg | openLate | lat, lng |
|---|------|-------------|----------|-------|-------|-----|----------|----------|
| 5 | 明倫蛋餅 | Sweet Scallion Egg Crepe | Snacks | 50 | 15:00–01:00 | true | true | 24.1782, 120.6452 |
| 6 | 日船章魚小丸子 | Crispy Takoyaki | Snacks | 60 | 15:30–00:30 | false | true | 24.1778, 120.6459 |
| 7 | 逢甲地瓜球 | Golden Crispy Sweet Potato Balls | Desserts | 40 | 17:00–00:30 | true | true | 24.1765, 120.6451 |
| 8 | 官芝霖大腸包小腸 | Taiwanese Sausage with Sticky Rice | Late-Night | 75 | 12:00–01:00 | false | true | 24.1774, 120.6456 |
| 10 | 逢甲炙燒和牛握壽司 * | Torched Wagyu Nigiri | Snacks | 180 | 16:00–00:00 | false | false | 24.1770, 120.6448 |
| 11 | 逢甲蔬食麻辣臭豆腐鍋 * | Vegetarian Spicy Stinky Tofu Hot Pot | Late-Night | 160 | 17:00–01:00 | true | true | 24.1761, 120.6460 |

\* Stalls 9–11 are **placeholder names and coordinates** for pricier dishes
(over NT$150, so the Budget filter visibly hides them). I will replace them with
real stalls I have verified before seeding. (The * is not part of the name.)

Write a short `mustOrder` and `description` for each.

### 4.3 Passport fields

`username`, `stampedStallIds` (array of stall `_id`s). Points are **not
stored**: they are calculated as `stampedStallIds.length * 25` whenever a
passport is returned.

---

## 5. REST API (`server.js`)

| Method & path | Body | Does | Errors |
| --- | --- | --- | --- |
| `GET /api/stalls` | – | All stalls as a JSON array | – |
| `POST /api/stalls/:id/queue` | `{ waitStatus }` | Sets `waitStatus` and `lastUpdated`, returns the updated stall | 400 bad status, 404 unknown stall |
| `GET /api/passport/:username` | – | `{ username, stampedStallIds, points }`; an empty passport if new (not saved until first stamp) | 400 bad username |
| `POST /api/passport/stamp` | `{ username, stallId }` | **Toggles** the stall in `stampedStallIds` (stamp / un-stamp), saves, returns the passport with `points` | 400 bad username, 404 unknown stall |

Username rules: trimmed, 1–20 characters. There is no login, so anyone can use
any nickname; this is an accepted limitation for a class project.

---

## 6. Frontend Sections (`public/`)

Single page with smooth anchor navigation: Home, Food Map, Stall Directory,
Foodie Passport.

### 6.1 Hero & story (GSAP + ScrollTrigger)

- Full-viewport midnight hero with layered background elements (lantern glow
  orbs, simple decorative shapes), headline and CTA buttons.
- `animations.js`: `gsap.registerPlugin(ScrollTrigger)`, scrubbed parallax on the
  hero layers, staggered scroll reveals for story cards and passport badges.
- GSAP must not animate the Vue-rendered stall cards, so filtering can never
  leave cards stuck at `opacity: 0`. Only animate static elements, or elements
  that exist before Vue renders.
- Respect `prefers-reduced-motion` (skip the animations).

### 6.2 Food map (Leaflet)

- Responsive map in `#food-map`, OpenStreetMap tiles, zoom controls, and the
  required OpenStreetMap attribution.
- Quick-jump buttons above the map: "All Taichung", "一中街 Yizhong Street",
  "逢甲夜市 Fengjia" using `map.flyTo(...)`.
- Colour-coded `divIcon` markers by category.
- Popup: image, name, must-order dish, price, hours, live wait badge.
- **Vue ↔ Leaflet connection:** `map.js` exposes one small object,
  `window.FoodMap = { init(stalls), updateStall(stall), focusStall(id) }`.
  `app.js` calls `init` after loading stalls, `updateStall` after a queue
  report, and `focusStall` for "Locate on Map". `map.js` never calls Vue.
  Comment this connection in both files.

### 6.3 Stall directory (Vue 3 + queue reporter)

- Data from `GET /api/stalls`; show a loading state and a friendly error state.
- Re-fetch the stalls every 30 seconds (`setInterval`) so other visitors' queue
  reports appear without a reload, and update the map markers with
  `FoodMap.updateStall`. Do not reset the user's filters when refreshing.
- Filters: text search (Chinese and English names), market tabs, category pills,
  checkboxes for Budget (≤ NT$150), Vegetarian-Friendly, Open Past Midnight.
  Use a Vue computed property for the filtered list.
- Bootstrap card per stall: image, market and category badges, wait pill
  (green No Wait, amber 15 min, chili red 30+ min / Sold Out), "Updated X min
  ago", must-order dish, price, hours, buttons for **Locate on Map**, **Stamp
  Passport**, and **Report Wait Time** (calls `POST /api/stalls/:id/queue`).

### 6.4 Foodie passport (creative feature)

- Nickname input; the nickname is remembered in `localStorage`, and the
  passport itself is loaded from and saved to the API.
- Stamp grid of all stalls (stamped vs. not), Bootstrap progress bar, total
  points, and rank badge:
  - 0–3 stamps: 夜市新手 Night-Market Rookie
  - 4–7 stamps: 台中老饕 Taichung Foodie
  - 8–11 stamps: 宵夜霸主 Midnight Legend
  - Calculate the thresholds from the number of stalls (thirds of the total) so
    they still work if stalls are added or removed.

---

## 7. How We Work: Phases With Stops

Build ONE phase at a time. After each phase:

1. Stop and explain in plain English what you built: which file does what and
   how data flows.
2. Ask me 3 questions about it, like my professor would at check-off.
3. Add a `DEV_LOG.md` entry (and update `REFERENCES.md` if anything was added).
4. **Wait** for me to test and say "next". Never start the next phase on your own.

| Phase | Build | How we test |
| --- | --- | --- |
| 1 | `package.json`, `.gitignore`, `server.js` with NeDB, seeding and all 4 endpoints | You run each endpoint with `curl` and show me the output, including error cases |
| 2 | `index.html` skeleton (CDNs, navbar, empty sections), `style.css` palette, category SVG placeholders | I open it in the browser |
| 3 | `app.js`: Vue stall directory, filters, queue reporter | I test in the browser and paste any console errors |
| 4 | `map.js`: Leaflet map, markers, popups, fly-to, `window.FoodMap` sync | Same |
| 5 | Passport section | Same |
| 6 | `animations.js`: hero parallax and scroll reveals | Same, plus resizing to phone width |
| 7 | Polish, `README.md`, final `REFERENCES.md` check | Final walkthrough |

You cannot see the browser, so do not claim visual checks you could not do.

### Final deliverable from you

1. A plain-English walkthrough of how `server.js`, NeDB, the API, Vue, Leaflet
   and GSAP connect, as preparation for check-off.
2. Exact GitHub push and Render.com deploy steps.
