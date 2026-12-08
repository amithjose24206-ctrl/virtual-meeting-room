// ========================================
// LIGHTING ARCHITECTURE
// Combines natural window daylight, soft
// shadows, ambient/hemisphere bounce, and
// warm interior architectural illumination.
// ========================================

import * as THREE from 'three';

// ========================================
// LIGHTING MOOD PRESETS
// Reusable intensity profiles for future
// presentation and evening meeting modes.
// ========================================
const LIGHTING_PRESETS = Object.freeze({
  daylight: {
    ambientIntensity: 0.42,
    hemisphereIntensity: 0.55,
    sunIntensity: 2.5,
    windowBounceIntensity: 0.85,
    interiorWarmIntensity: 3.4,
  },
  warm: {
    ambientIntensity: 0.34,
    hemisphereIntensity: 0.4,
    sunIntensity: 1.5,
    windowBounceIntensity: 0.55,
    interiorWarmIntensity: 4.6,
  },
  presentation: {
    ambientIntensity: 0.25,
    hemisphereIntensity: 0.3,
    sunIntensity: 0.9,
    windowBounceIntensity: 0.35,
    interiorWarmIntensity: 2.2,
  },
});

// ========================================
// LIGHTING SYSTEM BUILDER
// Adds all light sources to the scene and
// configures soft shadow projection.
// ========================================

/**
 * Creates and configures the lighting rig for the meeting room.
 *
 * @param {THREE.Scene} scene - Target Three.js scene.
 * @returns {{
 *   lightingGroup: THREE.Group,
 *   lights: {
 *     ambient: THREE.AmbientLight,
 *     hemisphere: THREE.HemisphereLight,
 *     sunLight: THREE.DirectionalLight,
 *     windowBounce: THREE.DirectionalLight,
 *     interiorWarmLights: THREE.PointLight[]
 *   },
 *   setMood: (presetName: 'daylight' | 'warm' | 'presentation') => void,
 *   dispose: () => void
 * }}
 */
export function createLighting(scene) {
  const lightingGroup = new THREE.Group();
  lightingGroup.name = 'MeetingRoomLighting';

  // ========================================
  // AMBIENT & HEMISPHERE BOUNCE LIGHTING
  // Simulates global daylight scatter and warm
  // bounce off the oak/walnut floor.
  // ========================================
  const ambient = new THREE.AmbientLight(0xf6efe5, LIGHTING_PRESETS.daylight.ambientIntensity);
  ambient.name = 'AmbientFillLight';

  const hemisphere = new THREE.HemisphereLight(
    0xdde9f7, // Soft daylight sky bounce
    0x7c5a3e, // Warm hardwood floor bounce
    LIGHTING_PRESETS.daylight.hemisphereIntensity
  );
  hemisphere.position.set(0, 3.5, 0);
  hemisphere.name = 'HemisphereBounceLight';

  lightingGroup.add(ambient, hemisphere);

  // ========================================
  // NATURAL WINDOW DAYLIGHT & SOFT SHADOWS
  // Directional sun light angling through the
  // east glass curtain wall into the room.
  // ========================================
  const sunLight = new THREE.DirectionalLight(0xfff4e0, LIGHTING_PRESETS.daylight.sunIntensity);
  sunLight.position.set(16.0, 8.2, 2.8);
  sunLight.target.position.set(-1.2, 0.2, -0.4);
  sunLight.castShadow = true;
  sunLight.name = 'WindowSunLight';

  // High-resolution soft shadow frustum tailored to room bounds
  sunLight.shadow.mapSize.width = 2048;
  sunLight.shadow.mapSize.height = 2048;
  sunLight.shadow.camera.near = 2.0;
  sunLight.shadow.camera.far = 36.0;
  sunLight.shadow.camera.left = -8.5;
  sunLight.shadow.camera.right = 8.5;
  sunLight.shadow.camera.top = 7.0;
  sunLight.shadow.camera.bottom = -7.0;
  sunLight.shadow.bias = -0.0004;
  sunLight.shadow.normalBias = 0.024;
  sunLight.shadow.radius = 2.6;

  lightingGroup.add(sunLight, sunLight.target);

  // Soft diffused sky-fill directional light entering horizontally through windows
  const windowBounce = new THREE.DirectionalLight(0xd9e8f6, LIGHTING_PRESETS.daylight.windowBounceIntensity);
  windowBounce.position.set(10.0, 2.4, 0.0);
  windowBounce.target.position.set(-4.0, 1.4, 0.0);
  windowBounce.castShadow = false;
  windowBounce.name = 'WindowSkyFillLight';

  lightingGroup.add(windowBounce, windowBounce.target);

  // ========================================
  // WARM INTERIOR ARCHITECTURAL LIGHTING
  // Subtle warm pools beneath the twin linear
  // pendants and along the perimeter soffits.
  // ========================================
  const interiorWarmLights = [];
  const warmFixturePositions = [
    { x: -1.5, y: 2.85, z: -0.85, intensityFactor: 1.0, distance: 10.5 },
    { x: 1.5, y: 2.85, z: -0.85, intensityFactor: 1.0, distance: 10.5 },
    { x: -1.5, y: 2.85, z: 0.85, intensityFactor: 1.0, distance: 10.5 },
    { x: 1.5, y: 2.85, z: 0.85, intensityFactor: 1.0, distance: 10.5 },
    { x: -4.2, y: 3.1, z: -3.1, intensityFactor: 0.65, distance: 8.0 },
    { x: 0.0, y: 3.1, z: -3.5, intensityFactor: 0.7, distance: 8.5 },
  ];

  warmFixturePositions.forEach((cfg, idx) => {
    const pointLight = new THREE.PointLight(
      0xffd6a0,
      LIGHTING_PRESETS.daylight.interiorWarmIntensity * cfg.intensityFactor,
      cfg.distance,
      2.0
    );
    pointLight.position.set(cfg.x, cfg.y, cfg.z);
    pointLight.castShadow = false;
    pointLight.userData.intensityFactor = cfg.intensityFactor;
    pointLight.name = `InteriorWarmLight_${idx}`;

    interiorWarmLights.push(pointLight);
    lightingGroup.add(pointLight);
  });

  scene.add(lightingGroup);

  // ========================================
  // LIGHTING MOOD CONTROLLER & CLEANUP
  // ========================================
  const setMood = (presetName) => {
    const preset = LIGHTING_PRESETS[presetName] || LIGHTING_PRESETS.daylight;
    ambient.intensity = preset.ambientIntensity;
    hemisphere.intensity = preset.hemisphereIntensity;
    sunLight.intensity = preset.sunIntensity;
    windowBounce.intensity = preset.windowBounceIntensity;

    interiorWarmLights.forEach((light) => {
      light.intensity = preset.interiorWarmIntensity * (light.userData.intensityFactor ?? 1);
    });
  };

  const dispose = () => {
    scene.remove(lightingGroup);
  };

  return {
    lightingGroup,
    lights: {
      ambient,
      hemisphere,
      sunLight,
      windowBounce,
      interiorWarmLights,
    },
    setMood,
    dispose,
  };
}
