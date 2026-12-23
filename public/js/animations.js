// animations.js
// Responsible for the scroll animations, made with GSAP and its ScrollTrigger
// plugin:
//   1. Parallax in the hero: the decorative layers drift at different speeds
//      while you scroll.
//   2. Reveals: the story cards and the passport rank boxes fade in one after
//      another as they scroll into view.
//
// RULE: GSAP only animates elements that are plain HTML in index.html. It must
// NOT touch anything Vue draws with v-for (the stall cards, the stamp tiles).
// GSAP hides an element by setting opacity: 0 on it, and if the filters then
// remove and re-add a card, it could stay invisible for good.
//
// This file loads last, after Vue has built the page, so every element below
// already exists.

gsap.registerPlugin(ScrollTrigger);

// How far each hero layer drifts down (in pixels) while the hero scrolls away.
// A bigger number means the layer looks closer to you, because it moves more.
// Different distances are what create the feeling of depth.
const HERO_LAYERS = [
  { selector: ".hero-orb-amber", distance: 80 },
  { selector: ".hero-orb-small", distance: 110 },
  { selector: ".hero-orb-chili", distance: 140 },
  { selector: ".hero-shape-ring", distance: 200 },
  { selector: ".hero-shape-lantern", distance: 260 },
];

// Parallax. scrub: true ties the animation to the scrollbar: scrolling down
// plays it forward, scrolling up plays it backward. ScrollTrigger watches the
// scrolling for us, so we write no scroll listener ourselves.
function addHeroParallax() {
  for (const layer of HERO_LAYERS) {
    gsap.to(layer.selector, {
      y: layer.distance,
      ease: "none", // linear, so the layer follows the scrollbar exactly
      scrollTrigger: {
        trigger: ".hero",
        start: "top top", // begins when the top of the hero reaches the top of the screen
        end: "bottom top", // ends when the bottom of the hero leaves the top of the screen
        scrub: true,
      },
    });
  }
}

// Reveal: hide the elements, then fade each one in when it scrolls into view.
// ScrollTrigger.batch collects the elements that come into view at the same
// moment (for example three cards side by side) and lets us stagger them, so
// they appear one after another. once: true means it plays only the first time.
function revealOnScroll(selector) {
  const elements = gsap.utils.toArray(selector);
  gsap.set(elements, { opacity: 0, y: 40 });

  ScrollTrigger.batch(elements, {
    start: "top 85%", // when the top of the element is 85% of the way down the screen
    once: true,
    onEnter: (batch) => {
      gsap.to(batch, { opacity: 1, y: 0, duration: 0.8, stagger: 0.15, ease: "power2.out" });
    },
  });
}

// ScrollTrigger works out where everything is when the page loads. But the
// directory grows when the stalls arrive from the server, and changes size
// every time a filter is used, which moves everything below it (the passport).
// So we ask ScrollTrigger to measure again whenever the directory changes size.
function remeasureWhenDirectoryChangesSize() {
  const watcher = new ResizeObserver(() => ScrollTrigger.refresh());
  watcher.observe(document.getElementById("directory"));
}

// People who asked their device for less motion get no animation at all.
// Nothing was hidden, so the whole page is simply visible and still.
const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

if (!prefersReducedMotion) {
  addHeroParallax();
  revealOnScroll(".story-card");
  revealOnScroll(".rank-step");
  remeasureWhenDirectoryChangesSize();
}
