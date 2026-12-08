// ========================================
// CHAIR SITTING & STANDING INTERACTION SYSTEM
// Detects nearest unoccupied chair within 1.2m,
// renders glassmorphic Press E prompts, and
// smoothly animates seated/standing transitions.
// ========================================

import * as THREE from 'three';

// ========================================
// INTERACTION TUNING CONSTANTS
// ========================================
const INTERACTION_CONFIG = Object.freeze({
  maxSeatDistance: 1.2, // Maximum horizontal reach to sit (meters)
  seatedEyeHeight: 1.18, // Realistic seated human eye level (meters)
  seatForwardOffset: 0.04, // Slight forward offset clear of backrest
  transitionDuration: 0.55, // Smooth sit/stand camera transition (seconds)
});

/**
 * Smooth cubic ease-in-out curve for camera transitions.
 * @param {number} t - Normalized progress [0, 1].
 * @returns {number}
 */
function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

// ========================================
// INTERACTION SYSTEM FACTORY
// Coordinates seat detection, UI prompts,
// camera interpolation, and controls/collision.
// ========================================

/**
 * Creates the chair sit/stand interaction system and wires it to the room context.
 *
 * @param {object} context - Shared meetingRoomContext object.
 * @returns {{
 *   update: (delta: number) => void,
 *   getState: () => 'standing' | 'sitting-down' | 'seated' | 'standing-up',
 *   getActiveSeat: () => object | null,
 *   getNearestAvailableSeat: () => object | null,
 *   sitInSeat: (seat: object) => boolean,
 *   standUp: () => boolean,
 *   dispose: () => void
 * }}
 */
export function createInteractionSystem(context) {
  const { camera, seats = [], controls, collision, dimensions, presentation } = context;

  // ========================================
  // DOM REFERENCES FOR INTERACTION PROMPT
  // ========================================
  const promptEl = document.getElementById('interaction-prompt');
  const promptTextEl = document.getElementById('interaction-prompt-text');

  // ========================================
  // INTERACTION RUNTIME STATE
  // ========================================
  /** @type {'standing' | 'sitting-down' | 'seated' | 'standing-up'} */
  let state = 'standing';
  let activeSeat = null;
  let nearestSeat = null;

  // Saved standing transform restored when standing up
  const savedPosition = new THREE.Vector3();
  const savedQuaternion = new THREE.Quaternion();

  // Transition interpolation state
  let transitionElapsed = 0;
  const startPos = new THREE.Vector3();
  const targetPos = new THREE.Vector3();
  const startQuat = new THREE.Quaternion();
  const targetQuat = new THREE.Quaternion();

  // Reusable math scratch objects
  const lookMatrix = new THREE.Matrix4();
  const lookTargetVec = new THREE.Vector3();
  const worldUp = new THREE.Vector3(0, 1, 0);

  /**
   * Updates the glassmorphic interaction prompt visibility and label.
   */
  function updatePromptUI() {
    if (!promptEl || !promptTextEl) {
      return;
    }

    const navActive = controls ? controls.isActive() : true;
    if (!navActive || state === 'sitting-down' || state === 'standing-up') {
      promptEl.classList.remove('is-visible');
      return;
    }

    if (state === 'seated') {
      promptTextEl.textContent = 'Press E to Stand';
      promptEl.classList.add('is-visible');
      return;
    }

    if (nearestSeat) {
      promptTextEl.textContent = 'Press E to Sit';
      promptEl.classList.add('is-visible');
    } else {
      promptEl.classList.remove('is-visible');
    }
  }

  // ========================================
  // CHAIR PROXIMITY DETECTION
  // Finds the nearest unoccupied chair within
  // 1.2m using seatPosition and occupied state.
  // ========================================

  /**
   * Returns the nearest unoccupied seat within maxSeatDistance, or null.
   * @returns {object | null}
   */
  function findNearestAvailableSeat() {
    let bestSeat = null;
    let bestDistSq = INTERACTION_CONFIG.maxSeatDistance * INTERACTION_CONFIG.maxSeatDistance;

    for (let i = 0; i < seats.length; i++) {
      const seat = seats[i];
      if (!seat || seat.occupied || seat.chair?.userData?.occupied) {
        continue;
      }

      const dx = camera.position.x - seat.seatPosition.x;
      const dz = camera.position.z - seat.seatPosition.z;
      const distSq = dx * dx + dz * dz;

      if (distSq <= bestDistSq) {
        bestDistSq = distSq;
        bestSeat = seat;
      }
    }

    return bestSeat;
  }

  // ========================================
  // SIT & STAND TRANSITION HANDLERS
  // ========================================

  /**
   * Begins sitting smoothly in the given available seat.
   * @param {object} seat
   * @returns {boolean}
   */
  function sitInSeat(seat) {
    if (state !== 'standing' || !seat || seat.occupied || seat.chair?.userData?.occupied) {
      return false;
    }

    // Save player's standing position and orientation for standing back up
    savedPosition.copy(camera.position);
    savedPosition.y = dimensions.eyeHeight;
    savedQuaternion.copy(camera.quaternion);

    // Claim chair immediately to prevent double-booking
    activeSeat = seat;
    seat.occupied = true;
    if (seat.chair?.userData) {
      seat.chair.userData.occupied = true;
    }

    // Disable walking, collision, and look during transition (keep Pointer Lock active)
    if (controls) {
      controls.setMovementEnabled(false);
      controls.setLookEnabled(false);
    }
    if (collision) {
      collision.setEnabled(false);
    }

    // Compute seated eye position slightly forward of the backrest
    const forwardX = Math.sin(seat.seatYaw);
    const forwardZ = Math.cos(seat.seatYaw);

    startPos.copy(camera.position);
    targetPos.set(
      seat.seatPosition.x + forwardX * INTERACTION_CONFIG.seatForwardOffset,
      INTERACTION_CONFIG.seatedEyeHeight,
      seat.seatPosition.z + forwardZ * INTERACTION_CONFIG.seatForwardOffset
    );

    // Compute rotation facing inward toward the conference table
    startQuat.copy(camera.quaternion);
    const aim = seat.lookAtTarget || new THREE.Vector3(0, 1.14, 0);
    lookTargetVec.set(aim.x, INTERACTION_CONFIG.seatedEyeHeight - 0.04, aim.z);
    lookMatrix.lookAt(targetPos, lookTargetVec, worldUp);
    targetQuat.setFromRotationMatrix(lookMatrix);

    transitionElapsed = 0;
    state = 'sitting-down';
    updatePromptUI();
    return true;
  }

  /**
   * Begins standing smoothly back up from the active seat.
   * @returns {boolean}
   */
  function standUp() {
    if (state !== 'seated' || !activeSeat) {
      return false;
    }

    if (controls) {
      controls.setMovementEnabled(false);
      controls.setLookEnabled(false);
    }

    startPos.copy(camera.position);
    targetPos.copy(savedPosition);
    targetPos.y = dimensions.eyeHeight;

    startQuat.copy(camera.quaternion);
    targetQuat.copy(savedQuaternion);

    transitionElapsed = 0;
    state = 'standing-up';
    updatePromptUI();
    return true;
  }

  /**
   * Immediately releases any occupied chair (used when resetting camera to entrance).
   */
  function forceStandImmediate() {
    if (activeSeat) {
      activeSeat.occupied = false;
      if (activeSeat.chair?.userData) {
        activeSeat.chair.userData.occupied = false;
      }
      activeSeat = null;
    }
    state = 'standing';
    transitionElapsed = 0;
    if (collision) {
      collision.setEnabled(true);
    }
    if (controls) {
      controls.setMovementEnabled(true);
      controls.setLookEnabled(true);
    }
    updatePromptUI();
  }

  if (controls && typeof controls.setOnReset === 'function') {
    controls.setOnReset(forceStandImmediate);
  }

  // ========================================
  // KEYBOARD INTERACTION LISTENER (E, SLIDES, P)
  // Handles sit/stand (E), presentation slide
  // cycling (Arrows / [ ]), and screen share (P).
  // ========================================
  const onKeyDown = (event) => {
    if (event.repeat) {
      return;
    }

    if (controls && !controls.isActive()) {
      return;
    }

    // Presentation slide cycling & screen share controls
    if (presentation) {
      if (event.code === 'ArrowRight' || event.code === 'BracketRight') {
        presentation.nextSlide();
        return;
      }
      if (event.code === 'ArrowLeft' || event.code === 'BracketLeft') {
        presentation.prevSlide();
        return;
      }
      if (event.code === 'KeyP') {
        presentation.toggleScreenShare();
        return;
      }
    }

    if (event.code !== 'KeyE') {
      return;
    }

    // Prevent interrupting an active sit/stand animation
    if (state === 'sitting-down' || state === 'standing-up') {
      return;
    }

    if (state === 'seated') {
      standUp();
      return;
    }

    if (state === 'standing') {
      const seat = findNearestAvailableSeat();
      if (seat) {
        sitInSeat(seat);
      }
    }
  };

  window.addEventListener('keydown', onKeyDown);

  // ========================================
  // FRAME UPDATE LOOP
  // Advances sit/stand interpolation and
  // refreshes seat proximity detection.
  // ========================================
  function update(delta) {
    if (state === 'sitting-down' || state === 'standing-up') {
      transitionElapsed += delta;
      const rawT = Math.min(transitionElapsed / INTERACTION_CONFIG.transitionDuration, 1);
      const easedT = easeInOutCubic(rawT);

      camera.position.lerpVectors(startPos, targetPos, easedT);
      camera.quaternion.slerpQuaternions(startQuat, targetQuat, easedT);

      if (rawT >= 1) {
        camera.position.copy(targetPos);
        camera.quaternion.copy(targetQuat);

        if (state === 'sitting-down') {
          state = 'seated';
          // Re-enable mouse look while keeping walking & collision disabled
          if (controls) {
            controls.setLookEnabled(true);
          }
        } else {
          // Release seat and restore normal standing movement + collision
          if (activeSeat) {
            activeSeat.occupied = false;
            if (activeSeat.chair?.userData) {
              activeSeat.chair.userData.occupied = false;
            }
            activeSeat = null;
          }
          state = 'standing';
          if (collision) {
            collision.setEnabled(true);
          }
          if (controls) {
            controls.setMovementEnabled(true);
            controls.setLookEnabled(true);
          }
        }

        updatePromptUI();
      }
      return;
    }

    if (state === 'standing') {
      nearestSeat = findNearestAvailableSeat();
    } else {
      nearestSeat = null;
    }

    updatePromptUI();
  }

  // ========================================
  // RESOURCE CLEANUP
  // ========================================
  const dispose = () => {
    window.removeEventListener('keydown', onKeyDown);
    if (controls && typeof controls.setOnReset === 'function') {
      controls.setOnReset(null);
    }
    forceStandImmediate();
    if (promptEl) {
      promptEl.classList.remove('is-visible');
    }
  };

  return {
    update,
    getState: () => state,
    getActiveSeat: () => activeSeat,
    getNearestAvailableSeat: () => nearestSeat,
    sitInSeat,
    standUp,
    dispose,
  };
}
