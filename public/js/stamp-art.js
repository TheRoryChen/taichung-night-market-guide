// stamp-art.js
// Responsible for the picture of each stamp. If the spot has a scan in
// images/stamps/ we use it. Otherwise we draw a simple round design ourselves,
// so that no real stamp artwork is copied.

(function () {
  const SIZE = 400;
  const COLOURS = { Taiwan: "#C8402F", Japan: "#23395B", Korea: "#2F6B4F", USA: "#8A5A00" };
  const drawn = {}; // spot id -> picture, so each design is drawn only once

  function ring(context, radius, width) {
    context.lineWidth = width;
    context.beginPath();
    context.arc(SIZE / 2, SIZE / 2, radius, 0, Math.PI * 2);
    context.stroke();
  }

  // Shrinks the font until the text fits inside maxWidth.
  function fitText(context, text, y, startSize, maxWidth) {
    let size = startSize;
    do {
      context.font = "bold " + size + "px 'PingFang TC', 'Noto Sans TC', sans-serif";
      size -= 2;
    } while (context.measureText(text).width > maxWidth && size > 16);
    context.fillText(text, SIZE / 2, y);
  }

  function draw(spot) {
    const canvas = document.createElement("canvas");
    canvas.width = SIZE;
    canvas.height = SIZE;
    const context = canvas.getContext("2d");
    const colour = COLOURS[spot.country] || "#23395B";
    context.strokeStyle = colour;
    context.fillStyle = colour;
    context.textAlign = "center";
    context.textBaseline = "middle";

    ring(context, 188, 14);
    ring(context, 164, 4);
    fitText(context, spot.country.toUpperCase(), 95, 30, 200);
    fitText(context, spot.localName, 200, 76, 290);
    fitText(context, spot.englishName, 275, 30, 260);
    context.fillText("★", SIZE / 2, 322);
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
