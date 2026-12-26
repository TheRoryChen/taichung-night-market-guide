// scrapbook.js
// Responsible for the scrapbook: the 3D cover and book, turning the pages (the
// bending itself is in pageturn.js), the large view of one item, adding pictures
// and deleting them. It is a Vue component; its HTML is the "scrapbook-template"
// script in index.html. It uses callApi() from app.js.
//
// Words used here: a "view" is what you see at once. On a wide screen that is
// two pages side by side, on a phone one page.

(function () {
  const ENTRIES_PER_PAGE = 4;
  const MAX_SIDE = 1600; // longest side of an uploaded picture, in pixels
  const MAX_BYTES = 2 * 1024 * 1024; // the server's limit
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Draws the chosen picture onto a canvas and saves it as a smaller JPEG.
  // This makes uploads quick, turns any format into JPEG and drops hidden data
  // such as the GPS position a phone stores in its photos.
  async function shrinkToJpeg(file) {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const context = canvas.getContext("2d");
    // JPEG has no transparency, so see-through areas become white, not black.
    context.fillStyle = "#FFFFFF";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

    let quality = 0.85;
    let blob = await new Promise((done) => canvas.toBlob(done, "image/jpeg", quality));
    while (blob.size > MAX_BYTES && quality > 0.4) {
      quality -= 0.15;
      blob = await new Promise((done) => canvas.toBlob(done, "image/jpeg", quality));
    }
    return blob;
  }

  const narrowScreen = window.matchMedia("(max-width: 767px)");

  const ScrapPage = {
    template: "#page-template",
    props: ["entries", "number", "emptyText"],
    emits: ["open"],
  };

  function emptyForm() {
    return { kind: "stamp", title: "", note: "", spotId: "" };
  }

  window.ScrapbookComponent = {
    template: "#scrapbook-template",
    components: { "scrap-page": ScrapPage },
    props: ["username", "spots", "collectedIds", "visits"],

    data() {
      return {
        isOpen: false,
        tabs: ["Stamps", "Tickets", "Photos"],
        tab: "Stamps",
        items: [], // uploaded pictures, from the server
        form: emptyForm(),
        isUploading: false,
        message: "",
        selected: null, // the entry shown large
        confirmDelete: false,
        single: narrowScreen.matches, // one page at a time on a phone
        view: 0,
        leftPage: 0, // the page numbers lying flat (they differ from the view
        rightPage: 1, // only while a page is turning)
        turning: false,
      };
    },

    computed: {
      // 0 with no stamps, 1 with all of them: how worn the book looks.
      wear() {
        if (!this.spots.length) return 0;
        return Math.min(1, this.collectedIds.length / this.spots.length);
      },

      entries() {
        const uploads = this.items.map((item) => ({
          key: item._id,
          itemId: item._id,
          kind: item.kind,
          spotId: item.spotId,
          title: item.title,
          note: item.note,
          image: item.imageUrl,
          date: new Date(item.createdAt).toLocaleDateString(),
        }));
        if (this.tab === "Tickets") return uploads.filter((entry) => entry.kind === "ticket");
        if (this.tab === "Photos") return uploads.filter((entry) => entry.kind === "photo");

        // Stamps: the visitor's own scans, then a drawn stamp for each
        // collected spot they have not scanned themselves.
        const scans = uploads.filter((entry) => entry.kind === "stamp");
        const scannedIds = scans.map((entry) => entry.spotId);
        const collected = this.spots
          .filter((spot) => this.collectedIds.includes(spot._id) && !scannedIds.includes(spot._id))
          .map((spot) => {
            const visit = this.visits[spot._id] || {};
            const place = spot.englishName + " · " + spot.stampLocation;
            return {
              key: spot._id,
              title: spot.localName,
              date: visit.date,
              note: visit.note ? visit.note + " (" + place + ")" : place,
              image: window.StampArt.url(spot),
            };
          });
        return collected.concat(scans);
      },

      pages() {
        const pages = [];
        for (let i = 0; i < this.entries.length; i += ENTRIES_PER_PAGE) {
          pages.push(this.entries.slice(i, i + ENTRIES_PER_PAGE));
        }
        // Always at least two pages, so it looks like an open book.
        while (pages.length < 2) pages.push([]);
        return pages;
      },

      views() {
        return this.single ? this.pages.length : Math.ceil(this.pages.length / 2);
      },

      emptyText() {
        // Only an empty book explains itself; a spare blank page says nothing.
        if (this.entries.length) return "";
        return this.tab === "Stamps" ? "Collect a stamp and it appears here." : "Nothing here yet.";
      },
    },

    watch: {
      // Items added or removed: stay on a view that still exists.
      pages() {
        if (!this.turning) this.settle(Math.min(this.view, this.views - 1));
      },

      // A different person: load their pictures.
      username() {
        this.selected = null;
        this.loadItems();
      },
    },

    methods: {
      async loadItems() {
        if (!this.username) {
          this.items = [];
          return;
        }
        const name = this.username;
        try {
          const items = await callApi("/api/scrapbook/" + encodeURIComponent(name));
          // Ignore a slow answer for a nickname we have since left.
          if (name === this.username) this.items = items;
        } catch (error) {
          this.message = error.message;
        }
      },

      // The front board swings open on its spine, then the open book grows in.
      openBook() {
        this.settle(0);
        if (reducedMotion) {
          this.isOpen = true;
          return;
        }
        this.untilt({ currentTarget: this.$refs.cover.parentElement });
        gsap.to(this.$refs.board, {
          rotationY: -165,
          duration: 1.1,
          ease: "power2.inOut",
          onComplete: async () => {
            this.isOpen = true;
            await this.$nextTick();
            gsap.from(this.$refs.volume, { scale: 0.7, rotationX: 40, opacity: 0, duration: 0.7, ease: "power2.out", clearProps: "all" });
          },
        });
      },

      async closeBook() {
        this.finishTurn(this.view);
        this.isOpen = false;
        await this.$nextTick();
        if (!reducedMotion) {
          gsap.from(this.$refs.board, { rotationY: -165, duration: 1, ease: "power2.inOut", clearProps: "all" });
        }
      },

      // Tips the book towards the mouse. CSS reads the two numbers (-1 to 1).
      tilt(event) {
        if (reducedMotion || event.pointerType !== "mouse" || this.drag) return;
        const box = event.currentTarget.getBoundingClientRect();
        event.currentTarget.style.setProperty("--mx", ((event.clientX - box.left) / box.width) * 2 - 1);
        event.currentTarget.style.setProperty("--my", ((event.clientY - box.top) / box.height) * 2 - 1);
      },

      untilt(event) {
        event.currentTarget.style.setProperty("--mx", 0);
        event.currentTarget.style.setProperty("--my", 0);
      },

      // Lays the pages of one view flat.
      settle(view) {
        this.view = Math.max(0, view);
        this.leftPage = this.view * 2;
        this.rightPage = this.single ? this.view : this.view * 2 + 1;
      },

      // Builds the turning page between this view and the next (1) or previous
      // (-1) one. Returns false if there is no page that way.
      async startTurn(direction) {
        const to = this.view + direction;
        if (this.turning || to < 0 || to >= this.views) return false;
        this.turning = true;
        const low = Math.min(this.view, to); // the earlier of the two views
        const pages = this.$refs.source.children;
        const sheet = this.$refs.right.$el;
        const front = pages[this.single ? low : low * 2 + 1];
        const back = this.single ? null : pages[(low + 1) * 2];
        this.pose = window.createLeaf(this.$refs.leaf, front, back, sheet.offsetWidth, sheet.offsetHeight);
        this.progress = direction > 0 ? 0 : 1;
        this.pose(this.progress);
        this.target = { from: this.view, to: to, direction: direction };
        // Underneath: the left page of the earlier view, the right of the later.
        this.leftPage = low * 2;
        this.rightPage = this.single ? low + 1 : (low + 1) * 2 + 1;
        return true;
      },

      // Animates the moving page the rest of the way, or back where it came from.
      swing(complete) {
        const { from, to, direction } = this.target;
        const end = (direction > 0) === complete ? 1 : 0;
        const state = { p: this.progress };
        this.tween = gsap.to(state, {
          p: end,
          duration: 0.3 + 0.7 * Math.abs(end - this.progress),
          ease: "power1.inOut",
          onUpdate: () => {
            this.progress = state.p;
            this.pose(state.p);
          },
          onComplete: () => this.finishTurn(complete ? to : from),
        });
      },

      finishTurn(view) {
        if (this.tween) this.tween.kill();
        this.tween = null;
        this.turning = false;
        this.target = null;
        if (this.$refs.leaf) this.$refs.leaf.textContent = "";
        this.settle(view);
      },

      async turnPage(direction) {
        if (reducedMotion) {
          this.settle(Math.min(this.view + direction, this.views - 1));
          return;
        }
        if (await this.startTurn(direction)) this.swing(true);
      },

      // Dragging (or swiping) a page turns it by hand.
      dragStart(event) {
        this.dragged = false;
        if (reducedMotion || this.turning || event.button !== 0) return;
        this.drag = { x: event.clientX };
      },

      async dragMove(event) {
        if (!this.drag) return;
        const moved = event.clientX - this.drag.x;
        if (!this.dragged) {
          if (Math.abs(moved) < 12) return; // a click, not a drag
          this.dragged = true;
          event.currentTarget.setPointerCapture(event.pointerId);
          if (!(await this.startTurn(moved < 0 ? 1 : -1))) this.drag = null;
          return;
        }
        if (!this.target) return;
        const width = this.$refs.right.$el.offsetWidth * 1.4;
        const amount = Math.min(1, Math.max(0, (-moved * this.target.direction) / width));
        this.progress = this.target.direction > 0 ? amount : 1 - amount;
        this.pose(this.progress);
      },

      dragEnd() {
        if (!this.drag) return;
        this.drag = null;
        if (!this.target) return;
        const amount = this.target.direction > 0 ? this.progress : 1 - this.progress;
        this.swing(amount > 0.25);
      },

      showTab(name) {
        this.finishTurn(0);
        this.tab = name;
      },

      async openEntry(entry) {
        if (this.dragged) return; // the end of a drag is not a click
        this.lastFocused = document.activeElement;
        this.selected = entry;
        this.confirmDelete = false;
        await this.$nextTick();
        this.$refs.closeViewer.focus();
      },

      closeEntry() {
        this.selected = null;
        if (this.lastFocused) this.lastFocused.focus();
      },

      // The first press only asks; the second press deletes.
      async removeEntry() {
        if (!this.confirmDelete) {
          this.confirmDelete = true;
          return;
        }
        try {
          const url = "/api/scrapbook/" + this.selected.itemId + "?username=" + encodeURIComponent(this.username);
          await callApi(url, { method: "DELETE" });
          this.message = "Deleted.";
        } catch (error) {
          this.message = error.message;
        }
        this.selected = null;
        await this.loadItems();
      },

      async upload() {
        const file = this.$refs.fileInput.files[0];
        if (!file || !this.form.title.trim()) return;
        this.isUploading = true;
        this.message = "";
        try {
          let picture;
          try {
            picture = await shrinkToJpeg(file);
          } catch (error) {
            throw new Error("That file could not be read as a picture.");
          }
          const body = new FormData();
          body.append("username", this.username);
          body.append("kind", this.form.kind);
          body.append("title", this.form.title);
          body.append("note", this.form.note);
          body.append("spotId", this.form.spotId);
          body.append("image", picture, "picture.jpg");
          const item = await callApi("/api/scrapbook", { method: "POST", body: body });

          await this.loadItems();
          this.tab = { stamp: "Stamps", ticket: "Tickets", photo: "Photos" }[item.kind];
          this.message = "Added to " + this.tab + ".";
          this.finishTurn(this.views - 1); // show the new picture
          this.form = emptyForm();
          this.$refs.fileInput.value = "";
        } catch (error) {
          this.message = error.message;
        }
        this.isUploading = false;
      },
    },

    mounted() {
      this.loadItems();
      this.onKey = (event) => {
        if (!this.selected) return;
        if (event.key === "Escape") this.closeEntry();
        // Keep Tab inside the open picture instead of wandering behind it.
        if (event.key === "Tab") {
          const buttons = [...document.querySelectorAll(".viewer button")];
          const step = event.shiftKey ? -1 : 1;
          const next = (buttons.indexOf(document.activeElement) + step + buttons.length) % buttons.length;
          event.preventDefault();
          buttons[next].focus();
        }
      };
      document.addEventListener("keydown", this.onKey);
      // Turning a phone changes between one and two pages.
      narrowScreen.addEventListener("change", () => {
        this.single = narrowScreen.matches;
        this.finishTurn(0);
      });
    },
  };
})();
