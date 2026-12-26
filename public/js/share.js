// share.js
// Responsible for the picture of your passport that you can download or share:
// it draws your nickname, score and collected stamps onto one canvas. It only
// draws our own stamps (or your scans), never the place photos, so there are no
// photo credits to carry with it.

(function () {
  const WIDTH = 1080;
  const HEIGHT = 1350; // the 4:5 shape that social apps show without cropping
  const SERIF = "'Noto Serif TC', 'Songti TC', serif";
  const SANS = "Archivo, sans-serif";

  function loadImage(url) {
    return new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error("Could not load a stamp picture."));
      image.src = url;
    });
  }

  // The largest square cell that still fits `count` stamps in the space.
  function bestGrid(count, width, height) {
    let best = { columns: 1, cell: 0 };
    for (let columns = 1; columns <= count; columns++) {
      const rows = Math.ceil(count / columns);
      const cell = Math.min(width / columns, height / rows);
      if (cell > best.cell) best = { columns: columns, cell: cell };
    }
    return best;
  }

  // details: { username, points, rank, total, images: [stamp picture addresses] }
  // Returns the finished picture as a PNG file.
  async function make(details) {
    await document.fonts.ready;
    const images = await Promise.all(details.images.map(loadImage));

    const canvas = document.createElement("canvas");
    canvas.width = WIDTH;
    canvas.height = HEIGHT;
    const context = canvas.getContext("2d");

    context.fillStyle = "#14235C";
    context.fillRect(0, 0, WIDTH, HEIGHT);
    context.fillStyle = "#F9F7F0";
    context.fillRect(40, 40, WIDTH - 80, HEIGHT - 80);
    context.fillStyle = "#E2331A";
    context.fillRect(40, 40, WIDTH - 80, 22);

    context.textAlign = "center";
    context.fillStyle = "#14235C";
    context.font = "900 100px " + SERIF;
    context.fillText("集章之旅", WIDTH / 2, 190);
    context.font = "800 46px " + SANS;
    context.fillText(details.username + "'s passport", WIDTH / 2, 265, WIDTH - 160);
    context.font = "500 32px " + SANS;
    context.fillText(images.length + " of " + details.total + " stamps, " + details.points + " points, " + details.rank, WIDTH / 2, 322, WIDTH - 160);

    const area = { x: 80, y: 370, width: WIDTH - 160, height: 880 };
    const grid = bestGrid(images.length, area.width, area.height);
    const cell = Math.min(grid.cell, 430); // a few stamps should not be giant
    const rows = Math.ceil(images.length / grid.columns);
    const top = area.y + (area.height - rows * cell) / 2;

    context.globalCompositeOperation = "multiply"; // ink soaks into the paper
    images.forEach((image, index) => {
      const row = Math.floor(index / grid.columns);
      const inRow = Math.min(grid.columns, images.length - row * grid.columns);
      const x = WIDTH / 2 - (inRow * cell) / 2 + (index % grid.columns) * cell + cell / 2;
      const y = top + row * cell + cell / 2;
      context.save();
      context.translate(x, y);
      context.rotate((((index * 37) % 17) - 8) * (Math.PI / 180)); // stamped by hand
      context.drawImage(image, -cell * 0.46, -cell * 0.46, cell * 0.92, cell * 0.92);
      context.restore();
    });
    context.globalCompositeOperation = "source-over";

    context.font = "600 26px " + SANS;
    context.fillStyle = "#6B7088";
    context.fillText("Stamp Trail", WIDTH / 2, HEIGHT - 70);

    return new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
  }

  window.PassportPicture = { make: make };
})();
