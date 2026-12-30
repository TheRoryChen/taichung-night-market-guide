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
      photos: {}, // spot id -> photo and its credit, from data/photos.json
      // The place shown on the big stage. It starts on a well-known one.
      selectedId: { Taiwan: "tw-tainan-station", Japan: "jp-tokyo-station", Korea: "kr-gyeongbokgung", USA: "us-golden-gate" }[window.SpotMap.homeCountry],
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
      visits: {}, // spot id -> { date, note, photoUrl }
      visitDraft: { date: "", note: "" }, // what is typed on the ticket
      stripAtStart: true, // the photo strip's arrows switch off at the ends
      stripAtEnd: true,
      removeAskedFor: "", // spot whose removal needs a second tap
      picture: null, // the passport picture, once made
      // The window that asks for a picture before stamping.
      asking: { spot: null, blob: null, preview: "", error: "" },
      busySpotId: "", // stops a double click sending "collect" twice

      notice: "",
      noticeIsError: false,
      now: Date.now(), // refreshed so that "5 min ago" keeps counting
    };
  },

  computed: {
    today() {
      return this.localDate(new Date(this.now));
    },
    // Changes when another place or a newly saved visit should fill the form.
    visitKey() {
      const id = this.selected ? this.selected._id : "";
      return id + JSON.stringify(this.visits[id] || null);
    },
    // Changes when the passport picture is out of date.
    pictureKey() {
      return this.username + this.collectedIds.join();
    },
    // The chosen place, or the first one that passes the filters.
    selected() {
      const chosen = this.filteredSpots.find((spot) => spot._id === this.selectedId);
      return chosen || this.filteredSpots[0] || null;
    },
    position() {
      return this.filteredSpots.indexOf(this.selected) + 1;
    },
    ranks() {
      const total = this.spots.length;
      return [
        { seal: "新", name: "Stamp Beginner", needed: 0 },
        { seal: "達", name: "Stamp Collector", needed: Math.ceil(total / 3) },
        { seal: "師", name: "Stamp Master", needed: Math.ceil((total * 2) / 3) },
      ];
    },
    passportPages() {
      return this.countries.slice(1).map((country) => {
        const spots = this.spots.filter((spot) => spot.country === country);
        return { country: country, spots: spots, have: spots.filter((spot) => this.isCollected(spot)).length };
      });
    },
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
      const earned = this.ranks.filter((rank) => this.collectedIds.length >= rank.needed);
      return earned[earned.length - 1].name;
    },
  },

  watch: {
    visitKey: {
      immediate: true,
      handler() {
        const saved = this.selected && this.visits[this.selected._id];
        this.visitDraft = { date: saved ? saved.date : this.today, note: saved ? saved.note : "" };
      },
    },
    pictureKey() {
      this.clearPicture();
    },
    filteredSpots() {
      this.$nextTick(() => this.checkStrip());
    },

    // Keep the photo strip showing the chosen place.
    selected(spot, before) {
      if (!spot || (before && before._id === spot._id)) return;
      this.$nextTick(() => this.centreInStrip(spot));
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
        const spots = await callApi("/api/spots");
        await window.StampArt.prepare(spots);
        this.spots = spots;
        this.loadError = false;
        window.SpotMap.setSpots(this.spots);
      } catch (error) {
        console.error(error);
        this.loadError = true;
      }
      this.isLoading = false;
    },

    // quiet: used when the page restores your nickname by itself.
    async saveNickname(quiet) {
      const name = this.nicknameDraft.trim();
      if (!name) {
        this.showNotice("Please type a nickname first.", true);
        return;
      }
      try {
        const passport = await callApi("/api/passport/" + encodeURIComponent(name));
        this.username = passport.username;
        this.collectedIds = passport.collectedSpotIds;
        this.visits = passport.visits;
        localStorage.setItem(NICKNAME_KEY, passport.username);
        if (quiet !== true) this.showNotice("Passport opened for " + passport.username + ".", false);
      } catch (error) {
        this.showNotice(error.message, true);
      }
    },

    isCollected(spot) {
      return this.collectedIds.includes(spot._id);
    },

    // The big button on the ticket: asks for a picture first, or removes.
    async toggleCollect(spot) {
      if (!this.username) {
        this.showNotice("Type a nickname first, then collect.", true);
        this.$refs.nicknameInput.focus();
        return;
      }
      const saved = this.visits[spot._id];
      if (!this.isCollected(spot)) {
        this.askForPhoto(spot);
        return;
      }
      if (saved && (saved.note || saved.photoUrl) && this.removeAskedFor !== spot._id) {
        this.removeAskedFor = spot._id;
        this.showNotice("Tap again to remove the stamp with its note and picture.", true);
        return;
      }
      this.removeAskedFor = "";
      await this.sendCollect(spot, null);
    },

    askForPhoto(spot) {
      this.asking = { spot: spot, blob: null, preview: "", error: "" };
      this.$refs.photoAsk.showModal(); // the browser handles Escape and focus
    },

    // Also runs after Escape, so the preview never stays in memory.
    closeAsk() {
      if (this.asking.preview) URL.revokeObjectURL(this.asking.preview);
      this.asking = { spot: null, blob: null, preview: "", error: "" };
    },

    async choosePhoto(event) {
      const file = event.target.files[0];
      event.target.value = ""; // so choosing the same file again still counts
      if (!file) return;
      const asking = this.asking;
      try {
        const blob = await window.shrinkToJpeg(file);
        if (asking !== this.asking) return; // closed while we were reading it
        if (asking.preview) URL.revokeObjectURL(asking.preview);
        asking.blob = blob;
        asking.preview = URL.createObjectURL(blob);
        asking.error = "";
      } catch (error) {
        asking.error = "That file could not be read as a picture.";
      }
    },

    async stampNow() {
      const { spot, blob } = this.asking;
      this.$refs.photoAsk.close();
      if (spot && !this.isCollected(spot)) await this.sendCollect(spot, blob);
    },

    async sendPhoto(spot, blob) {
      const body = new FormData();
      body.append("username", this.username);
      body.append("spotId", spot._id);
      body.append("image", blob, "picture.jpg");
      const passport = await callApi("/api/passport/photo", { method: "POST", body: body });
      this.keepVisit(spot, passport.visits[spot._id]);
    },

    // From the ticket of a stamp you already have.
    async changePhoto(spot, event) {
      const file = event.target.files[0];
      event.target.value = "";
      if (!file) return;
      this.busySpotId = spot._id;
      try {
        let blob;
        try {
          blob = await window.shrinkToJpeg(file);
        } catch (error) {
          throw new Error("That file could not be read as a picture.");
        }
        await this.sendPhoto(spot, blob);
        this.showNotice("Picture saved. Tap the stamp in your scrapbook to see it.", false);
      } catch (error) {
        this.showNotice(error.message, true);
      }
      this.busySpotId = "";
    },

    // Adds or removes the stamp, then sends its picture if there is one.
    async sendCollect(spot, blob) {
      this.busySpotId = spot._id;
      this.selectedId = spot._id;
      try {
        const passport = await postJson("/api/passport/collect", { username: this.username, spotId: spot._id, date: this.localDate(new Date()) });
        // Change only this stamp: answers to two quick clicks can arrive in
        // either order, and the older one would undo the newer.
        const isNew = passport.collectedSpotIds.includes(spot._id);
        const others = this.collectedIds.filter((id) => id !== spot._id);
        this.collectedIds = isNew ? others.concat(spot._id) : others;
        this.keepVisit(spot, passport.visits[spot._id]);
        this.showNotice((isNew ? "Collected " : "Removed ") + spot.englishName + ".", false);
        if (isNew && blob) {
          try {
            await this.sendPhoto(spot, blob);
          } catch (error) {
            throw new Error("Stamp collected, but the picture was not saved. Add it again on the ticket.");
          }
        }
        // The reward only plays for a new stamp.
        if (isNew && window.StampReward) {
          window.StampReward.play({ image: this.stampImage(spot), name: spot.localName + " " + spot.englishName, points: this.points, rank: this.rankName });
        }
      } catch (error) {
        this.showNotice(error.message, true);
      }
      this.busySpotId = "";
    },

    // The day in the visitor's own time zone, written 2026-12-26.
    localDate(day) {
      const two = (number) => String(number).padStart(2, "0");
      return day.getFullYear() + "-" + two(day.getMonth() + 1) + "-" + two(day.getDate());
    },

    keepVisit(spot, visit) {
      const visits = { ...this.visits };
      if (visit) visits[spot._id] = visit;
      else delete visits[spot._id];
      this.visits = visits;
    },

    async saveVisit(spot) {
      try {
        const passport = await postJson("/api/passport/visit", {
          username: this.username, spotId: spot._id, date: this.visitDraft.date, note: this.visitDraft.note,
        });
        this.keepVisit(spot, passport.visits[spot._id]);
        this.showNotice("Saved your visit to " + spot.englishName + ".", false);
      } catch (error) {
        this.showNotice(error.message, true);
      }
    },

    clearPicture() {
      if (this.picture) URL.revokeObjectURL(this.picture.url);
      this.picture = null;
    },

    async makePicture() {
      try {
        const collected = this.spots.filter((spot) => this.isCollected(spot));
        const blob = await window.PassportPicture.make({
          username: this.username, points: this.points, rank: this.rankName, total: this.spots.length,
          images: collected.map((spot) => this.stampImage(spot)),
        });
        const file = new File([blob], "stamp-trail-passport.png", { type: "image/png" });
        this.clearPicture();
        // Phones can hand a file straight to other apps; most computers cannot.
        const canShare = !!navigator.canShare && navigator.canShare({ files: [file] });
        this.picture = { url: URL.createObjectURL(blob), file: file, canShare: canShare };
      } catch (error) {
        this.showNotice(error.message, true);
      }
    },

    async sharePicture() {
      try {
        await navigator.share({ files: [this.picture.file], title: "My Stamp Trail passport" });
      } catch (error) {
        if (error.name !== "AbortError") this.showNotice("Sharing did not work. Use Download instead.", true);
      }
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

    async loadPhotos() {
      try {
        this.photos = await callApi("data/photos.json");
      } catch (error) {
        console.error(error); // the page works without photos
      }
    },

    photoOf(spot) {
      return this.photos[spot._id];
    },

    // Tells the browser which language a local name is in, so it picks the
    // right shapes for the characters.
    langOf(spot) {
      return { Taiwan: "zh-Hant", Japan: "ja", Korea: "ko", USA: "en" }[spot.country];
    },

    select(spot) {
      this.selectedId = spot._id;
    },

    // The place before (-1) or after (1) the chosen one, going round the ends.
    neighbour(direction) {
      const list = this.filteredSpots;
      return list[(this.position - 1 + direction + list.length) % list.length];
    },

    step(direction) {
      this.select(this.neighbour(direction));
    },

    checkStrip() {
      const strip = this.$refs.strip;
      this.stripAtStart = strip.scrollLeft < 4;
      this.stripAtEnd = strip.scrollLeft + strip.clientWidth > strip.scrollWidth - 4;
    },

    // Nearly a screenful, keeping one photo in view so you do not lose your place.
    scrollStrip(direction) {
      const strip = this.$refs.strip;
      strip.scrollBy({ left: direction * Math.max(240, strip.clientWidth - 240) });
    },

    // Moves only the strip sideways, never the whole page.
    centreInStrip(spot) {
      const strip = this.$refs.strip;
      const frame = strip.querySelector('[data-id="' + spot._id + '"]');
      if (!frame) return;
      strip.scrollTo({ left: frame.offsetLeft - (strip.clientWidth - frame.clientWidth) / 2 });
    },

    // From the passport: put that place on the stage and go there.
    show(spot) {
      this.search = "";
      this.type = "All";
      this.inkGoodOnly = false;
      this.notCollectedOnly = false;
      this.country = spot.country;
      this.select(spot);
      document.getElementById("spots").scrollIntoView();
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
    this.loadPhotos();
    window.addEventListener("resize", () => this.checkStrip());
    // Re-load so that other visitors' ink reports appear without a reload.
    setInterval(() => {
      this.now = Date.now();
      this.loadSpots();
    }, REFRESH_EVERY_MS);

    this.nicknameDraft = localStorage.getItem(NICKNAME_KEY) || "";
    if (this.nicknameDraft) {
      this.saveNickname(true);
    }
  },
});

app.component("scrapbook-book", window.ScrapbookComponent);
app.mount("#app");
