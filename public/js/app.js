// app.js
// Responsible for the Vue app that runs the stall directory and the passport:
//   - loading the stalls from GET /api/stalls (and re-loading every 30 seconds)
//   - the search box, market tabs, category pills and checkbox filters
//   - the sideways-scrolling "Late-Night Picks" carousel (its arrow buttons)
//   - the "Report Wait Time" queue reporter (POST /api/stalls/:id/queue)
//   - the foodie passport: nickname, stamps, points and rank
//   - telling the map (map.js) about the stalls
//   - closing the phone menu after one of its links is tapped
//
// HOW THIS FILE CONNECTS TO THE MAP
// Vue does not touch Leaflet directly. map.js offers one small object,
// window.FoodMap, and this file calls it:
//   FoodMap.init(stalls)       once, after the first successful load
//   FoodMap.updateStall(stall) after a queue report and after every refresh
//   FoodMap.focusStall(id)     when someone clicks "Locate on Map"
// map.js never calls Vue, so data only ever flows one way: Vue -> map.
//
// Style: Vue's Options API (data, computed, methods, mounted) and fetch with
// async/await, so every step reads from top to bottom.

const REFRESH_EVERY_MS = 30 * 1000; // how often we ask the server for fresh stalls
const MS_PER_MINUTE = 60 * 1000;
const NICKNAME_KEY = "foodieNickname"; // the name under which localStorage remembers the nickname

// ---------- Talking to our own API ----------

// Sends a request and returns the JSON answer. fetch() only fails by itself
// when the network is down: a 400, 404 or 500 answer still "succeeds". So we
// check response.ok here and turn a bad answer into an error as well. Having
// this in one place means every request below is checked the same way.
async function callApi(url, options) {
  const response = await fetch(url, options);
  if (!response.ok) {
    throw new Error("Server answered with status " + response.status);
  }
  return await response.json();
}

// A POST request that sends a JavaScript object as JSON.
async function postJson(url, body) {
  return await callApi(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

const app = Vue.createApp({
  // data(): everything the page can show or change. When one of these values
  // changes, Vue redraws the parts of the page that use it.
  data() {
    return {
      // ---- loading the stalls ----
      stalls: [],
      isLoading: true, // true until the first answer from the server arrives
      loadError: false, // true when the last attempt to load stalls failed
      mapStarted: false, // true once FoodMap.init has been called (only allowed once)

      // ---- filters (the user's choices) ----
      searchText: "",
      selectedMarket: "All",
      selectedCategory: "All",
      budgetLimit: 150, // "Budget" means NT$150 or less
      budgetOnly: false,
      vegetarianOnly: false,
      openLateOnly: false,

      // ---- passport ----
      nicknameInput: "", // what is typed in the box (not used until "Open Passport")
      activeUsername: "", // the passport that is open; "" means none yet
      stampedStallIds: [], // the stalls stamped in the open passport
      points: 0, // calculated by the server, we only show it

      // ---- message shown at the bottom of the screen ----
      noticeMessage: "",
      noticeIsError: false,

      // ---- fixed lists used to build the buttons ----
      // The text is exactly what is stored in the database, so one list does
      // both jobs: it is the button label and the value we filter by.
      marketTabs: ["All", "Yizhong Street", "Fengjia Night Market"],
      categoryPills: ["All", "Snacks", "Drinks", "Desserts", "Late-Night"],
      waitOptions: ["No Wait", "15 min", "30+ min", "Sold Out"],
    };
  },

  // computed: a value Vue works out from other data. It is recalculated only
  // when the data it uses changes, so the page always matches the current data.
  computed: {
    filteredStalls() {
      return this.stalls.filter((stall) => this.matchesFilters(stall));
    },

    // The stalls for the sideways-scrolling "Late-Night Picks" row. It ignores
    // the directory filters on purpose: it always shows every stall that is
    // open past midnight.
    lateNightStalls() {
      return this.stalls.filter((stall) => stall.openLate);
    },

    stampCount() {
      return this.stampedStallIds.length;
    },

    // How full the progress bar is, 0 to 100.
    progressPercent() {
      if (this.stalls.length === 0) {
        return 0;
      }
      return Math.round((this.stampCount / this.stalls.length) * 100);
    },

    // The rank splits the stalls into thirds: the first third of the stamps is
    // Rookie, the second Foodie, the last Legend. Because it is worked out from
    // the number of stalls, it still works if stalls are added or removed.
    // (With 11 stalls: 0-3 Rookie, 4-7 Foodie, 8-11 Legend.)
    rankName() {
      const oneThird = this.stalls.length / 3;
      if (this.stampCount <= oneThird) {
        return "Night-Market Rookie";
      }
      if (this.stampCount <= oneThird * 2) {
        return "Taichung Foodie";
      }
      return "Midnight Legend";
    },
  },

  methods: {
    // ---------- Loading ----------

    async loadStalls() {
      try {
        // Only the stalls are replaced. The filters live in separate data, so
        // the user's choices survive the 30-second refresh.
        this.stalls = await callApi("/api/stalls");
        this.loadError = false;
        this.syncMap();
      } catch (error) {
        console.error("Could not load stalls:", error);
        this.loadError = true;
      }
      this.isLoading = false;
    },

    // ---------- Map ----------

    // Keeps the map in step with the stalls we just loaded. The very first
    // time we build the map; after that we only refresh the popups (so a
    // report from another visitor shows up on the map too). If the first load
    // failed, the map is simply built by whichever refresh succeeds first.
    syncMap() {
      if (!this.mapStarted) {
        FoodMap.init(this.stalls);
        this.mapStarted = true;
        return;
      }
      for (const stall of this.stalls) {
        FoodMap.updateStall(stall);
      }
    },

    // The map is higher up the page than the cards, so scroll to it first,
    // then ask map.js to fly to the stall and open its popup.
    locateOnMap(stall) {
      document.getElementById("map").scrollIntoView();
      FoodMap.focusStall(stall._id);
    },

    // ---------- Filtering ----------

    // True when the stall passes every filter the user switched on.
    // Each check returns false straight away, so the order does not matter.
    matchesFilters(stall) {
      if (this.selectedMarket !== "All" && stall.market !== this.selectedMarket) {
        return false;
      }
      if (this.selectedCategory !== "All" && stall.category !== this.selectedCategory) {
        return false;
      }
      if (this.budgetOnly && stall.priceNum > this.budgetLimit) {
        return false;
      }
      if (this.vegetarianOnly && !stall.vegetarian) {
        return false;
      }
      if (this.openLateOnly && !stall.openLate) {
        return false;
      }
      return this.matchesSearch(stall);
    },

    // Searches the Chinese and the English name. We lower-case both sides so
    // "TAKOYAKI" finds "Crispy Takoyaki" (Chinese has no upper/lower case).
    matchesSearch(stall) {
      const searchWords = this.searchText.toLowerCase();
      if (searchWords === "") {
        return true;
      }
      const englishName = stall.englishName.toLowerCase();
      return stall.name.includes(searchWords) || englishName.includes(searchWords);
    },

    // ---------- Showing a stall card ----------

    // Turns the ISO timestamp from the server into "5 min ago".
    // Math.max(0, ...) stops a slightly wrong clock showing "-1 min ago".
    timeAgo(isoTimestamp) {
      const elapsedMs = Date.now() - new Date(isoTimestamp).getTime();
      const minutes = Math.floor(Math.max(0, elapsedMs) / MS_PER_MINUTE);

      if (minutes < 1) {
        return "just now";
      }
      if (minutes < 60) {
        return minutes + " min ago";
      }
      const hours = Math.floor(minutes / 60);
      if (hours < 24) {
        return hours + " h ago";
      }
      return Math.floor(hours / 24) + " days ago";
    },

    // The address of a Google Maps search for this stall, used by the
    // "Open in Google Maps" links. It is only a link that opens Google Maps in
    // a new tab: no Google code, API or key is used. We search by the Chinese
    // name plus the city (台中) because the coordinates in our data are
    // approximate, while a name search finds the real shop. map.js has the
    // same small function for the map popups; the two files share no code on
    // purpose.
    googleMapsUrl(stall) {
      const searchWords = stall.name + " 台中";
      return "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(searchWords);
    },

    // ---------- Late-Night Picks carousel ----------

    // The left and right arrow buttons. direction is -1 (left) or 1 (right).
    // We only say how far to scroll; the CSS does the rest: scroll-snap makes
    // the row settle neatly on a card, and "scroll-behavior" in style.css makes
    // the move smooth (or instant for people who prefer less motion).
    // this.$refs.lateNightRow is the element marked ref="lateNightRow" in index.html.
    scrollLateNightRow(direction) {
      const row = this.$refs.lateNightRow;
      row.scrollBy({ left: direction * row.clientWidth * 0.8 });
    },

    // ---------- Queue reporter ----------

    async reportWait(stall, newStatus) {
      try {
        // The server sends back the updated stall (new status and timestamp).
        const updatedStall = await postJson("/api/stalls/" + stall._id + "/queue", {
          waitStatus: newStatus,
        });
        this.replaceStall(updatedStall);
        FoodMap.updateStall(updatedStall); // so this stall's map popup changes right away too
        this.showNotice("Thanks! " + stall.englishName + ": " + newStatus, false);
      } catch (error) {
        console.error("Could not report wait time:", error);
        this.showNotice("Sorry, we could not send your report. Please try again.", true);
      }
    },

    // Swaps the old copy of a stall for the updated one from the server.
    replaceStall(updatedStall) {
      const position = this.stalls.findIndex((stall) => stall._id === updatedStall._id);
      if (position !== -1) {
        this.stalls[position] = updatedStall;
      }
    },

    // ---------- Passport ----------

    // Called when the nickname form is submitted (button or Enter key).
    async openPassport() {
      const username = this.nicknameInput.trim();
      if (username === "") {
        this.showNotice("Please type a nickname first.", true);
        return;
      }
      await this.loadPassport(username);
    },

    // Asks the server for this nickname's passport (an empty one if it is new).
    async loadPassport(username) {
      try {
        // encodeURIComponent makes any nickname safe to put inside a URL,
        // for example one with spaces or Chinese characters.
        const passport = await callApi("/api/passport/" + encodeURIComponent(username));
        this.applyPassport(passport);
        // Remember the nickname so the passport opens by itself next visit.
        // It is saved only after the server accepted it.
        localStorage.setItem(NICKNAME_KEY, username);
      } catch (error) {
        console.error("Could not load passport:", error);
        this.showNotice("Sorry, we could not open that passport. Please try again.", true);
      }
    },

    // Puts the passport the server sent into the page.
    applyPassport(passport) {
      this.activeUsername = passport.username;
      this.stampedStallIds = passport.stampedStallIds;
      this.points = passport.points;
    },

    // The "Stamp Passport" button on a card. The server toggles the stamp:
    // stamping a stamped stall removes the stamp again.
    async stampStall(stall) {
      if (this.activeUsername === "") {
        this.showNotice("Open your passport first: type a nickname in the Foodie Passport section.", true);
        document.getElementById("passport").scrollIntoView();
        return;
      }

      try {
        const passport = await postJson("/api/passport/stamp", {
          username: this.activeUsername,
          stallId: stall._id,
        });
        this.applyPassport(passport);
        if (this.isStamped(stall._id)) {
          this.showNotice("Stamped " + stall.englishName + "!", false);
        } else {
          this.showNotice("Removed the stamp for " + stall.englishName + ".", false);
        }
      } catch (error) {
        console.error("Could not stamp passport:", error);
        this.showNotice("Sorry, we could not save your stamp. Please try again.", true);
      }
    },

    isStamped(stallId) {
      return this.stampedStallIds.includes(stallId);
    },

    stampButtonLabel(stallId) {
      if (this.isStamped(stallId)) {
        return "Stamped ✓ (tap to undo)";
      }
      return "Stamp Passport";
    },

    // ---------- Message at the bottom of the screen ----------

    showNotice(message, isError) {
      this.noticeMessage = message;
      this.noticeIsError = isError;
    },

    clearNotice() {
      this.noticeMessage = "";
    },
  },

  // mounted(): Vue runs this once, right after the page is built.
  mounted() {
    this.loadStalls();
    // Other visitors report queues too, so we ask for fresh data regularly.
    // If one refresh fails, the cards already on screen simply stay as they are.
    setInterval(() => this.loadStalls(), REFRESH_EVERY_MS);

    // A returning visitor gets their passport back without typing the name.
    const savedNickname = localStorage.getItem(NICKNAME_KEY);
    if (savedNickname) {
      this.nicknameInput = savedNickname;
      this.loadPassport(savedNickname);
    }
  },
});

// Connects the app to <div id="app"> in index.html.
app.mount("#app");

// ---------- Phone menu ----------

// Below 768px the navbar is a menu that the button opens. Bootstrap does not
// close it again when a link is tapped, so it would stay open on top of the
// section we just scrolled to. We close it ourselves. On a wide screen the menu
// is never "open", so hide() simply does nothing there.
// (The navbar is plain HTML outside the Vue app, so this is not part of Vue.)
function closeMenuWhenLinkIsTapped() {
  const menu = document.getElementById("main-nav");
  for (const link of menu.querySelectorAll(".nav-link")) {
    link.addEventListener("click", () => {
      bootstrap.Collapse.getOrCreateInstance(menu, { toggle: false }).hide();
    });
  }
}

closeMenuWhenLinkIsTapped();
