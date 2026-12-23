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
const USERNAME_ERROR = "username must be 1-" + MAX_USERNAME_LENGTH + " characters";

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

// STALL DATA, made as real as I could find (checked on 2026-12-16):
//   - lat/lng: the exact pin of each shop on its Google Maps place page.
//   - hours: the weekly opening hours shown on that same Google Maps page.
//   - priceNum: the price of the "mustOrder" dish, from the source named in each
//     stall's comment (all listed in REFERENCES.md). Prices change, so the
//     frontend still shows the "Sample data" note.
//   - image: a freely licensed photo of the dish (credits in REFERENCES.md and in
//     the page footer). These are photos of the DISH, not of the shop itself.
// All eleven stalls are real shops (checked on 2026-12-16). Two of them replaced
// earlier made-up examples; the comment on each says what it replaced.
// Plain objects with no _id: NeDB adds the _id when we insert them.
const seedStalls = [
  // ---- Yizhong Street ----
  {
    // Price: NT$90 for the giant cutlet (blog posts from 2024).
    name: "一中豪大雞排",
    englishName: "Crispy Giant Fried Chicken",
    market: "Yizhong Street",
    category: "Snacks",
    priceNum: 90,
    hours: "Tue–Fri 15:00–23:00, Sat 12:30–23:00, closed Sun & Mon",
    vegetarian: false,
    openLate: false,
    lat: 24.149027,
    lng: 120.684818,
    image: "/images/fried-chicken.jpg",
    mustOrder: "Giant fried chicken cutlet",
    description:
      "A plate-sized fried chicken cutlet, crunchy outside and juicy inside. Eat it hot while strolling.",
  },
  {
    // Price: NT$45 for the standard bowl (blog from July 2024; a 2020 blog said NT$40).
    name: "一中豐仁冰",
    englishName: "Fengren Sour Plum Shaved Ice",
    market: "Yizhong Street",
    category: "Desserts",
    priceNum: 45,
    hours: "12:00–22:00, closed Tue",
    vegetarian: true,
    openLate: false,
    lat: 24.148926,
    lng: 120.686612,
    image: "/images/shaved-ice.jpg",
    mustOrder: "Fengren ice: sour plum ice, honey beans and milk ice cream",
    description:
      "A Taichung classic for about 70 years: shaved ice with sour plum syrup, sweet honey beans and scoops of milk ice cream.",
  },
  {
    // Replaces the old stall 3 (Tiger Sugar), whose Yizhong Street branch is
    // permanently closed on Google Maps. Real shop: 一中鳳梅冰, No. 83-1 Yizhong St.
    // Hours and pin: Google Maps. Price: NT$40 for a large pearl or grass-jelly
    // milk tea (the newest article I found, about 4 months old; older articles said
    // NT$25, a long-running special).
    name: "一中鳳梅冰",
    englishName: "Fengmei Ice Pearl Milk Tea",
    market: "Yizhong Street",
    category: "Drinks",
    priceNum: 40,
    hours: "09:00–22:30",
    vegetarian: true,
    openLate: false,
    lat: 24.14931,
    lng: 120.684907,
    image: "/images/boba-milk.jpg",
    mustOrder: "Pearl milk tea or grass-jelly milk tea, large cup",
    description:
      "A small old-style drink stall on Yizhong Street, known for cheap milk teas with pearls or grass jelly, served in retro flower-patterned cups.",
  },
  {
    // Replaces the old stall 4, which was not a real shop. Real shop: 鍋湯滙24H
    // (台中一中), No. 30 Yucai N Rd, about 450 m north of the middle of Yizhong
    // Street. Open 24 hours (Google Maps). Price: NT$170 for the original pork hot
    // pot (recent Uber Eats menu; a 2024 review said NT$160). The self-serve bar
    // is included in the price.
    name: "鍋湯滙24H(台中一中)",
    englishName: "Guo Tang Hui 24H Pork Hot Pot",
    market: "Yizhong Street",
    category: "Late-Night",
    priceNum: 170,
    hours: "Open 24 hours",
    vegetarian: false,
    openLate: true,
    lat: 24.152217,
    lng: 120.687227,
    image: "/images/hot-pot.jpg",
    mustOrder: "Original pork hot pot, with the free self-serve bar",
    description:
      "A single-person hot pot restaurant that never closes, just north of Yizhong Street. Every pot comes with an all-you-can-eat bar of noodles, rice, drinks, ice cream and popcorn.",
  },
  {
    // Replaces the old stall 5 (鉄板伍味), which Google Maps shows as permanently
    // closed. Real shop: ADD coffee (艾得咖啡) 一中總店, No. 81-1 Taiping Rd.
    // Hours and pin: Google Maps. Price: NT$60 for a large Double-Q milk tea
    // (blog from 2022, the oldest source here, so it may have gone up).
    name: "艾得咖啡 一中總店",
    englishName: "ADD Coffee Double-Q Milk Tea",
    market: "Yizhong Street",
    category: "Drinks",
    priceNum: 60,
    hours: "10:00–22:10 (Fri & Sat until 22:40)",
    vegetarian: true,
    openLate: false,
    lat: 24.148015,
    lng: 120.683949,
    image: "/images/milk-tea.jpg",
    mustOrder: "Double-Q milk tea (tapioca pearls and jelly), large",
    description:
      "A Yizhong Street drink shop that has been going for over ten years, known for its Double-Q milk tea with chewy tapioca pearls and jelly.",
  },

  // ---- Fengjia Night Market ----
  {
    // Price: NT$50 for the egg crepe (Fengjia food guide dated 2026-11-17).
    name: "明倫蛋餅",
    englishName: "Minglun Egg Crepe",
    market: "Fengjia Night Market",
    category: "Snacks",
    priceNum: 50,
    hours: "Mon–Fri 16:00–00:00, Sat 11:30–00:30, Sun 11:30–00:00",
    vegetarian: true,
    openLate: true,
    lat: 24.176004,
    lng: 120.645287,
    image: "/images/egg-crepe.jpg",
    mustOrder: "Egg crepe with the house sweet-and-spicy sauce",
    description:
      "The stall sells one thing, a pan-fried egg crepe made to order, finished with your choice of sauce.",
  },
  {
    // The Fengjia flagship (逢甲總店), No. 13 Wenhua Rd.
    // Price: NT$60 for 6 pieces (Fengjia food guide dated 2026-11-17).
    name: "日船章魚小丸子",
    englishName: "Ri Chuan Takoyaki",
    market: "Fengjia Night Market",
    category: "Snacks",
    priceNum: 60,
    hours: "15:45–00:00 (Fri to 00:30, Sat 15:15–00:30, Sun from 15:15)",
    vegetarian: false,
    openLate: true,
    lat: 24.175887,
    lng: 120.645345,
    image: "/images/takoyaki.jpg",
    mustOrder: "Takoyaki, 6 pieces",
    description:
      "The flagship of a Taichung takoyaki chain: crisp outside, soft inside, topped with sauce, mayo and bonito flakes.",
  },
  {
    // The Fengjia stall opposite No. 81 Wenhua Rd (shown as "Feng Chia sweet
    // potato ball" on Google Maps). There is a second 溫家 branch in Longjing
    // District, which is NOT this one. Price: NT$50 for 10 balls (Fengjia food
    // guide dated 2026-11-17); plum powder costs NT$10 extra.
    name: "溫家地瓜球",
    englishName: "Wen Family Sweet Potato Balls",
    market: "Fengjia Night Market",
    category: "Desserts",
    priceNum: 50,
    hours: "Mon–Thu 16:30–00:30, Fri 16:30–01:30, Sat 15:30–01:30, Sun 15:30–00:30",
    vegetarian: true,
    openLate: true,
    lat: 24.178006,
    lng: 120.646608,
    image: "/images/sweet-potato-balls.jpg",
    mustOrder: "Small portion of 10 sweet potato balls",
    description:
      "A long-running Fengjia stall that fries chewy sweet potato balls to order, often with a queue.",
  },
  {
    // Price: NT$75 (Fengjia food guide dated 2026-11-17).
    name: "官芝霖大腸包小腸",
    englishName: "Guan Zhilin Sausage in Sticky Rice",
    market: "Fengjia Night Market",
    category: "Late-Night",
    priceNum: 75,
    hours: "12:00–00:00 (Sat until 01:00)",
    vegetarian: false,
    openLate: true,
    lat: 24.179006,
    lng: 120.645625,
    image: "/images/sausage.jpg",
    mustOrder: "Grilled sausage in a sticky-rice sausage, garlic flavour",
    description:
      "A grilled pork sausage tucked inside a sticky-rice sausage, with pickled radish omelette, pickled greens and cucumber.",
  },
  {
    // Real shop: 小時厚牛排 逢甲店, 河南路二段241之5號. Steak plates run
    // NT$190-350 (blog and news articles from 2024-2025), plus a shared salad-bar
    // fee (about NT$130 per adult). Hours: Google Maps.
    name: "小時厚牛排 逢甲店",
    englishName: "Xiaoshi Thick Steak with Salad Bar",
    market: "Fengjia Night Market",
    category: "Snacks",
    priceNum: 190,
    hours: "11:00–23:00",
    vegetarian: false,
    openLate: false,
    lat: 24.174517,
    lng: 120.648607,
    image: "/images/steak.jpg",
    mustOrder: "Entry-level steak plate with the all-you-can-eat salad bar",
    description:
      "A budget sit-down steakhouse near Fengjia. Plates start at NT$190, and a shared fee of about NT$130 adds the self-serve bar with free noodle refills.",
  },
  {
    // Real shop: 一心素食臭豆腐, 福星路461巷2號. It sells only stinky tofu,
    // vegetarian noodle soup and kimchi. Price: NT$70 (Fengjia food guide dated
    // 2026-11-17).
    name: "一心素食臭豆腐",
    englishName: "Yixin Vegetarian Stinky Tofu",
    market: "Fengjia Night Market",
    category: "Snacks",
    priceNum: 70,
    hours: "Tue–Thu & Sun 16:00–23:00, Fri & Sat 16:00–00:00, closed Mon",
    vegetarian: true,
    openLate: false,
    lat: 24.177829,
    lng: 120.64528,
    image: "/images/stinky-tofu.jpg",
    mustOrder: "Stinky tofu with a bowl of vegetarian vermicelli soup",
    description:
      "A long-running Fengjia queue favourite that serves only fried stinky tofu, vegetarian vermicelli and pickled cabbage.",
  },
];

// Fills in the fields that are the same for every stall (or can be worked out
// from other fields), so the list above only contains what is different.
function addDefaultFields(stall) {
  stall.priceDisplay = "NT$" + stall.priceNum;
  stall.waitStatus = "No Wait";
  stall.lastUpdated = new Date().toISOString();
}

// Only seeds when the database is empty, so restarting never duplicates stalls.
async function seedIfEmpty() {
  const stallCount = await stallsDb.countAsync({});
  if (stallCount > 0) {
    console.log("Stalls database already has " + stallCount + " stalls, skipping seed.");
    return;
  }

  for (const stall of seedStalls) {
    addDefaultFields(stall);
  }
  await stallsDb.insertAsync(seedStalls);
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

// A visitor who has never stamped anything has no passport in the database
// yet, so "no passport" simply means "no stamps".
async function getStampedStallIds(username) {
  const passport = await passportsDb.findOneAsync({ username: username });
  if (passport) {
    return passport.stampedStallIds;
  }
  return [];
}

// Stamping a stall that is already stamped removes the stamp (and vice versa).
// Returns a NEW array instead of changing the old one.
function toggleStamp(stampedStallIds, stallId) {
  if (stampedStallIds.includes(stallId)) {
    return stampedStallIds.filter((id) => id !== stallId);
  }
  return stampedStallIds.concat(stallId);
}

// ---------------------------------------------------------------------------
// Express app and middleware
// ---------------------------------------------------------------------------

const app = express();

// So routes can read req.body when the Vue app sends JSON.
app.use(express.json());

// Lets the browser load index.html, css, js and images straight from ./public,
// so the frontend and the API are served by the same server (and same address).
app.use(express.static("public"));

// ---------------------------------------------------------------------------
// API routes
// ---------------------------------------------------------------------------

// GET /api/stalls: every stall as a JSON array.
// Sorted by market, then name, so the directory is grouped by market and the
// order is the same on every request (NeDB gives no order guarantee).
app.get("/api/stalls", async (req, res) => {
  const stalls = await stallsDb.findAsync({}).sort({ market: 1, name: 1 });
  res.json(stalls);
});

// POST /api/stalls/:id/queue  body: { waitStatus }
// Visitors report how long the line is. We validate the status first (400),
// then check the stall exists (404), then save and return the updated stall.
app.post("/api/stalls/:id/queue", async (req, res) => {
  // Express 5 leaves req.body undefined when the request sent no JSON at all,
  // so fall back to an empty object. Then a missing waitStatus becomes a clean
  // 400 error instead of a crash.
  const body = req.body || {};
  const waitStatus = body.waitStatus;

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
    return res.status(400).json({ error: USERNAME_ERROR });
  }

  const stampedStallIds = await getStampedStallIds(username);
  res.json(buildPassportResponse(username, stampedStallIds));
});

// POST /api/passport/stamp  body: { username, stallId }
// TOGGLES the stall: stamping a stall twice removes the stamp again.
app.post("/api/passport/stamp", async (req, res) => {
  const body = req.body || {};

  const username = cleanUsername(body.username);
  if (!username) {
    return res.status(400).json({ error: USERNAME_ERROR });
  }

  // stallId must be a string for the same reason as the username check above.
  if (typeof body.stallId !== "string") {
    return res.status(400).json({ error: "stallId must be a string" });
  }
  const stall = await stallsDb.findOneAsync({ _id: body.stallId });
  if (!stall) {
    return res.status(404).json({ error: "Stall not found" });
  }

  const oldIds = await getStampedStallIds(username);
  const newIds = toggleStamp(oldIds, stall._id);

  // upsert: true creates the passport on the first stamp, otherwise updates it.
  await passportsDb.updateAsync(
    { username: username },
    { $set: { stampedStallIds: newIds } },
    { upsert: true }
  );
  res.json(buildPassportResponse(username, newIds));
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
// If seeding fails, Node prints the error and stops, which is what we want:
// a server with no stalls would be useless.
async function startServer() {
  await seedIfEmpty();
  // Express 5 gives this callback an error when the server could not start.
  // The most common reason is that the port is taken because an older copy of
  // this server is still running. Without this check we would print "Server
  // running" even though the old copy (maybe with old code) is the one answering.
  app.listen(PORT, (error) => {
    if (error) {
      console.error("Could not start the server on port " + PORT + ": " + error.message);
      console.error("An older copy of the server is probably still running. Stop it first (Ctrl+C in its terminal), then start again.");
      process.exit(1);
    }
    console.log("Server running on http://localhost:" + PORT);
  });
}

startServer();
