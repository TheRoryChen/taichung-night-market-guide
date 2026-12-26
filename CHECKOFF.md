# Check-off notes

Plain-English tour of the code, then questions your teacher might ask. Open each
file beside this page and find the function named. Practise saying it in your
own words.

## The big picture

The browser asks the server for data as JSON. Vue turns that data into the page.
When you press a button, the browser sends a request, the server checks it,
saves it in a NeDB file, and answers. Vue then redraws what changed.

```
browser (Vue)  --- fetch --->  server.js (Express)  --->  data/*.db (NeDB)
               <--- JSON ----
```

## File by file

**`server.js`** - the backend.
- `seedIfEmpty` copies `seed/spots.json` into the database on first start.
- `cleanText` checks every text input is a string of the right length.
- Eight routes: list spots, report ink, read passport, collect, save a visit, list scrapbook,
  upload, delete.
- `isJpeg` reads the first three bytes of an upload, because a file name can lie.
- The last `app.use` with four arguments is the error handler.

**`public/js/app.js`** - the Vue app.
- `data()` holds everything that can change. `computed` values (like
  `filteredSpots`, `points`, `rankName`) are worked out from data automatically.
- The "stage" shows one place, `selected`. `step` moves to the neighbour, and
  `centreInStrip` keeps the photo strip in the same spot.
- `loadPhotos` reads `data/photos.json`: which photo belongs to which place, and
  who to credit.
- `callApi` wraps `fetch` and turns a 400 or 404 into an error.
- `toggleCollect` sends the collect request, then plays the 3D stamp.

**`public/js/scrapbook.js`** - a Vue component for the book.
- `wear` is stamps collected divided by all spots. It sets how visible the worn
  cover is and how yellow the pages are.
- `shrinkToJpeg` draws your picture on a canvas and saves a smaller JPEG.
- The book is 3D with plain CSS: `transform-style: preserve-3d` lets the cover,
  page edges and back each sit at their own depth.
- "All" shows everything sorted by date (`entries`). The crooked look comes from
  `scrappy`: numbers made from each item's id, so nothing moves between visits.
  `style.css` has three page layouts that are used in turn.
- Opening is one movement (`buildLid`): a "lid" that looks like the cover swings
  over on the spine, and its underside is the left page.
- Dragging a page uses pointer events; `swing` finishes the turn with GSAP.

**`public/js/pageturn.js`** - the page turn. A flat element cannot bend, so the
page is cut into 10 upright strips. Each is hinged to the one before and turns a
little, which looks like a curve. Each strip has a front and a back.

**`public/js/share.js`** - the passport picture. It draws the title, your score
and your stamps on a canvas, then turns the canvas into a PNG to download.

**Visit date and note** - kept in the passport as `visits`, one entry per spot.
The server checks the date is a real day and not in the future (`cleanDate`).

**Your scans** - `removePaper` in `stamp-art.js` finds the paper colour, makes
pixels close to it see-through, and crops to the ink.

**`public/js/map.js`** - Leaflet. The mouse-wheel zoom is our own (`glide`): the
wheel sets a target zoom and each frame moves part of the way there.
- `guessCountry` uses the time zone, so no permission pop-up.
- `updateSpot` adds or changes one pin. `showNearest` sorts spots by distance.
- It offers `window.SpotMap`, the only way other files touch the map.

**`public/js/globe.js`** - the opening. A sphere with NASA's picture on it, star
lines, and a GSAP timeline that turns the globe and moves the camera closer.

**`public/js/stamp3d.js`** - the reward. Loads the Blender model, then a GSAP
timeline: down into the ink, across, press (the picture appears), up and away.

**`public/js/animations.js`** - ScrollTrigger: the round shapes move at
different speeds (parallax), and boxes fade in as you reach them.

**`public/js/stamp-art.js`** - draws a stamp on a canvas for spots with no scan.

**`3d/*.py`** - Blender scripts that build the covers and the stamp.

## Likely questions

**Why Vue?** When data changes, the page updates itself. I don't have to find
and edit HTML elements by hand.

**What is the difference between `data` and `computed`?** `data` is stored.
`computed` is calculated from it and recalculated when it changes.

**Why NeDB?** It is a small database that saves to files, with no separate
database program to install.

**What happens if someone sends bad input?** The server checks it and answers
400 or 404 with a message. Text goes on the page through Vue or `textContent`,
so it is never run as HTML.

**Why not trust the file name of an upload?** It can be faked. The server checks
the file's first bytes, limits it to 2 MB and picks its own name.

**How does the carousel work?** A flex row that scrolls sideways with CSS scroll
snap: the photo strip (`.filmstrip`) under the places. On wide screens two arrows
scroll it (`scrollStrip` in `app.js`); phones swipe.

**What is the station sign?** Buttons for the previous and next place in the
filtered list. `neighbour` wraps round at both ends with `%`.

**Why does each photo name its author?** Creative Commons licences require it.

**How does parallax work?** ScrollTrigger with `scrub: true` ties each shape's
position to the scrollbar.

**Why is there no login?** It is a class showcase. Anyone who knows a nickname
can change it, and the page says so. A real site would need accounts.

**What happens to the data on Render?** The free plan wipes files on restart, so
spots and the demo are seeded again and visitors' data is lost.

**Did you use AI?** Yes. `DEV_LOG.md` records the prompts, bugs and fixes.

## Try these changes yourself

1. Change points per stamp from 25 to 10 (two places: `server.js`, `app.js`).
2. Change the stamp colour for Japan in `stamp-art.js`.
3. Show three entries per scrapbook page instead of four (`scrapbook.js`).
4. Add a spot to `seed/spots.json`, delete `data`, restart.
5. Change the main red: `--vermilion` at the top of `style.css`.
