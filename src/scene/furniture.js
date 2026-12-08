// ========================================
// VIRTUAL MEETING ROOM FURNITURE
// Builds the conference table, 8 matching
// chairs with seat metadata, rug, laptops,
// accessories, presentation display, and plants.
// ========================================

import * as THREE from 'three';

// ========================================
// FURNITURE ARCHITECTURAL METRICS
// Shared constants ensuring chairs, props,
// and seated characters align cleanly.
// ========================================
export const FURNITURE_METRICS = Object.freeze({
  rugTopY: 0.012,
  tableTopY: 0.75,
  tableLength: 4.6,
  tableWidth: 1.75,
  seatHeight: 0.46,
});

// ========================================
// PROCEDURAL FURNITURE TEXTURES
// Generates crisp canvas-based textures for
// walnut tabletop, woven rug, laptops, and
// the executive presentation slide deck.
// ========================================

/**
 * Generates a rich bookmatched dark-walnut texture set for the conference table.
 * @returns {{ map: THREE.CanvasTexture, roughnessMap: THREE.CanvasTexture }}
 */
function createWalnutTableTextures() {
  const size = 1024;
  const colorCanvas = document.createElement('canvas');
  const roughCanvas = document.createElement('canvas');
  colorCanvas.width = roughCanvas.width = size;
  colorCanvas.height = roughCanvas.height = size;

  const cCtx = colorCanvas.getContext('2d');
  const rCtx = roughCanvas.getContext('2d');

  // Rich warm walnut base
  cCtx.fillStyle = '#4c3221';
  cCtx.fillRect(0, 0, size, size);

  // Satin clearcoat roughness base (~0.34)
  rCtx.fillStyle = 'rgb(88, 88, 88)';
  rCtx.fillRect(0, 0, size, size);

  let seed = 77;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  // Horizontal bookmatched grain bands
  for (let i = 0; i < 260; i++) {
    const y = rand() * size;
    const h = 1 + rand() * 5;
    const isDark = rand() > 0.42;
    cCtx.fillStyle = isDark ? 'rgba(30, 17, 9, 0.22)' : 'rgba(138, 94, 58, 0.14)';
    cCtx.fillRect(0, y, size, h);

    rCtx.fillStyle = isDark ? 'rgba(115, 115, 115, 0.18)' : 'rgba(72, 72, 72, 0.15)';
    rCtx.fillRect(0, y, size, h);
  }

  // Subtle bookmatched center seam
  cCtx.fillStyle = 'rgba(25, 14, 7, 0.25)';
  cCtx.fillRect(0, size * 0.5 - 1, size, 2);

  const map = new THREE.CanvasTexture(colorCanvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(0.24, 0.56);
  map.offset.set(0.5, 0.5);
  map.anisotropy = 8;
  map.colorSpace = THREE.SRGBColorSpace;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(0.24, 0.56);
  roughnessMap.offset.set(0.5, 0.5);
  roughnessMap.anisotropy = 4;

  return { map, roughnessMap };
}

/**
 * Generates a woven warm-beige corporate rug texture with subtle border framing.
 * @returns {{ map: THREE.CanvasTexture, bumpMap: THREE.CanvasTexture }}
 */
function createRugTextures() {
  const width = 1024;
  const height = 512;
  const colorCanvas = document.createElement('canvas');
  const bumpCanvas = document.createElement('canvas');
  colorCanvas.width = bumpCanvas.width = width;
  colorCanvas.height = bumpCanvas.height = height;

  const cCtx = colorCanvas.getContext('2d');
  const bCtx = bumpCanvas.getContext('2d');

  // Warm woven greige base
  cCtx.fillStyle = '#c5baaa';
  cCtx.fillRect(0, 0, width, height);
  bCtx.fillStyle = 'rgb(128, 128, 128)';
  bCtx.fillRect(0, 0, width, height);

  let seed = 204;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  // Fine textile weave pattern
  for (let y = 0; y < height; y += 3) {
    cCtx.fillStyle = y % 6 === 0 ? 'rgba(65, 56, 46, 0.05)' : 'rgba(255, 250, 242, 0.05)';
    cCtx.fillRect(0, y, width, 1);
    bCtx.fillStyle = y % 6 === 0 ? 'rgb(110, 110, 110)' : 'rgb(148, 148, 148)';
    bCtx.fillRect(0, y, width, 1);
  }
  for (let x = 0; x < width; x += 3) {
    cCtx.fillStyle = x % 6 === 0 ? 'rgba(65, 56, 46, 0.04)' : 'rgba(255, 250, 242, 0.04)';
    cCtx.fillRect(x, 0, 1, height);
  }

  // Subtle organic heather speckles
  for (let i = 0; i < 6500; i++) {
    const x = rand() * width;
    const y = rand() * height;
    cCtx.fillStyle = rand() > 0.5 ? 'rgba(92, 82, 70, 0.08)' : 'rgba(244, 238, 228, 0.08)';
    cCtx.fillRect(x, y, 2, 2);
  }

  // Architectural charcoal & warm-taupe inset border
  cCtx.strokeStyle = 'rgba(56, 54, 52, 0.42)';
  cCtx.lineWidth = 10;
  cCtx.strokeRect(26, 20, width - 52, height - 40);

  cCtx.strokeStyle = 'rgba(155, 124, 91, 0.48)';
  cCtx.lineWidth = 3;
  cCtx.strokeRect(40, 32, width - 80, height - 64);

  const map = new THREE.CanvasTexture(colorCanvas);
  map.anisotropy = 8;
  map.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.anisotropy = 4;

  return { map, bumpMap };
}

// ========================================
// DYNAMIC PRESENTATION DECK & SCREEN SHARE
// Renders a 4-slide corporate deck onto a
// dynamic CanvasTexture and supports live
// browser screen sharing via getDisplayMedia.
// ========================================

/**
 * Draws shared slide frame, accent bar, and bottom-right pagination pill.
 */
function drawSlideChrome(ctx, width, height, eyebrow, title, slideNum, totalSlides) {
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, '#171c24');
  bg.addColorStop(1, '#10141a');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = '#c89b6e';
  ctx.fillRect(64, 52, 72, 5);

  ctx.fillStyle = '#c89b6e';
  ctx.font = '600 18px Inter, Arial, sans-serif';
  ctx.fillText(eyebrow, 64, 88);

  ctx.fillStyle = '#f4f1ea';
  ctx.font = '700 42px Inter, Arial, sans-serif';
  ctx.fillText(title, 64, 140);

  // Subtle bottom slide counter & navigation hint
  ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
  ctx.beginPath();
  ctx.roundRect(width - 332, height - 54, 268, 34, 17);
  ctx.fill();

  ctx.fillStyle = '#a8b0bc';
  ctx.font = '600 14px Inter, Arial, sans-serif';
  ctx.fillText(`SLIDE ${slideNum} / ${totalSlides}   •   ← →  •  P SHARE`, width - 310, height - 32);
}

/**
 * Creates a dynamic presentation controller managing 4 CanvasTexture slides
 * and optional live VideoTexture screen sharing.
 *
 * @param {THREE.MeshStandardMaterial} screenMaterial
 */
function createPresentationController(screenMaterial) {
  const width = 1280;
  const height = 720;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  const canvasTexture = new THREE.CanvasTexture(canvas);
  canvasTexture.colorSpace = THREE.SRGBColorSpace;
  canvasTexture.minFilter = THREE.LinearFilter;
  canvasTexture.magFilter = THREE.LinearFilter;
  canvasTexture.generateMipmaps = false;

  const totalSlides = 4;
  let currentSlide = 0;
  let videoElement = null;
  let videoTexture = null;
  let mediaStream = null;

  function renderSlide(index) {
    const slide = ((index % totalSlides) + totalSlides) % totalSlides;
    currentSlide = slide;

    if (slide === 0) {
      // Slide 1: Title & Meeting Agenda
      drawSlideChrome(ctx, width, height, 'EXECUTIVE BOARD BRIEFING  •  Q4 SESSION', 'Global Workspace & Q4 Strategy', 1, totalSlides);

      ctx.fillStyle = 'rgba(200, 155, 110, 0.09)';
      ctx.strokeStyle = 'rgba(200, 155, 110, 0.28)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(64, 186, 460, 444, 18);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#c89b6e';
      ctx.font = '700 20px Inter, Arial, sans-serif';
      ctx.fillText('MEETING OVERVIEW', 96, 236);

      ctx.fillStyle = '#f4f1ea';
      ctx.font = '600 28px Inter, Arial, sans-serif';
      ctx.fillText('Aligning 2027 Growth,', 96, 294);
      ctx.fillText('Enterprise Security &', 96, 334);
      ctx.fillText('Global Expansion', 96, 374);

      ctx.fillStyle = '#a8b0bc';
      ctx.font = '400 18px Inter, Arial, sans-serif';
      ctx.fillText('Led by Elena Rostova, VP Strategy', 96, 442);
      ctx.fillText('Executive Leadership Team • 45 Min', 96, 474);

      const agenda = [
        ['01', 'Q4 Financial & ARR Performance', 'Revenue velocity & regional expansion'],
        ['02', 'Enterprise Product Roadmap', 'Spatial collaboration & AI insights'],
        ['03', 'Security & Global Infrastructure', 'SOC2 Type II & EMEA/APAC launch'],
        ['04', 'Open Q&A & Action Owners', 'Budget sign-off & Q1 milestones'],
      ];

      agenda.forEach(([num, heading, sub], i) => {
        const y = 186 + i * 114;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
        ctx.beginPath();
        ctx.roundRect(556, y, 660, 96, 14);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#c89b6e';
        ctx.font = '700 22px Inter, Arial, sans-serif';
        ctx.fillText(num, 588, y + 46);

        ctx.fillStyle = '#f4f1ea';
        ctx.font = '600 22px Inter, Arial, sans-serif';
        ctx.fillText(heading, 640, y + 42);

        ctx.fillStyle = '#9ea6b2';
        ctx.font = '400 16px Inter, Arial, sans-serif';
        ctx.fillText(sub, 640, y + 70);
      });
    } else if (slide === 1) {
      // Slide 2: Q4 Metrics & Regional Performance
      drawSlideChrome(ctx, width, height, 'FINANCIAL PERFORMANCE  •  Q4 METRICS', 'Global Workspace Expansion & Revenue', 2, totalSlides);

      const kpis = [
        { label: 'ANNUAL RECURRING', value: '$48.2M', delta: '+24.8% YoY', x: 64 },
        { label: 'ENTERPRISE TEAMS', value: '1,420', delta: '+186 New', x: 356 },
        { label: 'PLATFORM UPTIME', value: '99.98%', delta: 'SLA Met', x: 648 },
      ];

      kpis.forEach((kpi) => {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(kpi.x, 182, 268, 128, 14);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#9ea6b2';
        ctx.font = '600 15px Inter, Arial, sans-serif';
        ctx.fillText(kpi.label, kpi.x + 22, 218);

        ctx.fillStyle = '#f4f1ea';
        ctx.font = '700 38px Inter, Arial, sans-serif';
        ctx.fillText(kpi.value, kpi.x + 22, 264);

        ctx.fillStyle = '#7bd39a';
        ctx.font = '600 16px Inter, Arial, sans-serif';
        ctx.fillText(kpi.delta, kpi.x + 22, 292);
      });

      ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
      ctx.beginPath();
      ctx.roundRect(64, 340, 740, 300, 16);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#dcd2c3';
      ctx.font = '600 18px Inter, Arial, sans-serif';
      ctx.fillText('Quarterly Regional Performance ($M)', 92, 382);

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.07)';
      ctx.lineWidth = 1;
      for (let g = 0; g < 4; g++) {
        const gy = 420 + g * 46;
        ctx.beginPath();
        ctx.moveTo(92, gy);
        ctx.lineTo(772, gy);
        ctx.stroke();
      }

      const quarters = ['Q1', 'Q2', 'Q3', 'Q4', 'Q1E', 'Q2E'];
      const heights = [92, 120, 140, 174, 194, 212];
      quarters.forEach((q, i) => {
        const bx = 118 + i * 108;
        const bh = heights[i];
        const by = 582 - bh;

        const barGrad = ctx.createLinearGradient(0, by, 0, 582);
        barGrad.addColorStop(0, i >= 4 ? '#c89b6e' : '#6ea8dc');
        barGrad.addColorStop(1, i >= 4 ? 'rgba(200, 155, 110, 0.3)' : 'rgba(110, 168, 220, 0.25)');
        ctx.fillStyle = barGrad;
        ctx.beginPath();
        ctx.roundRect(bx, by, 54, bh, [8, 8, 0, 0]);
        ctx.fill();

        ctx.fillStyle = '#9ea6b2';
        ctx.font = '600 16px Inter, Arial, sans-serif';
        ctx.fillText(q, bx + 14, 612);
      });

      ctx.fillStyle = 'rgba(200, 155, 110, 0.08)';
      ctx.strokeStyle = 'rgba(200, 155, 110, 0.28)';
      ctx.beginPath();
      ctx.roundRect(834, 182, 382, 458, 16);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#c89b6e';
      ctx.font = '700 20px Inter, Arial, sans-serif';
      ctx.fillText('STRATEGIC PRIORITIES', 864, 228);

      const items = [
        ['01', 'EMEA & APAC Hub Launch', 'New enterprise zones live Q1'],
        ['02', 'AI Collaboration Suite', 'Spatial audio & live notes'],
        ['03', 'Security & SOC2 Type II', 'Zero-trust workspace audit'],
        ['04', 'Partner Ecosystem API', '120+ enterprise integrations'],
      ];

      items.forEach(([num, title, sub], idx) => {
        const iy = 282 + idx * 90;
        ctx.fillStyle = '#c89b6e';
        ctx.font = '700 18px Inter, Arial, sans-serif';
        ctx.fillText(num, 864, iy);

        ctx.fillStyle = '#f4f1ea';
        ctx.font = '600 20px Inter, Arial, sans-serif';
        ctx.fillText(title, 906, iy);

        ctx.fillStyle = '#a8b0bc';
        ctx.font = '400 16px Inter, Arial, sans-serif';
        ctx.fillText(sub, 906, iy + 26);
      });
    } else if (slide === 2) {
      // Slide 3: Product Roadmap
      drawSlideChrome(ctx, width, height, 'PRODUCT & PLATFORM  •  ROADMAP', '2027 Enterprise Delivery Timeline', 3, totalSlides);

      const milestones = [
        { q: 'Q1 2027', tag: 'IN PROGRESS', color: '#7bd39a', title: 'Spatial Audio & Presence', bullets: ['Low-latency WebRTC voice', 'Seat-aware directional mix', 'Live meeting transcripts'] },
        { q: 'Q2 2027', tag: 'PLANNED', color: '#6ea8dc', title: 'Enterprise Security Suite', bullets: ['SAML SSO & SCIM sync', 'SOC2 Type II attestation', 'Audit log streaming API'] },
        { q: 'Q3 2027', tag: 'DESIGN', color: '#c89b6e', title: 'Multi-Room Federation', bullets: ['Custom branded boardrooms', 'Cross-region edge routing', 'Up to 50 live participants'] },
        { q: 'Q4 2027', tag: 'EXPLORE', color: '#a8b0bc', title: 'AI Meeting Intelligence', bullets: ['Automated action summaries', 'Slide & whiteboarding sync', 'CRM & Jira bi-directional sync'] },
      ];

      milestones.forEach((m, i) => {
        const cx = 64 + i * 294;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.045)';
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(cx, 196, 272, 434, 16);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = m.color;
        ctx.font = '700 15px Inter, Arial, sans-serif';
        ctx.fillText(m.tag, cx + 22, 236);

        ctx.fillStyle = '#f4f1ea';
        ctx.font = '700 28px Inter, Arial, sans-serif';
        ctx.fillText(m.q, cx + 22, 278);

        ctx.fillStyle = '#dcd2c3';
        ctx.font = '600 19px Inter, Arial, sans-serif';
        ctx.fillText(m.title, cx + 22, 324);

        ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
        ctx.fillRect(cx + 22, 348, 228, 2);

        m.bullets.forEach((b, bIdx) => {
          ctx.fillStyle = m.color;
          ctx.fillRect(cx + 22, 384 + bIdx * 54, 7, 7);
          ctx.fillStyle = '#b4bcc8';
          ctx.font = '400 16px Inter, Arial, sans-serif';
          ctx.fillText(b, cx + 40, 392 + bIdx * 54);
        });
      });
    } else {
      // Slide 4: Open Q&A & Next Steps
      drawSlideChrome(ctx, width, height, 'DISCUSSION  •  NEXT STEPS', 'Open Q&A & Executive Decisions', 4, totalSlides);

      ctx.fillStyle = 'rgba(200, 155, 110, 0.09)';
      ctx.strokeStyle = 'rgba(200, 155, 110, 0.32)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(64, 196, 1152, 210, 18);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#c89b6e';
      ctx.font = '700 18px Inter, Arial, sans-serif';
      ctx.fillText('KEY DECISIONS REQUIRED TODAY', 100, 244);

      ctx.fillStyle = '#f4f1ea';
      ctx.font = '600 30px Inter, Arial, sans-serif';
      ctx.fillText('1. Approve Q1 EMEA/APAC infrastructure budget ($3.4M)', 100, 298);
      ctx.fillText('2. Confirm Enterprise SSO beta launch cohort (25 partners)', 100, 348);

      const owners = [
        { role: 'Finance Sign-Off', name: 'Marcus Vance, CFO', date: 'Due Dec 15' },
        { role: 'Product Beta', name: 'Priya Nair, Head of Product', date: 'Due Dec 18' },
        { role: 'Platform Rollout', name: 'Kenji Takahashi, VP Eng', date: 'Due Jan 08' },
      ];

      owners.forEach((o, i) => {
        const ox = 64 + i * 392;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.045)';
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.11)';
        ctx.beginPath();
        ctx.roundRect(ox, 438, 368, 186, 16);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#c89b6e';
        ctx.font = '600 15px Inter, Arial, sans-serif';
        ctx.fillText(o.role.toUpperCase(), ox + 26, 480);

        ctx.fillStyle = '#f4f1ea';
        ctx.font = '600 22px Inter, Arial, sans-serif';
        ctx.fillText(o.name, ox + 26, 524);

        ctx.fillStyle = '#7bd39a';
        ctx.font = '600 16px Inter, Arial, sans-serif';
        ctx.fillText(o.date, ox + 26, 574);
      });
    }

    canvasTexture.needsUpdate = true;
  }

  function stopScreenShare() {
    if (mediaStream) {
      mediaStream.getTracks().forEach((track) => track.stop());
      mediaStream = null;
    }
    if (videoElement) {
      videoElement.pause();
      videoElement.srcObject = null;
      videoElement = null;
    }
    if (videoTexture) {
      videoTexture.dispose();
      videoTexture = null;
    }
    screenMaterial.map = canvasTexture;
    screenMaterial.emissiveMap = canvasTexture;
    screenMaterial.needsUpdate = true;
  }

  async function startScreenShare() {
    if (!navigator.mediaDevices || typeof navigator.mediaDevices.getDisplayMedia !== 'function') {
      return false;
    }

    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: { cursor: 'always' },
        audio: false,
      });

      const video = document.createElement('video');
      video.srcObject = stream;
      video.muted = true;
      video.playsInline = true;
      await video.play();

      const vTex = new THREE.VideoTexture(video);
      vTex.colorSpace = THREE.SRGBColorSpace;
      vTex.minFilter = THREE.LinearFilter;
      vTex.magFilter = THREE.LinearFilter;
      vTex.generateMipmaps = false;

      // Clean up previous share if any
      stopScreenShare();

      mediaStream = stream;
      videoElement = video;
      videoTexture = vTex;

      const [videoTrack] = stream.getVideoTracks();
      if (videoTrack) {
        videoTrack.addEventListener('ended', stopScreenShare, { once: true });
      }

      screenMaterial.map = videoTexture;
      screenMaterial.emissiveMap = videoTexture;
      screenMaterial.needsUpdate = true;
      return true;
    } catch {
      // User canceled screen picker or environment denied permission: stay on current slide
      return false;
    }
  }

  async function toggleScreenShare() {
    if (mediaStream) {
      stopScreenShare();
      return false;
    }
    return startScreenShare();
  }

  function nextSlide() {
    if (mediaStream) {
      stopScreenShare();
    }
    renderSlide(currentSlide + 1);
  }

  function prevSlide() {
    if (mediaStream) {
      stopScreenShare();
    }
    renderSlide(currentSlide - 1);
  }

  // Render Slide 2 (index 1) or Slide 1 (index 0) initially? Let's start on Slide 1 (Agenda) so cycling 1 -> 2 -> 3 -> 4 feels natural!
  renderSlide(0);

  return {
    texture: canvasTexture,
    nextSlide,
    prevSlide,
    goToSlide: renderSlide,
    getSlideIndex: () => currentSlide,
    getSlideCount: () => totalSlides,
    toggleScreenShare,
    stopScreenShare,
    isScreenSharing: () => Boolean(mediaStream),
    dispose: () => {
      stopScreenShare();
      canvasTexture.dispose();
    },
  };
}

/**
 * Generates a crisp laptop screen texture for meeting participants.
 * @param {number} variant - Visual layout variant (0, 1, or 2).
 * @returns {THREE.CanvasTexture}
 */
function createLaptopScreenTexture(variant = 0) {
  const width = 512;
  const height = 320;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = variant === 1 ? '#f4f2ed' : '#181e26';
  ctx.fillRect(0, 0, width, height);

  // Top window bar
  ctx.fillStyle = variant === 1 ? '#e2ddd4' : '#232a35';
  ctx.fillRect(0, 0, width, 28);

  if (variant === 0) {
    // Analytics dashboard view
    ctx.fillStyle = '#c89b6e';
    ctx.fillRect(24, 52, 130, 74);
    ctx.fillStyle = '#252f3d';
    ctx.fillRect(172, 52, 316, 74);
    ctx.fillRect(24, 144, 464, 146);
    ctx.fillStyle = '#6ea8dc';
    for (let i = 0; i < 6; i++) {
      const h = 38 + ((i * 23) % 80);
      ctx.fillRect(52 + i * 68, 270 - h, 38, h);
    }
  } else if (variant === 1) {
    // Document / meeting notes view
    ctx.fillStyle = '#242933';
    ctx.fillRect(36, 54, 220, 16);
    ctx.fillStyle = '#8b847a';
    for (let i = 0; i < 7; i++) {
      ctx.fillRect(36, 94 + i * 26, 420 - (i % 3) * 70, 9);
    }
  } else {
    // Split slide & notes view
    ctx.fillStyle = '#26303d';
    ctx.fillRect(24, 48, 290, 240);
    ctx.fillStyle = '#c89b6e';
    ctx.fillRect(42, 70, 160, 14);
    ctx.fillStyle = '#7bd39a';
    ctx.fillRect(42, 110, 240, 110);
    ctx.fillStyle = '#202630';
    ctx.fillRect(332, 48, 156, 240);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// ========================================
// ROUNDED SHAPE GEOMETRY HELPER
// Creates smooth rounded rectangles for table
// slabs, seat cushions, and credenza tops.
// ========================================

/**
 * Builds a centered 2D rounded-rectangle THREE.Shape.
 * @param {number} width
 * @param {number} height
 * @param {number} radius
 * @returns {THREE.Shape}
 */
function createRoundedRectShape(width, height, radius) {
  const shape = new THREE.Shape();
  const hw = width / 2;
  const hh = height / 2;
  const r = Math.min(radius, hw, hh);

  shape.moveTo(-hw + r, -hh);
  shape.lineTo(hw - r, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + r);
  shape.lineTo(hw, hh - r);
  shape.quadraticCurveTo(hw, hh, hw - r, hh);
  shape.lineTo(-hw + r, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - r);
  shape.lineTo(-hw, -hh + r);
  shape.quadraticCurveTo(-hw, -hh, -hw + r, -hh);

  return shape;
}

// ========================================
// FURNITURE SCENE BUILDER
// Assembles all room furnishings, records
// seat slots and Stage 4 colliders.
// ========================================

/**
 * Builds all corporate furniture, props, presentation display, and decorative plants.
 *
 * @param {THREE.Scene} scene - Target Three.js scene.
 * @returns {{
 *   furnitureGroup: THREE.Group,
 *   tableGroup: THREE.Group,
 *   chairsGroup: THREE.Group,
 *   propsGroup: THREE.Group,
 *   plantsGroup: THREE.Group,
 *   seats: Array<{
 *     seatId: string,
 *     chair: THREE.Group,
 *     seatPosition: THREE.Vector3,
 *     seatYaw: number,
 *     standPosition: THREE.Vector3,
 *     lookAtTarget: THREE.Vector3,
 *     occupied: boolean,
 *     occupantId: string | null
 *   }>,
 *   colliders: Array<{ id: string, type: string, box: THREE.Box3, seatId?: string }>,
 *   dispose: () => void
 * }}
 */
export function createFurniture(scene) {
  const { rugTopY, tableTopY, tableLength, tableWidth, seatHeight } = FURNITURE_METRICS;

  const furnitureGroup = new THREE.Group();
  furnitureGroup.name = 'MeetingRoomFurniture';

  const tableGroup = new THREE.Group();
  tableGroup.name = 'ConferenceTableAssembly';

  const chairsGroup = new THREE.Group();
  chairsGroup.name = 'ConferenceChairs';

  const propsGroup = new THREE.Group();
  propsGroup.name = 'TableAccessories';

  const plantsGroup = new THREE.Group();
  plantsGroup.name = 'DecorativePlants';

  furnitureGroup.add(tableGroup, chairsGroup, propsGroup, plantsGroup);
  scene.add(furnitureGroup);

  const createdGeometries = [];
  const createdMaterials = [];
  const createdTextures = [];
  const colliders = [];
  const seats = [];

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

  const makeMesh = (
    geo,
    mat,
    { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, castShadow = true, receiveShadow = true, name = '' } = {}
  ) => {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.rotation.set(rx, ry, rz);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = receiveShadow;
    if (name) {
      mesh.name = name;
    }
    return mesh;
  };

  const registerCollider = (id, type, object, extra = {}) => {
    object.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(object);
    colliders.push({ id, type, box, ...extra });
  };

  // ========================================
  // FURNITURE MATERIALS PALETTE
  // ========================================
  const walnutTex = createWalnutTableTextures();
  trackTex(walnutTex.map);
  trackTex(walnutTex.roughnessMap);

  const rugTex = createRugTextures();
  trackTex(rugTex.map);
  trackTex(rugTex.bumpMap);

  const laptopScreenTextures = [
    trackTex(createLaptopScreenTexture(0)),
    trackTex(createLaptopScreenTexture(1)),
    trackTex(createLaptopScreenTexture(2)),
  ];

  const tableWalnutMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: walnutTex.map,
      roughnessMap: walnutTex.roughnessMap,
      roughness: 0.42,
      metalness: 0.05,
    })
  );

  const darkWoodMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x3b271a,
      roughness: 0.48,
      metalness: 0.04,
    })
  );

  const charcoalSteelMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x22262b,
      roughness: 0.34,
      metalness: 0.78,
    })
  );

  const brushedBronzeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x9c7c5b,
      roughness: 0.32,
      metalness: 0.84,
    })
  );

  const aluminumSilverMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xc8ccd2,
      roughness: 0.28,
      metalness: 0.85,
    })
  );

  const chairLeatherMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x36312d,
      roughness: 0.56,
      metalness: 0.04,
    })
  );

  const chairFabricMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x454950,
      roughness: 0.82,
      metalness: 0.02,
    })
  );

  const rugMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: rugTex.map,
      bumpMap: rugTex.bumpMap,
      bumpScale: 0.008,
      roughness: 0.94,
      metalness: 0.0,
    })
  );

  const presentationScreenMat = trackMat(
    new THREE.MeshStandardMaterial({
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.52,
      roughness: 0.24,
      metalness: 0.04,
    })
  );
  const presentation = createPresentationController(presentationScreenMat);
  presentationScreenMat.map = presentation.texture;
  presentationScreenMat.emissiveMap = presentation.texture;
  presentationScreenMat.needsUpdate = true;

  const laptopScreenMats = laptopScreenTextures.map((tex) =>
    trackMat(
      new THREE.MeshStandardMaterial({
        map: tex,
        emissiveMap: tex,
        emissive: new THREE.Color(0xffffff),
        emissiveIntensity: 0.55,
        roughness: 0.2,
        metalness: 0.05,
      })
    )
  );

  const notebookMatA = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x262d38, roughness: 0.7, metalness: 0.02 })
  );
  const notebookMatB = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x6f4e37, roughness: 0.68, metalness: 0.02 })
  );
  const paperWhiteMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf4f0e8, roughness: 0.88, metalness: 0.0 })
  );
  const ceramicWhiteMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xeee9e0, roughness: 0.24, metalness: 0.04 })
  );
  const bottleGlassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xcbe3ee,
      transparent: true,
      opacity: 0.58,
      roughness: 0.08,
      metalness: 0.05,
      ior: 1.48,
    })
  );
  const planterMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd9d2c7, roughness: 0.84, metalness: 0.02 })
  );
  const soilMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x2d231b, roughness: 0.95, metalness: 0.0 })
  );
  const barkMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x5c4636, roughness: 0.88, metalness: 0.0 })
  );
  const leafMatA = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x355834, roughness: 0.62, metalness: 0.02, side: THREE.DoubleSide })
  );
  const leafMatB = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x456b3f, roughness: 0.58, metalness: 0.02, side: THREE.DoubleSide })
  );

  // ========================================
  // PREMIUM WOVEN AREA RUG
  // Anchors the conference zone inside the
  // floor's dark walnut inlay border.
  // ========================================
  const rugMesh = makeMesh(
    trackGeo(new THREE.BoxGeometry(6.6, rugTopY, 3.5)),
    rugMat,
    {
      y: rugTopY / 2,
      castShadow: false,
      receiveShadow: true,
      name: 'ConferenceAreaRug',
    }
  );
  furnitureGroup.add(rugMesh);

  // ========================================
  // EXECUTIVE CONFERENCE TABLE
  // Rounded-corner walnut tabletop with beveled
  // edges, recessed power spine, and twin pedestals.
  // ========================================
  const slabShape = createRoundedRectShape(tableLength, tableWidth, 0.28);
  const slabBodyH = 0.039;
  const bevelThick = 0.008;
  const tableTopGeo = trackGeo(
    new THREE.ExtrudeGeometry(slabShape, {
      depth: slabBodyH,
      bevelEnabled: true,
      bevelThickness: bevelThick,
      bevelSize: 0.012,
      bevelSegments: 3,
      curveSegments: 18,
    })
  );

  // Rotate so extrusion axis aligns along +Y and top rests cleanly at tableTopY (0.75m)
  const tableTopMesh = makeMesh(tableTopGeo, tableWalnutMat, {
    y: tableTopY - (slabBodyH + bevelThick),
    rx: -Math.PI / 2,
    castShadow: true,
    receiveShadow: true,
    name: 'ConferenceTableTop',
  });
  tableGroup.add(tableTopMesh);

  // Recessed dark under-apron beam (leaves generous knee clearance beneath table edge)
  const apronMesh = makeMesh(
    trackGeo(new THREE.BoxGeometry(3.2, 0.045, 0.54)),
    charcoalSteelMat,
    {
      y: tableTopY - 0.055 - 0.0225,
      castShadow: true,
      receiveShadow: true,
      name: 'TableUnderApron',
    }
  );
  tableGroup.add(apronMesh);

  // Central brushed-bronze & charcoal power/AV grommet strip flush on tabletop
  tableGroup.add(
    makeMesh(trackGeo(new THREE.BoxGeometry(2.75, 0.004, 0.16)), charcoalSteelMat, {
      y: tableTopY + 0.002,
      castShadow: false,
      receiveShadow: true,
      name: 'TablePowerChannel',
    })
  );
  [-0.95, 0, 0.95].forEach((gx, idx) => {
    tableGroup.add(
      makeMesh(trackGeo(new THREE.BoxGeometry(0.28, 0.006, 0.11)), brushedBronzeMat, {
        x: gx,
        y: tableTopY + 0.003,
        castShadow: false,
        name: `TablePowerPlate_${idx}`,
      })
    );
  });

  // Twin architectural pedestal bases resting on top of the rug
  const pedestalHeight = tableTopY - 0.055 - rugTopY;
  [-1.15, 1.15].forEach((px, idx) => {
    const pedestalGroup = new THREE.Group();
    pedestalGroup.name = `TablePedestal_${idx}`;

    // Core dark-walnut monolithic pillar
    pedestalGroup.add(
      makeMesh(trackGeo(new THREE.BoxGeometry(0.36, pedestalHeight, 0.64)), darkWoodMat, {
        x: px,
        y: rugTopY + pedestalHeight / 2,
      }),
      // Charcoal architectural outer ribs
      makeMesh(trackGeo(new THREE.BoxGeometry(0.4, pedestalHeight - 0.04, 0.1)), charcoalSteelMat, {
        x: px,
        y: rugTopY + pedestalHeight / 2,
        z: 0.28,
      }),
      makeMesh(trackGeo(new THREE.BoxGeometry(0.4, pedestalHeight - 0.04, 0.1)), charcoalSteelMat, {
        x: px,
        y: rugTopY + pedestalHeight / 2,
        z: -0.28,
      }),
      // Brushed bronze floor plinth plate
      makeMesh(trackGeo(new THREE.BoxGeometry(0.46, 0.022, 0.72)), brushedBronzeMat, {
        x: px,
        y: rugTopY + 0.011,
      })
    );

    tableGroup.add(pedestalGroup);
  });

  registerCollider('furniture-conference-table', 'table', tableGroup);

  // ========================================
  // 8 MATCHING EXECUTIVE CONFERENCE CHAIRS
  // Built with upholstered seat, curved back,
  // armrests, four legs, and seat metadata.
  // ========================================
  const seatBaseGeo = trackGeo(new THREE.BoxGeometry(0.5, 0.068, 0.48));
  const seatFrontRollGeo = trackGeo(new THREE.CylinderGeometry(0.034, 0.034, 0.5, 14));
  const backrestGeo = trackGeo(new THREE.BoxGeometry(0.47, 0.48, 0.055));
  const backrestShellGeo = trackGeo(new THREE.BoxGeometry(0.49, 0.5, 0.022));
  const chairLegGeo = trackGeo(new THREE.CylinderGeometry(0.017, 0.012, 0.41, 12));
  const footGlideGeo = trackGeo(new THREE.CylinderGeometry(0.015, 0.016, 0.014, 12));
  const armUprightGeo = trackGeo(new THREE.BoxGeometry(0.024, 0.21, 0.036));
  const armPadGeo = trackGeo(new THREE.BoxGeometry(0.048, 0.026, 0.3));
  const underRailGeo = trackGeo(new THREE.BoxGeometry(0.44, 0.026, 0.42));

  /**
   * Constructs a single detailed executive chair centered at local (0, 0, 0),
   * facing local +Z, with feet resting on rugTopY.
   * @param {string} seatId
   * @returns {THREE.Group}
   */
  function buildChairMesh(seatId) {
    const chair = new THREE.Group();
    chair.name = `Chair_${seatId}`;

    // Four tapered legs + bronze floor glides
    const legOffsets = [
      [-0.21, -0.2],
      [0.21, -0.2],
      [-0.21, 0.2],
      [0.21, 0.2],
    ];
    legOffsets.forEach(([lx, lz]) => {
      const tiltX = lx > 0 ? -0.05 : 0.05;
      const tiltZ = lz > 0 ? 0.05 : -0.05;
      chair.add(
        makeMesh(chairLegGeo, charcoalSteelMat, {
          x: lx,
          y: rugTopY + 0.205,
          z: lz,
          rx: tiltZ,
          rz: tiltX,
        }),
        makeMesh(footGlideGeo, brushedBronzeMat, {
          x: lx * 1.05,
          y: rugTopY + 0.007,
          z: lz * 1.05,
        })
      );
    });

    // Under-seat structural frame
    chair.add(
      makeMesh(underRailGeo, charcoalSteelMat, {
        y: seatHeight - 0.068,
      })
    );

    // Seat cushion (top surface sits precisely at seatHeight = 0.46m)
    chair.add(
      makeMesh(seatBaseGeo, chairFabricMat, {
        y: seatHeight - 0.034,
      }),
      // Ergonomic waterfall front edge
      makeMesh(seatFrontRollGeo, chairFabricMat, {
        y: seatHeight - 0.034,
        z: 0.24,
        rz: Math.PI / 2,
      })
    );

    // Backrest spine + upholstered pad + walnut outer shell (inner face at z = -0.192)
    chair.add(
      makeMesh(trackGeo(new THREE.BoxGeometry(0.05, 0.34, 0.03)), charcoalSteelMat, {
        y: seatHeight + 0.08,
        z: -0.23,
        rx: -0.08,
      }),
      makeMesh(backrestGeo, chairFabricMat, {
        y: seatHeight + 0.27,
        z: -0.22,
        rx: -0.06,
      }),
      makeMesh(backrestShellGeo, darkWoodMat, {
        y: seatHeight + 0.27,
        z: -0.252,
        rx: -0.06,
      })
    );

    // Twin armrests (top at y = 0.65m, well clear of table top)
    [-0.265, 0.265].forEach((ax) => {
      chair.add(
        makeMesh(armUprightGeo, charcoalSteelMat, {
          x: ax,
          y: seatHeight + 0.075,
          z: -0.04,
        }),
        makeMesh(armPadGeo, chairLeatherMat, {
          x: ax,
          y: seatHeight + 0.185,
          z: -0.03,
        })
      );
    });

    return chair;
  }

  // Natural arrangement of 8 chairs around the table
  const chairLayout = [
    { seatId: 'seat-1', x: -1.35, z: -1.24, yaw: 0.03, occupied: true },
    { seatId: 'seat-2', x: 0.0, z: -1.24, yaw: -0.02, occupied: true },
    { seatId: 'seat-3', x: 1.35, z: -1.24, yaw: 0.01, occupied: false },
    { seatId: 'seat-4', x: -1.35, z: 1.24, yaw: Math.PI - 0.03, occupied: true },
    { seatId: 'seat-5', x: 0.0, z: 1.24, yaw: Math.PI + 0.02, occupied: true },
    { seatId: 'seat-6', x: 1.35, z: 1.24, yaw: Math.PI - 0.01, occupied: false },
    { seatId: 'seat-7', x: -2.66, z: 0.0, yaw: Math.PI / 2, occupied: false },
    { seatId: 'seat-8', x: 2.66, z: 0.0, yaw: -Math.PI / 2, occupied: true },
  ];

  chairLayout.forEach((cfg) => {
    const chair = buildChairMesh(cfg.seatId);
    chair.position.set(cfg.x, 0, cfg.z);
    chair.rotation.y = cfg.yaw;

    const seatPosition = new THREE.Vector3(cfg.x, seatHeight, cfg.z);
    const forward = new THREE.Vector3(Math.sin(cfg.yaw), 0, Math.cos(cfg.yaw));
    const lookAtTarget = seatPosition.clone().addScaledVector(forward, 1.2);
    // Future Stage 4 stand-up spot just behind/beside the chair
    const standPosition = new THREE.Vector3(cfg.x, 0, cfg.z).addScaledVector(forward, -0.78);

    // Required Stage 4 interaction metadata
    chair.userData.isSeat = true;
    chair.userData.seatId = cfg.seatId;
    chair.userData.seatPosition = seatPosition;
    chair.userData.seatYaw = cfg.yaw;
    chair.userData.standPosition = standPosition;
    chair.userData.occupied = cfg.occupied;

    chairsGroup.add(chair);
    registerCollider(`furniture-chair-${cfg.seatId}`, 'chair', chair, { seatId: cfg.seatId });

    seats.push({
      seatId: cfg.seatId,
      chair,
      seatPosition,
      seatYaw: cfg.yaw,
      standPosition,
      lookAtTarget,
      occupied: cfg.occupied,
      occupantId: null,
    });
  });

  // ========================================
  // TABLETOP PROPS & MEETING ACCESSORIES
  // Open laptops, leather notebooks, pens,
  // water bottles, mugs, and speakerphone.
  // ========================================
  const laptopBaseGeo = trackGeo(new THREE.BoxGeometry(0.32, 0.011, 0.22));
  const laptopKeyboardGeo = trackGeo(new THREE.BoxGeometry(0.27, 0.002, 0.1));
  const laptopLidGeo = trackGeo(new THREE.BoxGeometry(0.32, 0.21, 0.008));
  const laptopScreenGeo = trackGeo(new THREE.PlaneGeometry(0.295, 0.185));

  /**
   * Places a realistic open laptop at (x, tableTopY, z) facing a seat yaw.
   */
  function addLaptop(x, z, yaw, screenVariant = 0) {
    const laptop = new THREE.Group();
    laptop.position.set(x, tableTopY, z);
    laptop.rotation.y = yaw;

    // Aluminum unibody base + dark keyboard inset
    laptop.add(
      makeMesh(laptopBaseGeo, aluminumSilverMat, { y: 0.0055 }),
      makeMesh(laptopKeyboardGeo, charcoalSteelMat, { y: 0.0115, z: -0.025, castShadow: false })
    );

    // Hinged display tilted back naturally at 108 degrees
    const lidPivot = new THREE.Group();
    lidPivot.position.set(0, 0.011, -0.105);
    lidPivot.rotation.x = -0.32;

    lidPivot.add(
      makeMesh(laptopLidGeo, aluminumSilverMat, { y: 0.105 }),
      makeMesh(laptopScreenGeo, laptopScreenMats[screenVariant % laptopScreenMats.length], {
        y: 0.106,
        z: 0.0045,
        castShadow: false,
      })
    );
    laptop.add(lidPivot);
    propsGroup.add(laptop);
  }

  /**
   * Places a leather-bound notebook and metallic pen on the table.
   */
  function addNotebook(x, z, yaw, darkCover = true) {
    const nb = new THREE.Group();
    nb.position.set(x, tableTopY, z);
    nb.rotation.y = yaw;

    nb.add(
      makeMesh(trackGeo(new THREE.BoxGeometry(0.18, 0.012, 0.24)), darkCover ? notebookMatA : notebookMatB, {
        y: 0.006,
      }),
      makeMesh(trackGeo(new THREE.BoxGeometry(0.172, 0.009, 0.232)), paperWhiteMat, {
        y: 0.006,
        x: 0.003,
        castShadow: false,
      }),
      // Sleek metal pen resting diagonally on cover
      makeMesh(trackGeo(new THREE.CylinderGeometry(0.0045, 0.004, 0.145, 10)), brushedBronzeMat, {
        x: 0.03,
        y: 0.016,
        z: 0.01,
        rx: Math.PI / 2,
        rz: 0.25,
      })
    );
    propsGroup.add(nb);
  }

  /**
   * Places a modern glass/steel water bottle on the table.
   */
  function addWaterBottle(x, z, frosted = false) {
    const bottle = new THREE.Group();
    bottle.position.set(x, tableTopY, z);

    bottle.add(
      makeMesh(
        trackGeo(new THREE.CylinderGeometry(0.034, 0.034, 0.19, 18)),
        frosted ? bottleGlassMat : charcoalSteelMat,
        { y: 0.095 }
      ),
      makeMesh(trackGeo(new THREE.CylinderGeometry(0.022, 0.033, 0.035, 18)), frosted ? bottleGlassMat : charcoalSteelMat, {
        y: 0.207,
      }),
      makeMesh(trackGeo(new THREE.CylinderGeometry(0.023, 0.023, 0.024, 16)), brushedBronzeMat, {
        y: 0.236,
      })
    );
    propsGroup.add(bottle);
  }

  /**
   * Places a ceramic mug on a dark leather coaster.
   */
  function addCoffeeMug(x, z) {
    const mug = new THREE.Group();
    mug.position.set(x, tableTopY, z);

    mug.add(
      makeMesh(trackGeo(new THREE.CylinderGeometry(0.048, 0.048, 0.005, 20)), chairLeatherMat, {
        y: 0.0025,
        castShadow: false,
      }),
      makeMesh(trackGeo(new THREE.CylinderGeometry(0.038, 0.034, 0.092, 20)), ceramicWhiteMat, {
        y: 0.051,
      }),
      makeMesh(trackGeo(new THREE.TorusGeometry(0.024, 0.006, 8, 16, Math.PI)), ceramicWhiteMat, {
        x: 0.036,
        y: 0.052,
        rz: -Math.PI / 2,
      })
    );
    propsGroup.add(mug);
  }

  // Place props neatly in front of seated & open places (leaving hand-rest space clear)
  // North side (seats face +Z; laptops sit at z = -0.54 facing -Z toward user, i.e., yaw = Math.PI)
  addLaptop(-1.35, -0.52, Math.PI + 0.04, 0);
  addCoffeeMug(-1.66, -0.58);
  addWaterBottle(-1.05, -0.52, true);

  addLaptop(0.0, -0.52, Math.PI - 0.03, 1);
  addNotebook(0.32, -0.58, Math.PI + 0.14, false);
  addWaterBottle(-0.34, -0.54, false);

  addNotebook(1.35, -0.62, Math.PI - 0.08, true);

  // South side (seats face -Z; laptops sit at z = +0.52 facing +Z toward user, i.e., yaw = 0)
  addNotebook(-1.35, 0.62, 0.06, true);
  addWaterBottle(-1.64, 0.56, true);
  addCoffeeMug(-1.08, 0.58);

  addLaptop(0.0, 0.52, 0.04, 2);
  addNotebook(-0.34, 0.58, -0.18, false);
  addCoffeeMug(0.33, 0.56);

  addNotebook(1.35, 0.62, -0.1, true);
  addWaterBottle(1.62, 0.58, false);

  // East head (seat-8 faces -X; laptop at x = +1.92 facing +X, i.e., yaw = Math.PI / 2)
  addLaptop(1.92, 0.0, Math.PI / 2, 0);
  addWaterBottle(1.96, -0.34, true);

  // Center table conference speakerphone puck & minimalist centerpiece tray
  propsGroup.add(
    makeMesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.155, 0.032, 28)), charcoalSteelMat, {
      x: -0.55,
      y: tableTopY + 0.016,
      z: 0,
      name: 'ConferenceSpeakerphone',
    }),
    makeMesh(trackGeo(new THREE.CylinderGeometry(0.055, 0.055, 0.034, 20)), brushedBronzeMat, {
      x: -0.55,
      y: tableTopY + 0.017,
      z: 0,
      castShadow: false,
    }),
    makeMesh(trackGeo(new THREE.BoxGeometry(0.42, 0.016, 0.24)), darkWoodMat, {
      x: 0.68,
      y: tableTopY + 0.008,
      z: 0,
    })
  );
  addWaterBottle(0.6, 0.02, true);
  addWaterBottle(0.76, -0.02, true);

  // ========================================
  // PRESENTATION DISPLAY SLIDE & CREDENZA
  // Illuminates the North wall display with
  // a live corporate slide deck and credenza.
  // ========================================
  const slideDisplay = makeMesh(
    trackGeo(new THREE.PlaneGeometry(3.26, 1.71)),
    presentationScreenMat,
    {
      x: 0,
      y: 1.68,
      z: -4.41,
      castShadow: false,
      receiveShadow: false,
      name: 'PresentationSlideDisplay',
    }
  );
  furnitureGroup.add(slideDisplay);

  const credenzaGroup = new THREE.Group();
  credenzaGroup.name = 'NorthMediaCredenza';
  const credenzaZ = -4.22;
  const credenzaH = 0.56;
  const credenzaW = 3.1;
  const credenzaD = 0.44;

  credenzaGroup.add(
    // Credenza walnut cabinet body
    makeMesh(trackGeo(new THREE.BoxGeometry(credenzaW, credenzaH - 0.12, credenzaD)), darkWoodMat, {
      y: 0.12 + (credenzaH - 0.12) / 2,
      z: credenzaZ,
    }),
    // Charcoal top stone/metal inlay cap
    makeMesh(trackGeo(new THREE.BoxGeometry(credenzaW + 0.02, 0.024, credenzaD + 0.02)), charcoalSteelMat, {
      y: credenzaH + 0.012,
      z: credenzaZ,
    }),
    // Recessed plinth legs
    makeMesh(trackGeo(new THREE.BoxGeometry(credenzaW - 0.16, 0.12, credenzaD - 0.08)), charcoalSteelMat, {
      y: 0.06,
      z: credenzaZ,
    })
  );

  // 4 cabinet door seams & brushed bronze pulls
  [-1.12, -0.37, 0.37, 1.12].forEach((dx) => {
    credenzaGroup.add(
      makeMesh(trackGeo(new THREE.BoxGeometry(0.12, 0.014, 0.02)), brushedBronzeMat, {
        x: dx,
        y: 0.48,
        z: credenzaZ + credenzaD / 2 + 0.01,
        castShadow: false,
      })
    );
  });

  // Minimalist tabletop decorative vessel on credenza
  credenzaGroup.add(
    makeMesh(trackGeo(new THREE.CylinderGeometry(0.065, 0.085, 0.18, 20)), ceramicWhiteMat, {
      x: 1.05,
      y: credenzaH + 0.114,
      z: credenzaZ,
    })
  );

  furnitureGroup.add(credenzaGroup);
  registerCollider('furniture-north-credenza', 'furniture', credenzaGroup);

  // ========================================
  // ARCHITECTURAL INDOOR PLANTS
  // Tall potted indoor plants placed cleanly
  // in room corners away from spawn & paths.
  // ========================================
  const potGeo = trackGeo(new THREE.CylinderGeometry(0.24, 0.18, 0.46, 24));
  const soilGeo = trackGeo(new THREE.CylinderGeometry(0.22, 0.22, 0.04, 20));
  const leafGeo = trackGeo(new THREE.SphereGeometry(0.11, 10, 8));
  leafGeo.scale(1.45, 0.18, 0.78);

  /**
   * Builds a sculpted architectural potted plant at (px, 0, pz).
   */
  function addDecorativePlant(px, pz, scale = 1.0, seedOffset = 1) {
    const plant = new THREE.Group();
    plant.name = `DecorativePlant_${seedOffset}`;
    plant.position.set(px, 0, pz);
    plant.scale.setScalar(scale);

    // Matte architectural planter & dark soil
    plant.add(
      makeMesh(potGeo, planterMat, { y: 0.23 }),
      makeMesh(soilGeo, soilMat, { y: 0.445, castShadow: false })
    );

    // Three organic branching stems with layered leaf crowns
    const stemSpecs = [
      { x: -0.03, z: 0.02, h: 1.05, tiltX: -0.1, tiltZ: 0.08 },
      { x: 0.04, z: -0.02, h: 1.28, tiltX: 0.08, tiltZ: -0.07 },
      { x: 0.0, z: 0.03, h: 0.88, tiltX: 0.12, tiltZ: 0.1 },
    ];

    stemSpecs.forEach((stem, sIdx) => {
      const stemGroup = new THREE.Group();
      stemGroup.position.set(stem.x, 0.44, stem.z);
      stemGroup.rotation.set(stem.tiltX, sIdx * 1.9 + seedOffset, stem.tiltZ);

      stemGroup.add(
        makeMesh(trackGeo(new THREE.CylinderGeometry(0.012, 0.022, stem.h, 8)), barkMat, {
          y: stem.h / 2,
        })
      );

      // Cluster of broad architectural leaves along upper half of stem
      const leafCount = 9;
      for (let i = 0; i < leafCount; i++) {
        const t = i / (leafCount - 1);
        const ly = stem.h * (0.44 + t * 0.58);
        const angle = i * 2.39996 + seedOffset;
        const radius = 0.06 + (1 - t * 0.45) * 0.13;

        const leaf = makeMesh(leafGeo, i % 2 === 0 ? leafMatA : leafMatB, {
          x: Math.cos(angle) * radius,
          y: ly,
          z: Math.sin(angle) * radius,
          rx: -0.35 + (i % 3) * 0.12,
          ry: -angle,
          rz: 0.18,
        });
        stemGroup.add(leaf);
      }

      plant.add(stemGroup);
    });

    plantsGroup.add(plant);
    registerCollider(`furniture-plant-${seedOffset}`, 'plant', plant);
  }

  // Three corner plants (clear of West entrance door and player spawn)
  addDecorativePlant(4.95, -3.75, 1.08, 1);
  addDecorativePlant(4.95, 3.65, 0.96, 2);
  addDecorativePlant(-5.15, -3.8, 1.0, 3);

  // ========================================
  // RESOURCE CLEANUP INTERFACE
  // ========================================
  const dispose = () => {
    presentation.dispose();
    createdGeometries.forEach((geo) => geo.dispose());
    createdMaterials.forEach((mat) => mat.dispose());
    createdTextures.forEach((tex) => tex.dispose());
    scene.remove(furnitureGroup);
  };

  return {
    furnitureGroup,
    tableGroup,
    chairsGroup,
    propsGroup,
    plantsGroup,
    presentation,
    seats,
    colliders,
    dispose,
  };
}
