// map.js
// Responsible for the Leaflet map: the OpenStreetMap tiles, one colour-coded
// marker per stall, the popup shown when a marker is clicked, and the three
// quick-jump buttons above the map.
//
// HOW THIS FILE CONNECTS TO VUE (read this first)
// Vue and Leaflet each manage their own part of the page and know nothing
// about each other. This file never calls Vue. The ONLY way in is the small
// object window.FoodMap at the bottom, and app.js is the one that calls it:
//   FoodMap.init(stalls)       app.js calls it once, after the first load of
//                              the stalls: builds the map and all the markers.
//   FoodMap.updateStall(stall) app.js calls it after a queue report and after
//                              every 30-second refresh, so popups stay current.
//   FoodMap.focusStall(id)     app.js calls it for "Locate on Map".

// Map tiles come from OpenStreetMap. The attribution text is required by their
// licence, so it must stay visible in the corner of the map.
const OSM_TILE_URL = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const OSM_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

// Where each quick-jump button flies to. Higher zoom = closer.
// The centres are the middle of each group of stalls (from their real pin positions).
const ALL_TAICHUNG = { center: [24.1626, 120.666], zoom: 13 }; // halfway between the two markets
const YIZHONG_STREET = { center: [24.1497, 120.6855], zoom: 16 };
const FENGJIA_MARKET = { center: [24.1768, 120.6466], zoom: 16 };

let map = null; // the Leaflet map, created inside init()
const markersById = {}; // stall _id -> its marker, so we can find it again later

// ---------- Small helper functions ----------

// Moves the map to a place with a flying animation. People who asked their
// device for less motion get an instant jump instead.
function flyTo(center, zoom) {
  const wantsLessMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  map.flyTo(center, zoom, { animate: !wantsLessMotion });
}

// The address of a Google Maps search for this stall. It is only a link that
// opens Google Maps in a new tab: no Google code, API or key is used here.
// We search by the Chinese name plus the city (台中) instead of using the
// latitude and longitude, because the coordinates in our data are approximate
// while a name search finds the real shop. app.js has the same small function
// for the stall cards; the two files share no code on purpose.
function googleMapsUrl(stall) {
  const searchWords = stall.name + " 台中";
  return "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(searchWords);
}

// The popup is plain HTML text. That is safe here because every value in it
// comes from our own server data: the stall details are written by us in the
// seed list, and waitStatus can only be one of four words (the API checks).
// The wait pill gets its colour from the data-wait attribute (see style.css),
// the same way the pill on the stall cards does.
function buildPopupHtml(stall) {
  return (
    '<div class="map-popup">' +
    '<img src="' + stall.image + '" alt="' + stall.englishName + '">' +
    "<h3>" + stall.englishName + "</h3>" +
    "<p><strong>Must order:</strong> " + stall.mustOrder + "</p>" +
    "<p>" + stall.priceDisplay + " · " + stall.hours + "</p>" +
    '<span class="wait-pill" data-wait="' + stall.waitStatus + '">' + stall.waitStatus + "</span>" +
    '<a class="maps-link" href="' + googleMapsUrl(stall) + '" target="_blank" rel="noopener">' +
    "📍 Open in Google Maps</a>" +
    "</div>"
  );
}

// ---------- Building the map ----------

function createMap() {
  map = L.map("food-map").setView(ALL_TAICHUNG.center, ALL_TAICHUNG.zoom);
  L.tileLayer(OSM_TILE_URL, { maxZoom: 19, attribution: OSM_ATTRIBUTION }).addTo(map);
}

// The buttons already exist in index.html; here we just make them do something.
function connectJumpButtons() {
  document.getElementById("jump-all").addEventListener("click", () => {
    flyTo(ALL_TAICHUNG.center, ALL_TAICHUNG.zoom);
  });
  document.getElementById("jump-yizhong").addEventListener("click", () => {
    flyTo(YIZHONG_STREET.center, YIZHONG_STREET.zoom);
  });
  document.getElementById("jump-fengjia").addEventListener("click", () => {
    flyTo(FENGJIA_MARKET.center, FENGJIA_MARKET.zoom);
  });
}

// A marker is a coloured dot (L.divIcon, styled by CSS). The CSS class comes
// from the stall's category, e.g. "marker-late-night", so one rule per
// category in style.css sets the colour.
function addMarker(stall) {
  const icon = L.divIcon({
    className: "map-marker marker-" + stall.category.toLowerCase(),
    iconSize: [22, 22],
    popupAnchor: [0, -12],
  });
  const marker = L.marker([stall.lat, stall.lng], { icon: icon, title: stall.englishName });
  marker.bindPopup(buildPopupHtml(stall), { maxWidth: 240 });
  marker.addTo(map);
  markersById[stall._id] = marker;
}

// ---------- The door that app.js uses ----------

window.FoodMap = {
  init(stalls) {
    createMap();
    connectJumpButtons();
    for (const stall of stalls) {
      addMarker(stall);
    }
  },

  // Both functions below do nothing until init() has built the map. That way a
  // map that failed to start (for example Leaflet could not load) can never
  // break something unrelated, like sending a wait-time report.
  updateStall(stall) {
    if (map === null) {
      return;
    }
    const marker = markersById[stall._id];
    if (!marker) {
      addMarker(stall); // a stall we have not seen before
      return;
    }
    // Replacing the popup text while someone is reading it makes it flicker,
    // so only do it when something really changed.
    const newHtml = buildPopupHtml(stall);
    if (marker.getPopup().getContent() !== newHtml) {
      marker.setPopupContent(newHtml);
    }
  },

  focusStall(stallId) {
    const marker = markersById[stallId];
    if (map === null || !marker) {
      return;
    }
    // Open the popup when the flight has finished, otherwise Leaflet would
    // try to move the map twice at the same time. This listener must be set
    // up BEFORE we move: for people who prefer less motion the map jumps
    // instantly, so "moveend" would already be over by the next line.
    map.once("moveend", () => marker.openPopup());
    flyTo(marker.getLatLng(), 18);
  },
};
