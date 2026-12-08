// ========================================
// COLLISION DETECTION & SLIDING SYSTEM
// Resolves player movement against room walls,
// furniture, chairs, plants, and characters
// using smooth circle-vs-Box3 projection.
// ========================================

import * as THREE from 'three';

// ========================================
// COLLISION TUNING CONSTANTS
// ========================================
const COLLISION_CONFIG = Object.freeze({
  playerRadius: 0.34, // Human shoulder/torso bounding radius (meters)
  wallMargin: 0.42, // Minimum clearance kept from interior walls (meters)
  solverIterations: 4, // Multi-pass resolution prevents corner wedging
  maxSubstepDist: 0.14, // Sub-stepping threshold for frame-rate independence
  minObstacleHeight: 0.05, // Ignore flat floor / rug surfaces
});

// ========================================
// COLLISION SYSTEM FACTORY
// Consumes existing THREE.Box3 colliders and
// integrates via controls.setMovementResolver.
// ========================================

/**
 * Creates the room collision system and wires it into the first-person controller.
 *
 * @param {object} context - Shared meetingRoomContext object.
 * @returns {{
 *   resolveMovement: (proposedPos: THREE.Vector3, previousPos: THREE.Vector3) => THREE.Vector3,
 *   getObstacleCount: () => number,
 *   refreshObstacles: () => void,
 *   dispose: () => void
 * }}
 */
export function createCollisionSystem(context) {
  const { dimensions, colliders = [], controls } = context;

  let isEnabled = true;

  // Inner walkable room boundary limits
  const bounds = {
    minX: -dimensions.width / 2 + COLLISION_CONFIG.wallMargin,
    maxX: dimensions.width / 2 - COLLISION_CONFIG.wallMargin,
    minZ: -dimensions.depth / 2 + COLLISION_CONFIG.wallMargin,
    maxZ: dimensions.depth / 2 - COLLISION_CONFIG.wallMargin,
  };

  // ========================================
  // OBSTACLE FILTERING & PREPARATION
  // Filters active Box3 colliders within
  // player vertical body height (0.05m - eyeHeight).
  // ========================================
  let activeObstacles = [];

  function refreshObstacles() {
    const maxBodyY = dimensions.eyeHeight + 0.25;
    activeObstacles = colliders.filter((entry) => {
      if (!entry || !entry.box || entry.box.isEmpty()) {
        return false;
      }
      // Ignore floor-level meshes or overhead ceiling fixtures
      return entry.box.max.y > COLLISION_CONFIG.minObstacleHeight && entry.box.min.y < maxBodyY;
    });
  }

  refreshObstacles();

  // Reusable scratch vectors to avoid per-frame allocations
  const workingPos = new THREE.Vector3();
  const stepStart = new THREE.Vector3();
  const stepDelta = new THREE.Vector3();

  // ========================================
  // CIRCLE-VS-BOX3 PROJECTION HELPER
  // Pushes the player circle smoothly out of
  // each intersecting Box3 for natural sliding.
  // ========================================

  /**
   * Projects (pos.x, pos.z) outside a single obstacle's XZ bounding box.
   * @param {THREE.Vector3} pos
   * @param {THREE.Box3} box
   * @param {number} radius
   */
  function pushOutOfBoxXZ(pos, box, radius) {
    const closestX = THREE.MathUtils.clamp(pos.x, box.min.x, box.max.x);
    const closestZ = THREE.MathUtils.clamp(pos.z, box.min.z, box.max.z);

    const dx = pos.x - closestX;
    const dz = pos.z - closestZ;
    const distSq = dx * dx + dz * dz;

    if (distSq >= radius * radius) {
      return;
    }

    if (distSq > 1e-8) {
      // Standard outside-edge / corner pushout: produces smooth wall & furniture sliding
      const dist = Math.sqrt(distSq);
      const overlap = radius - dist;
      pos.x += (dx / dist) * overlap;
      pos.z += (dz / dist) * overlap;
      return;
    }

    // Fallback when player center lies inside the box: push to nearest face
    const distLeft = Math.abs(pos.x - box.min.x);
    const distRight = Math.abs(box.max.x - pos.x);
    const distTop = Math.abs(pos.z - box.min.z);
    const distBottom = Math.abs(box.max.z - pos.z);

    const minDist = Math.min(distLeft, distRight, distTop, distBottom);
    if (minDist === distLeft) {
      pos.x = box.min.x - radius;
    } else if (minDist === distRight) {
      pos.x = box.max.x + radius;
    } else if (minDist === distTop) {
      pos.z = box.min.z - radius;
    } else {
      pos.z = box.max.z + radius;
    }
  }

  /**
   * Clamps player coordinates inside the room perimeter walls.
   * @param {THREE.Vector3} pos
   */
  function clampToRoomBounds(pos) {
    pos.x = THREE.MathUtils.clamp(pos.x, bounds.minX, bounds.maxX);
    pos.z = THREE.MathUtils.clamp(pos.z, bounds.minZ, bounds.maxZ);
    pos.y = dimensions.eyeHeight;
  }

  // ========================================
  // MULTI-STEP & MULTI-PASS RESOLVER
  // Sub-steps larger frame deltas and iterates
  // obstacle projection for corner stability.
  // ========================================

  /**
   * Resolves proposed player coordinates against all walls, furniture, plants, and characters.
   *
   * @param {THREE.Vector3} proposedPos - Target position requested by controls.
   * @param {THREE.Vector3} previousPos - Validated position from previous frame.
   * @returns {THREE.Vector3} Resolved collision-free position at human eye level.
   */
  function resolveMovement(proposedPos, previousPos) {
    if (!isEnabled) {
      return proposedPos;
    }

    stepStart.copy(previousPos);
    stepDelta.subVectors(proposedPos, previousPos);
    stepDelta.y = 0;

    const moveDist = stepDelta.length();
    const subSteps = Math.max(1, Math.ceil(moveDist / COLLISION_CONFIG.maxSubstepDist));

    workingPos.copy(stepStart);

    for (let s = 1; s <= subSteps; s++) {
      workingPos.x += stepDelta.x / subSteps;
      workingPos.z += stepDelta.z / subSteps;

      for (let iter = 0; iter < COLLISION_CONFIG.solverIterations; iter++) {
        clampToRoomBounds(workingPos);

        for (let i = 0; i < activeObstacles.length; i++) {
          const obstacle = activeObstacles[i];
          const isWall = obstacle.type === 'wall' || obstacle.type === 'window-wall';
          const effectiveRadius = isWall
            ? COLLISION_CONFIG.wallMargin
            : COLLISION_CONFIG.playerRadius;

          pushOutOfBoxXZ(workingPos, obstacle.box, effectiveRadius);
        }

        clampToRoomBounds(workingPos);
      }
    }

    return workingPos;
  }

  // ========================================
  // INTEGRATION WITH FIRST-PERSON CONTROLS
  // ========================================
  if (controls && typeof controls.setMovementResolver === 'function') {
    controls.setMovementResolver(resolveMovement);
  }

  // ========================================
  // CLEANUP INTERFACE
  // ========================================
  const dispose = () => {
    if (controls && typeof controls.setMovementResolver === 'function') {
      controls.setMovementResolver(null);
    }
    activeObstacles = [];
  };

  const setEnabled = (enabled) => {
    isEnabled = Boolean(enabled);
  };

  return {
    resolveMovement,
    setEnabled,
    isEnabled: () => isEnabled,
    getObstacleCount: () => activeObstacles.length,
    refreshObstacles,
    dispose,
  };
}
