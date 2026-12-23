// scrapbook.js
// Responsible for the scrapbook: the leather cover, the sideways pages, the
// large view of one item, adding pictures and deleting them. It is a Vue
// component; its HTML is the "scrapbook-template" script in index.html.
// It uses callApi() from app.js.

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

  function emptyForm() {
    return { kind: "stamp", title: "", note: "", spotId: "" };
  }

  window.ScrapbookComponent = {
    template: "#scrapbook-template",
    props: ["username", "spots", "collectedIds"],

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
          .map((spot) => ({
            key: spot._id,
            title: spot.localName,
            note: spot.englishName + " · " + spot.stampLocation,
            image: window.StampArt.url(spot),
          }));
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

      emptyText() {
        // Only an empty book explains itself; a spare blank page says nothing.
        if (this.entries.length) return "";
        return this.tab === "Stamps" ? "Collect a stamp and it appears here." : "Nothing here yet.";
      },
    },

    watch: {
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

      // The cover swings open like a door hinged on its left edge.
      openBook() {
        if (reducedMotion) {
          this.isOpen = true;
          return;
        }
        gsap.to(this.$refs.cover, {
          rotationY: -110,
          opacity: 0.2,
          duration: 0.9,
          ease: "power2.in",
          onComplete: async () => {
            this.isOpen = true;
            await this.$nextTick();
            gsap.from(this.$refs.book, { scaleX: 0.5, opacity: 0, duration: 0.6, ease: "power2.out" });
          },
        });
      },

      async closeBook() {
        this.isOpen = false;
        await this.$nextTick();
        if (!reducedMotion) {
          gsap.from(this.$refs.cover, { rotationY: -110, duration: 0.9, ease: "power2.out" });
        }
      },

      showTab(name) {
        this.tab = name;
        this.$refs.pageRow.scrollLeft = 0;
      },

      turnPage(direction) {
        const row = this.$refs.pageRow;
        row.scrollBy({ left: direction * row.clientWidth });
      },

      async openEntry(entry) {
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
    },
  };
})();
