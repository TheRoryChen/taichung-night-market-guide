# Build Plan: Taichung Stamp Trail

See `BRIEF.md` for what is being built. One phase at a time.

After each phase the assistant: explains what was built in plain English, asks me
3 check-off questions, adds a `DEV_LOG.md` entry, updates `REFERENCES.md`, and
waits for me to test and say "next".

| Phase | Build | How we test |
| --- | --- | --- |
| 0 | Check real stamp spots (at least 8): stamp exists, place, hours, pin, source. No code | I approve the list |
| 1 | Clear out the night-market code. `package.json`, `server.js`, NeDB, seeding, 4 API routes | `curl` each route, including errors |
| 2 | `index.html` layout, `style.css` palette, our own stamp drawings | Open in the browser |
| 3 | `app.js`: spot cards, filters, ink reports | Browser, no console errors |
| 4 | `map.js`: Leaflet pins, popups, jump buttons, Locate | Pins sit on the right places |
| 5 | Carousel and passport | Collect, reload, still collected |
| 6 | `animations.js`: parallax and scroll reveals | Also with reduced motion on |
| 7 | Phone and tablet check, `README.md`, credits | Full walkthrough |
| 8 | GitHub push and Render deploy (I do the sign-ins) | Live link works |

## Files

```
server.js            Express, NeDB, seed data, API
package.json
public/index.html    One page
public/css/style.css
public/js/map.js     Leaflet; exposes window.SpotMap
public/js/app.js     Vue: calls the API, filters, reports, passport
public/js/animations.js
public/images/
```

## Reused from the night-market build

The structure is the same, so the earlier code (kept in git history) can guide
this one: stall becomes spot, queue report becomes ink report, stamp becomes
collect.

## Risks

- **Too few checkable spots:** phase 0 comes first so we find out early.
- **Spot details change:** each card links to Google Maps and shows a
  "check before you go" note.
- **Time:** the Chinese toggle and Three.js are left out unless everything else
  is finished.
