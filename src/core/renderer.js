import * as THREE from 'three';
import { CONFIG } from '../config.js';

export function createRenderer(canvas) {
  // Prefer low-overhead AA setting compatible with Quest 2/3 WebXR
  const isMobileXR = /OculusBrowser|Quest|Android/i.test(navigator.userAgent || '');
  const antialias = isMobileXR ? CONFIG.renderer.antialiasVR : CONFIG.renderer.antialiasDesktop;

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias,
    powerPreference: 'high-performance',
    stencil: false,
    depth: true
  });

  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = CONFIG.renderer.toneMappingExposure;
  renderer.shadowMap.enabled = CONFIG.renderer.shadowsEnabled;
  renderer.xr.enabled = true;
  renderer.xr.setReferenceSpaceType('local-floor');

  if (typeof renderer.xr.setFramebufferScaleFactor === 'function') {
    renderer.xr.setFramebufferScaleFactor(CONFIG.renderer.xrFramebufferScale);
  }
  if (typeof renderer.xr.setFoveation === 'function') {
    try {
      renderer.xr.setFoveation(CONFIG.renderer.xrFoveation);
    } catch (_) {
      // Some desktop/emulator WebXR backends ignore foveation before session start
    }
  }

  const updateSize = () => {
    if (renderer.xr.isPresenting) return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, CONFIG.renderer.maxPixelRatioDesktop));
    renderer.setSize(w, h, false);
  };

  updateSize();
  window.addEventListener('resize', updateSize);

  return { renderer, updateSize };
}
