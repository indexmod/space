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
const sphere = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 64), new THREE.MeshStandardMaterial({ color: 0xb8c0ca, roughness: 0.48, metalness: 0.05 }));
scene.add(sphere);
// The primary light is exactly perpendicular to the camera's viewing direction.
const sideLight = new THREE.DirectionalLight(0xffffff, 4.6);
sideLight.position.set(-1, 0, 0);
scene.add(sideLight);

// Capture the real scene from the mirror's center, excluding the mirror itself.
const reflectionTarget = new THREE.WebGLCubeRenderTarget(512, {
  generateMipmaps: true,
  minFilter: THREE.LinearMipmapLinearFilter,
  type: THREE.HalfFloatType
});
const reflectionCamera = new THREE.CubeCamera(0.01, 100, reflectionTarget);
scene.add(reflectionCamera);
const mirror = new THREE.Mesh(
  new THREE.SphereGeometry(0.2, 64, 48),
  new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: 0.025, envMap: reflectionTarget.texture })
);
scene.add(mirror);

// A visible representation of the distant light exists only for reflection capture.
const sourceMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff });
const source = new THREE.Mesh(new THREE.SphereGeometry(0.18, 32, 24), sourceMaterial);
source.layers.set(1);
scene.add(source);
for (const face of reflectionCamera.children) face.layers.enable(1);

// A very weak bounce approximates the light returned by the mirror onto the main sphere.
const bounce = new THREE.PointLight(0xffffff, 0.13, 0, 2);
scene.add(bounce);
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
  mirror.scale.setScalar(radius);
  mirror.position.set(radius * 1.55, 0, 0);
  reflectionCamera.position.copy(mirror.position);
  source.position.set(-radius * 4, 0, 0);
  source.scale.setScalar(radius);
  bounce.position.set(radius * 1.36, 0, 0);
  bounce.intensity = 0.13 * radius * radius * brightness;
}
function render() {
  brightness += (targetBrightness - brightness) * 0.075;
  if (Math.abs(targetBrightness - brightness) < 0.0005) brightness = targetBrightness;
  sideLight.intensity = 4.6 * brightness;
  bounce.intensity = 0.13 * sphere.scale.x * sphere.scale.x * brightness;
  sourceMaterial.color.setScalar(brightness);
  mirror.visible = false;
  reflectionCamera.update(renderer, scene);
  mirror.visible = true;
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
