// server.js
// Responsible for the whole backend of Stamp Trail:
//   1. Three NeDB databases in ./data/: spots, passports and scrapbook items
//   2. Seeding the spots from seed/spots.json when the database is empty
//   3. Serving the frontend from ./public and uploaded photos from ./data/uploads
//   4. The nine REST API routes the Vue app talks to
//
// Known limitation: Render's free tier has no persistent disk, so ./data/ is
// wiped on restart or after idle time. Spots are re-seeded; ink reports,
// passports and uploads start again. This is accepted for a class project.
//
// There is no login. Anyone who knows a nickname can see and change that
// person's passport and scrapbook.

const express = require("express");
const multer = require("multer");
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const Datastore = require("@seald-io/nedb");

// Render tells us which port to use. Locally we fall back to 3000.
const PORT = process.env.PORT || 3000;

// ---------------------------------------------------------------------------
// Constants used for validation and scoring
// ---------------------------------------------------------------------------

// "Unknown" is not in this list: a visitor cannot report that they don't know.
const VALID_INK_STATUSES = ["Good", "Faded", "Dry", "Missing"];
const VALID_ITEM_KINDS = ["stamp", "ticket", "photo"];
const POINTS_PER_STAMP = 25;
const MAX_USERNAME_LENGTH = 20;
const MAX_TITLE_LENGTH = 60;
const MAX_NOTE_LENGTH = 200;
const MAX_ITEMS_PER_USER = 30;
const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
const USERNAME_ERROR = "username must be 1-" + MAX_USERNAME_LENGTH + " characters";

// ---------------------------------------------------------------------------
// Folders and databases
// ---------------------------------------------------------------------------

// data/ is git-ignored, so it does not exist on a fresh clone or deploy.
const DATA_DIR = path.join(__dirname, "data");
const UPLOAD_DIR = path.join(DATA_DIR, "uploads");
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

function openDatabase(fileName) {
  return new Datastore({ filename: path.join(DATA_DIR, fileName), autoload: true });
}

const spotsDb = openDatabase("spots.db");
const passportsDb = openDatabase("passports.db");
const scrapbookDb = openDatabase("scrapbook.db");

// Only fills an empty database, so ink reports survive a normal restart.
async function seedIfEmpty() {
  const count = await spotsDb.countAsync({});
  if (count > 0) {
    return;
  }

  const seedFile = path.join(__dirname, "seed", "spots.json");
  const spots = JSON.parse(fs.readFileSync(seedFile, "utf8"));
  for (const spot of spots) {
    // Every spot starts with no report. The site never invents one.
    spot.inkStatus = "Unknown";
    spot.inkUpdated = null;
    await spotsDb.insertAsync(spot);
  }
  console.log("Seeded " + spots.length + " stamp spots");
}

// A ready-made passport and scrapbook under the nickname "demo", so there is
// something to look at even right after Render has wiped the data.
async function seedDemoIfEmpty() {
  const passports = await passportsDb.countAsync({});
  const items = await scrapbookDb.countAsync({});
  if (passports > 0 || items > 0) {
    return;
  }

  const seedDir = path.join(__dirname, "seed");
  const demo = JSON.parse(fs.readFileSync(path.join(seedDir, "demo.json"), "utf8"));
  // Give the demo visits their pictures, under new file names like real uploads.
  for (const visit of Object.values(demo.visits)) {
    if (!visit.photo) continue;
    const photoName = crypto.randomUUID() + ".jpg";
    await fs.promises.copyFile(path.join(seedDir, "demo", visit.photo), path.join(UPLOAD_DIR, photoName));
    visit.photo = photoName;
  }
  await passportsDb.insertAsync({ username: demo.username, collectedSpotIds: demo.collectedSpotIds, visits: demo.visits });
  for (const item of demo.items) {
    const fileName = crypto.randomUUID() + ".jpg";
    await fs.promises.copyFile(path.join(seedDir, "demo", item.file), path.join(UPLOAD_DIR, fileName));
    await scrapbookDb.insertAsync({
      username: demo.username,
      kind: item.kind,
      title: item.title,
      note: item.note,
      spotId: item.spotId,
      fileName: fileName,
      date: item.date,
      createdAt: new Date().toISOString(),
    });
  }
  console.log("Seeded the demo scrapbook");
}

// ---------------------------------------------------------------------------
// Small helper functions
// ---------------------------------------------------------------------------

// Returns the trimmed text, or null if it is not a string of an allowed length.
// Checking typeof first also stops someone sending an object like { "$ne": "" }
// that NeDB would treat as a query operator instead of a plain value.
function cleanText(rawText, minLength, maxLength) {
  if (typeof rawText !== "string") {
    return null;
  }
  const text = rawText.trim();
  if (text.length < minLength || text.length > maxLength) {
    return null;
  }
  return text;
}

function cleanUsername(rawUsername) {
  return cleanText(rawUsername, 1, MAX_USERNAME_LENGTH);
}

// The file name of this spot's scanned stamp, or null if there is none.
// Checked on every request, so a scan added while the server runs shows up.
function findScan(spotId) {
  const names = [".png", ".jpg", ".jpeg"].map((ending) => spotId + ending);
  return names.find((name) => fs.existsSync(path.join(__dirname, "public", "images", "stamps", name))) || null;
}

async function findSpot(spotId) {
  if (typeof spotId !== "string") {
    return null;
  }
  return spotsDb.findOneAsync({ _id: spotId });
}

// A visit date looks like 2026-12-26. It must be a real day, and not in the
// future (one day of slack, because Taiwan is ahead of the server's clock).
function cleanDate(rawDate) {
  if (typeof rawDate !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(rawDate)) {
    return null;
  }
  const day = new Date(rawDate + "T00:00:00Z");
  // JavaScript turns 30 February into 2 March, so check it comes back the same.
  if (Number.isNaN(day.getTime()) || !day.toISOString().startsWith(rawDate)) {
    return null;
  }
  return day.getTime() <= Date.now() + 24 * 60 * 60 * 1000 ? rawDate : null;
}

// Points are not stored. We work them out every time, so they can never get out
// of step with the collected stamps. "visits" holds the date, note and picture of
// each. The browser gets the picture's address, not its file name on our disk.
function buildPassportResponse(username, passport) {
  const visits = {};
  for (const [spotId, visit] of Object.entries(passport.visits || {})) {
    visits[spotId] = {
      date: visit.date,
      note: visit.note || "",
      photoUrl: visit.photo ? "/uploads/" + visit.photo : null,
    };
  }
  return {
    username: username,
    collectedSpotIds: passport.collectedSpotIds,
    visits: visits,
    points: passport.collectedSpotIds.length * POINTS_PER_STAMP,
  };
}

// No passport in the database simply means nothing collected yet.
async function getPassport(username) {
  const passport = await passportsDb.findOneAsync({ username: username });
  return passport || { collectedSpotIds: [], visits: {} };
}

// Collecting a stamp that is already collected removes it (and vice versa).
// We change just this one stamp ($addToSet / $pull) instead of saving the whole
// list. Saving the whole list lost stamps when two requests arrived together,
// because the second one overwrote the first.
// A new stamp remembers the day; removing a stamp also forgets its note and
// deletes its picture.
async function toggleStamp(username, spotId, date) {
  const passport = await getPassport(username);
  let change;
  let oldPhoto = null;
  if (passport.collectedSpotIds.includes(spotId)) {
    oldPhoto = photoOfVisit(passport, spotId);
    change = { $pull: { collectedSpotIds: spotId }, $unset: { ["visits." + spotId]: true } };
  } else {
    change = { $addToSet: { collectedSpotIds: spotId } };
    if (date) change.$set = { ["visits." + spotId]: { date: date, note: "" } };
  }
  // upsert: true creates the passport on the first stamp.
  await passportsDb.updateAsync({ username: username }, change, { upsert: true });
  await deleteUpload(oldPhoto);
}

// The file name of the picture kept with one stamp, or null.
function photoOfVisit(passport, spotId) {
  const visit = (passport.visits || {})[spotId];
  return (visit && visit.photo) || null;
}

// We choose the file name ourselves. Using the visitor's name for the file
// could overwrite other files.
async function saveUpload(buffer) {
  const fileName = crypto.randomUUID() + ".jpg";
  await fs.promises.writeFile(path.join(UPLOAD_DIR, fileName), buffer);
  return fileName;
}

async function deleteUpload(fileName) {
  if (!fileName) return;
  // force: true means "no error if the file is already gone".
  await fs.promises.rm(path.join(UPLOAD_DIR, fileName), { force: true });
}

// Every JPEG file starts with these three bytes. The file name and the type the
// browser claims can both be faked, so we look inside the file.
function isJpeg(buffer) {
  return buffer.length > 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
}

// What the browser gets for one scrapbook item: the image address, not the
// file name on our disk.
function buildItemResponse(item) {
  return {
    _id: item._id,
    kind: item.kind,
    title: item.title,
    note: item.note,
    spotId: item.spotId,
    createdAt: item.createdAt,
    date: item.date || item.createdAt.slice(0, 10),
    imageUrl: "/uploads/" + item.fileName,
  };
}

// ---------------------------------------------------------------------------
// Express app and middleware
// ---------------------------------------------------------------------------

const app = express();

// So routes can read req.body when the Vue app sends JSON.
app.use(express.json());

app.use(express.static(path.join(__dirname, "public")));
app.use("/uploads", express.static(UPLOAD_DIR));

// Multer reads file uploads. We keep the file in memory so that we can check it
// before anything is written to disk.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_IMAGE_BYTES, files: 1, fields: 10 },
});

// ---------------------------------------------------------------------------
// Spots and ink reports
// ---------------------------------------------------------------------------

// Sorted so the order is the same every time (NeDB gives no order guarantee).
app.get("/api/spots", async (req, res) => {
  const spots = await spotsDb.findAsync({}).sort({ country: 1, englishName: 1 });
  for (const spot of spots) {
    spot.scanFile = findScan(spot._id);
  }
  res.json(spots);
});

app.post("/api/spots/:id/ink", async (req, res) => {
  // Express 5 leaves req.body undefined when no JSON was sent.
  const body = req.body || {};
  if (!VALID_INK_STATUSES.includes(body.inkStatus)) {
    return res.status(400).json({
      error: "inkStatus must be one of: " + VALID_INK_STATUSES.join(", "),
    });
  }

  const spot = await findSpot(req.params.id);
  if (!spot) {
    return res.status(404).json({ error: "Spot not found" });
  }

  const result = await spotsDb.updateAsync(
    { _id: spot._id },
    { $set: { inkStatus: body.inkStatus, inkUpdated: new Date().toISOString() } },
    { returnUpdatedDocs: true }
  );
  const updated = result.affectedDocuments;
  updated.scanFile = findScan(updated._id);
  res.json(updated);
});

// ---------------------------------------------------------------------------
// Passport
// ---------------------------------------------------------------------------

// Looking someone up does not create a record; the first stamp does.
app.get("/api/passport/:username", async (req, res) => {
  const username = cleanUsername(req.params.username);
  if (!username) {
    return res.status(400).json({ error: USERNAME_ERROR });
  }

  res.json(buildPassportResponse(username, await getPassport(username)));
});

app.post("/api/passport/collect", async (req, res) => {
  const body = req.body || {};
  const username = cleanUsername(body.username);
  if (!username) {
    return res.status(400).json({ error: USERNAME_ERROR });
  }

  const spot = await findSpot(body.spotId);
  if (!spot) {
    return res.status(404).json({ error: "Spot not found" });
  }

  // The date is optional. The browser sends it because it knows your time zone.
  await toggleStamp(username, spot._id, cleanDate(body.date));
  res.json(buildPassportResponse(username, await getPassport(username)));
});

// Saves when you got a stamp and a short note about it.
app.post("/api/passport/visit", async (req, res) => {
  const body = req.body || {};
  const username = cleanUsername(body.username);
  if (!username) {
    return res.status(400).json({ error: USERNAME_ERROR });
  }
  const spot = await findSpot(body.spotId);
  if (!spot) {
    return res.status(404).json({ error: "Spot not found" });
  }
  const date = cleanDate(body.date);
  if (!date) {
    return res.status(400).json({ error: "date must be a real day, not in the future" });
  }
  const note = cleanText(body.note || "", 0, MAX_NOTE_LENGTH);
  if (note === null) {
    return res.status(400).json({ error: "note must be at most " + MAX_NOTE_LENGTH + " characters" });
  }
  const passport = await getPassport(username);
  if (!passport.collectedSpotIds.includes(spot._id)) {
    return res.status(400).json({ error: "Collect this stamp first" });
  }

  await passportsDb.updateAsync({ username: username }, {
    // Only these two, so the visit keeps its picture.
    $set: { ["visits." + spot._id + ".date"]: date, ["visits." + spot._id + ".note"]: note },
  });
  res.json(buildPassportResponse(username, await getPassport(username)));
});

// The picture that goes with a stamp. A new one replaces the old one.
app.post("/api/passport/photo", upload.single("image"), async (req, res) => {
  const body = req.body || {};
  const username = cleanUsername(body.username);
  if (!username) {
    return res.status(400).json({ error: USERNAME_ERROR });
  }
  const spot = await findSpot(body.spotId);
  if (!spot) {
    return res.status(404).json({ error: "Spot not found" });
  }
  if (!req.file || !isJpeg(req.file.buffer)) {
    return res.status(400).json({ error: "image must be a JPEG file" });
  }
  const passport = await getPassport(username);
  if (!passport.collectedSpotIds.includes(spot._id)) {
    return res.status(400).json({ error: "Collect this stamp first" });
  }

  const fileName = await saveUpload(req.file.buffer);
  await passportsDb.updateAsync({ username: username }, { $set: { ["visits." + spot._id + ".photo"]: fileName } });
  await deleteUpload(photoOfVisit(passport, spot._id));
  res.json(buildPassportResponse(username, await getPassport(username)));
});

// ---------------------------------------------------------------------------
// Scrapbook
// ---------------------------------------------------------------------------

app.get("/api/scrapbook/:username", async (req, res) => {
  const username = cleanUsername(req.params.username);
  if (!username) {
    return res.status(400).json({ error: USERNAME_ERROR });
  }

  const items = await scrapbookDb.findAsync({ username: username }).sort({ createdAt: 1 });
  res.json(items.map(buildItemResponse));
});

// The form sends the text fields plus one file called "image".
app.post("/api/scrapbook", upload.single("image"), async (req, res) => {
  const body = req.body || {};

  const username = cleanUsername(body.username);
  if (!username) {
    return res.status(400).json({ error: USERNAME_ERROR });
  }
  if (!VALID_ITEM_KINDS.includes(body.kind)) {
    return res.status(400).json({ error: "kind must be one of: " + VALID_ITEM_KINDS.join(", ") });
  }
  const title = cleanText(body.title, 1, MAX_TITLE_LENGTH);
  if (!title) {
    return res.status(400).json({ error: "title must be 1-" + MAX_TITLE_LENGTH + " characters" });
  }
  const note = cleanText(body.note || "", 0, MAX_NOTE_LENGTH);
  if (note === null) {
    return res.status(400).json({ error: "note must be at most " + MAX_NOTE_LENGTH + " characters" });
  }

  // spotId is optional: a ticket or holiday photo need not belong to a spot.
  let spotId = null;
  if (body.spotId) {
    const spot = await findSpot(body.spotId);
    if (!spot) {
      return res.status(404).json({ error: "Spot not found" });
    }
    spotId = spot._id;
  }

  // The day it is from, which decides where it sits in the book. Optional.
  const date = body.date ? cleanDate(body.date) : null;
  if (body.date && !date) {
    return res.status(400).json({ error: "date must be a real day, not in the future" });
  }

  if (!req.file || !isJpeg(req.file.buffer)) {
    return res.status(400).json({ error: "image must be a JPEG file" });
  }

  const itemCount = await scrapbookDb.countAsync({ username: username });
  if (itemCount >= MAX_ITEMS_PER_USER) {
    return res.status(400).json({ error: "Scrapbook is full (" + MAX_ITEMS_PER_USER + " items)" });
  }

  const fileName = await saveUpload(req.file.buffer);
  const item = await scrapbookDb.insertAsync({
    username: username,
    kind: body.kind,
    title: title,
    note: note,
    spotId: spotId,
    fileName: fileName,
    date: date,
    createdAt: new Date().toISOString(),
  });
  res.status(201).json(buildItemResponse(item));
});

// The nickname must match the item's owner: /api/scrapbook/abc?username=Rory
app.delete("/api/scrapbook/:id", async (req, res) => {
  const username = cleanUsername(req.query.username);
  if (!username) {
    return res.status(400).json({ error: USERNAME_ERROR });
  }

  const item = await scrapbookDb.findOneAsync({ _id: req.params.id, username: username });
  if (!item) {
    return res.status(404).json({ error: "Item not found" });
  }

  await scrapbookDb.removeAsync({ _id: item._id }, {});
  await deleteUpload(item.fileName);
  res.json({ deleted: item._id });
});

// ---------------------------------------------------------------------------
// Error handler (must be last, and must take four arguments)
// ---------------------------------------------------------------------------

app.use((err, req, res, next) => {
  // express.json() throws this when the body is not valid JSON.
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ error: "Request body must be valid JSON" });
  }
  // Multer throws this for a file that is too big or too many fields.
  if (err instanceof multer.MulterError) {
    return res.status(400).json({ error: "Upload refused: " + err.message });
  }
  console.error(err);
  res.status(500).json({ error: "Something went wrong on the server" });
});

// ---------------------------------------------------------------------------
// Start
// ---------------------------------------------------------------------------

// Seed first, then listen, so the first request already sees the spots.
async function startServer() {
  await seedIfEmpty();
  await seedDemoIfEmpty();
  // Express 5 passes an error here when the port is taken, usually by an older
  // copy of this server. Without this check we would claim to be running.
  app.listen(PORT, (error) => {
    if (error) {
      console.error("Could not start the server on port " + PORT + ": " + error.message);
      process.exit(1);
    }
    console.log("Server running on http://localhost:" + PORT);
  });
}

startServer();
