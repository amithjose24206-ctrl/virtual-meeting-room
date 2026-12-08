// ========================================
// VIRTUAL MEETING ROOM PARTICIPANTS
// Builds 6 realistic, diverse procedural
// business characters (5 seated around the
// table + 1 standing presenter near display).
// ========================================

import * as THREE from 'three';
import { FURNITURE_METRICS } from './furniture.js';

// ========================================
// PARTICIPANT PROFILES & APPEARANCES
// Diverse male and female corporate team
// members with distinct skin tones, hair,
// attire, and meeting positions.
// ========================================
const PARTICIPANT_PROFILES = [
  {
    id: 'char-presenter-elena',
    name: 'Elena Rostova',
    role: 'VP of Strategy (Presenter)',
    gender: 'female',
    pose: 'standing-presenter',
    position: new THREE.Vector3(2.2, 0, -3.15),
    yaw: -0.72,
    skinHex: 0xe8bfa3,
    hairHex: 0x3b261b,
    hairStyle: 'sleek-bob',
    jacketHex: 0x223247,
    shirtHex: 0xf4eee4,
    trouserHex: 0x242830,
    shoeHex: 0x1e1b1a,
    tieHex: null,
    glasses: false,
    facialHair: false,
    headLook: { yaw: 0.12, pitch: -0.02 },
  },
  {
    id: 'char-seat-1-marcus',
    name: 'Marcus Vance',
    role: 'Chief Financial Officer',
    gender: 'male',
    pose: 'seated',
    armStyle: 'typing',
    seatId: 'seat-1',
    skinHex: 0x6c422c,
    hairHex: 0x171412,
    hairStyle: 'short-fade',
    jacketHex: 0x2a2f36,
    shirtHex: 0xf5f4f0,
    trouserHex: 0x23272d,
    shoeHex: 0x1b1715,
    tieHex: 0x6b2832,
    glasses: false,
    facialHair: true,
    headLook: { yaw: -0.22, pitch: -0.04 },
  },
  {
    id: 'char-seat-2-priya',
    name: 'Priya Nair',
    role: 'Head of Product',
    gender: 'female',
    pose: 'seated',
    armStyle: 'typing',
    seatId: 'seat-2',
    skinHex: 0xb97c54,
    hairHex: 0x191514,
    hairStyle: 'long-wavy',
    jacketHex: 0xb59574,
    shirtHex: 0x1f2836,
    trouserHex: 0x252930,
    shoeHex: 0x241d19,
    tieHex: null,
    glasses: false,
    facialHair: false,
    headLook: { yaw: -0.34, pitch: 0.02 },
  },
  {
    id: 'char-seat-4-kenji',
    name: 'Kenji Takahashi',
    role: 'VP of Engineering',
    gender: 'male',
    pose: 'seated',
    armStyle: 'notebook',
    seatId: 'seat-4',
    skinHex: 0xe3b893,
    hairHex: 0x18181b,
    hairStyle: 'side-part',
    jacketHex: 0x363b42,
    shirtHex: 0xdce6f2,
    trouserHex: 0x292d33,
    shoeHex: 0x201c1a,
    tieHex: 0x2c4a6b,
    glasses: true,
    facialHair: false,
    headLook: { yaw: 0.25, pitch: 0.05 },
  },
  {
    id: 'char-seat-5-amara',
    name: 'Amara Okafor',
    role: 'Director of Operations',
    gender: 'female',
    pose: 'seated',
    armStyle: 'resting',
    seatId: 'seat-5',
    skinHex: 0x5c3623,
    hairHex: 0x141211,
    hairStyle: 'coiled-updo',
    jacketHex: 0x224a42,
    shirtHex: 0xf3eee6,
    trouserHex: 0x23262b,
    shoeHex: 0x1d1917,
    tieHex: null,
    glasses: false,
    facialHair: false,
    headLook: { yaw: 0.36, pitch: 0.05 },
  },
  {
    id: 'char-seat-8-david',
    name: 'David Lindqvist',
    role: 'Managing Partner',
    gender: 'male',
    pose: 'seated',
    armStyle: 'typing',
    seatId: 'seat-8',
    skinHex: 0xefc9ae,
    hairHex: 0x73563c,
    hairStyle: 'textured-crop',
    jacketHex: 0x453226,
    shirtHex: 0xf0eee9,
    trouserHex: 0x2a2725,
    shoeHex: 0x2e1f16,
    tieHex: null,
    glasses: false,
    facialHair: false,
    headLook: { yaw: 0.26, pitch: 0.02 },
  },
];

// ========================================
// GEOMETRY & LIMB RIGGING HELPERS
// Connects articulated joints seamlessly so
// hands rest on the table and feet on floor.
// ========================================
const UP_AXIS = new THREE.Vector3(0, 1, 0);

/**
 * Creates a tapered limb segment oriented accurately between two joint positions.
 */
function createLimbSegment(start, end, radiusStart, radiusEnd, material, trackGeo) {
  const diff = new THREE.Vector3().subVectors(end, start);
  const length = diff.length();
  const group = new THREE.Group();

  const geo = trackGeo(new THREE.CylinderGeometry(radiusEnd, radiusStart, length, 14));
  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;

  const mid = new THREE.Vector3().addVectors(start, end).multiplyScalar(0.5);
  mesh.position.copy(mid);
  mesh.quaternion.setFromUnitVectors(UP_AXIS, diff.clone().normalize());
  group.add(mesh);

  // Smooth spherical joint caps at start and end
  const startCap = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(radiusStart * 0.98, 12, 10)), material);
  startCap.position.copy(start);
  startCap.castShadow = true;
  startCap.receiveShadow = true;

  const endCap = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(radiusEnd * 0.98, 12, 10)), material);
  endCap.position.copy(end);
  endCap.castShadow = true;
  endCap.receiveShadow = true;

  group.add(startCap, endCap);
  return group;
}

// ========================================
// CHARACTER BUILDER
// Assembles all 6 human participants, links
// seat assignments, and exposes idle motion.
// ========================================

/**
 * Builds and positions all meeting room participants.
 *
 * @param {THREE.Scene} scene - Target Three.js scene.
 * @param {Array} [seats=[]] - Seat metadata array returned by createFurniture().
 * @returns {{
 *   charactersGroup: THREE.Group,
 *   participants: Array<{ id: string, name: string, role: string, group: THREE.Group, isSeated: boolean, seatId: string | null }>,
 *   colliders: Array<{ id: string, type: string, box: THREE.Box3, isSeated: boolean }>,
 *   idleSystem: { update: (delta: number, elapsed: number) => void },
 *   dispose: () => void
 * }}
 */
export function createCharacters(scene, seats = []) {
  const { rugTopY, tableTopY, seatHeight } = FURNITURE_METRICS;

  const charactersGroup = new THREE.Group();
  charactersGroup.name = 'MeetingParticipants';
  scene.add(charactersGroup);

  const createdGeometries = [];
  const createdMaterials = [];
  const colliders = [];
  const participants = [];
  const animatedRefs = [];

  const trackGeo = (geo) => {
    createdGeometries.push(geo);
    return geo;
  };
  const trackMat = (mat) => {
    createdMaterials.push(mat);
    return mat;
  };

  const makeMesh = (
    geo,
    mat,
    { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1, castShadow = true, receiveShadow = true } = {}
  ) => {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.rotation.set(rx, ry, rz);
    mesh.scale.set(sx, sy, sz);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = receiveShadow;
    return mesh;
  };

  // Shared facial detail materials
  const scleraMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf7f5f2, roughness: 0.25 }));
  const pupilMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x161414, roughness: 0.2 }));
  const glassesFrameMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x20242a, roughness: 0.28, metalness: 0.85 })
  );
  const goldAccentMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd3af73, roughness: 0.28, metalness: 0.88 })
  );
  const tabletBodyMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x20242b, roughness: 0.35, metalness: 0.65 })
  );

  /**
   * Builds a detailed head with facial anatomy, hairstyle, and optional eyeglasses.
   */
  function buildHeadAssembly(profile, skinMat, hairMat) {
    const headPivot = new THREE.Group();
    const isFemale = profile.gender === 'female';

    // Sculpted cranium & slightly tapered lower jaw
    const cranium = makeMesh(trackGeo(new THREE.SphereGeometry(0.096, 20, 18)), skinMat, {
      y: 0.015,
      sx: isFemale ? 0.9 : 0.95,
      sy: 1.08,
      sz: 1.0,
    });
    const jaw = makeMesh(trackGeo(new THREE.SphereGeometry(0.072, 16, 14)), skinMat, {
      y: -0.042,
      z: 0.016,
      sx: isFemale ? 0.84 : 0.94,
      sy: 0.86,
      sz: 0.92,
    });
    headPivot.add(cranium, jaw);

    // Ears
    [-1, 1].forEach((side) => {
      headPivot.add(
        makeMesh(trackGeo(new THREE.SphereGeometry(0.019, 10, 10)), skinMat, {
          x: side * (isFemale ? 0.086 : 0.091),
          y: 0.0,
          z: -0.004,
          sx: 0.45,
          sy: 1.15,
          sz: 0.72,
        })
      );
      // Subtle pearl/gold stud earrings for female participants
      if (isFemale) {
        headPivot.add(
          makeMesh(trackGeo(new THREE.SphereGeometry(0.0055, 8, 8)), goldAccentMat, {
            x: side * 0.089,
            y: -0.014,
            z: 0.002,
            castShadow: false,
          })
        );
      }
    });

    // Nose bridge & tip
    headPivot.add(
      makeMesh(trackGeo(new THREE.CylinderGeometry(0.008, 0.013, 0.044, 10)), skinMat, {
        y: -0.004,
        z: 0.093,
        rx: -0.22,
      }),
      makeMesh(trackGeo(new THREE.SphereGeometry(0.012, 10, 10)), skinMat, {
        y: -0.022,
        z: 0.1,
        sx: 1.1,
        sy: 0.85,
      })
    );

    // Eyes (sclera, iris, pupil) & eyebrows
    const irisMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: profile.id.includes('david') ? 0x456b8c : 0x2f2018,
        roughness: 0.3,
      })
    );
    const lipColor = new THREE.Color(profile.skinHex).multiplyScalar(isFemale ? 0.78 : 0.82);
    const lipMat = trackMat(new THREE.MeshStandardMaterial({ color: lipColor, roughness: 0.52 }));

    [-1, 1].forEach((side) => {
      const ex = side * 0.033;
      const ey = 0.014;
      const ez = 0.084;

      headPivot.add(
        makeMesh(trackGeo(new THREE.SphereGeometry(0.012, 10, 10)), scleraMat, {
          x: ex,
          y: ey,
          z: ez,
          sx: 1.15,
          sy: 0.75,
          sz: 0.55,
          castShadow: false,
        }),
        makeMesh(trackGeo(new THREE.SphereGeometry(0.0072, 10, 10)), irisMat, {
          x: ex,
          y: ey,
          z: ez + 0.005,
          sz: 0.4,
          castShadow: false,
        }),
        makeMesh(trackGeo(new THREE.SphereGeometry(0.0038, 8, 8)), pupilMat, {
          x: ex,
          y: ey,
          z: ez + 0.0068,
          sz: 0.4,
          castShadow: false,
        }),
        // Eyebrow ridge
        makeMesh(trackGeo(new THREE.BoxGeometry(0.027, 0.0055, 0.009)), hairMat, {
          x: ex,
          y: ey + 0.018,
          z: ez + 0.004,
          rz: side * -0.08,
          castShadow: false,
        })
      );
    });

    // Subtle natural lips
    headPivot.add(
      makeMesh(trackGeo(new THREE.SphereGeometry(0.018, 12, 8)), lipMat, {
        y: -0.052,
        z: 0.082,
        sx: 1.25,
        sy: 0.36,
        sz: 0.55,
        castShadow: false,
      })
    );

    // Neat beard & mustache for Marcus
    if (profile.facialHair) {
      headPivot.add(
        makeMesh(trackGeo(new THREE.SphereGeometry(0.075, 16, 12)), hairMat, {
          y: -0.048,
          z: 0.018,
          sx: 0.96,
          sy: 0.88,
          sz: 0.95,
        }),
        makeMesh(trackGeo(new THREE.BoxGeometry(0.042, 0.009, 0.016)), hairMat, {
          y: -0.038,
          z: 0.088,
          castShadow: false,
        })
      );
    }

    // Modern executive eyeglasses for Kenji
    if (profile.glasses) {
      [-1, 1].forEach((side) => {
        headPivot.add(
          makeMesh(trackGeo(new THREE.TorusGeometry(0.018, 0.0022, 8, 18)), glassesFrameMat, {
            x: side * 0.033,
            y: 0.014,
            z: 0.097,
            castShadow: false,
          }),
          makeMesh(trackGeo(new THREE.BoxGeometry(0.003, 0.003, 0.095)), glassesFrameMat, {
            x: side * 0.054,
            y: 0.016,
            z: 0.048,
            castShadow: false,
          })
        );
      });
      headPivot.add(
        makeMesh(trackGeo(new THREE.BoxGeometry(0.022, 0.0025, 0.003)), glassesFrameMat, {
          y: 0.016,
          z: 0.098,
          castShadow: false,
        })
      );
    }

    // Distinct sculpted hairstyles
    const style = profile.hairStyle;
    if (style === 'short-fade' || style === 'textured-crop') {
      headPivot.add(
        makeMesh(trackGeo(new THREE.SphereGeometry(0.098, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.64)), hairMat, {
          y: 0.022,
          z: -0.008,
          sx: 0.97,
          sy: 1.07,
          sz: 1.03,
        }),
        // Tapered rear nape hair coverage so back of head reads naturally
        makeMesh(trackGeo(new THREE.SphereGeometry(0.088, 14, 12)), hairMat, {
          y: -0.012,
          z: -0.022,
          sx: 0.9,
          sy: 0.94,
          sz: 0.88,
        })
      );
      if (style === 'textured-crop') {
        headPivot.add(
          makeMesh(trackGeo(new THREE.SphereGeometry(0.068, 14, 10)), hairMat, {
            y: 0.092,
            z: 0.024,
            sx: 1.1,
            sy: 0.52,
            sz: 1.05,
          })
        );
      }
    } else if (style === 'side-part') {
      headPivot.add(
        makeMesh(trackGeo(new THREE.SphereGeometry(0.099, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.66)), hairMat, {
          y: 0.024,
          z: -0.01,
          sx: 0.98,
          sy: 1.07,
          sz: 1.04,
        }),
        // Rear & temple hair volume
        makeMesh(trackGeo(new THREE.SphereGeometry(0.089, 16, 12)), hairMat, {
          y: -0.01,
          z: -0.024,
          sx: 0.91,
          sy: 0.96,
          sz: 0.88,
        }),
        makeMesh(trackGeo(new THREE.SphereGeometry(0.066, 14, 10)), hairMat, {
          x: -0.018,
          y: 0.092,
          z: 0.026,
          sx: 1.18,
          sy: 0.45,
          sz: 1.02,
          rz: -0.15,
        })
      );
    } else if (style === 'sleek-bob') {
      headPivot.add(
        makeMesh(trackGeo(new THREE.SphereGeometry(0.102, 18, 16)), hairMat, {
          y: 0.026,
          z: -0.014,
          sx: 0.96,
          sy: 1.08,
          sz: 1.04,
        }),
        // Sleek side-swept chin-length framing curtains
        makeMesh(trackGeo(new THREE.CylinderGeometry(0.088, 0.095, 0.145, 16, 1, false, Math.PI * 0.32, Math.PI * 1.36)), hairMat, {
          y: -0.036,
          z: -0.015,
        })
      );
    } else if (style === 'long-wavy') {
      headPivot.add(
        makeMesh(trackGeo(new THREE.SphereGeometry(0.103, 18, 16)), hairMat, {
          y: 0.026,
          z: -0.012,
          sx: 0.98,
          sy: 1.08,
          sz: 1.04,
        }),
        // Full flowing hair swept behind shoulders
        makeMesh(trackGeo(new THREE.CylinderGeometry(0.09, 0.115, 0.26, 16, 1, false, Math.PI * 0.55, Math.PI * 0.9)), hairMat, {
          y: -0.1,
          z: -0.03,
          rx: 0.12,
        })
      );
    } else if (style === 'coiled-updo') {
      headPivot.add(
        makeMesh(trackGeo(new THREE.SphereGeometry(0.098, 18, 14)), hairMat, {
          y: 0.022,
          z: -0.008,
          sx: 0.96,
          sy: 1.06,
          sz: 1.02,
        }),
        // Sculpted high braided crown bun
        makeMesh(trackGeo(new THREE.SphereGeometry(0.064, 16, 14)), hairMat, {
          y: 0.128,
          z: -0.032,
          sx: 1.04,
          sy: 0.92,
          sz: 1.04,
        })
      );
    }

    return headPivot;
  }

  /**
   * Builds a tailored torso (blazer/jacket, V-neck shirt/blouse, lapels, and tie/necklace).
   */
  function buildTorsoAssembly(profile, jacketMat, shirtMat, skinMat) {
    const torsoGroup = new THREE.Group();
    const isFemale = profile.gender === 'female';
    const shoulderHalfW = isFemale ? 0.165 : 0.188;
    const waistHalfW = isFemale ? 0.118 : 0.145;

    // Upper chest blazer volume
    torsoGroup.add(
      makeMesh(
        trackGeo(new THREE.CylinderGeometry(shoulderHalfW, waistHalfW, 0.34, 18)),
        jacketMat,
        {
          y: 0.24,
          sz: 0.62,
        }
      ),
      // Lower blazer flare over hips
      makeMesh(
        trackGeo(new THREE.CylinderGeometry(waistHalfW, waistHalfW * 1.14, 0.14, 18)),
        jacketMat,
        {
          y: 0.04,
          sz: 0.64,
        }
      ),
      // Rounded shoulder cap
      makeMesh(trackGeo(new THREE.SphereGeometry(shoulderHalfW * 0.98, 16, 12)), jacketMat, {
        y: 0.39,
        sx: 1.02,
        sy: 0.34,
        sz: 0.62,
      })
    );

    // Crisp shirt / blouse V-inset front panel
    torsoGroup.add(
      makeMesh(trackGeo(new THREE.CylinderGeometry(0.078, 0.032, 0.24, 12)), shirtMat, {
        y: 0.27,
        z: 0.056,
        sz: 0.55,
      })
    );

    // Tailored jacket lapels
    [-1, 1].forEach((side) => {
      torsoGroup.add(
        makeMesh(trackGeo(new THREE.BoxGeometry(0.042, 0.22, 0.022)), jacketMat, {
          x: side * 0.052,
          y: 0.28,
          z: 0.088,
          rz: side * -0.22,
          ry: side * 0.2,
        })
      );
    });

    // Tie for male participants with ties, subtle gold necklace for female participants
    if (profile.tieHex) {
      const tieMat = trackMat(new THREE.MeshStandardMaterial({ color: profile.tieHex, roughness: 0.5 }));
      torsoGroup.add(
        makeMesh(trackGeo(new THREE.BoxGeometry(0.026, 0.024, 0.016)), tieMat, {
          y: 0.38,
          z: 0.086,
        }),
        makeMesh(trackGeo(new THREE.ConeGeometry(0.024, 0.22, 4)), tieMat, {
          y: 0.26,
          z: 0.09,
          ry: Math.PI / 4,
          rz: Math.PI,
          sz: 0.35,
        })
      );
    } else if (isFemale) {
      torsoGroup.add(
        makeMesh(trackGeo(new THREE.TorusGeometry(0.048, 0.0028, 8, 20, Math.PI * 1.1)), goldAccentMat, {
          y: 0.395,
          z: 0.036,
          rx: Math.PI * 0.42,
          rz: -Math.PI * 0.05,
          castShadow: false,
        })
      );
    }

    // Neck cylinder rising to head
    torsoGroup.add(
      makeMesh(trackGeo(new THREE.CylinderGeometry(0.044, 0.052, 0.11, 14)), skinMat, {
        y: 0.46,
        z: 0.004,
      })
    );

    return torsoGroup;
  }

  /**
   * Builds a realistic hand + palm/fingers oriented along a forward vector.
   */
  function buildHand(wristPos, fingerDir, skinMat) {
    const handGroup = new THREE.Group();
    handGroup.position.copy(wristPos);

    const forward = fingerDir.clone().normalize();
    const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), forward);
    handGroup.quaternion.copy(quat);

    // Palm
    handGroup.add(
      makeMesh(trackGeo(new THREE.BoxGeometry(0.068, 0.02, 0.075)), skinMat, {
        z: 0.038,
      }),
      // Tapered fingers cluster
      makeMesh(trackGeo(new THREE.BoxGeometry(0.062, 0.015, 0.068)), skinMat, {
        y: -0.002,
        z: 0.1,
      }),
      // Thumb
      makeMesh(trackGeo(new THREE.CylinderGeometry(0.008, 0.009, 0.048, 8)), skinMat, {
        x: 0.036,
        y: -0.002,
        z: 0.042,
        rx: Math.PI / 2,
        rz: -0.35,
      })
    );

    return handGroup;
  }

  /**
   * Builds a formal leather dress shoe resting flat on groundY.
   */
  function buildDressShoe(x, groundY, z, shoeMat) {
    const shoe = new THREE.Group();
    shoe.position.set(x, groundY, z);

    shoe.add(
      // Heel & sole
      makeMesh(trackGeo(new THREE.BoxGeometry(0.078, 0.018, 0.22)), shoeMat, {
        y: 0.009,
        z: 0.04,
      }),
      // Shoe upper body
      makeMesh(trackGeo(new THREE.BoxGeometry(0.074, 0.044, 0.145)), shoeMat, {
        y: 0.036,
        z: 0.008,
      }),
      // Rounded toe box
      makeMesh(trackGeo(new THREE.SphereGeometry(0.038, 12, 10)), shoeMat, {
        y: 0.03,
        z: 0.095,
        sx: 0.96,
        sy: 0.65,
        sz: 1.5,
      })
    );
    return shoe;
  }

  // ========================================
  // ASSEMBLE ALL PARTICIPANTS
  // ========================================
  PARTICIPANT_PROFILES.forEach((profile) => {
    const charRoot = new THREE.Group();
    charRoot.name = `Character_${profile.id}`;

    const skinMat = trackMat(new THREE.MeshStandardMaterial({ color: profile.skinHex, roughness: 0.58, metalness: 0.02 }));
    const hairMat = trackMat(new THREE.MeshStandardMaterial({ color: profile.hairHex, roughness: 0.72, metalness: 0.04 }));
    const jacketMat = trackMat(
      new THREE.MeshStandardMaterial({ color: profile.jacketHex, roughness: 0.74, metalness: 0.03 })
    );
    const shirtMat = trackMat(new THREE.MeshStandardMaterial({ color: profile.shirtHex, roughness: 0.65 }));
    const trouserMat = trackMat(
      new THREE.MeshStandardMaterial({ color: profile.trouserHex, roughness: 0.76, metalness: 0.02 })
    );
    const shoeMat = trackMat(new THREE.MeshStandardMaterial({ color: profile.shoeHex, roughness: 0.36, metalness: 0.08 }));

    const isFemale = profile.gender === 'female';
    const shoulderX = isFemale ? 0.152 : 0.172;

    if (profile.pose === 'seated') {
      const seatEntry = seats.find((s) => s.seatId === profile.seatId);
      if (!seatEntry) {
        return;
      }

      seatEntry.occupied = true;
      seatEntry.occupantId = profile.id;
      seatEntry.chair.userData.occupied = true;

      // Align directly with chair world position & facing yaw
      charRoot.position.set(seatEntry.seatPosition.x, 0, seatEntry.seatPosition.z);
      charRoot.rotation.y = seatEntry.seatYaw;

      // Pelvis resting squarely on seatHeight (0.46m)
      charRoot.add(
        makeMesh(trackGeo(new THREE.CylinderGeometry(0.145, 0.15, 0.1, 16)), trouserMat, {
          y: seatHeight + 0.05,
          z: -0.045,
          sz: 0.72,
        })
      );

      // Seated thighs & lower legs with dress shoes flat on rugTopY (0.012m)
      [-1, 1].forEach((side) => {
        const hip = new THREE.Vector3(side * 0.092, seatHeight + 0.055, -0.03);
        const knee = new THREE.Vector3(side * 0.096, seatHeight + 0.035, 0.36);
        const ankle = new THREE.Vector3(side * 0.096, rugTopY + 0.062, 0.375);

        charRoot.add(
          createLimbSegment(hip, knee, 0.064, 0.05, trouserMat, trackGeo),
          createLimbSegment(knee, ankle, 0.048, 0.034, trouserMat, trackGeo),
          buildDressShoe(side * 0.096, rugTopY, 0.385, shoeMat)
        );
      });

      // Upper body tilted very slightly forward for attentive posture
      const upperBody = new THREE.Group();
      upperBody.position.set(0, seatHeight + 0.08, -0.045);
      upperBody.rotation.x = 0.045;

      const torso = buildTorsoAssembly(profile, jacketMat, shirtMat, skinMat);
      upperBody.add(torso);

      const head = buildHeadAssembly(profile, skinMat, hairMat);
      head.position.set(0, 0.565, 0.01);
      head.rotation.set(profile.headLook.pitch, profile.headLook.yaw, 0);
      upperBody.add(head);

      charRoot.add(upperBody);

      // Seated arms & hands resting cleanly on the conference table (tableTopY = 0.75m)
      [-1, 1].forEach((side) => {
        const shoulder = new THREE.Vector3(side * shoulderX, seatHeight + 0.45, -0.025);
        const elbow = new THREE.Vector3(side * (shoulderX + 0.045), tableTopY + 0.028, 0.2);

        let wrist;
        let handDir;
        if (profile.armStyle === 'typing') {
          wrist = new THREE.Vector3(side * 0.1, tableTopY + 0.024, 0.505);
          handDir = new THREE.Vector3(side * -0.1, -0.1, 1.0);
        } else if (profile.armStyle === 'notebook' && side === 1) {
          wrist = new THREE.Vector3(0.08, tableTopY + 0.02, 0.49);
          handDir = new THREE.Vector3(-0.15, -0.06, 1.0);
        } else {
          wrist = new THREE.Vector3(side * 0.085, tableTopY + 0.018, 0.47);
          handDir = new THREE.Vector3(side * -0.22, -0.04, 1.0);
        }

        const upperArm = createLimbSegment(shoulder, elbow, 0.05, 0.038, jacketMat, trackGeo);
        const forearm = createLimbSegment(elbow, wrist, 0.037, 0.027, jacketMat, trackGeo);
        const hand = buildHand(wrist, handDir, skinMat);

        charRoot.add(upperArm, forearm, hand);
      });

      animatedRefs.push({
        type: 'seated',
        upperBody,
        head,
        baseHeadYaw: profile.headLook.yaw,
        baseHeadPitch: profile.headLook.pitch,
        phase: animatedRefs.length * 1.35,
      });
    } else {
      // ========================================
      // STANDING PRESENTER NEAR DISPLAY
      // Natural open stance facing the meeting
      // table while gesturing toward the screen.
      // ========================================
      charRoot.position.copy(profile.position);
      charRoot.rotation.y = profile.yaw;

      // Pelvis
      charRoot.add(
        makeMesh(trackGeo(new THREE.CylinderGeometry(0.138, 0.144, 0.12, 16)), trouserMat, {
          y: 0.91,
          sz: 0.68,
        })
      );

      // Standing legs & shoes planted cleanly at y = 0.0
      [-1, 1].forEach((side) => {
        const hip = new THREE.Vector3(side * 0.09, 0.89, 0.0);
        const knee = new THREE.Vector3(side * 0.095, 0.48, side === 1 ? 0.02 : -0.01);
        const ankle = new THREE.Vector3(side * 0.1, 0.065, side === 1 ? 0.03 : -0.02);

        charRoot.add(
          createLimbSegment(hip, knee, 0.062, 0.048, trouserMat, trackGeo),
          createLimbSegment(knee, ankle, 0.046, 0.033, trouserMat, trackGeo),
          buildDressShoe(side * 0.1, 0.0, side === 1 ? 0.04 : -0.01, shoeMat)
        );
      });

      const upperBody = new THREE.Group();
      upperBody.position.set(0, 0.95, 0);

      const torso = buildTorsoAssembly(profile, jacketMat, shirtMat, skinMat);
      upperBody.add(torso);

      const head = buildHeadAssembly(profile, skinMat, hairMat);
      head.position.set(0, 0.565, 0.01);
      head.rotation.set(profile.headLook.pitch, profile.headLook.yaw, 0);
      upperBody.add(head);

      // Left arm (+X) holding slim presentation tablet near waist
      const leftShoulder = new THREE.Vector3(shoulderX, 0.37, 0.0);
      const leftElbow = new THREE.Vector3(0.21, 0.16, 0.05);
      const leftWrist = new THREE.Vector3(0.11, 0.11, 0.24);
      upperBody.add(
        createLimbSegment(leftShoulder, leftElbow, 0.048, 0.036, jacketMat, trackGeo),
        createLimbSegment(leftElbow, leftWrist, 0.035, 0.026, jacketMat, trackGeo),
        buildHand(leftWrist, new THREE.Vector3(-0.2, 0.05, 1.0), skinMat),
        makeMesh(trackGeo(new THREE.BoxGeometry(0.16, 0.01, 0.22)), tabletBodyMat, {
          x: 0.05,
          y: 0.125,
          z: 0.29,
          rx: 0.35,
          ry: -0.25,
        })
      );

      // Right arm (-X, closer to screen) animated for natural gesture toward the slide
      const rightArmPivot = new THREE.Group();
      rightArmPivot.position.set(-shoulderX, 0.37, 0.0);
      const rightElbowLocal = new THREE.Vector3(-0.08, -0.18, 0.11);
      const rightWristLocal = new THREE.Vector3(-0.22, -0.08, 0.28);

      rightArmPivot.add(
        createLimbSegment(new THREE.Vector3(0, 0, 0), rightElbowLocal, 0.048, 0.036, jacketMat, trackGeo),
        createLimbSegment(rightElbowLocal, rightWristLocal, 0.035, 0.026, jacketMat, trackGeo),
        buildHand(rightWristLocal, new THREE.Vector3(-0.45, 0.25, 0.7), skinMat)
      );
      upperBody.add(rightArmPivot);

      charRoot.add(upperBody);

      animatedRefs.push({
        type: 'presenter',
        upperBody,
        head,
        rightArmPivot,
        baseHeadYaw: profile.headLook.yaw,
        baseHeadPitch: profile.headLook.pitch,
        phase: 0.4,
      });
    }

    charactersGroup.add(charRoot);

    // Register Stage 4 collision bounds
    charRoot.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(charRoot);
    colliders.push({
      id: `collider-${profile.id}`,
      type: 'character',
      box,
      isSeated: profile.pose === 'seated',
    });

    participants.push({
      id: profile.id,
      name: profile.name,
      role: profile.role,
      group: charRoot,
      isSeated: profile.pose === 'seated',
      seatId: profile.seatId || null,
    });
  });

  // ========================================
  // SUBTLE LIVING IDLE ANIMATION SYSTEM
  // Keeps the meeting naturally alive with
  // gentle breathing and presenter gestures.
  // ========================================
  const idleSystem = {
    update(_delta, elapsed) {
      for (let i = 0; i < animatedRefs.length; i++) {
        const ref = animatedRefs[i];
        const t = elapsed + ref.phase;

        if (ref.type === 'presenter') {
          ref.upperBody.position.y = 0.95 + Math.sin(t * 1.8) * 0.003;
          ref.head.rotation.y = ref.baseHeadYaw + Math.sin(t * 0.55) * 0.14;
          ref.head.rotation.x = ref.baseHeadPitch + Math.sin(t * 0.9) * 0.03;
          ref.rightArmPivot.rotation.x = Math.sin(t * 1.35) * 0.08;
          ref.rightArmPivot.rotation.z = Math.cos(t * 1.1) * 0.04;
        } else {
          ref.upperBody.rotation.x = 0.045 + Math.sin(t * 1.4) * 0.008;
          ref.head.rotation.y = ref.baseHeadYaw + Math.sin(t * 0.42) * 0.055;
          ref.head.rotation.x = ref.baseHeadPitch + Math.sin(t * 0.75) * 0.025;
        }
      }
    },
  };

  // ========================================
  // RESOURCE CLEANUP INTERFACE
  // ========================================
  const dispose = () => {
    createdGeometries.forEach((geo) => geo.dispose());
    createdMaterials.forEach((mat) => mat.dispose());
    scene.remove(charactersGroup);
  };

  return {
    charactersGroup,
    participants,
    colliders,
    idleSystem,
    dispose,
  };
}
