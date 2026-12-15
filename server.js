// server.js
// Responsible for the whole backend of the Taichung Night-Market guide:
//   1. Creating the two NeDB databases (stalls and passports) in ./data/
//   2. Seeding the stalls the first time the server starts (or after a wipe)
//   3. Serving the static frontend from ./public
//   4. The four REST API endpoints the Vue app talks to
//
// Known limitation: Render's free tier has no persistent disk, so ./data/ is
// wiped on every restart, redeploy and wake-up. That is why stalls are
// re-seeded whenever the stalls database is empty, and why queue reports and
// passports reset. This is accepted and documented for this class project.

const express = require("express");
const fs = require("fs");
const path = require("path");
const Datastore = require("@seald-io/nedb");

// Render tells us which port to use through the PORT environment variable.
// Locally that variable does not exist, so we fall back to 3000.
const PORT = process.env.PORT || 3000;

// ---------------------------------------------------------------------------
// Constants used for validation and scoring
// ---------------------------------------------------------------------------

const VALID_WAIT_STATUSES = ["No Wait", "15 min", "30+ min", "Sold Out"];
const POINTS_PER_STAMP = 25;
const MAX_USERNAME_LENGTH = 20;

// ---------------------------------------------------------------------------
// Databases
// ---------------------------------------------------------------------------

// data/ is git-ignored, so it does not exist on a fresh clone or a fresh
// Render deploy. NeDB would fail to write its files without the folder.
const DATA_DIR = path.join(__dirname, "data");
fs.mkdirSync(DATA_DIR, { recursive: true });

// autoload: true makes NeDB read the file from disk as soon as we create the
// datastore. Each document gets an automatic _id, which we use as the stall id.
const stallsDb = new Datastore({
  filename: path.join(DATA_DIR, "stalls.db"),
  autoload: true,
});
const passportsDb = new Datastore({
  filename: path.join(DATA_DIR, "passports.db"),
  autoload: true,
});

// ---------------------------------------------------------------------------
// Seed data
// ---------------------------------------------------------------------------

// One local SVG placeholder per category, so an image can never be broken.
// (The SVG files themselves are created in Phase 2.)
const CATEGORY_IMAGES = {
  Snacks: "/images/snacks.svg",
  Drinks: "/images/drinks.svg",
  Desserts: "/images/desserts.svg",
  "Late-Night": "/images/late-night.svg",
};

// SAMPLE DATA: the owner is still verifying these hours and prices, and the
// frontend shows a "Sample data" note. Stalls 9-11 are real shops found in
// blog posts (see REFERENCES.md); their coordinates are APPROXIMATE, taken
// from street-level OpenStreetMap geocoding, not from the exact door.
// Plain objects with no _id: NeDB adds the _id when we insert them.
const seedStalls = [
  // ---- Yizhong Street ----
  {
    name: "一中豪大雞排",
    englishName: "Crispy Giant Fried Chicken",
    market: "Yizhong Street",
    category: "Snacks",
    priceNum: 90,
    hours: "15:00–23:30",
    vegetarian: false,
    openLate: false,
    lat: 24.1492,
    lng: 120.6851,
    mustOrder: "Original giant chicken cutlet",
    description:
      "A plate-sized fried chicken cutlet, crunchy outside and juicy inside. Eat it hot while strolling.",
  },
  {
    name: "一中豐仁冰",
    englishName: "Pineapple & Red Bean Shaved Ice",
    market: "Yizhong Street",
    category: "Desserts",
    priceNum: 55,
    hours: "10:00–22:30",
    vegetarian: true,
    openLate: false,
    lat: 24.1485,
    lng: 120.6844,
    mustOrder: "Pineapple & red bean shaved ice",
    description:
      "Fluffy shaved ice topped with sweet red beans and tangy pineapple, perfect after something fried.",
  },
  {
    name: "老虎堂黑糖波霸厚鮮奶",
    englishName: "Brown Sugar Boba Milk",
    market: "Yizhong Street",
    category: "Drinks",
    priceNum: 65,
    hours: "11:00–22:30",
    vegetarian: true,
    openLate: false,
    lat: 24.1497,
    lng: 120.6855,
    mustOrder: "Brown sugar boba fresh milk",
    description:
      "Chewy tapioca pearls simmered in brown sugar, poured over cold fresh milk with tiger-stripe syrup.",
  },
  {
    name: "一中深夜炭烤豆干與甜不辣",
    englishName: "Midnight Charcoal Grilled Tofu & Tempura",
    market: "Yizhong Street",
    category: "Late-Night",
    priceNum: 80,
    hours: "18:00–01:30",
    vegetarian: true,
    openLate: true,
    lat: 24.1476,
    lng: 120.686,
    mustOrder: "Charcoal-grilled dried tofu",
    description:
      "Skewers of tofu and fried fish tempura grilled over charcoal and brushed with sweet-savoury sauce, open until the small hours.",
  },
  {
    // Real shop: 鉄板伍味 一中店, 一中街25-3號. The NT$195 price is the
    // spicy-sauce pork cutlet set from the blog post (sets are under NT$200).
    name: "鉄板伍味 一中店",
    englishName: "Teppan Wu-Wei Iron-Plate Set Meals",
    market: "Yizhong Street",
    category: "Snacks",
    priceNum: 195,
    hours: "11:00–21:30",
    vegetarian: false,
    openLate: false,
    lat: 24.1483,
    lng: 120.6848,
    mustOrder: "Spicy-sauce pork cutlet set (iron-plate noodles, free refills)",
    description:
      "A sit-down iron-plate restaurant with night-market prices: a full set with noodles, soup and drinks for under NT$200.",
  },

  // ---- Fengjia Night Market ----
  {
    name: "明倫蛋餅",
    englishName: "Sweet Scallion Egg Crepe",
    market: "Fengjia Night Market",
    category: "Snacks",
    priceNum: 50,
    hours: "15:00–01:00",
    vegetarian: true,
    openLate: true,
    lat: 24.1782,
    lng: 120.6452,
    mustOrder: "Scallion egg crepe with sweet sauce",
    description:
      "A thin, crispy-edged egg crepe folded around scallions and brushed with sweet sauce.",
  },
  {
    name: "日船章魚小丸子",
    englishName: "Crispy Takoyaki",
    market: "Fengjia Night Market",
    category: "Snacks",
    priceNum: 60,
    hours: "15:30–00:30",
    vegetarian: false,
    openLate: true,
    lat: 24.1778,
    lng: 120.6459,
    mustOrder: "Octopus takoyaki with bonito flakes",
    description:
      "Crisp on the outside and molten inside, topped with mayo, sauce and dancing bonito flakes.",
  },
  {
    name: "逢甲地瓜球",
    englishName: "Golden Crispy Sweet Potato Balls",
    market: "Fengjia Night Market",
    category: "Desserts",
    priceNum: 40,
    hours: "17:00–00:30",
    vegetarian: true,
    openLate: true,
    lat: 24.1765,
    lng: 120.6451,
    mustOrder: "Bag of sweet potato balls",
    description:
      "Hollow, golden sweet-potato balls fried to order, lightly sweet with a chewy centre.",
  },
  {
    name: "官芝霖大腸包小腸",
    englishName: "Taiwanese Sausage with Sticky Rice",
    market: "Fengjia Night Market",
    category: "Late-Night",
    priceNum: 75,
    hours: "12:00–01:00",
    vegetarian: false,
    openLate: true,
    lat: 24.1774,
    lng: 120.6456,
    mustOrder: "Grilled sausage in a sticky-rice 'bun'",
    description:
      "A grilled pork sausage tucked inside a sticky-rice sausage, loaded with pickles, peanut powder and garlic.",
  },
  {
    // Real shop: 小時厚牛排 逢甲店, 河南路二段241之5號. Steak plates run
    // NT$190-400, plus a shared salad-bar fee (about NT$130 per adult).
    name: "小時厚牛排 逢甲店",
    englishName: "Xiaoshi Thick Steak with Salad Bar",
    market: "Fengjia Night Market",
    category: "Snacks",
    priceNum: 190,
    hours: "11:00–23:00",
    vegetarian: false,
    openLate: false,
    lat: 24.1751,
    lng: 120.6492,
    mustOrder: "Entry-level steak plate with the all-you-can-eat salad bar",
    description:
      "A budget sit-down steakhouse near Fengjia. Plates start at NT$190, and a shared fee of about NT$130 adds the self-serve bar with free noodle refills.",
  },
  {
    // Real shop: 一心素食臭豆腐, 福星路461巷2號. It sells only stinky tofu,
    // vegetarian noodle soup and kimchi, and is closed on Mondays.
    name: "一心素食臭豆腐",
    englishName: "Yixin Vegetarian Stinky Tofu",
    market: "Fengjia Night Market",
    category: "Snacks",
    priceNum: 70,
    hours: "16:00–23:00 (Sat to 00:00, closed Mon)",
    vegetarian: true,
    openLate: false,
    lat: 24.1763,
    lng: 120.6462,
    mustOrder: "Stinky tofu with a bowl of vegetarian vermicelli soup",
    description:
      "A long-running Fengjia queue favourite that serves only fried stinky tofu, vegetarian vermicelli and pickled cabbage.",
  },
];

// Adds the fields that every stall shares, so the list above stays readable.
function buildStallDocument(stall) {
  return {
    ...stall,
    priceDisplay: "NT$" + stall.priceNum,
    image: CATEGORY_IMAGES[stall.category],
    waitStatus: "No Wait",
    lastUpdated: new Date().toISOString(),
  };
}

// Only seeds when the database is empty, so restarting never duplicates stalls.
async function seedIfEmpty() {
  const howManyStalls = await stallsDb.countAsync({});
  if (howManyStalls > 0) {
    console.log("Stalls database already has " + howManyStalls + " stalls, skipping seed.");
    return;
  }
  await stallsDb.insertAsync(seedStalls.map(buildStallDocument));
  console.log("Stalls database was empty, seeded " + seedStalls.length + " stalls.");
}

// ---------------------------------------------------------------------------
// Small helper functions
// ---------------------------------------------------------------------------

// Returns the trimmed username, or null if it is not valid (1-20 characters).
// Checking typeof first also stops someone sending an object like { "$ne": "" }
// that NeDB would treat as a query operator instead of a plain name.
function cleanUsername(rawUsername) {
  if (typeof rawUsername !== "string") {
    return null;
  }
  const username = rawUsername.trim();
  if (username.length < 1 || username.length > MAX_USERNAME_LENGTH) {
    return null;
  }
  return username;
}

// Points are NOT stored in the database. We work them out every time, so they
// can never get out of sync with the stamps.
function buildPassportResponse(username, stampedStallIds) {
  return {
    username: username,
    stampedStallIds: stampedStallIds,
    points: stampedStallIds.length * POINTS_PER_STAMP,
  };
}

// ---------------------------------------------------------------------------
// Express app and middleware
// ---------------------------------------------------------------------------

const app = express();

// Reads a JSON request body into req.body.
app.use(express.json());

// Serves the frontend files (index.html, css, js, images) from ./public.
app.use(express.static("public"));

// ---------------------------------------------------------------------------
// API routes
// ---------------------------------------------------------------------------

// GET /api/stalls: every stall as a JSON array.
// Sorted so the order is the same on every request (NeDB gives no guarantee).
app.get("/api/stalls", async (req, res) => {
  const stalls = await stallsDb.findAsync({}).sort({ market: 1, name: 1 });
  res.json(stalls);
});

// POST /api/stalls/:id/queue  body: { waitStatus }
// Visitors report how long the line is. We validate the status first (400),
// then check the stall exists (404), then save and return the updated stall.
app.post("/api/stalls/:id/queue", async (req, res) => {
  const waitStatus = req.body ? req.body.waitStatus : undefined;

  if (!VALID_WAIT_STATUSES.includes(waitStatus)) {
    return res.status(400).json({
      error: "waitStatus must be one of: " + VALID_WAIT_STATUSES.join(", "),
    });
  }

  const stall = await stallsDb.findOneAsync({ _id: req.params.id });
  if (!stall) {
    return res.status(404).json({ error: "Stall not found" });
  }

  // returnUpdatedDocs makes NeDB hand back the new version of the document.
  const result = await stallsDb.updateAsync(
    { _id: stall._id },
    { $set: { waitStatus: waitStatus, lastUpdated: new Date().toISOString() } },
    { returnUpdatedDocs: true }
  );
  res.json(result.affectedDocuments);
});

// GET /api/passport/:username
// A brand-new visitor gets an empty passport. It is not saved until their
// first stamp, so just looking someone up never creates a database record.
app.get("/api/passport/:username", async (req, res) => {
  const username = cleanUsername(req.params.username);
  if (!username) {
    return res.status(400).json({
      error: "username must be 1-" + MAX_USERNAME_LENGTH + " characters",
    });
  }

  const passport = await passportsDb.findOneAsync({ username: username });
  const stampedStallIds = passport ? passport.stampedStallIds : [];
  res.json(buildPassportResponse(username, stampedStallIds));
});

// POST /api/passport/stamp  body: { username, stallId }
// TOGGLES the stall: stamping a stall twice removes the stamp again.
app.post("/api/passport/stamp", async (req, res) => {
  const body = req.body || {};

  const username = cleanUsername(body.username);
  if (!username) {
    return res.status(400).json({
      error: "username must be 1-" + MAX_USERNAME_LENGTH + " characters",
    });
  }

  // stallId must be a string for the same reason as the username check above.
  if (typeof body.stallId !== "string") {
    return res.status(400).json({ error: "stallId must be a string" });
  }
  const stall = await stallsDb.findOneAsync({ _id: body.stallId });
  if (!stall) {
    return res.status(404).json({ error: "Stall not found" });
  }

  const passport = await passportsDb.findOneAsync({ username: username });
  const oldIds = passport ? passport.stampedStallIds : [];

  let newIds;
  if (oldIds.includes(stall._id)) {
    newIds = oldIds.filter((id) => id !== stall._id); // un-stamp
  } else {
    newIds = [...oldIds, stall._id]; // stamp
  }

  // upsert: true creates the passport on the first stamp, otherwise updates it.
  await passportsDb.updateAsync(
    { username: username },
    { $set: { stampedStallIds: newIds } },
    { upsert: true }
  );
  res.json(buildPassportResponse(username, newIds));
});

// Any other /api/... URL: answer with JSON instead of Express's HTML 404 page.
app.use("/api", (req, res) => {
  res.status(404).json({ error: "API route not found" });
});

// ---------------------------------------------------------------------------
// Error handler (must be last, and must take four arguments)
// ---------------------------------------------------------------------------

app.use((err, req, res, next) => {
  // express.json() throws this when the body is not valid JSON.
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ error: "Request body must be valid JSON" });
  }
  console.error(err);
  res.status(500).json({ error: "Something went wrong on the server" });
});

// ---------------------------------------------------------------------------
// Start
// ---------------------------------------------------------------------------

// Seed first, then listen, so the very first request already sees the stalls.
seedIfEmpty()
  .then(() => {
    app.listen(PORT, () => {
      console.log("Server running on http://localhost:" + PORT);
    });
  })
  .catch((err) => {
    console.error("Could not start the server:", err);
    process.exit(1);
  });
