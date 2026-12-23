// map.js
// Responsible for the Leaflet map: the pins, the country views and choosing
// which country a visitor sees first. It exposes window.SpotMap so that
// globe.js can ask where to fly and tell the map when to drop the pins.

(function () {
  // centre and zoom are the flat map's view of each country.
  const VIEWS = {
    World: { center: [25, 10], zoom: 2 },
    Taiwan: { center: [23.7, 121], zoom: 7 },
    Japan: { center: [36, 136], zoom: 5 },
    Korea: { center: [36.3, 127.9], zoom: 7 },
    USA: { center: [39, -98], zoom: 4 },
  };

  // America/... also covers Canada, Mexico and South America, so the USA time
  // zones are listed one by one.
  const USA_TIME_ZONES = [
    "America/New_York", "America/Detroit", "America/Chicago", "America/Denver",
    "America/Phoenix", "America/Los_Angeles", "America/Anchorage", "America/Boise",
    "Pacific/Honolulu",
  ];

  // The time zone gives the country without asking for the visitor's location.
  function guessCountry() {
    const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (timeZone === "Asia/Tokyo") return "Japan";
    if (timeZone === "Asia/Seoul") return "Korea";
    if (USA_TIME_ZONES.includes(timeZone)) return "USA";
    return "Taiwan";
  }

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const map = L.map("stamp-map", { worldCopyJump: true });
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 18,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  }).addTo(map);
  const pinLayer = L.layerGroup().addTo(map);

  function markActiveButton(country) {
    for (const button of document.querySelectorAll("[data-country]")) {
      button.classList.toggle("active", button.dataset.country === country);
    }
  }

  function show(country, animate) {
    const view = VIEWS[country];
    markActiveButton(country);
    if (animate && !reducedMotion) {
      map.flyTo(view.center, view.zoom);
    } else {
      map.setView(view.center, view.zoom, { animate: false });
    }
  }

  // Built from DOM elements with textContent, so spot text is never read as HTML.
  function buildPopup(spot) {
    const box = document.createElement("div");
    const lines = [
      spot.localName + " " + spot.englishName,
      spot.stampLocation,
      "Hours: " + (spot.hours || "not stated"),
      "Ink: " + (spot.inkStatus === "Unknown" ? "not reported yet" : spot.inkStatus),
    ];
    for (let i = 0; i < lines.length; i++) {
      const line = document.createElement(i === 0 ? "strong" : "div");
      line.textContent = lines[i];
      box.appendChild(line);
    }
    return box;
  }

  const markers = {}; // spot id -> marker

  function pinIcon(spot) {
    return L.divIcon({ className: "pin pin-" + spot.inkStatus, iconSize: [20, 20] });
  }

  // Called by app.js on the first load and on every refresh. Existing pins are
  // updated in place, so an open popup does not jump away.
  function updateSpot(spot) {
    if (!markers[spot._id]) {
      markers[spot._id] = L.marker([spot.lat, spot.lng], { icon: pinIcon(spot), title: spot.englishName, alt: spot.englishName })
        .bindPopup(buildPopup(spot))
        .addTo(pinLayer);
      markers[spot._id].inkStatus = spot.inkStatus;
      return;
    }
    const marker = markers[spot._id];
    if (marker.inkStatus !== spot.inkStatus) {
      marker.setIcon(pinIcon(spot));
      marker.setPopupContent(buildPopup(spot));
      marker.inkStatus = spot.inkStatus;
    }
  }

  function setSpots(spots) {
    for (const spot of spots) {
      updateSpot(spot);
    }
    document.getElementById("map-message").textContent = spots.length + " stamp spots. Click a pin for details.";
  }

  function focusSpot(spotId) {
    const marker = markers[spotId];
    if (!marker) return;
    markActiveButton("");
    map.setView(marker.getLatLng(), 13, { animate: false });
    marker.openPopup();
  }

  function dropPins() {
    const container = map.getContainer();
    container.classList.remove("pins-dropping");
    // Reading offsetWidth makes the browser notice the class was removed, so
    // adding it again restarts the animation.
    void container.offsetWidth;
    container.classList.add("pins-dropping");
  }

  for (const button of document.querySelectorAll("[data-country]")) {
    button.addEventListener("click", () => show(button.dataset.country, true));
  }

  // Uncover the map straight away when there will be no animation, so a reload
  // does not flash a dark screen while globe.js is still downloading.
  if (reducedMotion || sessionStorage.getItem("introPlayed")) {
    document.getElementById("opening").hidden = true;
  }

  const homeCountry = guessCountry();
  show(homeCountry, false);

  window.SpotMap = {
    homeCountry: homeCountry,
    show: show,
    dropPins: dropPins,
    setSpots: setSpots,
    updateSpot: updateSpot,
    focusSpot: focusSpot,
  };

  // Safety net: if the globe script never starts (for example the 3D library
  // did not download), uncover the page instead of leaving a dark screen.
  setTimeout(() => {
    if (!window.globeStarted) {
      document.getElementById("opening").hidden = true;
    }
  }, 6000);
})();
