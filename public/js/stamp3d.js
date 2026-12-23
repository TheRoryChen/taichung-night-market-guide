// stamp3d.js
// Responsible for the reward after collecting: a 3D rubber stamp takes ink,
// presses the paper and leaves the spot's picture behind. The model was made in
// Blender (3d/stamp.blend); GSAP moves it, so all the movement is here in code.
//
// app.js calls window.StampReward.play({ image, name, points, rank }).
// With reduced motion, or without 3D support, the picture is simply shown.

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const overlay = document.getElementById("reward");
const canvas = document.getElementById("reward-canvas");
const still = document.getElementById("reward-still");
const closeButton = document.getElementById("reward-close");

let THREE = null;
let stage = null; // the renderer, scene, camera and models, built on first use
let timeline = null;
let lastFocused = null;
let latestPlay = 0; // lets a slow, older load notice it has been replaced

// The 3D library is only downloaded the first time it is needed.
async function buildStage() {
  THREE = await import("three");
  const { GLTFLoader } = await import("three/addons/loaders/GLTFLoader.js");
  const renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; // gentler highlights, like a camera
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);

  // A virtual studio room, so the brass and varnish have something to reflect.
  const { RoomEnvironment } = await import("three/addons/environments/RoomEnvironment.js");
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.55;

  const sun = new THREE.DirectionalLight(0xfff1dc, 2.4);
  sun.position.set(-4, 7, 4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.radius = 6; // soft edges
  Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8 });
  scene.add(sun);

  const loader = new THREE.TextureLoader();
  const wood = await loader.loadAsync("images/textures/desk.jpg");
  wood.colorSpace = THREE.SRGBColorSpace;
  wood.wrapS = wood.wrapT = THREE.RepeatWrapping;

  // The desk everything stands on.
  const deskWood = wood.clone();
  deskWood.repeat.set(2, 2);
  const desk = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.MeshStandardMaterial({ map: deskWood, roughness: 0.6 }));
  desk.rotation.x = -Math.PI / 2;
  desk.position.y = -0.03;
  desk.receiveShadow = true;
  scene.add(desk);

  const paper = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4), new THREE.MeshStandardMaterial({ map: paperTexture(), roughness: 1 }));
  paper.rotation.x = -Math.PI / 2; // lay it flat
  paper.position.x = 1.1;
  paper.receiveShadow = true;
  scene.add(paper);

  // The printed stamp: a see-through picture just above the paper.
  const print = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 2.3), new THREE.MeshBasicMaterial({ transparent: true }));
  print.rotation.x = -Math.PI / 2;
  print.position.set(paper.position.x, 0.01, 0);
  scene.add(print);

  const model = await new GLTFLoader().loadAsync("models/stamp.glb");
  const stamp = model.scene.getObjectByName("stamp");
  const inkpad = model.scene.getObjectByName("inkpad");
  inkpad.position.set(-1.9, 0, 0);
  for (const object of [stamp, inkpad]) {
    object.traverse((part) => {
      if (!part.isMesh) return;
      part.castShadow = true;
      part.receiveShadow = true;
      // Wrap the photographed wood grain round the wooden parts.
      if (part.material.name === "wood") {
        part.geometry.setAttribute("uv", woodUv(part.geometry));
        part.material.map = wood;
        part.material.color.set(0xffd9b0);
        part.material.roughness = 0.28;
      }
    });
  }
  scene.add(stamp, inkpad);
  return { renderer, scene, camera, stamp, print };
}

// The model has no texture coordinates, so we make them: how far round the
// upright axis a point is, and how high up it is.
function woodUv(geometry) {
  const position = geometry.attributes.position;
  const uv = new THREE.Float32BufferAttribute(new Float32Array(position.count * 2), 2);
  for (let i = 0; i < position.count; i++) {
    const around = Math.atan2(position.getZ(i), position.getX(i)) / Math.PI;
    uv.setXY(i, around, position.getY(i) * 0.35);
  }
  return uv;
}

// Cream paper with tiny fibres, painted on a canvas.
function paperTexture() {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const context = canvas.getContext("2d");
  context.fillStyle = "#FBF6E9";
  context.fillRect(0, 0, size, size);
  for (let i = 0; i < 9000; i++) {
    context.fillStyle = "rgba(120, 95, 55, " + Math.random() * 0.12 + ")";
    context.fillRect(Math.random() * size, Math.random() * size, 1 + Math.random() * 3, 1);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function draw() {
  stage.renderer.render(stage.scene, stage.camera);
}

// Fits the renderer to the screen. A narrow phone needs the camera further back.
function resize() {
  if (!stage || overlay.hidden) return;
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  stage.renderer.setSize(width, height, false);
  stage.camera.aspect = width / height;
  const distance = Math.max(9, 10.8 / Math.max(stage.camera.aspect, 0.45));
  stage.camera.position.set(0, distance * 0.72, distance * 0.7);
  stage.camera.lookAt(0, 0.6, 0);
  stage.camera.updateProjectionMatrix();
  draw();
}

// The 3D story: dip in the ink, move across, press, lift.
function animate() {
  const { stamp, print } = stage;
  const paperX = print.position.x;
  stamp.position.set(-1.9, 1.5, 0);
  stamp.rotation.set(0, 0, 0);
  print.material.opacity = 0;

  timeline = gsap.timeline({ onUpdate: draw, onComplete: finish });
  timeline
    .to(stamp.position, { y: 0.3, duration: 0.35, ease: "power2.in" })
    .to(stamp.position, { y: 1.3, duration: 0.35, ease: "power2.out" })
    .to(stamp.position, { x: paperX, duration: 0.5, ease: "power1.inOut" })
    .to(stamp.rotation, { y: Math.PI * 2, duration: 0.5, ease: "power1.inOut" }, "<")
    .to(stamp.position, { y: 0.02, duration: 0.22, ease: "power4.in" })
    .set(print.material, { opacity: 1 })
    .to(stamp.scale, { y: 0.85, x: 1.06, z: 1.06, duration: 0.1, yoyo: true, repeat: 1 })
    .to(stamp.position, { y: 1.6, duration: 0.45, ease: "power2.out" }, "+=0.15")
    .to(stamp.position, { x: paperX + 9, y: 3, duration: 0.45, ease: "power2.in" });
}

function finish() {
  closeButton.textContent = "Continue";
}

function showStill(image) {
  canvas.hidden = true;
  still.hidden = false;
  still.src = image;
  finish();
}

async function play(reward) {
  if (timeline) timeline.kill();
  const thisPlay = ++latestPlay;
  // If a reward is already open, keep the element focused before the first one.
  if (overlay.hidden) lastFocused = document.activeElement;
  document.getElementById("reward-name").textContent = reward.name;
  document.getElementById("reward-score").textContent = reward.points + " points · " + reward.rank;
  still.alt = "Stamp of " + reward.name;
  still.hidden = true;
  canvas.hidden = false;
  closeButton.textContent = "Skip ▸";
  overlay.hidden = false;
  closeButton.focus();

  if (reducedMotion) {
    showStill(reward.image);
    return;
  }
  try {
    stage = stage || (await buildStage());
    const texture = await new THREE.TextureLoader().loadAsync(reward.image);
    texture.colorSpace = THREE.SRGBColorSpace;
    if (overlay.hidden || thisPlay !== latestPlay) return; // skipped or replaced while loading
    if (stage.print.material.map) stage.print.material.map.dispose(); // free the old picture
    stage.print.material.map = texture;
    stage.print.material.needsUpdate = true;
    resize();
    animate();
  } catch (error) {
    console.error(error);
    showStill(reward.image);
  }
}

function close() {
  if (timeline) timeline.kill();
  timeline = null;
  overlay.hidden = true;
  if (lastFocused) lastFocused.focus();
}

closeButton.addEventListener("click", close);
document.addEventListener("keydown", (event) => {
  if (overlay.hidden) return;
  if (event.key === "Escape") close();
  // There is only one button, so Tab stays on it.
  if (event.key === "Tab") event.preventDefault();
});
window.addEventListener("resize", resize);

window.StampReward = { play: play };
