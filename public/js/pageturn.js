// pageturn.js
// Responsible for making one page of the scrapbook bend as it turns. A flat
// element cannot bend, so the page is cut into narrow upright strips. Each strip
// is hinged to the one before it and turns a little, which together looks like a
// curve. Every strip has a front and a back, showing its slice of the two pages.

(function () {
  const STRIPS = 10;
  const BEND = 34; // how far the loose edge lags behind, in degrees, mid-turn

  // One face of a strip: a window onto a copy of the whole page, moved so that
  // only this strip's slice shows through.
  function face(className, page, offset, width, height) {
    const side = document.createElement("div");
    side.className = "face " + className;
    if (page) {
      const copy = page.cloneNode(true);
      copy.style.width = width + "px";
      copy.style.height = height + "px";
      copy.style.left = -offset + "px";
      side.appendChild(copy);
    }
    side.appendChild(document.createElement("i")); // the shading layer
    return side;
  }

  // Builds the leaf inside `box`. `front` and `back` are page elements to copy
  // (back may be null for a blank side). Returns a function that poses the leaf:
  // 0 lies flat on the right, 1 lies flat on the left.
  window.createLeaf = function (box, front, back, width, height) {
    box.textContent = "";
    const stripWidth = width / STRIPS;
    const strips = [];
    let parent = box;
    for (let i = 0; i < STRIPS; i++) {
      const strip = document.createElement("div");
      strip.className = "strip";
      strip.style.width = stripWidth + 0.6 + "px"; // the overlap hides the joins
      strip.style.left = i === 0 ? "0px" : stripWidth + "px";
      strip.appendChild(face("front", front, i * stripWidth, width, height));
      // Seen from behind, the strips run the other way round.
      strip.appendChild(face("back", back, (STRIPS - 1 - i) * stripWidth, width, height));
      parent.appendChild(strip);
      strips.push(strip);
      parent = strip; // the next strip hangs from this one
    }

    return function pose(progress) {
      const turn = 180 * progress;
      const lag = BEND * Math.sin(Math.PI * progress); // no bend when lying flat
      let angle = 0;
      strips.forEach((strip, i) => {
        const own = i === 0 ? -(turn + lag) : (2 * lag) / (STRIPS - 1);
        angle += own;
        strip.style.transform = "rotateY(" + own + "deg)";
        // The more upright the paper, the less light it catches.
        strip.style.setProperty("--shade", (Math.abs(Math.sin((angle * Math.PI) / 180)) * 0.45).toFixed(3));
      });
    };
  };
})();
