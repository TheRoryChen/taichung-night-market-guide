// app.js
// Responsible for the Vue app: loading the spots, the filters, ink reports, the
// nickname and the passport. The scrapbook is its own component (scrapbook.js).
//
// How it connects to the other files:
//   window.SpotMap (map.js)       gets the spots, and "Locate" moves the map
//   window.StampArt (stamp-art.js) gives each spot its picture
//   window.StampReward (stamp3d.js) plays the 3D stamp after collecting
// Those files never call Vue, so data only flows one way.

const REFRESH_EVERY_MS = 30 * 1000;
const NICKNAME_KEY = "stampNickname";
const POINTS_PER_STAMP = 25;

// fetch() only fails by itself when the network is down: a 400 or 404 answer
// still "succeeds". So we check response.ok and turn a bad answer into an error
// that carries the server's message.
async function callApi(url, options) {
  const response = await fetch(url, options);
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || "Server answered " + response.status);
  }
  return data;
}

async function postJson(url, body) {
  return await callApi(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

const app = Vue.createApp({
  data() {
    return {
      spots: [],
      isLoading: true,
      loadError: false,

      // Filters. The list starts on the visitor's own country.
      search: "",
      country: window.SpotMap.homeCountry,
      type: "All",
      inkGoodOnly: false,
      notCollectedOnly: false,
      countries: ["All", "Taiwan", "Japan", "Korea", "USA"],
      types: ["All", "Station", "Heritage", "Park"],
      inkStatuses: ["Good", "Faded", "Dry", "Missing"],

      username: "",
      nicknameDraft: "",
      collectedIds: [],
      busySpotId: "", // stops a double click sending "collect" twice

      notice: "",
      noticeIsError: false,
      now: Date.now(), // refreshed so that "5 min ago" keeps counting
    };
  },

  computed: {
    filteredSpots() {
      const words = this.search.trim().toLowerCase();
      return this.spots.filter((spot) => {
        const names = (spot.localName + " " + spot.englishName).toLowerCase();
        return (
          names.includes(words) &&
          (this.country === "All" || spot.country === this.country) &&
          (this.type === "All" || spot.type === this.type) &&
          (!this.inkGoodOnly || spot.inkStatus === "Good") &&
          (!this.notCollectedOnly || !this.isCollected(spot))
        );
      });
    },
    points() {
      return this.collectedIds.length * POINTS_PER_STAMP;
    },
    progressPercent() {
      if (this.spots.length === 0) return 0;
      return Math.round((this.collectedIds.length / this.spots.length) * 100);
    },
    // Ranks are thirds of the total, so they still work if spots are added.
    rankName() {
      const share = this.collectedIds.length / (this.spots.length || 1);
      if (share >= 2 / 3) return "集章大師 Stamp Master";
      if (share >= 1 / 3) return "集章達人 Stamp Collector";
      return "集章新手 Stamp Beginner";
    },
  },

  methods: {
    showNotice(text, isError) {
      this.notice = text;
      this.noticeIsError = isError;
      clearTimeout(this.noticeTimer);
      this.noticeTimer = setTimeout(() => (this.notice = ""), 5000);
    },

    async loadSpots() {
      try {
        this.spots = await callApi("/api/spots");
        this.loadError = false;
        window.SpotMap.setSpots(this.spots);
      } catch (error) {
        console.error(error);
        this.loadError = true;
      }
      this.isLoading = false;
    },

    async saveNickname() {
      const name = this.nicknameDraft.trim();
      if (!name) {
        this.showNotice("Please type a nickname first.", true);
        return;
      }
      try {
        const passport = await callApi("/api/passport/" + encodeURIComponent(name));
        this.username = passport.username;
        this.collectedIds = passport.collectedSpotIds;
        localStorage.setItem(NICKNAME_KEY, passport.username);
        this.showNotice("Passport opened for " + passport.username + ".", false);
      } catch (error) {
        this.showNotice(error.message, true);
      }
    },

    isCollected(spot) {
      return this.collectedIds.includes(spot._id);
    },

    async toggleCollect(spot) {
      if (!this.username) {
        this.showNotice("Type a nickname first, then collect.", true);
        this.$refs.nicknameInput.focus();
        return;
      }
      this.busySpotId = spot._id;
      try {
        const passport = await postJson("/api/passport/collect", { username: this.username, spotId: spot._id });
        // Change only this stamp: answers to two quick clicks can arrive in
        // either order, and the older one would undo the newer.
        const isNew = passport.collectedSpotIds.includes(spot._id);
        const others = this.collectedIds.filter((id) => id !== spot._id);
        this.collectedIds = isNew ? others.concat(spot._id) : others;
        this.showNotice((isNew ? "Collected " : "Removed ") + spot.englishName + ".", false);
        // The reward only plays for a new stamp.
        if (isNew && window.StampReward) {
          window.StampReward.play({ image: this.stampImage(spot), name: spot.localName + " " + spot.englishName, points: this.points, rank: this.rankName });
        }
      } catch (error) {
        this.showNotice(error.message, true);
      }
      this.busySpotId = "";
    },

    async reportInk(spot, event) {
      const inkStatus = event.target.value;
      event.target.value = ""; // back to "Report ink…" for next time
      if (!inkStatus) return;
      try {
        const updated = await postJson("/api/spots/" + spot._id + "/ink", { inkStatus: inkStatus });
        Object.assign(spot, updated);
        window.SpotMap.updateSpot(spot);
        this.showNotice("Thank you. Ink at " + spot.englishName + " reported as " + inkStatus + ".", false);
      } catch (error) {
        this.showNotice(error.message, true);
      }
    },

    inkText(spot) {
      return spot.inkStatus === "Unknown" ? "Ink: not reported yet" : "Ink: " + spot.inkStatus;
    },

    timeAgo(isoTime) {
      const minutes = Math.floor((this.now - new Date(isoTime)) / 60000);
      if (minutes < 1) return "just now";
      if (minutes < 60) return minutes + " min ago";
      if (minutes < 1440) return Math.floor(minutes / 60) + " h ago";
      return Math.floor(minutes / 1440) + " days ago";
    },

    stampImage(spot) {
      return window.StampArt.url(spot);
    },

    googleMapsUrl(spot) {
      return "https://www.google.com/maps/search/?api=1&query=" + spot.lat + "," + spot.lng;
    },

    locate(spot) {
      document.getElementById("map-section").scrollIntoView();
      window.SpotMap.focusSpot(spot._id);
    },
  },

  mounted() {
    this.loadSpots();
    // Re-load so that other visitors' ink reports appear without a reload.
    setInterval(() => {
      this.now = Date.now();
      this.loadSpots();
    }, REFRESH_EVERY_MS);

    this.nicknameDraft = localStorage.getItem(NICKNAME_KEY) || "";
    if (this.nicknameDraft) {
      this.saveNickname();
    }
  },
});

app.component("scrapbook-book", window.ScrapbookComponent);
app.mount("#app");
