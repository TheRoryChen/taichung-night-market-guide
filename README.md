# 集章之旅 Stamp Trail

A stamp collection and photo scrapbook for free commemorative ink stamps in
Taiwan, Japan, Korea and the USA, with a stamp map and ink pad reports.

## Run

```
npm install
node server.js
```

Then open http://localhost:3000. Type the nickname `demo` to see a filled
passport and scrapbook.

## What is on the page

- Opening animation: Earth in space, flying to your country (Three.js, GSAP)
- Map with pins, country outlines and "Near me" (Leaflet)
- One place per screen with its photo, a ticket and a station name sign; a sideways photo strip, search, filters and ink reports (Vue, Bootstrap)
- A date and note for each visit, and a passport picture you can download or share
- Scrapbook pages in date order, taped in crooked, showing everything or one kind
- Leather scrapbook that wears as you collect, as a 3D book with pages that bend as they turn (drag, arrows or buttons)
- 3D stamp when you collect (Three.js), with your own picture kept behind the stamp: tap it in the scrapbook
- Passport with points and ranks
- Scroll animations (GSAP ScrollTrigger)

## Files

| File | Does |
| --- | --- |
| `server.js` | Express server, NeDB databases, the nine API routes |
| `seed/` | Starting data: 35 stamp spots and the demo scrapbook |
| `public/index.html`, `public/css/style.css` | The page |
| `public/js/` | One file per feature |
| `public/images/spots/`, `public/data/photos.json` | Place photos and their credits |
| `3d/` | Blender files and the scripts that build them |

## Adding your own stamp scans

Save each scan as `public/images/stamps/<spot-id>.png` (ids are in
`seed/spots.json`). It replaces the drawn stamp everywhere after a reload.

## Starting the data again

Stop the server, delete the `data` folder, start it again. This erases all
passports, ink reports and uploads on that computer.

No login: anyone who knows a nickname can see and change its passport and scrapbook.

Wireframes: https://www.figma.com/design/qQXGWKNL2fCMSqUQpEIbGx
