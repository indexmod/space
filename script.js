import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";

// Preserved from indexmod/click.
const STREAM_URL = "https://stream-mixtape-geo.ntslive.net/mixtape";
const audio = document.querySelector("#audio");
const canvas = document.querySelector("#space");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
renderer.setClearColor(0x000000, 1);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x000000);
const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 100);
camera.position.set(0, 0, 8);
const sphere = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 64), new THREE.MeshStandardMaterial({ color: 0xb8c0ca, roughness: 0.72, metalness: 0.05 }));
scene.add(sphere);
// The main light is to the left and 45 degrees toward the viewer.
const sideLight = new THREE.DirectionalLight(0xffffff, 4.6);
sideLight.position.set(-1, 0, 1);
scene.add(sideLight);
const ambient = new THREE.AmbientLight(0xffffff, 0.035);
scene.add(ambient);
const MAX_DIM_STEPS = 8;
let dimStep = 0;
let targetBrightness = 1;
let brightness = 1;
let playing = false;
function resize() {
  const width = window.innerWidth;
  const height = window.innerHeight;
  renderer.setSize(width, height, false);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  // A 43.7% viewport-minimum diameter is about 15% of the viewport; narrow screens cap at 40vw.
  const diameter = Math.min(0.437 * Math.min(width, height), 0.4 * width);
  const visibleHeight = 2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const radius = (diameter / height) * visibleHeight / 2;
  sphere.scale.setScalar(radius);
  const projectedRadius = (diameter / 2) / Math.sqrt(1 - (radius / camera.position.z) ** 2);
  document.documentElement.style.setProperty("--star-x", `${width * 0.75 + projectedRadius / 2}px`);
}
function render() {
  brightness += (targetBrightness - brightness) * 0.075;
  if (Math.abs(targetBrightness - brightness) < 0.0005) brightness = targetBrightness;
  sideLight.intensity = 4.6 * brightness;
  renderer.render(scene, camera);
  requestAnimationFrame(render);
}
canvas.addEventListener("click", async () => {
  if (!playing) {
    audio.src = STREAM_URL;
    audio.volume = 1;
    try { await audio.play(); playing = true; } catch (error) { console.error("Unable to start the NTS stream:", error); }
    return;
  }
  dimStep = Math.min(dimStep + 1, MAX_DIM_STEPS);
  targetBrightness = THREE.MathUtils.lerp(1, 0.012, dimStep / MAX_DIM_STEPS);
});
audio.addEventListener("error", () => { playing = false; });
window.addEventListener("resize", resize);
resize();
render();
