// ========================================
// FIRST-PERSON PLAYER CONTROLS SYSTEM
// Implements Three.js Pointer Lock mouse look,
// seamless fallback look for restricted webviews,
// frame-independent WASD movement, human
// eye-level camera clamping, and HUD overlays.
// ========================================

import * as THREE from 'three';
import { PointerLockControls } from 'three/examples/jsm/controls/PointerLockControls.js';

// ========================================
// MOVEMENT & CAMERA TUNING CONSTANTS
// ========================================
const CONTROL_CONFIG = Object.freeze({
  walkSpeed: 2.55, // Realistic indoor walking speed (m/s)
  damping: 14.0, // Smooth acceleration & deceleration factor
  pointerSpeed: 0.85, // Responsive mouse look sensitivity
  minPolarDeg: 15, // Prevent looking straight up / gimbal flip
  maxPolarDeg: 165, // Prevent looking straight down / gimbal flip
  wallMargin: 0.42, // Keep camera inside interior wall shell
});

// ========================================
// FIRST-PERSON CONTROLLER FACTORY
// Attaches PointerLockControls, keyboard
// handlers, and welcome/pause UI wiring.
// ========================================

/**
 * Creates the first-person player controller and integrates it with the room context.
 *
 * @param {object} context - Shared meetingRoomContext object.
 * @returns {{
 *   controls: PointerLockControls,
 *   update: (delta: number) => void,
 *   lock: () => void,
 *   unlock: () => void,
 *   isLocked: () => boolean,
 *   isActive: () => boolean,
 *   setEnabled: (enabled: boolean) => void,
 *   setMovementResolver: (fn: ((nextPos: THREE.Vector3, prevPos: THREE.Vector3) => THREE.Vector3) | null) => void,
 *   resetToSpawn: () => void,
 *   dispose: () => void
 * }}
 */
export function createFirstPersonControls(context) {
  const { camera, renderer, zones, dimensions } = context;
  const domElement = renderer.domElement;

  // ========================================
  // CAMERA ORIENTATION & POINTER LOCK SETUP
  // Ensures YXZ rotation order from spawnPoint
  // and initializes Three.js PointerLockControls.
  // ========================================
  camera.rotation.order = 'YXZ';
  camera.position.copy(zones.spawnPoint);
  camera.lookAt(zones.lookTarget);

  const controls = new PointerLockControls(camera, domElement);
  controls.pointerSpeed = CONTROL_CONFIG.pointerSpeed;
  controls.minPolarAngle = THREE.MathUtils.degToRad(CONTROL_CONFIG.minPolarDeg);
  controls.maxPolarAngle = THREE.MathUtils.degToRad(CONTROL_CONFIG.maxPolarDeg);

  // ========================================
  // DOM REFERENCES FOR HUD & OVERLAYS
  // ========================================
  const welcomeOverlay = document.getElementById('welcome-overlay');
  const pauseOverlay = document.getElementById('pause-overlay');
  const enterRoomBtn = document.getElementById('enter-room-btn');
  const resumeRoomBtn = document.getElementById('resume-room-btn');
  const resetViewBtn = document.getElementById('reset-view-btn');
  const crosshair = document.getElementById('crosshair');
  const modePill = document.getElementById('hud-mode-pill');
  const modeText = document.getElementById('hud-mode-text');
  const controlsHint = document.getElementById('hud-controls-hint');

  // ========================================
  // PLAYER RUNTIME STATE
  // ========================================
  let isEnabled = true;
  let movementEnabled = true;
  let lookEnabled = true;
  let hasEnteredOnce = false;
  let pointerLockSupported = true;
  let fallbackActive = false;
  let lastClientX = null;
  let lastClientY = null;
  let movementResolver = null;
  let onResetCallback = null;

  const keyState = {
    forward: false,
    backward: false,
    left: false,
    right: false,
  };

  const lookEuler = new THREE.Euler(0, 0, 0, 'YXZ');
  const minPitch = Math.PI / 2 - THREE.MathUtils.degToRad(CONTROL_CONFIG.maxPolarDeg);
  const maxPitch = Math.PI / 2 - THREE.MathUtils.degToRad(CONTROL_CONFIG.minPolarDeg);

  const velocity = new THREE.Vector3();
  const inputDir = new THREE.Vector2();
  const forwardVec = new THREE.Vector3();
  const rightVec = new THREE.Vector3();
  const worldUp = new THREE.Vector3(0, 1, 0);
  const previousPos = new THREE.Vector3();
  const proposedPos = new THREE.Vector3();

  const minX = -dimensions.width / 2 + CONTROL_CONFIG.wallMargin;
  const maxX = dimensions.width / 2 - CONTROL_CONFIG.wallMargin;
  const minZ = -dimensions.depth / 2 + CONTROL_CONFIG.wallMargin;
  const maxZ = dimensions.depth / 2 - CONTROL_CONFIG.wallMargin;

  /**
   * Returns true if first-person navigation is currently active
   * (either via native Pointer Lock or fallback webview look mode).
   */
  function isNavigationActive() {
    return controls.isLocked || fallbackActive;
  }

  /**
   * Clears all held movement keys and horizontal momentum.
   */
  function clearMovementInput() {
    keyState.forward = false;
    keyState.backward = false;
    keyState.left = false;
    keyState.right = false;
    velocity.set(0, 0, 0);
    lastClientX = null;
    lastClientY = null;
  }

  /**
   * Synchronizes welcome, pause, crosshair, and HUD hints with active state
   * using CSS `.is-visible` classes for smooth opacity/visibility fades.
   */
  function syncOverlayUI(active) {
    const setVisible = (el, show) => {
      if (el) {
        el.classList.toggle('is-visible', show);
      }
    };

    if (active) {
      hasEnteredOnce = true;
      setVisible(welcomeOverlay, false);
      setVisible(pauseOverlay, false);
      setVisible(crosshair, true);
      setVisible(modePill, true);
      if (modeText) {
        modeText.textContent = fallbackActive
          ? 'First-Person Active (Free Look) • ESC to Pause'
          : 'First-Person Active • ESC to Pause';
      }
      setVisible(controlsHint, true);
    } else {
      setVisible(crosshair, false);
      setVisible(modePill, false);
      setVisible(controlsHint, false);

      if (hasEnteredOnce) {
        setVisible(welcomeOverlay, false);
        setVisible(pauseOverlay, true);
      } else {
        setVisible(welcomeOverlay, true);
        setVisible(pauseOverlay, false);
      }
    }
  }

  // Initialize UI in welcome state
  syncOverlayUI(false);

  // ========================================
  // POINTER LOCK & FALLBACK ENTRY HANDLERS
  // Attempts native Pointer Lock first; falls
  // back seamlessly if sandboxed/webview blocks it.
  // ========================================
  function activateFallbackMode() {
    pointerLockSupported = false;
    fallbackActive = true;
    lastClientX = null;
    lastClientY = null;
    syncOverlayUI(true);
  }

  function lock() {
    if (!isEnabled || isNavigationActive()) {
      return;
    }

    if (!pointerLockSupported || typeof domElement.requestPointerLock !== 'function') {
      activateFallbackMode();
      return;
    }

    try {
      const requestResult = domElement.requestPointerLock();
      if (requestResult && typeof requestResult.catch === 'function') {
        requestResult.catch(() => {
          // Restricted webview or sandbox rejected Pointer Lock: switch seamlessly
          activateFallbackMode();
        });
      }
    } catch {
      activateFallbackMode();
    }
  }

  function unlock() {
    if (controls.isLocked) {
      controls.unlock();
    }
    if (fallbackActive) {
      fallbackActive = false;
      clearMovementInput();
      syncOverlayUI(false);
    }
  }

  const onLock = () => {
    fallbackActive = false;
    syncOverlayUI(true);
  };

  const onUnlock = () => {
    clearMovementInput();
    syncOverlayUI(false);
  };

  // Intercept pointerlockerror in capture phase before PointerLockControls logs an error
  const onPointerLockErrorCapture = (event) => {
    event.stopImmediatePropagation();
    activateFallbackMode();
  };

  controls.addEventListener('lock', onLock);
  controls.addEventListener('unlock', onUnlock);
  domElement.ownerDocument.addEventListener('pointerlockerror', onPointerLockErrorCapture, true);

  // ========================================
  // KEYBOARD, MOUSE LOOK & CLICK LISTENERS
  // Maps WASD (and arrow keys), fallback mouse
  // rotation, ESC pause, and overlay buttons.
  // ========================================
  const updateKeyFlag = (code, isPressed) => {
    switch (code) {
      case 'KeyW':
      case 'ArrowUp':
        keyState.forward = isPressed;
        return true;
      case 'KeyS':
      case 'ArrowDown':
        keyState.backward = isPressed;
        return true;
      case 'KeyA':
        keyState.left = isPressed;
        return true;
      case 'KeyD':
        keyState.right = isPressed;
        return true;
      default:
        return false;
    }
  };

  const onKeyDown = (event) => {
    if (!isEnabled) {
      return;
    }

    if (event.code === 'Escape' && fallbackActive) {
      unlock();
      return;
    }

    if (!isNavigationActive()) {
      return;
    }
    if (event.repeat) {
      return;
    }
    updateKeyFlag(event.code, true);
  };

  const onKeyUp = (event) => {
    updateKeyFlag(event.code, false);
  };

  const onFallbackMouseMove = (event) => {
    if (!isEnabled || !lookEnabled || !fallbackActive || controls.isLocked) {
      return;
    }

    let dx = event.movementX || 0;
    let dy = event.movementY || 0;

    // Synthetic mouse events in headless/webview environments may omit movementX/Y
    if (dx === 0 && dy === 0 && lastClientX !== null && lastClientY !== null) {
      dx = event.clientX - lastClientX;
      dy = event.clientY - lastClientY;
    }

    lastClientX = event.clientX;
    lastClientY = event.clientY;

    // Ignore sudden cursor entry jumps across screen edges
    if (Math.abs(dx) > 160 || Math.abs(dy) > 160) {
      return;
    }

    lookEuler.setFromQuaternion(camera.quaternion);
    lookEuler.y -= dx * 0.0022 * CONTROL_CONFIG.pointerSpeed;
    lookEuler.x -= dy * 0.0022 * CONTROL_CONFIG.pointerSpeed;
    lookEuler.x = THREE.MathUtils.clamp(lookEuler.x, minPitch, maxPitch);
    camera.quaternion.setFromEuler(lookEuler);
  };

  const onWindowBlur = () => {
    clearMovementInput();
  };

  const onCanvasClick = () => {
    if (isEnabled && !isNavigationActive()) {
      lock();
    }
  };

  const onWelcomeBackdropClick = (event) => {
    if (event.target === welcomeOverlay) {
      lock();
    }
  };

  const onPauseBackdropClick = (event) => {
    if (event.target === pauseOverlay) {
      lock();
    }
  };

  const onEnterButtonClick = (event) => {
    event.stopPropagation();
    lock();
  };

  const onResumeButtonClick = (event) => {
    event.stopPropagation();
    lock();
  };

  const resetToSpawn = () => {
    if (typeof onResetCallback === 'function') {
      onResetCallback();
    }
    clearMovementInput();
    camera.position.copy(zones.spawnPoint);
    camera.position.y = dimensions.eyeHeight;
    camera.lookAt(zones.lookTarget);
  };

  const onResetViewClick = (event) => {
    event.stopPropagation();
    resetToSpawn();
  };

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onWindowBlur);
  domElement.addEventListener('mousemove', onFallbackMouseMove);
  domElement.addEventListener('click', onCanvasClick);

  if (welcomeOverlay) welcomeOverlay.addEventListener('click', onWelcomeBackdropClick);
  if (pauseOverlay) pauseOverlay.addEventListener('click', onPauseBackdropClick);
  if (enterRoomBtn) enterRoomBtn.addEventListener('click', onEnterButtonClick);
  if (resumeRoomBtn) resumeRoomBtn.addEventListener('click', onResumeButtonClick);
  if (resetViewBtn) resetViewBtn.addEventListener('click', onResetViewClick);

  // ========================================
  // FRAME-INDEPENDENT MOVEMENT UPDATE LOOP
  // Applies normalized diagonal WASD motion
  // in the horizontal XZ plane at eye level.
  // ========================================
  function update(delta) {
    if (!isEnabled || !movementEnabled || !isNavigationActive()) {
      return;
    }

    const moveZ = Number(keyState.forward) - Number(keyState.backward);
    const moveX = Number(keyState.right) - Number(keyState.left);

    inputDir.set(moveX, moveZ);
    if (inputDir.lengthSq() > 0) {
      inputDir.normalize();
    }

    // Derive horizontal forward & right basis vectors from camera quaternion
    camera.updateMatrixWorld();
    rightVec.setFromMatrixColumn(camera.matrixWorld, 0);
    rightVec.y = 0;
    if (rightVec.lengthSq() > 0) {
      rightVec.normalize();
    }

    forwardVec.crossVectors(worldUp, rightVec).normalize();

    const targetVx =
      (forwardVec.x * inputDir.y + rightVec.x * inputDir.x) * CONTROL_CONFIG.walkSpeed;
    const targetVz =
      (forwardVec.z * inputDir.y + rightVec.z * inputDir.x) * CONTROL_CONFIG.walkSpeed;

    // Smooth exponential velocity damping for responsive starts and stops
    const blend = 1 - Math.exp(-CONTROL_CONFIG.damping * delta);
    velocity.x = THREE.MathUtils.lerp(velocity.x, targetVx, blend);
    velocity.z = THREE.MathUtils.lerp(velocity.z, targetVz, blend);

    if (Math.abs(velocity.x) < 1e-4 && Math.abs(velocity.z) < 1e-4) {
      velocity.x = 0;
      velocity.z = 0;
      camera.position.y = dimensions.eyeHeight;
      return;
    }

    previousPos.copy(camera.position);
    proposedPos.set(
      THREE.MathUtils.clamp(previousPos.x + velocity.x * delta, minX, maxX),
      dimensions.eyeHeight,
      THREE.MathUtils.clamp(previousPos.z + velocity.z * delta, minZ, maxZ)
    );

    // Optional Stage 4 collision hook
    if (typeof movementResolver === 'function') {
      const resolved = movementResolver(proposedPos, previousPos);
      if (resolved) {
        proposedPos.copy(resolved);
      }
    }

    camera.position.set(proposedPos.x, dimensions.eyeHeight, proposedPos.z);
  }

  // ========================================
  // PUBLIC CONTROLLER API & CLEANUP
  // ========================================
  const setEnabled = (enabled) => {
    isEnabled = Boolean(enabled);
    if (!isEnabled) {
      clearMovementInput();
      unlock();
    }
  };

  const setMovementEnabled = (enabled) => {
    movementEnabled = Boolean(enabled);
    if (!movementEnabled) {
      clearMovementInput();
    }
  };

  const setLookEnabled = (enabled) => {
    lookEnabled = Boolean(enabled);
    controls.enabled = lookEnabled;
    if (!lookEnabled) {
      lastClientX = null;
      lastClientY = null;
    }
  };

  const setOnReset = (fn) => {
    onResetCallback = typeof fn === 'function' ? fn : null;
  };

  const setMovementResolver = (fn) => {
    movementResolver = typeof fn === 'function' ? fn : null;
  };

  const dispose = () => {
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    window.removeEventListener('blur', onWindowBlur);
    domElement.removeEventListener('mousemove', onFallbackMouseMove);
    domElement.removeEventListener('click', onCanvasClick);

    if (welcomeOverlay) welcomeOverlay.removeEventListener('click', onWelcomeBackdropClick);
    if (pauseOverlay) pauseOverlay.removeEventListener('click', onPauseBackdropClick);
    if (enterRoomBtn) enterRoomBtn.removeEventListener('click', onEnterButtonClick);
    if (resumeRoomBtn) resumeRoomBtn.removeEventListener('click', onResumeButtonClick);
    if (resetViewBtn) resetViewBtn.removeEventListener('click', onResetViewClick);

    domElement.ownerDocument.removeEventListener('pointerlockerror', onPointerLockErrorCapture, true);
    controls.removeEventListener('lock', onLock);
    controls.removeEventListener('unlock', onUnlock);
    controls.dispose();
  };

  return {
    controls,
    update,
    lock,
    unlock,
    isLocked: () => controls.isLocked,
    isActive: isNavigationActive,
    setEnabled,
    setMovementEnabled,
    setLookEnabled,
    setMovementResolver,
    setOnReset,
    resetToSpawn,
    dispose,
  };
}
