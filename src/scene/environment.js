// ========================================
// VIRTUAL MEETING ROOM ENVIRONMENT
// Builds the complete architectural 3D room,
// procedural PBR textures, windows, ceiling,
// exterior skyline, and future-ready zones.
// ========================================

import * as THREE from 'three';

// ========================================
// ROOM DIMENSIONS & ARCHITECTURAL CONSTANTS
// Centralized metrics (meters) shared across
// lighting, camera spawn, and future Stage 2+
// furniture, character, and collision systems.
// ========================================
export const ROOM_DIMENSIONS = Object.freeze({
  width: 12.0,
  depth: 9.0,
  height: 3.6,
  wallThickness: 0.24,
  eyeHeight: 1.65,
  floorY: 0.0,
});

// ========================================
// PROCEDURAL TEXTURE GENERATORS
// Generates crisp, self-contained canvas
// textures so no external image assets fail.
// ========================================

/**
 * Generates a realistic wide-plank warm oak/walnut wood floor texture set.
 * @returns {{ map: THREE.CanvasTexture, roughnessMap: THREE.CanvasTexture, bumpMap: THREE.CanvasTexture }}
 */
function createWoodFloorTextures() {
  const size = 1024;
  const colorCanvas = document.createElement('canvas');
  const roughCanvas = document.createElement('canvas');
  const bumpCanvas = document.createElement('canvas');
  colorCanvas.width = roughCanvas.width = bumpCanvas.width = size;
  colorCanvas.height = roughCanvas.height = bumpCanvas.height = size;

  const cCtx = colorCanvas.getContext('2d');
  const rCtx = roughCanvas.getContext('2d');
  const bCtx = bumpCanvas.getContext('2d');

  const rows = 8;
  const plankHeight = size / rows;
  const palette = ['#875e3e', '#7b5335', '#926745', '#6e492e', '#805739'];

  // Deterministic pseudo-random helper for consistent grain & plank variation
  let seed = 42;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  for (let row = 0; row < rows; row++) {
    const y = row * plankHeight;
    const cols = 2;
    const stagger = (row % 2) * (size * 0.28);

    for (let col = -1; col <= cols; col++) {
      const plankWidth = size / cols;
      const x = col * plankWidth + stagger;
      const tone = palette[Math.floor(rand() * palette.length)];

      // Base plank color
      cCtx.fillStyle = tone;
      cCtx.fillRect(x, y, plankWidth, plankHeight);

      // Base plank roughness (satin varnish range 0.36 - 0.52)
      const roughVal = Math.floor(92 + rand() * 38);
      rCtx.fillStyle = `rgb(${roughVal}, ${roughVal}, ${roughVal})`;
      rCtx.fillRect(x, y, plankWidth, plankHeight);

      // Base plank bump
      bCtx.fillStyle = 'rgb(145, 145, 145)';
      bCtx.fillRect(x, y, plankWidth, plankHeight);

      // Fine organic wood grain streaks
      for (let g = 0; g < 36; g++) {
        const gy = y + rand() * plankHeight;
        const gh = 1 + rand() * 2.5;
        const dark = rand() > 0.45;
        cCtx.fillStyle = dark ? 'rgba(42, 24, 12, 0.14)' : 'rgba(195, 148, 104, 0.1)';
        cCtx.fillRect(x, gy, plankWidth, gh);

        rCtx.fillStyle = dark ? 'rgba(160, 160, 160, 0.18)' : 'rgba(70, 70, 70, 0.14)';
        rCtx.fillRect(x, gy, plankWidth, gh);

        bCtx.fillStyle = dark ? 'rgba(115, 115, 115, 0.25)' : 'rgba(170, 170, 170, 0.2)';
        bCtx.fillRect(x, gy, plankWidth, gh);
      }

      // Vertical plank end-seam
      cCtx.fillStyle = 'rgba(28, 16, 8, 0.65)';
      cCtx.fillRect(x, y, 2, plankHeight);
      bCtx.fillStyle = 'rgb(40, 40, 40)';
      bCtx.fillRect(x, y, 2, plankHeight);
      rCtx.fillStyle = 'rgb(215, 215, 215)';
      rCtx.fillRect(x, y, 2, plankHeight);
    }

    // Horizontal plank seam
    cCtx.fillStyle = 'rgba(28, 16, 8, 0.65)';
    cCtx.fillRect(0, y, size, 2);
    bCtx.fillStyle = 'rgb(38, 38, 38)';
    bCtx.fillRect(0, y, size, 2);
    rCtx.fillStyle = 'rgb(215, 215, 215)';
    rCtx.fillRect(0, y, size, 2);
  }

  const configureTexture = (canvas, isColor = false) => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3.5, 3.0);
    tex.anisotropy = 8;
    if (isColor) {
      tex.colorSpace = THREE.SRGBColorSpace;
    }
    return tex;
  };

  return {
    map: configureTexture(colorCanvas, true),
    roughnessMap: configureTexture(roughCanvas, false),
    bumpMap: configureTexture(bumpCanvas, false),
  };
}

/**
 * Generates a subtle matte architectural plaster texture for walls.
 * @param {string} baseHex - Base hex color.
 * @returns {THREE.CanvasTexture}
 */
function createPlasterTexture(baseHex) {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  let seed = 109;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  for (let i = 0; i < 4200; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 1 + rand() * 3;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255, 255, 255, 0.04)' : 'rgba(60, 50, 40, 0.035)';
    ctx.fillRect(x, y, r, r);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates a subtle woven acoustic fabric texture for wall panels.
 * @param {string} baseHex - Base hex color.
 * @returns {THREE.CanvasTexture}
 */
function createAcousticFabricTexture(baseHex) {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  ctx.fillStyle = 'rgba(0, 0, 0, 0.045)';
  for (let y = 0; y < size; y += 4) {
    ctx.fillRect(0, y, size, 1);
  }
  ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
  for (let x = 0; x < size; x += 4) {
    ctx.fillRect(x, 0, 1, size);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates a daylight exterior sky and corporate skyline backdrop texture.
 * @returns {THREE.CanvasTexture}
 */
function createSkylineBackdropTexture() {
  const width = 1024;
  const height = 512;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  // Atmospheric daylight gradient
  const skyGrad = ctx.createLinearGradient(0, 0, 0, height);
  skyGrad.addColorStop(0.0, '#6a97c9');
  skyGrad.addColorStop(0.48, '#a9c7e4');
  skyGrad.addColorStop(0.74, '#e9e2d5');
  skyGrad.addColorStop(1.0, '#cfc7ba');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, width, height);

  // Soft warm sun glow behind clouds
  const sunGlow = ctx.createRadialGradient(width * 0.42, height * 0.34, 15, width * 0.42, height * 0.34, 240);
  sunGlow.addColorStop(0, 'rgba(255, 248, 228, 0.85)');
  sunGlow.addColorStop(0.5, 'rgba(255, 238, 205, 0.25)');
  sunGlow.addColorStop(1, 'rgba(255, 238, 205, 0)');
  ctx.fillStyle = sunGlow;
  ctx.fillRect(0, 0, width, height);

  // Subtle soft distant cloud wisps
  ctx.fillStyle = 'rgba(255, 252, 245, 0.25)';
  for (let i = 0; i < 12; i++) {
    const cx = 60 + i * 84;
    const cy = 110 + (i % 3) * 28;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 90, 16, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Distant atmospheric corporate skyline silhouettes
  const horizonY = height * 0.78;
  const towers = [
    { x: 40, w: 62, h: 120, shade: 'rgba(138, 150, 164, 0.45)' },
    { x: 118, w: 48, h: 165, shade: 'rgba(128, 140, 155, 0.52)' },
    { x: 180, w: 76, h: 98, shade: 'rgba(145, 156, 168, 0.42)' },
    { x: 274, w: 58, h: 190, shade: 'rgba(118, 130, 146, 0.55)' },
    { x: 350, w: 72, h: 135, shade: 'rgba(132, 144, 158, 0.48)' },
    { x: 445, w: 54, h: 155, shade: 'rgba(122, 134, 148, 0.5)' },
    { x: 518, w: 84, h: 112, shade: 'rgba(142, 152, 164, 0.42)' },
    { x: 620, w: 60, h: 178, shade: 'rgba(120, 132, 148, 0.55)' },
    { x: 702, w: 70, h: 128, shade: 'rgba(135, 146, 160, 0.48)' },
    { x: 790, w: 52, h: 148, shade: 'rgba(126, 138, 152, 0.5)' },
    { x: 860, w: 78, h: 105, shade: 'rgba(140, 150, 162, 0.44)' },
    { x: 952, w: 54, h: 138, shade: 'rgba(130, 142, 156, 0.48)' },
  ];

  towers.forEach((t) => {
    ctx.fillStyle = t.shade;
    ctx.fillRect(t.x, horizonY - t.h, t.w, t.h + (height - horizonY));

    // Faint glass facade lines
    ctx.fillStyle = 'rgba(255, 250, 240, 0.14)';
    for (let wy = horizonY - t.h + 12; wy < horizonY; wy += 12) {
      ctx.fillRect(t.x + 6, wy, t.w - 12, 2);
    }
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// ========================================
// ENVIRONMENT BUILDER
// Assembles all architectural layers, records
// colliders, and exposes clean disposal.
// ========================================

/**
 * Builds the complete corporate meeting room environment and adds it to the scene.
 *
 * @param {THREE.Scene} scene - Target Three.js scene.
 * @returns {{
 *   roomGroup: THREE.Group,
 *   architectureGroup: THREE.Group,
 *   windowGroup: THREE.Group,
 *   exteriorGroup: THREE.Group,
 *   colliders: Array<{ id: string, type: string, box: THREE.Box3 }>,
 *   zones: {
 *     conferenceZone: { center: THREE.Vector3, width: number, depth: number },
 *     spawnPoint: THREE.Vector3,
 *     lookTarget: THREE.Vector3
 *   },
 *   dispose: () => void
 * }}
 */
export function createEnvironment(scene) {
  const { width, depth, height, wallThickness, eyeHeight } = ROOM_DIMENSIONS;
  const halfW = width / 2;
  const halfD = depth / 2;

  const roomGroup = new THREE.Group();
  roomGroup.name = 'VirtualMeetingRoom';

  const architectureGroup = new THREE.Group();
  architectureGroup.name = 'RoomArchitecture';

  const windowGroup = new THREE.Group();
  windowGroup.name = 'PanoramicWindows';

  const exteriorGroup = new THREE.Group();
  exteriorGroup.name = 'ExteriorBackdrop';

  roomGroup.add(architectureGroup, windowGroup, exteriorGroup);
  scene.add(roomGroup);

  const createdGeometries = [];
  const createdMaterials = [];
  const createdTextures = [];
  const colliders = [];

  const trackGeo = (geo) => {
    createdGeometries.push(geo);
    return geo;
  };
  const trackMat = (mat) => {
    createdMaterials.push(mat);
    return mat;
  };
  const trackTex = (tex) => {
    createdTextures.push(tex);
    return tex;
  };

  /**
   * Helper to create a positioned mesh with shadow configuration.
   */
  const createMesh = (geo, mat, { x = 0, y = 0, z = 0, castShadow = true, receiveShadow = true, name = '' } = {}) => {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = receiveShadow;
    if (name) {
      mesh.name = name;
    }
    return mesh;
  };

  /**
   * Registers an axis-aligned bounding box collider for future Stage 2+ movement.
   */
  const registerCollider = (id, type, mesh) => {
    mesh.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(mesh);
    colliders.push({ id, type, box });
  };

  // ========================================
  // MATERIALS & TEXTURES PALETTE
  // Corporate interior palette: warm wood, beige,
  // off-white, charcoal, dark brown, and glass.
  // ========================================
  const woodFloorTex = createWoodFloorTextures();
  trackTex(woodFloorTex.map);
  trackTex(woodFloorTex.roughnessMap);
  trackTex(woodFloorTex.bumpMap);

  const offWhitePlasterTex = trackTex(createPlasterTexture('#f2ede4'));
  const warmBeigePlasterTex = trackTex(createPlasterTexture('#dcd2c2'));
  const acousticBeigeTex = trackTex(createAcousticFabricTexture('#cfc4b3'));
  const acousticCharcoalTex = trackTex(createAcousticFabricTexture('#2c3036'));
  const skylineTex = trackTex(createSkylineBackdropTexture());

  const floorWoodMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: woodFloorTex.map,
      roughnessMap: woodFloorTex.roughnessMap,
      bumpMap: woodFloorTex.bumpMap,
      bumpScale: 0.008,
      roughness: 0.55,
      metalness: 0.04,
    })
  );

  const darkWalnutMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x463020,
      roughness: 0.48,
      metalness: 0.05,
    })
  );

  const offWhiteWallMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: offWhitePlasterTex,
      roughness: 0.88,
      metalness: 0.02,
    })
  );

  const warmBeigeWallMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: warmBeigePlasterTex,
      roughness: 0.86,
      metalness: 0.02,
    })
  );

  const acousticBeigeMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: acousticBeigeTex,
      roughness: 0.94,
      metalness: 0.0,
    })
  );

  const acousticCharcoalMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: acousticCharcoalTex,
      roughness: 0.95,
      metalness: 0.0,
    })
  );

  const charcoalMetalMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x22252a,
      roughness: 0.36,
      metalness: 0.72,
    })
  );

  const brushedBronzeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x9b7c5b,
      roughness: 0.32,
      metalness: 0.82,
    })
  );

  const ceilingWhiteMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf4f0e8,
      roughness: 0.9,
      metalness: 0.01,
    })
  );

  const warmEmissiveMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfff3de,
      emissive: 0xffd7a1,
      emissiveIntensity: 1.65,
      roughness: 0.25,
      metalness: 0.0,
    })
  );

  const screenGlassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x111418,
      roughness: 0.14,
      metalness: 0.12,
      clearcoat: 0.7,
      clearcoatRoughness: 0.15,
    })
  );

  const windowGlassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xdbeaf2,
      transparent: true,
      opacity: 0.2,
      roughness: 0.05,
      metalness: 0.08,
      ior: 1.5,
      reflectivity: 0.85,
      depthWrite: false,
    })
  );

  const frostedGlassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xe6e9ec,
      transparent: true,
      opacity: 0.55,
      roughness: 0.45,
      metalness: 0.05,
    })
  );

  // ========================================
  // PREMIUM WOODEN FLOOR & INLAY TRIM
  // Wide-plank oak/walnut floor with subtle
  // dark-walnut border marking the central zone.
  // ========================================
  const floorMesh = createMesh(
    trackGeo(new THREE.BoxGeometry(width + wallThickness * 2, 0.14, depth + wallThickness * 2)),
    floorWoodMat,
    { y: -0.07, castShadow: false, receiveShadow: true, name: 'MainWoodenFloor' }
  );
  architectureGroup.add(floorMesh);

  // Subtle inlaid floor border framing the future conference table area (7.0m x 3.8m)
  const inlayW = 7.0;
  const inlayD = 3.8;
  const inlayStripThickness = 0.055;
  const inlayGeoX = trackGeo(new THREE.BoxGeometry(inlayW, 0.004, inlayStripThickness));
  const inlayGeoZ = trackGeo(new THREE.BoxGeometry(inlayStripThickness, 0.004, inlayD - inlayStripThickness * 2));

  architectureGroup.add(
    createMesh(inlayGeoX, darkWalnutMat, { y: 0.002, z: -inlayD / 2, castShadow: false, receiveShadow: true }),
    createMesh(inlayGeoX, darkWalnutMat, { y: 0.002, z: inlayD / 2, castShadow: false, receiveShadow: true }),
    createMesh(inlayGeoZ, darkWalnutMat, { x: -inlayW / 2, y: 0.002, castShadow: false, receiveShadow: true }),
    createMesh(inlayGeoZ, darkWalnutMat, { x: inlayW / 2, y: 0.002, castShadow: false, receiveShadow: true })
  );

  // ========================================
  // FOUR ARCHITECTURAL WALLS & BASEBOARDS
  // Enclosed room shell with acoustic panels,
  // feature wall, double entrance door, and sill.
  // ========================================

  // 1. North Presentation Feature Wall (z = -halfD)
  const northWall = createMesh(
    trackGeo(new THREE.BoxGeometry(width + wallThickness * 2, height, wallThickness)),
    offWhiteWallMat,
    { z: -halfD - wallThickness / 2, y: height / 2, name: 'NorthFeatureWall' }
  );
  architectureGroup.add(northWall);
  registerCollider('wall-north', 'wall', northWall);

  // Feature Wall Center Charcoal Acoustic Bay & Presentation Display Frame
  const featureBacking = createMesh(
    trackGeo(new THREE.BoxGeometry(5.6, 2.55, 0.04)),
    acousticCharcoalMat,
    { z: -halfD + 0.02, y: 1.65, name: 'FeatureWallAcousticBay' }
  );
  architectureGroup.add(featureBacking);

  // Slim warm-walnut architectural surround around central bay
  const frameTopBottomGeo = trackGeo(new THREE.BoxGeometry(5.72, 0.06, 0.06));
  const frameSideGeo = trackGeo(new THREE.BoxGeometry(0.06, 2.55, 0.06));
  architectureGroup.add(
    createMesh(frameTopBottomGeo, darkWalnutMat, { z: -halfD + 0.03, y: 2.955 }),
    createMesh(frameTopBottomGeo, darkWalnutMat, { z: -halfD + 0.03, y: 0.345 }),
    createMesh(frameSideGeo, darkWalnutMat, { x: -2.83, z: -halfD + 0.03, y: 1.65 }),
    createMesh(frameSideGeo, darkWalnutMat, { x: 2.83, z: -halfD + 0.03, y: 1.65 })
  );

  // Ultra-slim wall-mounted corporate presentation display bezel
  const displayFrame = createMesh(
    trackGeo(new THREE.BoxGeometry(3.4, 1.85, 0.045)),
    charcoalMetalMat,
    { z: -halfD + 0.062, y: 1.68, name: 'WallDisplayBezel' }
  );
  const displayScreen = createMesh(
    trackGeo(new THREE.PlaneGeometry(3.28, 1.73)),
    screenGlassMat,
    { z: -halfD + 0.086, y: 1.68, castShadow: false, name: 'WallDisplayScreen' }
  );
  architectureGroup.add(displayFrame, displayScreen);

  // Left & Right Vertical Walnut Acoustic Slat Bays on North Wall
  const slatGeo = trackGeo(new THREE.BoxGeometry(0.045, 3.3, 0.045));
  const slatBackingGeo = trackGeo(new THREE.BoxGeometry(1.9, 3.3, 0.015));
  [-4.45, 4.45].forEach((bayCenterX, bayIdx) => {
    const backing = createMesh(slatBackingGeo, acousticCharcoalMat, {
      x: bayCenterX,
      y: 1.75,
      z: -halfD + 0.008,
      name: `NorthSlatBacking_${bayIdx}`,
    });
    architectureGroup.add(backing);

    const slatCount = 15;
    for (let i = 0; i < slatCount; i++) {
      const offset = -0.86 + (i / (slatCount - 1)) * 1.72;
      const slat = createMesh(slatGeo, darkWalnutMat, {
        x: bayCenterX + offset,
        y: 1.75,
        z: -halfD + 0.036,
      });
      architectureGroup.add(slat);
    }
  });

  // 2. South Rear Wall (z = +halfD)
  const southWall = createMesh(
    trackGeo(new THREE.BoxGeometry(width + wallThickness * 2, height, wallThickness)),
    offWhiteWallMat,
    { z: halfD + wallThickness / 2, y: height / 2, name: 'SouthWall' }
  );
  architectureGroup.add(southWall);
  registerCollider('wall-south', 'wall', southWall);

  // Three warm-beige acoustic fabric panels & walnut pilasters on South Wall
  const southPanelGeo = trackGeo(new THREE.BoxGeometry(3.1, 2.55, 0.035));
  const pilasterGeo = trackGeo(new THREE.BoxGeometry(0.14, 3.35, 0.055));
  [-3.85, 0, 3.85].forEach((px, idx) => {
    architectureGroup.add(
      createMesh(southPanelGeo, acousticBeigeMat, {
        x: px,
        y: 1.72,
        z: halfD - 0.018,
        name: `SouthAcousticPanel_${idx}`,
      })
    );
  });
  [-1.95, 1.95].forEach((px) => {
    architectureGroup.add(
      createMesh(pilasterGeo, darkWalnutMat, {
        x: px,
        y: 1.72,
        z: halfD - 0.028,
      })
    );
  });

  // 3. West Entrance Wall (x = -halfW)
  const westWall = createMesh(
    trackGeo(new THREE.BoxGeometry(wallThickness, height, depth)),
    warmBeigeWallMat,
    { x: -halfW - wallThickness / 2, y: height / 2, name: 'WestEntranceWall' }
  );
  architectureGroup.add(westWall);
  registerCollider('wall-west', 'wall', westWall);

  // West Wall Acoustic Panels & Walnut Wainscot Datum Rail (z = -4.1 to +0.2)
  const westPanel = createMesh(
    trackGeo(new THREE.BoxGeometry(0.03, 2.15, 4.1)),
    acousticBeigeMat,
    { x: -halfW + 0.015, y: 2.18, z: -2.0, name: 'WestAcousticPanel' }
  );
  const westDatumRail = createMesh(
    trackGeo(new THREE.BoxGeometry(0.045, 0.06, 4.5)),
    darkWalnutMat,
    { x: -halfW + 0.022, y: 1.04, z: -1.95 }
  );
  architectureGroup.add(westPanel, westDatumRail);

  // Executive Double-Leaf Entrance Door (centered at z = +2.15 on West Wall)
  const doorGroup = new THREE.Group();
  doorGroup.name = 'CorporateEntranceDoor';
  const doorCenterZ = 2.15;
  const doorWidth = 1.88;
  const doorHeight = 2.52;

  // Charcoal outer door frame
  doorGroup.add(
    createMesh(trackGeo(new THREE.BoxGeometry(0.07, doorHeight + 0.06, 0.08)), charcoalMetalMat, {
      x: -halfW + 0.035,
      y: (doorHeight + 0.06) / 2,
      z: doorCenterZ - doorWidth / 2 - 0.04,
    }),
    createMesh(trackGeo(new THREE.BoxGeometry(0.07, doorHeight + 0.06, 0.08)), charcoalMetalMat, {
      x: -halfW + 0.035,
      y: (doorHeight + 0.06) / 2,
      z: doorCenterZ + doorWidth / 2 + 0.04,
    }),
    createMesh(trackGeo(new THREE.BoxGeometry(0.07, 0.08, doorWidth + 0.16)), charcoalMetalMat, {
      x: -halfW + 0.035,
      y: doorHeight + 0.04,
      z: doorCenterZ,
    })
  );

  // Two dark walnut door leaves with vertical frosted glass vision strips and bronze handles
  const leafWidth = doorWidth / 2 - 0.008;
  [-1, 1].forEach((side) => {
    const leafZ = doorCenterZ + side * (leafWidth / 2 + 0.004);
    doorGroup.add(
      createMesh(trackGeo(new THREE.BoxGeometry(0.045, doorHeight, leafWidth)), darkWalnutMat, {
        x: -halfW + 0.025,
        y: doorHeight / 2,
        z: leafZ,
      }),
      createMesh(trackGeo(new THREE.BoxGeometry(0.052, 1.85, 0.14)), frostedGlassMat, {
        x: -halfW + 0.026,
        y: 1.38,
        z: leafZ + side * 0.22,
        castShadow: false,
      }),
      createMesh(trackGeo(new THREE.CylinderGeometry(0.014, 0.014, 0.62, 16)), brushedBronzeMat, {
        x: -halfW + 0.085,
        y: 1.15,
        z: doorCenterZ + side * 0.12,
      })
    );
  });
  architectureGroup.add(doorGroup);

  // Continuous Charcoal Shadow-Gap Baseboards
  const baseboardH = 0.1;
  const baseboardT = 0.022;
  architectureGroup.add(
    createMesh(trackGeo(new THREE.BoxGeometry(width, baseboardH, baseboardT)), charcoalMetalMat, {
      y: baseboardH / 2,
      z: -halfD + baseboardT / 2,
      castShadow: false,
    }),
    createMesh(trackGeo(new THREE.BoxGeometry(width, baseboardH, baseboardT)), charcoalMetalMat, {
      y: baseboardH / 2,
      z: halfD - baseboardT / 2,
      castShadow: false,
    }),
    createMesh(trackGeo(new THREE.BoxGeometry(baseboardT, baseboardH, 5.65)), charcoalMetalMat, {
      x: -halfW + baseboardT / 2,
      y: baseboardH / 2,
      z: -1.67,
      castShadow: false,
    }),
    createMesh(trackGeo(new THREE.BoxGeometry(baseboardT, baseboardH, 1.35)), charcoalMetalMat, {
      x: -halfW + baseboardT / 2,
      y: baseboardH / 2,
      z: 3.82,
      castShadow: false,
    })
  );

  // ========================================
  // EAST PANORAMIC WINDOW WALL & MULLIONS
  // Large floor-to-header glass curtain wall
  // with realistic charcoal aluminum frames.
  // ========================================
  const sillHeight = 0.36;
  const windowTopY = 3.26;
  const pierDepth = 0.72;
  const glassSpanZ = depth - pierDepth * 2; // 7.56m wide panoramic glazing
  const windowCenterX = halfW + wallThickness / 2;

  // Low knee wall under window
  const eastKneeWall = createMesh(
    trackGeo(new THREE.BoxGeometry(wallThickness, sillHeight, depth)),
    warmBeigeWallMat,
    { x: windowCenterX, y: sillHeight / 2, name: 'EastWindowKneeWall' }
  );
  // Header soffit above window
  const eastHeaderWall = createMesh(
    trackGeo(new THREE.BoxGeometry(wallThickness, height - windowTopY, depth)),
    offWhiteWallMat,
    { x: windowCenterX, y: windowTopY + (height - windowTopY) / 2, name: 'EastWindowHeader' }
  );
  // Corner wall piers framing the curtain wall
  const pierNorth = createMesh(
    trackGeo(new THREE.BoxGeometry(wallThickness, windowTopY - sillHeight, pierDepth)),
    offWhiteWallMat,
    { x: windowCenterX, y: sillHeight + (windowTopY - sillHeight) / 2, z: -halfD + pierDepth / 2 }
  );
  const pierSouth = createMesh(
    trackGeo(new THREE.BoxGeometry(wallThickness, windowTopY - sillHeight, pierDepth)),
    offWhiteWallMat,
    { x: windowCenterX, y: sillHeight + (windowTopY - sillHeight) / 2, z: halfD - pierDepth / 2 }
  );

  // Dark walnut interior window sill ledge
  const windowSill = createMesh(
    trackGeo(new THREE.BoxGeometry(wallThickness + 0.08, 0.045, glassSpanZ + 0.12)),
    darkWalnutMat,
    { x: halfW + wallThickness / 2 - 0.02, y: sillHeight + 0.022, name: 'EastWindowSill' }
  );

  architectureGroup.add(eastKneeWall, eastHeaderWall, pierNorth, pierSouth, windowSill);

  // Full east wall collider (blocks player movement cleanly along the glass boundary)
  const eastColliderProxy = createMesh(
    trackGeo(new THREE.BoxGeometry(wallThickness, height, depth)),
    charcoalMetalMat,
    { x: windowCenterX, y: height / 2 }
  );
  eastColliderProxy.visible = false;
  architectureGroup.add(eastColliderProxy);
  registerCollider('wall-east-windows', 'window-wall', eastColliderProxy);

  // Curtain Wall Frame, Mullions, Transoms & Glass Panes
  const frameDepth = 0.16;
  const frameFace = 0.075;
  const glazingBottomY = sillHeight + 0.045;
  const glazingHeight = windowTopY - glazingBottomY;
  const bayCount = 3;
  const baySpanZ = glassSpanZ / bayCount;
  const mullionGeo = trackGeo(new THREE.BoxGeometry(frameDepth, glazingHeight, frameFace));

  // Perimeter horizontal window frames & intermediate transom bar
  const horizFrameGeo = trackGeo(new THREE.BoxGeometry(frameDepth, frameFace, glassSpanZ));
  windowGroup.add(
    createMesh(horizFrameGeo, charcoalMetalMat, { x: halfW + 0.08, y: glazingBottomY + frameFace / 2 }),
    createMesh(horizFrameGeo, charcoalMetalMat, { x: halfW + 0.08, y: windowTopY - frameFace / 2 }),
    createMesh(trackGeo(new THREE.BoxGeometry(frameDepth * 0.85, 0.055, glassSpanZ)), charcoalMetalMat, {
      x: halfW + 0.08,
      y: 2.58,
    })
  );

  // Vertical mullions (end jambs + 2 intermediate structural mullions)
  for (let i = 0; i <= bayCount; i++) {
    const mz = -glassSpanZ / 2 + i * baySpanZ;
    windowGroup.add(
      createMesh(mullionGeo, charcoalMetalMat, {
        x: halfW + 0.08,
        y: glazingBottomY + glazingHeight / 2,
        z: mz,
        name: `WindowMullion_${i}`,
      })
    );
  }

  // Three expansive glass panes (castShadow: false so daylight passes unobstructed)
  const paneGeo = trackGeo(new THREE.BoxGeometry(0.016, glazingHeight - frameFace, baySpanZ - frameFace));
  for (let i = 0; i < bayCount; i++) {
    const pz = -glassSpanZ / 2 + baySpanZ * (i + 0.5);
    windowGroup.add(
      createMesh(paneGeo, windowGlassMat, {
        x: halfW + 0.08,
        y: glazingBottomY + glazingHeight / 2,
        z: pz,
        castShadow: false,
        receiveShadow: false,
        name: `WindowGlassPane_${i}`,
      })
    );
  }

  // ========================================
  // COFFERED ARCHITECTURAL CEILING & LUMINAIRES
  // Gypsum perimeter soffit, walnut acoustic slats,
  // warm cove strip, and twin linear pendants.
  // ========================================
  const soffitBorder = 1.05;
  const soffitBottomY = 3.44;
  const soffitThickness = 0.22;
  const trayWidth = width - soffitBorder * 2;
  const trayDepth = depth - soffitBorder * 2;

  // Four perimeter ceiling soffit beams
  architectureGroup.add(
    createMesh(trackGeo(new THREE.BoxGeometry(width + wallThickness * 2, soffitThickness, soffitBorder + wallThickness)), ceilingWhiteMat, {
      y: soffitBottomY + soffitThickness / 2,
      z: -halfD + soffitBorder / 2 - wallThickness / 2,
      castShadow: false,
    }),
    createMesh(trackGeo(new THREE.BoxGeometry(width + wallThickness * 2, soffitThickness, soffitBorder + wallThickness)), ceilingWhiteMat, {
      y: soffitBottomY + soffitThickness / 2,
      z: halfD - soffitBorder / 2 + wallThickness / 2,
      castShadow: false,
    }),
    createMesh(trackGeo(new THREE.BoxGeometry(soffitBorder + wallThickness, soffitThickness, trayDepth)), ceilingWhiteMat, {
      x: -halfW + soffitBorder / 2 - wallThickness / 2,
      y: soffitBottomY + soffitThickness / 2,
      castShadow: false,
    }),
    createMesh(trackGeo(new THREE.BoxGeometry(soffitBorder + wallThickness, soffitThickness, trayDepth)), ceilingWhiteMat, {
      x: halfW - soffitBorder / 2 + wallThickness / 2,
      y: soffitBottomY + soffitThickness / 2,
      castShadow: false,
    })
  );

  // Recessed upper ceiling plenum above the coffered tray
  architectureGroup.add(
    createMesh(trackGeo(new THREE.BoxGeometry(trayWidth + 0.4, 0.08, trayDepth + 0.4)), acousticCharcoalMat, {
      y: height + 0.06,
      castShadow: false,
      name: 'CeilingAcousticPlenum',
    })
  );

  // Warm Walnut Acoustic Ceiling Slats running across the coffered tray
  const ceilingSlatCount = 26;
  const ceilingSlatGeo = trackGeo(new THREE.BoxGeometry(trayWidth - 0.16, 0.07, 0.048));
  for (let i = 0; i < ceilingSlatCount; i++) {
    const sz = -trayDepth / 2 + 0.18 + (i / (ceilingSlatCount - 1)) * (trayDepth - 0.36);
    architectureGroup.add(
      createMesh(ceilingSlatGeo, darkWalnutMat, {
        y: height - 0.015,
        z: sz,
        castShadow: true,
        receiveShadow: true,
      })
    );
  }

  // Warm Indirect Cove Lighting Strips tucked around the coffer lip
  const coveY = soffitBottomY + 0.08;
  architectureGroup.add(
    createMesh(trackGeo(new THREE.BoxGeometry(trayWidth, 0.025, 0.03)), warmEmissiveMat, {
      y: coveY,
      z: -trayDepth / 2 + 0.02,
      castShadow: false,
    }),
    createMesh(trackGeo(new THREE.BoxGeometry(trayWidth, 0.025, 0.03)), warmEmissiveMat, {
      y: coveY,
      z: trayDepth / 2 - 0.02,
      castShadow: false,
    }),
    createMesh(trackGeo(new THREE.BoxGeometry(0.03, 0.025, trayDepth)), warmEmissiveMat, {
      x: -trayWidth / 2 + 0.02,
      y: coveY,
      castShadow: false,
    }),
    createMesh(trackGeo(new THREE.BoxGeometry(0.03, 0.025, trayDepth)), warmEmissiveMat, {
      x: trayWidth / 2 - 0.02,
      y: coveY,
      castShadow: false,
    })
  );

  // Twin Suspended Architectural Linear Pendant Fixtures over the Conference Zone
  const pendantLength = 5.4;
  const pendantY = 3.06;
  const pendantChannelGeo = trackGeo(new THREE.BoxGeometry(pendantLength, 0.06, 0.085));
  const pendantDiffuserGeo = trackGeo(new THREE.BoxGeometry(pendantLength - 0.06, 0.015, 0.06));
  const cableHeight = height - pendantY;
  const cableGeo = trackGeo(new THREE.CylinderGeometry(0.005, 0.005, cableHeight, 8));

  [-0.85, 0.85].forEach((pz, idx) => {
    const pendantGroup = new THREE.Group();
    pendantGroup.name = `LinearPendant_${idx}`;

    pendantGroup.add(
      createMesh(pendantChannelGeo, charcoalMetalMat, { y: pendantY, z: pz }),
      createMesh(pendantDiffuserGeo, warmEmissiveMat, {
        y: pendantY - 0.032,
        z: pz,
        castShadow: false,
      })
    );

    [-2.1, 2.1].forEach((cx) => {
      pendantGroup.add(
        createMesh(cableGeo, charcoalMetalMat, {
          x: cx,
          y: pendantY + cableHeight / 2,
          z: pz,
          castShadow: false,
        })
      );
    });

    architectureGroup.add(pendantGroup);
  });

  // Recessed Perimeter Downlight Cans
  const downlightPositions = [
    [-4.2, -3.95], [-1.4, -3.95], [1.4, -3.95], [4.2, -3.95],
    [-4.2, 3.95], [-1.4, 3.95], [1.4, 3.95], [4.2, 3.95],
    [-5.45, -1.6], [-5.45, 1.6],
  ];
  const trimRingGeo = trackGeo(new THREE.CylinderGeometry(0.075, 0.075, 0.016, 20));
  const bulbDiscGeo = trackGeo(new THREE.CylinderGeometry(0.052, 0.052, 0.018, 20));

  downlightPositions.forEach(([dx, dz]) => {
    architectureGroup.add(
      createMesh(trimRingGeo, charcoalMetalMat, { x: dx, y: soffitBottomY - 0.004, z: dz, castShadow: false }),
      createMesh(bulbDiscGeo, warmEmissiveMat, { x: dx, y: soffitBottomY - 0.006, z: dz, castShadow: false })
    );
  });

  // ========================================
  // EXTERIOR TERRACE & HIGH-RISE SKYLINE
  // Grounds the panoramic glass windows with an
  // exterior balcony ledge and daylight skyline.
  // ========================================
  const balconyDeckMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x51555c,
      roughness: 0.78,
      metalness: 0.12,
    })
  );
  exteriorGroup.add(
    createMesh(trackGeo(new THREE.BoxGeometry(1.4, 0.18, depth + 1.2)), balconyDeckMat, {
      x: halfW + wallThickness + 0.65,
      y: 0.16,
      castShadow: false,
      name: 'ExteriorTerraceLedge',
    }),
    createMesh(trackGeo(new THREE.BoxGeometry(0.06, 0.06, depth + 1.2)), charcoalMetalMat, {
      x: halfW + wallThickness + 1.32,
      y: 0.92,
      castShadow: false,
    }),
    createMesh(trackGeo(new THREE.BoxGeometry(0.015, 0.68, depth + 1.2)), windowGlassMat, {
      x: halfW + wallThickness + 1.32,
      y: 0.56,
      castShadow: false,
      receiveShadow: false,
    })
  );

  // Curved Panoramic Skyline Backdrop outside the East windows
  const skylineBackdropMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: skylineTex,
      side: THREE.BackSide,
    })
  );
  const skylineArc = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(36, 36, 34, 48, 1, true, -Math.PI * 0.45, Math.PI * 0.9)),
    skylineBackdropMat
  );
  skylineArc.position.set(2.0, 10.5, 0);
  skylineArc.rotation.y = Math.PI * 0.5;
  skylineArc.name = 'SkylineBackdropArc';
  exteriorGroup.add(skylineArc);

  // ========================================
  // FUTURE-READY ZONES & CLEANUP INTERFACE
  // Exposes room metadata for Stage 2+ table,
  // chairs, avatars, and player movement.
  // ========================================
  const zones = {
    conferenceZone: {
      center: new THREE.Vector3(0, 0, 0),
      width: 6.4,
      depth: 3.4,
    },
    spawnPoint: new THREE.Vector3(-4.1, eyeHeight, 2.75),
    lookTarget: new THREE.Vector3(0.85, 1.48, -0.55),
  };

  const dispose = () => {
    createdGeometries.forEach((geo) => geo.dispose());
    createdMaterials.forEach((mat) => mat.dispose());
    createdTextures.forEach((tex) => tex.dispose());
    scene.remove(roomGroup);
  };

  return {
    roomGroup,
    architectureGroup,
    windowGroup,
    exteriorGroup,
    colliders,
    zones,
    dispose,
  };
}
