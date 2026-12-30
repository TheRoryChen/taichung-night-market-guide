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
  window.shrinkToJpeg = shrinkToJpeg; // app.js uses it for the picture of a stamp

  const narrowScreen = window.matchMedia("(max-width: 767px)");

  const ScrapPage = {
    template: "#page-template",
    props: ["entries", "number", "emptyText"],
    emits: ["open"],
  };

  // Today in the visitor's own time zone, written 2026-12-27.
  function today() {
    const day = new Date();
    const two = (number) => String(number).padStart(2, "0");
    return day.getFullYear() + "-" + two(day.getMonth() + 1) + "-" + two(day.getDate());
  }

  function emptyForm() {
    return { kind: "stamp", title: "", note: "", spotId: "", date: today() };
  }

  // "2026-12-27" written the way you would by hand. Empty if there is no date.
  function writeDay(day, style) {
    if (!day) return "";
    return new Date(day + "T12:00:00").toLocaleDateString("en-GB", style);
  }

  // How crooked one thing is stuck in. The numbers come from its id, so it lies
  // the same way every time you open the book.
  function scrappy(key) {
    let seed = 7;
    for (const letter of key) seed = (seed * 31 + letter.charCodeAt(0)) % 2147483647;
    const between = (low, high) => {
      seed = (seed * 48271) % 2147483647;
      return low + (seed / 2147483647) * (high - low);
    };
    return {
      look: {
        "--tilt": between(-9, 9).toFixed(1) + "deg",
        "--dx": between(-7, 7).toFixed(0) + "px",
        "--dy": between(-10, 10).toFixed(0) + "px",
        "--size": between(0.86, 1.04).toFixed(2),
        "--scrawl": between(-4, 4).toFixed(1) + "deg",
      },
      tape: "tape-" + Math.floor(between(0, 4)),
    };
  }

  window.ScrapbookComponent = {
    template: "#scrapbook-template",
    components: { "scrap-page": ScrapPage },
    props: ["username", "spots", "collectedIds", "visits"],

    data() {
      return {
        isOpen: false,
        tabs: ["All", "Stamps", "Tickets", "Photos"],
        tab: "All",
        today: today(),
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

      // Everything that belongs under the chosen tab, oldest first.
      entries() {
        const uploads = this.items.map((item) => ({
          key: item._id,
          itemId: item._id,
          kind: item.kind,
          spotId: item.spotId,
          title: item.title,
          note: item.note,
          scribble: item.note, // what is written beside it on the page
          image: item.imageUrl,
          day: item.date,
          photo: item.kind === "stamp" ? this.photoOf(item.spotId) : null,
        }));

        // A drawn stamp for each collected spot they have not scanned themselves.
        const scannedIds = uploads.filter((entry) => entry.kind === "stamp").map((entry) => entry.spotId);
        const collected = this.spots
          .filter((spot) => this.collectedIds.includes(spot._id) && !scannedIds.includes(spot._id))
          .map((spot) => {
            const visit = this.visits[spot._id] || {};
            const place = spot.englishName + " · " + spot.stampLocation;
            return {
              key: spot._id,
              kind: "stamp",
              title: spot.localName,
              note: visit.note ? visit.note + " (" + place + ")" : place,
              scribble: visit.note,
              image: window.StampArt.url(spot),
              day: visit.date,
              photo: visit.photoUrl,
              canAddPhoto: true,
            };
          });

        const wanted = { Stamps: "stamp", Tickets: "ticket", Photos: "photo" }[this.tab];
        return collected
          .concat(uploads)
          .filter((entry) => !wanted || entry.kind === wanted)
          // Things with no date go at the back.
          .sort((a, b) => (a.day || "9999").localeCompare(b.day || "9999"))
          .map((entry) => ({
            ...entry,
            ...scrappy(entry.key),
            date: writeDay(entry.day, { day: "numeric", month: "short", year: "numeric" }),
            month: writeDay(entry.day, { month: "long", year: "numeric" }),
          }));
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
        return this.tab === "All" || this.tab === "Stamps" ? "Collect a stamp and it appears here." : "Nothing here yet.";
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
      // The picture taken when this place was stamped, if there is one.
      photoOf(spotId) {
        const visit = this.visits[spotId];
        return visit ? visit.photoUrl : null;
      },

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

      // ---------- Opening and closing, as one movement ----------
      // The closed cover straightens, then the open book is put exactly where
      // it was, with a "lid" that looks like the cover lying on its right page.
      // The lid swings over on the spine while the book slides to the middle,
      // and its underside is the left page. So nothing ever jumps or fades.

      // Where an element sits inside this component, ignoring any 3D transform.
      boxOf(element) {
        const corner = (node) => {
          let x = 0;
          let y = 0;
          for (; node; node = node.offsetParent) {
            x += node.offsetLeft;
            y += node.offsetTop;
          }
          return { x: x, y: y };
        };
        const at = corner(element);
        const home = corner(this.$el);
        return { x: at.x - home.x, y: at.y - home.y, width: element.offsetWidth, height: element.offsetHeight };
      },

      // Builds the lid and returns a function that poses the whole book:
      // 0 is closed, 1 is fully open.
      buildLid(front) {
        const volume = this.$refs.volume;
        const sheet = this.$refs.right.$el;
        const lid = document.createElement("div");
        lid.className = "lid";
        lid.setAttribute("aria-hidden", "true");
        const outside = document.createElement("div");
        outside.className = "lid-face";
        front.forEach((part) => outside.appendChild(part.cloneNode(true)));
        const inside = document.createElement("div");
        inside.className = "lid-face lid-inside";
        if (!this.single) {
          const page = this.$refs.source.children[0].cloneNode(true);
          page.classList.add("sheet", "sheet-left");
          inside.appendChild(page);
        }
        lid.append(outside, inside);
        volume.appendChild(lid);
        volume.classList.add("moving");

        const closed = this.coverBox;
        const open = this.boxOf(volume);
        const page = this.boxOf(sheet);
        const dx = closed.x + closed.width / 2 - (page.x + page.width / 2);
        const dy = closed.y + closed.height / 2 - (page.y + page.height / 2);
        const sx = closed.width / page.width;
        const sy = closed.height / page.height;
        const pivot = (((page.x - open.x + page.width / 2) / open.width) * 100).toFixed(2) + "% 50%";

        return (progress) => {
          const left = 1 - progress;
          gsap.set(volume, { x: dx * left, y: dy * left, scaleX: 1 + (sx - 1) * left, scaleY: 1 + (sy - 1) * left, rotationX: 13, transformOrigin: pivot });
          lid.style.transform = "translateZ(2px) rotateY(" + -180 * progress + "deg)";
          // The leather boards widen under the lid as it goes over. On a phone
          // there is only one page, so the lid leaves the screen and fades.
          if (!this.single) volume.style.setProperty("--spread", progress);
          else lid.style.setProperty("--fade", Math.min(1, left / 0.4));
        };
      },

      removeLid() {
        const volume = this.$refs.volume;
        volume.querySelector(".lid").remove();
        volume.classList.remove("moving");
        volume.style.removeProperty("--spread");
        gsap.set(volume, { clearProps: "transform,transformOrigin" });
      },

      swingLid(pose, from, to, duration) {
        const state = { p: from };
        pose(from);
        return new Promise((done) => {
          gsap.to(state, { p: to, duration: duration, ease: "power2.inOut", onUpdate: () => pose(state.p), onComplete: done });
        });
      },

      async openBook() {
        if (this.animating) return;
        this.settle(0);
        if (reducedMotion) {
          this.isOpen = true;
          return;
        }
        this.animating = true;
        const cover = this.$refs.cover;
        const wrap = cover.parentElement;
        const tipX = Number(wrap.style.getPropertyValue("--mx")) || 0;
        const tipY = Number(wrap.style.getPropertyValue("--my")) || 0;
        // First turn the closed book to face us.
        cover.classList.add("moving");
        await new Promise((done) => {
          gsap.fromTo(cover, { rotationX: 14 - tipY * 8, rotationY: -20 + tipX * 16 }, { rotationX: 13, rotationY: 0, duration: 0.35, ease: "power1.inOut", onComplete: done });
        });
        this.coverBox = this.boxOf(cover);
        const front = [...this.$refs.board.querySelectorAll(".cover-art, .cover-title")];

        this.isOpen = true;
        await this.$nextTick();
        const pose = this.buildLid(front);
        this.coverFront = front;
        gsap.from(this.$el.querySelectorAll(".book-extra"), { autoAlpha: 0, duration: 0.5, delay: 0.9, clearProps: "all" });
        await this.swingLid(pose, 0, 1, 1.25);
        this.removeLid();
        this.animating = false;
      },

      // The same movement backwards.
      async closeBook() {
        if (this.animating) return;
        this.finishTurn(this.view);
        if (reducedMotion) {
          this.isOpen = false;
          return;
        }
        this.animating = true;
        // The lid's underside is page 1, so go back to the first pages first.
        this.settle(0);
        this.untilt({ currentTarget: this.$refs.volume.parentElement });
        await this.$nextTick();
        gsap.to(this.$el.querySelectorAll(".book-extra"), { autoAlpha: 0, duration: 0.25 });
        await this.swingLid(this.buildLid(this.coverFront), 1, 0, 1.1);
        this.isOpen = false;
        await this.$nextTick();
        const cover = this.$refs.cover;
        cover.classList.add("moving");
        gsap.fromTo(cover, { rotationX: 13, rotationY: 0 }, {
          rotationX: 14,
          rotationY: -20,
          duration: 0.4,
          ease: "power1.inOut",
          onComplete: () => {
            cover.classList.remove("moving");
            gsap.set(cover, { clearProps: "transform" });
            this.animating = false;
          },
        });
      },

      // Tips the book towards the mouse. CSS reads the two numbers (-1 to 1).
      tilt(event) {
        if (reducedMotion || event.pointerType !== "mouse" || this.drag || this.animating) return;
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
        if (this.animating || this.turning || to < 0 || to >= this.views) return false;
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
        if (reducedMotion || this.animating || this.turning || event.button !== 0) return;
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
        if (this.animating) return;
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
          body.append("date", this.form.date);
          body.append("image", picture, "picture.jpg");
          const item = await callApi("/api/scrapbook", { method: "POST", body: body });

          await this.loadItems();
          const home = { stamp: "Stamps", ticket: "Tickets", photo: "Photos" }[item.kind];
          if (this.tab !== "All") this.tab = home;
          this.message = "Added to " + home + ".";
          // Turn to wherever its date puts it.
          const at = this.entries.findIndex((entry) => entry.key === item._id);
          this.finishTurn(Math.floor(at / (this.single ? ENTRIES_PER_PAGE : ENTRIES_PER_PAGE * 2)));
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
