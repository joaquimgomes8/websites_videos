import * as THREE from "three";
import { createRabbit } from "./rabbit.js";

const CONFIG = {
  width: 1920,
  height: 1080,
  fps: 30,
  duration: 10,
  background: 0x000000,
};

const params = new URLSearchParams(location.search);
const AUTOPLAY = params.get("autoplay") !== "0";
const stage = document.getElementById("stage");
if (!stage) throw new Error("A área de animação #stage não foi encontrada.");

const scene = new THREE.Scene();
scene.background = new THREE.Color(CONFIG.background);
const camera = new THREE.PerspectiveCamera(35, CONFIG.width / CONFIG.height, 0.1, 100);
camera.position.set(0, 1.65, 7.6);
camera.lookAt(0, 1.65, 0);

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.setSize(CONFIG.width, CONFIG.height);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;
stage.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xfff8f2, 0x282337, 1.25));
const key = new THREE.DirectionalLight(0xfff7eb, 2.4);
key.position.set(3.5, 6, 6);
key.castShadow = true;
key.shadow.mapSize.set(1024, 1024);
key.shadow.camera.left = -4;
key.shadow.camera.right = 4;
key.shadow.camera.top = 5;
key.shadow.camera.bottom = -1;
key.shadow.bias = -0.0002;
const fill = new THREE.DirectionalLight(0xd8d0ff, 0.65);
fill.position.set(-4, 2.5, 4);
const rim = new THREE.DirectionalLight(0xc9a8f4, 1.35);
rim.position.set(-3, 4, -4);
scene.add(key, fill, rim);

const rig = createRabbit();
const { character } = rig;
scene.add(character);

const shadowCanvas = document.createElement("canvas");
shadowCanvas.width = 128;
shadowCanvas.height = 64;
const shadowContext = shadowCanvas.getContext("2d");
if (!shadowContext) throw new Error("Não foi possível preparar a sombra do personagem.");
const gradient = shadowContext.createRadialGradient(64, 32, 2, 64, 32, 64);
gradient.addColorStop(0, "rgba(105, 88, 130, 0.46)");
gradient.addColorStop(0.55, "rgba(58, 52, 79, 0.25)");
gradient.addColorStop(1, "rgba(15, 15, 24, 0)");
shadowContext.fillStyle = gradient;
shadowContext.fillRect(0, 0, shadowCanvas.width, shadowCanvas.height);
const contactShadow = new THREE.Mesh(
  new THREE.PlaneGeometry(1.8, 0.26),
  new THREE.MeshBasicMaterial({
    map: new THREE.CanvasTexture(shadowCanvas),
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  }),
);
contactShadow.position.set(0, -0.035, -0.65);
scene.add(contactShadow);

const travelRange = 2.1;
const motion = {
  positionX: 0,
  speed: 0.68,
  direction: 1,
  duration: CONFIG.duration,
  gait: "run",
};

function wrap(value, length) {
  return ((value % length) + length) % length;
}

function sineTravelIntegral(angle) {
  const section = Math.floor((angle + Math.PI / 2) / Math.PI);
  const sign = section % 2 === 0 ? 1 : -1;
  return 2 * section + 1 + sign * Math.sin(angle);
}

function movementAt(time) {
  const normalizedX = THREE.MathUtils.clamp(motion.positionX / travelRange, -1, 1);
  const initialAngle = Math.asin(normalizedX);
  const startAngle = motion.direction > 0 ? initialAngle : Math.PI - initialAngle;
  const angle = startAngle + (motion.speed * time) / travelRange;
  const distance = travelRange * (sineTravelIntegral(angle) - sineTravelIntegral(startAngle));
  return { x: travelRange * Math.sin(angle), distance };
}

function keepPawsOnGround() {
  character.position.y = 0;
  character.updateMatrixWorld(true);
  let lowestPoint = Infinity;
  for (const leg of rig.legs) {
    const frontReach = leg.isHind ? 0.29 : 0.21;
    for (const [x, y, z] of [
      [0, -0.16, 0],
      [-0.10, -0.13, -frontReach],
      [0.10, -0.13, -frontReach],
      [-0.10, -0.13, frontReach],
      [0.10, -0.13, frontReach],
      [0, -0.12, frontReach + 0.06],
    ]) {
      const point = leg.paw.localToWorld(new THREE.Vector3(x, y, z));
      lowestPoint = Math.min(lowestPoint, point.y);
    }
  }
  character.position.y = -lowestPoint;
}

function updatePose(time) {
  const movement = movementAt(time);
  character.position.x = movement.x;
  character.rotation.y = motion.direction * 0.32;

  const strideLength = motion.gait === "run" ? 0.76 : 1.02;
  const stride = (movement.distance * Math.PI * 2) / strideLength;
  const intensity = Math.min(1, motion.speed / 0.68);

  for (const leg of rig.legs) {
    if (intensity === 0) {
      leg.hip.rotation.x = 0;
      leg.knee.rotation.x = 0;
      leg.ankle.rotation.x = 0;
      continue;
    }
    const inDiagonalPair = (leg.side < 0) === !leg.isHind;
    const phase = stride + Math.PI / 2 + (inDiagonalPair ? 0 : Math.PI);
    leg.hip.rotation.x = -Math.sin(phase) * (motion.gait === "run" ? 0.43 : 0.28);
    leg.knee.rotation.x = Math.max(0, Math.cos(phase)) * (motion.gait === "run" ? 0.58 : 0.32);
    leg.ankle.rotation.x = -(leg.hip.rotation.x + leg.knee.rotation.x) * 0.62;
  }

  rig.torso.position.y = 1.2 + (1 - Math.cos(stride * 2)) * 0.018 * intensity;
  rig.torso.rotation.x = Math.sin(stride) * 0.018 * intensity;
  rig.head.rotation.x = -Math.sin(stride) * 0.025 * intensity;
  rig.head.rotation.z = Math.sin(stride * 0.5) * 0.012 * intensity;
  rig.ears[0].pivot.rotation.z = rig.ears[0].baseTilt + Math.sin(stride * 0.72) * 0.06 * intensity;
  rig.ears[1].pivot.rotation.z = rig.ears[1].baseTilt + Math.sin(stride * 0.72 + 0.5) * 0.08 * intensity;
  rig.tail.rotation.x = Math.sin(stride * 0.7) * 0.16 * intensity;
  rig.tail.rotation.y = Math.sin(stride * 0.35) * 0.11 * intensity;
  rig.scarf.rotation.x = Math.sin(stride) * 0.035 * intensity;

  keepPawsOnGround();
  contactShadow.position.x = character.position.x;
  contactShadow.position.y = -0.035 + character.position.y * 0.25;
}

function renderAt(time) {
  const value = Number(time);
  if (!Number.isFinite(value)) throw new TypeError("O tempo da animação deve ser um número finito.");
  updatePose(Math.max(0, value));
  renderer.render(scene, camera);
}

const clips = [
  { name: "walk", update: time => { motion.gait = "walk"; renderAt(time); } },
  { name: "run", update: time => { motion.gait = "run"; renderAt(time); } },
];

let playing = false;
let startTime = 0;
let animationFrame = 0;

function loop(now) {
  if (!playing) return;
  const elapsed = (now - startTime) / 1000;
  if (elapsed >= motion.duration) {
    renderAt(motion.duration);
    playing = false;
    window.animationDone = true;
    return;
  }
  renderAt(elapsed);
  animationFrame = requestAnimationFrame(loop);
}

function play() {
  if (playing) return;
  window.animationDone = false;
  playing = true;
  startTime = performance.now();
  animationFrame = requestAnimationFrame(loop);
}

function stop() {
  playing = false;
  cancelAnimationFrame(animationFrame);
}

function setPositionX(value) {
  const position = Number(value);
  if (!Number.isFinite(position)) throw new TypeError("A posição horizontal deve ser um número finito.");
  motion.positionX = THREE.MathUtils.clamp(position, -travelRange, travelRange);
  renderAt(0);
}

function setSpeed(value) {
  const speed = Number(value);
  if (!Number.isFinite(speed) || speed < 0) {
    throw new RangeError("A velocidade deve ser um número finito maior ou igual a zero.");
  }
  motion.speed = speed;
  renderAt(0);
}

function setDirection(value) {
  const direction = Number(value);
  if (direction !== -1 && direction !== 1) {
    throw new RangeError("A direção deve ser 1 ou -1.");
  }
  motion.direction = direction;
  renderAt(0);
}

function setDuration(seconds) {
  const duration = Number(seconds);
  if (!Number.isFinite(duration) || duration <= 0) {
    throw new RangeError("A duração deve ser um número finito maior que zero.");
  }
  motion.duration = duration;
  CONFIG.duration = duration;
}

function setGait(name) {
  if (name !== "walk" && name !== "run") {
    throw new RangeError('A marcha deve ser "walk" ou "run".');
  }
  motion.gait = name;
  renderAt(0);
}

if (params.get("fit") === "1") {
  document.body.classList.add("fit");
  const scale = Math.min(innerWidth / CONFIG.width, innerHeight / CONFIG.height);
  stage.style.transform = `scale(${scale})`;
}

window.Animation = {
  CONFIG,
  clips,
  scene,
  camera,
  character,
  rig,
  play,
  stop,
  renderAt,
  setPositionX,
  setSpeed,
  setDirection,
  setDuration,
  setGait,
  get motion() { return { ...motion }; },
};

renderAt(0);
window.animationReady = true;
window.animationDone = false;
window.animationError = null;
if (AUTOPLAY) play();
