// ========================================
// RESPONSIVE VIEWPORT RESIZE SYSTEM
// Keeps the Three.js camera projection and
// WebGL renderer synchronized with the window.
// ========================================

/**
 * Attaches a resize listener to keep the camera and renderer responsive.
 *
 * @param {THREE.PerspectiveCamera} camera - Active perspective camera.
 * @param {THREE.WebGLRenderer} renderer - Active WebGL renderer.
 * @param {(dimensions: { width: number, height: number }) => void} [onResize] - Optional callback after resize.
 * @returns {{ handleResize: () => void, dispose: () => void }} Resize controller API.
 */
export function setupResize(camera, renderer, onResize) {
  // ========================================
  // RESIZE HANDLER
  // Recomputes aspect ratio, projection matrix,
  // and pixel-ratio-aware canvas dimensions.
  // ========================================
  const handleResize = () => {
    const width = window.innerWidth;
    const height = window.innerHeight;

    if (width === 0 || height === 0) {
      return;
    }

    camera.aspect = width / height;
    camera.updateProjectionMatrix();

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);

    if (typeof onResize === 'function') {
      onResize({ width, height });
    }
  };

  // Run once on initialization to guarantee accurate initial sizing
  handleResize();
  window.addEventListener('resize', handleResize);

  // ========================================
  // CLEANUP INTERFACE
  // Removes listeners when tearing down the app.
  // ========================================
  const dispose = () => {
    window.removeEventListener('resize', handleResize);
  };

  return {
    handleResize,
    dispose,
  };
}
