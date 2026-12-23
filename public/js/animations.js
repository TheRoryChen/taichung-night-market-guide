// animations.js
// Responsible for the scroll animations, made with GSAP ScrollTrigger:
//   1. Parallax: the big stamp shapes drift at different speeds as you scroll.
//   2. Reveals: headings, cards and rank boxes fade in as they come into view.
//
// Only elements written in index.html are animated, never the ones Vue repeats
// with v-for. GSAP hides an element with opacity: 0 first, and a card that Vue
// re-created after filtering could otherwise stay invisible.

gsap.registerPlugin(ScrollTrigger);

// A bigger distance looks closer, because it moves more.
const FLOATING = [
  { selector: ".float-1", distance: 90 },
  { selector: ".float-2", distance: -160 },
  { selector: ".float-3", distance: -90 },
];

// scrub ties the movement to the scrollbar, forwards and backwards.
function addParallax() {
  for (const shape of FLOATING) {
    gsap.fromTo(shape.selector,
      { y: -shape.distance, rotation: -15 },
      {
        y: shape.distance,
        rotation: 15,
        ease: "none",
        scrollTrigger: { trigger: ".how", start: "top bottom", end: "bottom top", scrub: true },
      });
  }
}

// batch() groups the elements that appear at the same moment and staggers them.
function revealOnScroll(selector) {
  const elements = gsap.utils.toArray(selector);
  gsap.set(elements, { opacity: 0, y: 40 });
  ScrollTrigger.batch(elements, {
    start: "top 90%",
    once: true,
    onEnter: (batch) => gsap.to(batch, { opacity: 1, y: 0, duration: 0.8, stagger: 0.15, ease: "power2.out" }),
  });
}

// People who asked for less motion get no animation, and nothing is hidden.
if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  addParallax();
  revealOnScroll(".reveal");
  // Depth on the big photo: it moves more slowly than the page.
  gsap.fromTo(".stage-photos", { yPercent: -7 }, {
    yPercent: 7,
    ease: "none",
    scrollTrigger: { trigger: ".stage", start: "top bottom", end: "bottom top", scrub: true },
  });
  // The page changes height when spots load or filters change, which moves
  // everything below, so ScrollTrigger has to measure again.
  new ResizeObserver(() => ScrollTrigger.refresh()).observe(document.getElementById("app"));
}
