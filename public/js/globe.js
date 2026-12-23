// globe.js
// Responsible for the opening animation: the Earth turns in space, the camera
// flies down to the visitor's country while the stars stream past, then the
// overlay fades away to show the Leaflet map underneath.
// Three.js draws the scene and GSAP moves it.

import * as THREE from "three";

// Where to aim on the globe, and how close to stop (1 is the Earth's surface).
// Bigger countries stop further away.
const TARGETS = {
  Taiwan: { lat: 23.7, lng: 121, distance: 1.7 },
  Japan: { lat: 36, lng: 136, distance: 1.9 },
  Korea: { lat: 36.3, lng: 127.9, distance: 1.75 },
  USA: { lat: 39, lng: -98, distance: 2.3 },
};
const START_DISTANCE = 4.6;
const STAR_COUNT = 1400;
const STAR_FAR = -30;
const STAR_NEAR = 6;

const overlay = document.getElementById("opening");
const canvas = document.getElementById("globe-canvas");
let scene = null;
let camera = null;
let renderer = null;
let earth = null;
let starLines = null;
let timeline = null;
let frameId = null;
let lastTime = 0;
// True once the visitor presses Skip, which can be before the image has loaded.
let skipRequested = false;
// GSAP changes this number; every frame the stars read it.
// shift slides the globe sideways (in pixels), to line up with the flat map,
// whose centre is to the right of the headline on wide screens.
const motion = { starSpeed: 0.4, shift: 0 };

function degreesToRadians(degrees) {
  return (degrees * Math.PI) / 180;
}

// How far to turn the globe so that this place faces the camera.
function rotationFor(target) {
  return {
    x: degreesToRadians(target.lat),
    y: -Math.PI / 2 - degreesToRadians(target.lng),
  };
}

// Each star is a short line. Its length grows with the speed, which is what
// makes the stars look as if they are rushing past.
function createStars() {
  const points = new Float32Array(STAR_COUNT * 6);
  for (let i = 0; i < STAR_COUNT; i++) {
    // Stars stay outside a tube around the Earth so none passes in front of it.
    const radius = 1.5 + Math.random() * 11;
    const angle = Math.random() * Math.PI * 2;
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius;
    const z = STAR_FAR + Math.random() * (STAR_NEAR - STAR_FAR);
    points.set([x, y, z, x, y, z], i * 6);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(points, 3));
  const material = new THREE.LineBasicMaterial({ color: 0xdfe8ff, transparent: true, opacity: 0.85 });
  return new THREE.LineSegments(geometry, material);
}

function moveStars(seconds) {
  const positions = starLines.geometry.attributes.position;
  const tail = 0.025 + motion.starSpeed * 0.07;
  for (let i = 0; i < STAR_COUNT; i++) {
    const head = i * 2;
    let z = positions.getZ(head) + motion.starSpeed * seconds;
    // A star that has passed the camera starts again far away.
    if (z > STAR_NEAR) {
      z = STAR_FAR;
    }
    positions.setZ(head, z);
    positions.setZ(head + 1, z - tail);
  }
  positions.needsUpdate = true;
}

// A slightly bigger see-through sphere that glows blue only near the edge.
function createAtmosphere() {
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vView;
      void main() {
        vec4 position4 = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vView = normalize(-position4.xyz);
        gl_Position = projectionMatrix * position4;
      }`,
    fragmentShader: `
      varying vec3 vNormal;
      varying vec3 vView;
      void main() {
        float edge = 1.0 - max(dot(vNormal, vView), 0.0);
        gl_FragColor = vec4(0.35, 0.6, 1.0, pow(edge, 3.0) * 0.9);
      }`,
  });
  return new THREE.Mesh(new THREE.SphereGeometry(1.025, 96, 64), material);
}

function buildScene(texture) {
  renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true });
  // Capped at 2: sharper than that costs phones a lot and is hard to see.
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setClearColor(0x070b18);

  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(40, 1, 0.05, 100);

  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
  earth = new THREE.Mesh(
    new THREE.SphereGeometry(1, 128, 96),
    new THREE.MeshLambertMaterial({ map: texture })
  );
  scene.add(earth);
  scene.add(createAtmosphere());

  starLines = createStars();
  scene.add(starLines);

  scene.add(new THREE.AmbientLight(0xffffff, 1.6));
  const sun = new THREE.DirectionalLight(0xffffff, 1.6);
  sun.position.set(-2, 1.5, 3);
  scene.add(sun);
}

// On a tall phone screen the whole globe only fits if the camera is further back.
function startDistance() {
  return camera.aspect < 1 ? START_DISTANCE / Math.max(camera.aspect, 0.45) : START_DISTANCE;
}

function resize() {
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
}

function drawFrame(time) {
  // Capped so that a pause (another tab) does not make the stars jump.
  const seconds = Math.min((time - lastTime) / 1000, 0.05);
  lastTime = time;
  moveStars(seconds);
  // A negative offset moves the whole picture to the right.
  camera.setViewOffset(window.innerWidth, window.innerHeight, -motion.shift, 0, window.innerWidth, window.innerHeight);
  renderer.render(scene, camera);
  frameId = requestAnimationFrame(drawFrame);
}

function finish() {
  skipRequested = true;
  if (timeline) {
    timeline.kill();
  }
  cancelAnimationFrame(frameId);
  overlay.hidden = true;
  window.SpotMap.dropPins();
}

function play() {
  const home = window.SpotMap.homeCountry;
  const target = TARGETS[home];
  const end = rotationFor(target);

  if (timeline) {
    timeline.kill();
  }
  cancelAnimationFrame(frameId);
  window.SpotMap.show(home, false);
  overlay.hidden = false;
  gsap.set(overlay, { opacity: 1 });
  resize();

  // Start turned away from the target so the Earth visibly spins towards it.
  earth.rotation.set(0.25, end.y - 2.4, 0);
  camera.position.set(0, 0, startDistance());
  motion.starSpeed = 0.4;
  motion.shift = 0;

  timeline = gsap.timeline({ onComplete: finish });
  timeline
    .to(earth.rotation, { y: end.y - 0.7, duration: 1.6, ease: "sine.in" })
    .to(earth.rotation, { x: end.x, y: end.y, duration: 2.6, ease: "power2.out" })
    .to(camera.position, { z: target.distance, duration: 2.8, ease: "power2.inOut" }, "<0.2")
    .to(motion, { shift: window.SpotMap.coveredWidth() / 2, duration: 2.8, ease: "power2.inOut" }, "<")
    // The stars surge while the camera flies, then settle.
    .to(motion, { starSpeed: 22, duration: 1.3, ease: "power2.in" }, "<")
    .to(motion, { starSpeed: 0.6, duration: 1.5, ease: "power2.out" }, ">")
    .to(overlay, { opacity: 0, duration: 0.8, ease: "power1.inOut" }, "-=0.2");

  lastTime = performance.now();
  frameId = requestAnimationFrame(drawFrame);
}

function loadTexture() {
  return new THREE.TextureLoader().loadAsync("images/earth.jpg");
}

async function prepare() {
  if (!renderer) {
    buildScene(await loadTexture());
    window.addEventListener("resize", resize);
  }
}

// If anything goes wrong with the 3D scene, the visitor still gets the map.
async function playSafely() {
  skipRequested = false;
  // Cover the page while the image loads.
  gsap.set(overlay, { opacity: 1 });
  overlay.hidden = false;
  try {
    await prepare();
    if (skipRequested) {
      return;
    }
    play();
    sessionStorage.setItem("introPlayed", "yes");
  } catch (error) {
    console.error("Opening animation skipped:", error);
    overlay.hidden = true;
  }
}

window.globeStarted = true;
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const replayButton = document.getElementById("replay-intro");
document.getElementById("skip-intro").addEventListener("click", finish);
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !overlay.hidden) {
    finish();
  }
});

if (reducedMotion) {
  replayButton.hidden = true;
} else {
  replayButton.addEventListener("click", playSafely);
  // Once per visit, so reloading the page is not annoying.
  if (!sessionStorage.getItem("introPlayed")) {
    playSafely();
  }
}
