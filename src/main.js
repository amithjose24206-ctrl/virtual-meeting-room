// ========================================
// APPLICATION ENTRY POINT
// Initializes the Three.js core, builds the
// virtual meeting room, and runs the loop.
// ========================================

import './style.css';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { createEnvironment, ROOM_DIMENSIONS } from './scene/environment.js';
import { createLighting } from './scene/lighting.js';
import { createFurniture } from './scene/furniture.js';
import { createCharacters } from './scene/characters.js';
import { setupResize } from './systems/resize.js';
import { createFirstPersonControls } from './systems/controls.js';
import { createCollisionSystem } from './systems/collision.js';
import { createInteractionSystem } from './systems/interaction.js';

// ========================================
// DOM & CANVAS REFERENCES
// ========================================
const canvas = document.getElementById('scene-canvas');

if (!canvas) {
  throw new Error('Could not find #scene-canvas element in DOM.');
}

// ========================================
// THREE.JS SCENE INITIALIZATION
// Initializes the 3D scene, environment map,
// and human eye-level perspective camera.
// ========================================
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xdbe4ee);

const camera = new THREE.PerspectiveCamera(
  52,
  window.innerWidth / window.innerHeight,
  0.1,
  120
);

// ========================================
// WEBGL RENDERER CONFIGURATION
// Enables antialiasing, soft shadows, and
// physically accurate ACES tone mapping.
// ========================================
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: 'high-performance',
});

renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight, false);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.04;
renderer.outputColorSpace = THREE.SRGBColorSpace;

// ========================================
// IMAGE-BASED REFLECTION ENVIRONMENT
// Provides soft PBR reflections on glass,
// bronze hardware, and satin wood surfaces.
// ========================================
const pmremGenerator = new THREE.PMREMGenerator(renderer);
const roomEnv = new RoomEnvironment();
const envRenderTarget = pmremGenerator.fromScene(roomEnv, 0.04);
scene.environment = envRenderTarget.texture;
scene.environmentIntensity = 0.42;
roomEnv.dispose();
pmremGenerator.dispose();

// ========================================
// WORLD, LIGHTING, FURNITURE & CHARACTERS
// Builds the architectural room shell,
// lighting rig, furnished conference zone,
// and 6 diverse meeting participants.
// ========================================
const environment = createEnvironment(scene);
const lighting = createLighting(scene);
const furniture = createFurniture(scene);
const characters = createCharacters(scene, furniture.seats);

// Position camera at human eye level facing across the boardroom
camera.position.copy(environment.zones.spawnPoint);
camera.lookAt(environment.zones.lookTarget);

// ========================================
// RESPONSIVE VIEWPORT SYSTEM
// Keeps camera aspect and renderer synced
// across window resizes and DPI changes.
// ========================================
const resizeSystem = setupResize(camera, renderer);

// ========================================
// EXTENSIBLE RUNTIME SYSTEM REGISTRY
// Prepared for Stage 2+ modules: player
// movement, mouse look, collision, avatars,
// and sit/stand interaction controllers.
// ========================================
const activeSystems = [];

/**
 * Registers an updateable subsystem into the main animation loop.
 * @param {{ update?: (delta: number, elapsed: number) => void, dispose?: () => void }} system
 */
function registerSystem(system) {
  if (system) {
    activeSystems.push(system);
  }
}

// Expose structured room context for future Stage 3/4 integrations
const meetingRoomContext = {
  scene,
  camera,
  renderer,
  dimensions: ROOM_DIMENSIONS,
  environment,
  lighting,
  furniture,
  presentation: furniture.presentation,
  seats: furniture.seats,
  characters,
  colliders: [
    ...environment.colliders,
    ...furniture.colliders,
    ...characters.colliders,
  ],
  zones: environment.zones,
  registerSystem,
};

// Register subtle living idle motion for seated & standing participants
registerSystem(characters.idleSystem);

// ========================================
// FIRST-PERSON PLAYER CONTROLS
// Initializes Pointer Lock mouse look,
// WASD walking, and welcome/pause overlays.
// ========================================
const playerControls = createFirstPersonControls(meetingRoomContext);
meetingRoomContext.controls = playerControls;
registerSystem(playerControls);

// ========================================
// COLLISION DETECTION SYSTEM
// Resolves movement against room walls,
// table, chairs, credenza, plants, and characters.
// ========================================
const collisionSystem = createCollisionSystem(meetingRoomContext);
meetingRoomContext.collision = collisionSystem;

// ========================================
// CHAIR SITTING & STANDING INTERACTION
// Detects nearby available chairs and
// smoothly transitions seated/standing state.
// ========================================
const interactionSystem = createInteractionSystem(meetingRoomContext);
meetingRoomContext.interaction = interactionSystem;
registerSystem(interactionSystem);

// ========================================
// CONTINUOUS ANIMATION & RENDERING LOOP
// Updates registered systems with delta time
// and renders the scene every animation frame.
// ========================================
const clock = new THREE.Clock();
let animationFrameId = 0;

function animate() {
  animationFrameId = window.requestAnimationFrame(animate);

  const delta = Math.min(clock.getDelta(), 0.1);
  const elapsed = clock.getElapsedTime();

  for (let i = 0; i < activeSystems.length; i++) {
    const sys = activeSystems[i];
    if (typeof sys.update === 'function') {
      sys.update(delta, elapsed, meetingRoomContext);
    }
  }

  renderer.render(scene, camera);
}

animate();

// ========================================
// RESOURCE CLEANUP ON UNLOAD
// Disposes GPU buffers, textures, listeners,
// and cancels the animation frame cleanly.
// ========================================
window.addEventListener('beforeunload', () => {
  window.cancelAnimationFrame(animationFrameId);
  resizeSystem.dispose();
  collisionSystem.dispose();

  for (let i = 0; i < activeSystems.length; i++) {
    if (typeof activeSystems[i].dispose === 'function') {
      activeSystems[i].dispose();
    }
  }

  characters.dispose();
  furniture.dispose();
  lighting.dispose();
  environment.dispose();
  envRenderTarget.dispose();
  renderer.dispose();
});
