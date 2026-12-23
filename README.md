# Taichung Night-Market & Hidden Gems Food Guide

A food guide to two of Taichung's best-known street-food areas, **Yizhong Street** and **Fengjia Night Market**. Browse stalls on a map, filter them, report how long the queue is, and collect stamps in your own foodie passport.

University web design final project (Node.js + Express + NeDB backend, Vue 3 frontend).

**Live site:** _add the Render link here after deploying_

> The stall information is **sample data** and may not reflect current hours or prices.

## Features

- **Food map:** Leaflet map with OpenStreetMap tiles, colour-coded markers, popups, and quick-jump buttons.
- **Open in Google Maps:** each stall card and map popup has a link that opens a Google Maps search for the stall in a new tab (a plain link only; the map itself is Leaflet + OpenStreetMap).
- **Late-Night Picks carousel:** a row of the stalls that stay open past midnight, which you scroll sideways (swipe, scrollbar, arrow buttons or keyboard). Built with plain CSS scroll snap.
- **Stall directory:** search, market tabs, category pills, and Budget / Vegetarian / Open Past Midnight filters.
- **Queue reporter:** visitors report the wait time; it refreshes for everyone every 30 seconds.
- **Foodie passport:** pick a nickname, stamp the stalls you try, earn points and a rank. The nickname is remembered in the browser.
- **Scroll animation:** GSAP parallax in the hero and staggered reveals (skipped if the device asks for less motion).
- **Responsive:** 1 column on phones, 2 on tablets, 3 on wide screens.

## Tech stack

| Part | Tool |
| --- | --- |
| Backend | Node.js + Express 5 |
| Database | NeDB (`@seald-io/nedb`) |
| Layout | Bootstrap 5 (CDN) |
| Dynamic rendering | Vue 3, global build (CDN) |
| Scroll animation | GSAP 3 + ScrollTrigger (CDN) |
| Map | Leaflet (CDN) + OpenStreetMap tiles |

There is no build step. All versions and credits are in [REFERENCES.md](REFERENCES.md).

## Run it locally

You need [Node.js](https://nodejs.org/) 18 or newer.

```
npm install
npm start
```

Then open http://localhost:3000.

On the first start the server creates a `data/` folder and fills it with the 11 sample stalls. To reset everything (queue reports and passports too), stop the server, delete the `data/` folder, and start it again.

## Project layout

```
server.js            Express server, NeDB setup, seeding, REST API
public/
  index.html         The single page
  css/style.css      Palette, layout and animation styling
  js/map.js          Leaflet map (exposes window.FoodMap)
  js/app.js          Vue app: stalls, filters, queue reporter, passport
  js/animations.js   GSAP + ScrollTrigger
  images/            Photos of each dish (Wikimedia Commons; credits in REFERENCES.md)
DEV_LOG.md           Prompt / Problem / Solving log
REFERENCES.md        Libraries, images, data sources and credits
```

## API

| Method and path | Body | What it does |
| --- | --- | --- |
| `GET /api/stalls` | | All stalls |
| `POST /api/stalls/:id/queue` | `{ "waitStatus": "No Wait" \| "15 min" \| "30+ min" \| "Sold Out" }` | Updates a stall's wait time |
| `GET /api/passport/:username` | | A passport (empty if new) |
| `POST /api/passport/stamp` | `{ "username": "...", "stallId": "..." }` | Stamps a stall, or removes the stamp if already stamped |

Errors are JSON like `{ "error": "..." }` with status 400 (bad input) or 404 (unknown stall). Usernames are 1 to 20 characters. Points are never stored; they are calculated as stamps × 25.

## Known limitations

- **Data resets.** Render's free tier has no persistent disk, so `data/` is wiped when the app restarts, redeploys or wakes up. The stalls are re-seeded automatically, but queue reports and passports start again.
- **No login.** Anyone can use any nickname, so a passport is not private.
- **Prices and hours.** All eleven stalls are real shops (checked 2026-12-16): hours and map positions come from Google Maps, prices from recent articles and blogs. Prices change often and the sources do not always agree, so the page keeps a "Sample data" note. Details and sources are in [REFERENCES.md](REFERENCES.md).
- **Free-tier sleep.** After a period with no visitors the free Render service sleeps, and the first visit afterwards is slow while it wakes up.

## Deploying to Render

Create a **Web Service** from this GitHub repository with Build Command `npm install` and Start Command `node server.js`. The server reads the port from the `PORT` environment variable that Render sets.
