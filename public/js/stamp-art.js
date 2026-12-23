// stamp-art.js
// Responsible for the picture of each stamp. If the spot has a scan in
// images/stamps/ we use it. Otherwise we draw our own round design on a canvas,
// so no real stamp artwork is copied: the name around the ring, a small picture
// for the kind of place, and patchy ink like a real rubber stamp.

(function () {
  const SIZE = 640;
  const MID = SIZE / 2;
  const COLOURS = { Taiwan: "#C62F18", Japan: "#1B2A6B", Korea: "#1F5C46", USA: "#6A2C70" };
  const FONT = "'Songti TC', 'Noto Serif TC', 'Hiragino Mincho ProN', 'AppleMyungjo', serif";
  const drawn = {}; // spot id -> picture, so each design is drawn only once

  function ring(context, radius, width) {
    context.lineWidth = width;
    context.beginPath();
    context.arc(MID, MID, radius, 0, Math.PI * 2);
    context.stroke();
  }

  // Writes text along a circle, one letter at a time, centred on the top (or the
  // bottom) of the stamp.
  function arcText(context, text, radius, atTop) {
    const letters = [...text];
    context.font = "bold 40px " + FONT;
    const gap = 7;
    const widths = letters.map((letter) => context.measureText(letter).width + gap);
    const total = widths.reduce((sum, width) => sum + width, 0) / radius;
    const squeeze = Math.min(1, 2.5 / total); // long names get narrower
    let angle = (-total * squeeze) / 2;
    for (let i = 0; i < letters.length; i++) {
      const step = (widths[i] / radius) * squeeze;
      angle += step / 2;
      context.save();
      context.translate(MID, MID);
      context.rotate(atTop ? angle : -angle);
      context.translate(0, atTop ? -radius : radius);
      context.scale(squeeze, 1);
      context.fillText(letters[i], 0, 0);
      context.restore();
      angle += step / 2;
    }
  }

  // A small picture: a train, a temple roof or mountains.
  function icon(context, type) {
    context.save();
    context.translate(MID, 228);
    context.lineWidth = 9;
    context.lineJoin = "round";
    context.lineCap = "round";
    context.beginPath();
    if (type === "Station") {
      context.roundRect(-58, -62, 116, 96, 26);
      context.moveTo(-34, -30);
      context.lineTo(34, -30);
      context.moveTo(-34, 36);
      context.lineTo(-52, 66);
      context.moveTo(34, 36);
      context.lineTo(52, 66);
      context.stroke();
      context.beginPath();
      context.arc(-28, 8, 9, 0, Math.PI * 2);
      context.arc(28, 8, 9, 0, Math.PI * 2);
      context.fill();
    } else if (type === "Heritage") {
      context.moveTo(-100, -12);
      context.quadraticCurveTo(-40, -22, -22, -62);
      context.lineTo(22, -62);
      context.quadraticCurveTo(40, -22, 100, -12);
      context.closePath();
      for (const x of [-56, -20, 20, 56]) {
        context.moveTo(x, -12);
        context.lineTo(x, 46);
      }
      context.moveTo(-84, 56);
      context.lineTo(84, 56);
      context.stroke();
    } else {
      context.moveTo(-108, 52);
      context.lineTo(-40, -46);
      context.lineTo(-8, -2);
      context.lineTo(30, -66);
      context.lineTo(108, 52);
      context.closePath();
      context.stroke();
      context.beginPath();
      context.arc(-70, -50, 17, 0, Math.PI * 2);
      context.stroke();
    }
    context.restore();
  }

  // Shrinks the font until the text fits inside maxWidth.
  function fitText(context, text, y, startSize, maxWidth) {
    let size = startSize;
    do {
      context.font = "900 " + size + "px " + FONT;
      size -= 2;
    } while (context.measureText(text).width > maxWidth && size > 24);
    context.fillText(text, MID, y);
  }

  // The same "random" numbers every time for the same spot, so a stamp does not
  // change its ink marks on every visit.
  function seededRandom(text) {
    let seed = 7;
    for (const letter of text) seed = (seed * 31 + letter.charCodeAt(0)) % 2147483647;
    return function () {
      seed = (seed * 48271) % 2147483647;
      return seed / 2147483647;
    };
  }

  // Real stamps never ink evenly: we erase tiny specks and a few soft patches.
  function wearTheInk(context, random) {
    context.globalCompositeOperation = "destination-out";
    for (let i = 0; i < 2600; i++) {
      context.globalAlpha = 0.3 + random() * 0.6;
      context.beginPath();
      context.arc(random() * SIZE, random() * SIZE, random() * 2.6, 0, Math.PI * 2);
      context.fill();
    }
    for (let i = 0; i < 9; i++) {
      const x = random() * SIZE;
      const y = random() * SIZE;
      const radius = 40 + random() * 110;
      const patch = context.createRadialGradient(x, y, 0, x, y, radius);
      patch.addColorStop(0, "rgba(0,0,0,0.5)");
      patch.addColorStop(1, "rgba(0,0,0,0)");
      context.globalAlpha = 1;
      context.fillStyle = patch;
      context.fillRect(0, 0, SIZE, SIZE);
    }
  }

  function draw(spot) {
    const canvas = document.createElement("canvas");
    canvas.width = SIZE;
    canvas.height = SIZE;
    const context = canvas.getContext("2d");
    const colour = COLOURS[spot.country] || "#1B2A6B";
    context.strokeStyle = colour;
    context.fillStyle = colour;
    context.textAlign = "center";
    context.textBaseline = "middle";

    ring(context, 302, 20);
    ring(context, 280, 5);
    ring(context, 204, 5);
    arcText(context, spot.englishName.toUpperCase(), 242, true);
    arcText(context, spot.country.toUpperCase(), 242, false);
    for (const side of [-242, 242]) {
      context.font = "32px " + FONT;
      context.fillText("✦", MID + side, MID);
    }
    icon(context, spot.type);
    fitText(context, spot.localName, 368, 104, 348);
    context.fillRect(MID - 90, 430, 180, 6);
    wearTheInk(context, seededRandom(spot._id));
    return canvas.toDataURL("image/png");
  }

  window.StampArt = {
    url: function (spot) {
      if (spot.hasScan) {
        return "images/stamps/" + spot._id + ".png";
      }
      if (!drawn[spot._id]) {
        drawn[spot._id] = draw(spot);
      }
      return drawn[spot._id];
    },
  };
})();
