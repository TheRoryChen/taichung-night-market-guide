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
  // zoomSnap: 0 allows any in-between zoom level, so zooming does not jump.
  // Leaflet's own mouse-wheel zoom moves in steps, so ours replaces it below.
  const map = L.map("stamp-map", { worldCopyJump: true, zoomSnap: 0, scrollWheelZoom: false, inertiaDeceleration: 2400 });
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 18,
    keepBuffer: 6, // keep more tiles around the edges, so panning shows fewer gaps
    updateWhenIdle: false, // load tiles while moving, on phones too
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  }).addTo(map);
  const pinLayer = L.layerGroup().addTo(map);

  // ---------- Smooth mouse-wheel and trackpad zoom ----------
  // The wheel only moves a target zoom. Every frame the map goes a fraction of
  // the way there, keeping the spot under the mouse where it is. _move, _moveStart
  // and _moveEnd are Leaflet's internal functions (the version is pinned, so they
  // will not change under us); the public setZoom reloads the tiles every time.

  let targetZoom = null;
  let mousePoint = null; // where the mouse is, in pixels from the map's corner
  let mouseLatLng = null; // the place on Earth under it

  function glide() {
    const zoom = map.getZoom() + (targetZoom - map.getZoom()) * 0.22;
    const arrived = Math.abs(targetZoom - zoom) < 0.005;
    const fromCentre = mousePoint.subtract(map.getSize().divideBy(2));
    const centre = map.unproject(map.project(mouseLatLng, arrived ? targetZoom : zoom).subtract(fromCentre), arrived ? targetZoom : zoom);
    map._move(centre, arrived ? targetZoom : zoom);
    if (arrived) {
      targetZoom = null;
      map._moveEnd(true);
    } else {
      requestAnimationFrame(glide);
    }
  }

  map.getContainer().addEventListener("wheel", (event) => {
    event.preventDefault();
    const starting = targetZoom === null;
    if (starting) {
      map.stop(); // cancel a flight that is still going
      targetZoom = map.getZoom();
    }
    // deltaMode 1 means "lines", used by some mice; turn it into pixels.
    const pixels = event.deltaY * (event.deltaMode === 1 ? 20 : 1);
    // A trackpad pinch arrives as a wheel event with ctrlKey and tiny numbers.
    const speed = event.ctrlKey ? 0.02 : 0.004;
    targetZoom = Math.min(18, Math.max(1, targetZoom - pixels * speed));
    mousePoint = map.mouseEventToContainerPoint(event);
    mouseLatLng = map.containerPointToLatLng(mousePoint);
    if (starting) {
      map._moveStart(true, false);
      requestAnimationFrame(glide);
    }
  }, { passive: false });

  function markActiveButton(country) {
    for (const button of document.querySelectorAll("[data-country]")) {
      button.classList.toggle("active", button.dataset.country === country);
    }
  }

  // On wide screens the headline covers the left of the map.
  function coveredWidth() {
    const headline = document.querySelector(".headline");
    return getComputedStyle(headline).position === "absolute" ? headline.offsetWidth * 0.93 : 0;
  }

  // The map centre that puts `point` in the middle of the part you can see.
  function visibleCentre(point, zoom) {
    return map.unproject(map.project(point, zoom).subtract([coveredWidth() / 2, 0]), zoom);
  }

  function show(country, animate) {
    let view = VIEWS[country];
    // A phone is too narrow to fit America and Asia at zoom 2.
    if (country === "World" && window.innerWidth < 768) {
      view = { center: view.center, zoom: 0.75 };
    }
    markActiveButton(country);
    if (animate && !reducedMotion) {
      map.flyTo(visibleCentre(view.center, view.zoom), view.zoom, { duration: 1.6, easeLinearity: 0.2 });
    } else {
      map.setView(visibleCentre(view.center, view.zoom), view.zoom, { animate: false });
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
    const isFirstLoad = allSpots.length === 0;
    allSpots = spots;
    for (const spot of spots) {
      updateSpot(spot);
    }
    showOutlinesIfZoomedOut(); // the counts may have just arrived
    if (isFirstLoad) {
      document.getElementById("map-message").textContent = spots.length + " stamp spots. Click a pin for details.";
    }
  }

  function focusSpot(spotId) {
    const marker = markers[spotId];
    if (!marker) return;
    markActiveButton("");
    map.setView(visibleCentre(marker.getLatLng(), 13), 13, { animate: false });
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

  // ---------- Country outlines, shown only on the zoomed-out world view ----------

  let allSpots = [];
  let outlines = null;

  function countSpots(country) {
    return allSpots.filter((spot) => spot.country === country).length;
  }

  function showOutlinesIfZoomedOut() {
    if (!outlines) return;
    if (map.getZoom() <= 3) {
      outlines.addTo(map);
      countLabels.addTo(map);
      for (const label of countLabels.getLayers()) {
        label.setContent(label.options.country + " · " + countSpots(label.options.country));
      }
    } else {
      outlines.remove();
      countLabels.remove();
    }
  }

  // Each label points a different way, so the three close neighbours in Asia do
  // not cover each other.
  const LABEL_SIDES = { Taiwan: "bottom", Japan: "top", Korea: "left", USA: "top" };
  const countLabels = L.layerGroup(
    Object.keys(LABEL_SIDES).map((country) =>
      L.tooltip({ permanent: true, direction: LABEL_SIDES[country], country: country })
        .setLatLng(VIEWS[country].center)
        .setContent(country))
  );

  async function loadOutlines() {
    try {
      const response = await fetch("data/countries.geojson");
      const data = await response.json();
      outlines = L.geoJSON(data, {
        style: { color: "#C8402F", weight: 2, fillOpacity: 0.2 },
        onEachFeature: (feature, layer) => {
          const name = feature.properties.name;
          layer.on("click", () => show(name, true));
        },
      });
      showOutlinesIfZoomedOut();
    } catch (error) {
      console.error(error); // the map works without outlines
    }
  }

  // ---------- Near me ----------

  let youMarker = null;

  function distanceText(metres) {
    return metres < 1000 ? Math.round(metres) + " m" : Math.round(metres / 1000) + " km";
  }

  // The position is used here in the browser only; it is never sent to us.
  function showNearest(position) {
    const here = L.latLng(position.coords.latitude, position.coords.longitude);
    const nearest = allSpots
      .map((spot) => ({ spot: spot, metres: map.distance(here, [spot.lat, spot.lng]) }))
      .sort((a, b) => a.metres - b.metres)
      .slice(0, 3);

    if (youMarker) youMarker.remove();
    youMarker = L.circleMarker(here, { radius: 8, color: "#FFFDF8", weight: 3, fillColor: "#1E6FD9", fillOpacity: 1 })
      .bindTooltip("You")
      .addTo(map);
    markActiveButton("");
    const points = nearest.map((entry) => [entry.spot.lat, entry.spot.lng]).concat([[here.lat, here.lng]]);
    map.fitBounds(points, { paddingTopLeft: [coveredWidth() + 40, 40], paddingBottomRight: [40, 90], maxZoom: 13 });
    document.getElementById("map-message").textContent =
      "Nearest: " + nearest.map((entry) => entry.spot.englishName + " (" + distanceText(entry.metres) + ")").join(", ");
  }

  function findNearMe() {
    const message = document.getElementById("map-message");
    if (!navigator.geolocation || !allSpots.length) {
      message.textContent = "Location is not available in this browser.";
      return;
    }
    message.textContent = "Finding you…";
    navigator.geolocation.getCurrentPosition(
      showNearest,
      () => (message.textContent = "We could not get your location. Use the country buttons instead."),
      { timeout: 10000 }
    );
  }

  map.on("zoomend", showOutlinesIfZoomedOut);
  document.getElementById("near-me").addEventListener("click", findNearMe);
  loadOutlines();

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
    coveredWidth: coveredWidth,
  };

  // Safety net: if the globe script never starts (for example the 3D library
  // did not download), uncover the page instead of leaving a dark screen.
  setTimeout(() => {
    if (!window.globeStarted) {
      document.getElementById("opening").hidden = true;
    }
  }, 6000);
})();
