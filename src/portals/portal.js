import * as THREE from 'three';
import { CONFIG } from '../config.js';

const PORTAL_VERT = /* glsl */ `
  varying vec4 vClipPos;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vClipPos = projectionMatrix * mvPos;
    gl_Position = vClipPos;
  }
`;

const PORTAL_FRAG = /* glsl */ `
  uniform sampler2D uPortalMap;
  uniform vec3 uColor;
  uniform float uHasPartner;
  uniform float uTime;
  uniform float uOpenProgress;

  varying vec4 vClipPos;
  varying vec2 vUv;

  void main() {
    // Elliptical clip inside unit circle UV
    vec2 centered = (vUv - 0.5) * 2.0;
    float r = length(centered);
    if (r > 1.0) discard;

    // Screen-space UV projected from exact eye clip coordinates -> pixel-accurate stereo
    vec2 screenUv = (vClipPos.xy / max(vClipPos.w, 0.0001)) * 0.5 + 0.5;
    vec4 sceneCol = texture2D(uPortalMap, clamp(screenUv, 0.001, 0.999));

    // When only one portal is placed, render a subtle swirling deep interior
    float swirl = 0.5 + 0.5 * sin(r * 10.0 - uTime * 4.0 + atan(centered.y, centered.x) * 3.0);
    vec3 closedInterior = mix(uColor * 0.14, uColor * 0.42, swirl * (1.0 - r * 0.4));

    vec3 baseCol = mix(closedInterior, sceneCol.rgb, uHasPartner);

    // Subtle opening ripple + luminous edge shimmer
    float edgeMask = smoothstep(0.80, 1.0, r);
    float shimmer = 0.75 + 0.25 * sin(uTime * 7.0 + atan(centered.y, centered.x) * 5.0);
    float ripple = (1.0 - uOpenProgress) * smoothstep(0.0, 0.25, abs(r - uOpenProgress));
    vec3 finalCol = mix(baseCol, uColor * (1.35 * shimmer), edgeMask * 0.85);
    finalCol += uColor * (1.0 - uOpenProgress) * 0.45 * (1.0 - ripple);

    gl_FragColor = vec4(finalCol, 1.0);
  }
`;

const RIM_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const RIM_FRAG = /* glsl */ `
  uniform vec3 uColor;
  uniform float uTime;
  uniform float uOpacity;
  varying vec2 vUv;

  void main() {
    vec2 c = (vUv - 0.5) * 2.0;
    float angle = atan(c.y, c.x);
    float pulse = 0.72 + 0.28 * sin(angle * 4.0 - uTime * 6.0);
    vec3 col = uColor * (1.1 + 0.45 * pulse);
    gl_FragColor = vec4(col, uOpacity * pulse);
  }
`;

export class Portal {
  constructor(id, colorHex) {
    this.id = id; // 'blue' | 'orange'
    this.colorHex = colorHex;
    this.color = new THREE.Color(colorHex);

    this.isOpen = false;
    this.isClosing = false;
    this.animProgress = 0; // 0..1 open scale
    this.width = CONFIG.portals.width;
    this.height = CONFIG.portals.height;

    this.position = new THREE.Vector3();
    this.normal = new THREE.Vector3(0, 0, 1);
    this.right = new THREE.Vector3(1, 0, 0);
    this.up = new THREE.Vector3(0, 1, 0);
    this.quaternion = new THREE.Quaternion();
    this.matrixWorld = new THREE.Matrix4();
    this.matrixWorldInverse = new THREE.Matrix4();
    this.hostMesh = null;

    this.group = new THREE.Group();
    this.group.visible = false;
    this.group.name = `portal_${id}`;

    // Per-eye render targets for stereoscopic WebXR + desktop recursion
    const initW = 512;
    const initH = 512;
    const rtOpts = {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
      depthBuffer: true,
      stencilBuffer: false,
      generateMipmaps: false
    };
    this.rtLeft = new THREE.WebGLRenderTarget(initW, initH, rtOpts);
    this.rtRight = new THREE.WebGLRenderTarget(initW, initH, rtOpts);
    this.rtScratch = new THREE.WebGLRenderTarget(Math.floor(initW * 0.5), Math.floor(initH * 0.5), rtOpts);

    // Portal screen surface
    const discGeo = new THREE.CircleGeometry(0.5, 40);
    this.surfaceMat = new THREE.ShaderMaterial({
      vertexShader: PORTAL_VERT,
      fragmentShader: PORTAL_FRAG,
      uniforms: {
        uPortalMap: { value: this.rtLeft.texture },
        uColor: { value: this.color.clone() },
        uHasPartner: { value: 0.0 },
        uTime: { value: 0.0 },
        uOpenProgress: { value: 0.0 }
      },
      depthWrite: true,
      depthTest: true
    });
    this.surfaceMesh = new THREE.Mesh(discGeo, this.surfaceMat);
    this.surfaceMesh.scale.set(this.width, this.height, 1);
    this.surfaceMesh.renderOrder = 2;

    // Bind exact per-eye render target right before each WebXR sub-camera draws this portal!
    this.surfaceMesh.onBeforeRender = (renderer, _scene, camera) => {
      if (renderer.xr.isPresenting) {
        const xrCam = renderer.xr.getCamera();
        const isRight = xrCam.cameras && xrCam.cameras.length > 1 && camera === xrCam.cameras[1];
        this.surfaceMat.uniforms.uPortalMap.value = isRight ? this.rtRight.texture : this.rtLeft.texture;
      } else {
        this.surfaceMat.uniforms.uPortalMap.value = this.rtLeft.texture;
      }
    };

    // Animated elliptical luminous rim
    const rimGeo = new THREE.RingGeometry(0.46, 0.56, 44);
    this.rimMat = new THREE.ShaderMaterial({
      vertexShader: RIM_VERT,
      fragmentShader: RIM_FRAG,
      uniforms: {
        uColor: { value: this.color.clone() },
        uTime: { value: 0.0 },
        uOpacity: { value: 0.95 }
      },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    this.rimMesh = new THREE.Mesh(rimGeo, this.rimMat);
    this.rimMesh.scale.set(this.width, this.height, 1);
    this.rimMesh.position.z = 0.006;
    this.rimMesh.renderOrder = 3;

    // Subtle dark backing plane used during inner recursion depth
    const backGeo = new THREE.CircleGeometry(0.49, 28);
    this.recursionBackMat = new THREE.MeshBasicMaterial({
      color: this.color.clone().multiplyScalar(0.28),
      side: THREE.FrontSide
    });
    this.recursionBackMesh = new THREE.Mesh(backGeo, this.recursionBackMat);
    this.recursionBackMesh.scale.set(this.width, this.height, 1);
    this.recursionBackMesh.visible = false;

    this.group.add(this.surfaceMesh);
    this.group.add(this.rimMesh);
    this.group.add(this.recursionBackMesh);
  }

  ensureRenderTargetSize(w, h) {
    const safeW = Math.max(128, Math.min(2048, Math.round(w)));
    const safeH = Math.max(128, Math.min(2048, Math.round(h)));
    if (this.rtLeft.width !== safeW || this.rtLeft.height !== safeH) {
      this.rtLeft.setSize(safeW, safeH);
      this.rtRight.setSize(safeW, safeH);
      this.rtScratch.setSize(Math.max(128, Math.round(safeW * 0.5)), Math.max(128, Math.round(safeH * 0.5)));
    }
  }

  applyDimensions() {
    this.width = CONFIG.portals.width;
    this.height = CONFIG.portals.height;
    this.surfaceMesh.scale.set(this.width, this.height, 1);
    this.rimMesh.scale.set(this.width, this.height, 1);
    this.recursionBackMesh.scale.set(this.width, this.height, 1);
  }

  openAt(position, normal, right, up, hostMesh = null) {
    this.applyDimensions();
    this.position.copy(position);
    this.normal.copy(normal).normalize();
    this.right.copy(right).normalize();
    this.up.copy(up).normalize();
    this.hostMesh = hostMesh;

    const basis = new THREE.Matrix4().makeBasis(this.right, this.up, this.normal);
    this.quaternion.setFromRotationMatrix(basis);

    this.group.position.copy(this.position).addScaledVector(this.normal, CONFIG.portals.surfaceOffset);
    this.group.quaternion.copy(this.quaternion);
    this.group.scale.setScalar(0.01);
    this.group.visible = true;
    this.group.updateMatrixWorld(true);

    this.matrixWorld.compose(this.position, this.quaternion, new THREE.Vector3(1, 1, 1));
    this.matrixWorldInverse.copy(this.matrixWorld).invert();

    this.isOpen = true;
    this.isClosing = false;
    this.animProgress = 0.01;
  }

  close(immediate = false) {
    if (!this.isOpen && !this.isClosing) return;
    if (immediate) {
      this.isOpen = false;
      this.isClosing = false;
      this.animProgress = 0;
      this.group.visible = false;
      this.hostMesh = null;
      return;
    }
    this.isOpen = false;
    this.isClosing = true;
  }

  update(dt, elapsedTime, hasPartner) {
    this.surfaceMat.uniforms.uTime.value = elapsedTime;
    this.rimMat.uniforms.uTime.value = elapsedTime;
    this.surfaceMat.uniforms.uHasPartner.value = hasPartner ? 1.0 : 0.0;

    if (this.isOpen && this.animProgress < 1) {
      this.animProgress = Math.min(1, this.animProgress + dt / Math.max(0.05, CONFIG.vfx.portalOpenDuration));
      const eased = 1 - Math.pow(1 - this.animProgress, 3);
      this.group.scale.setScalar(Math.max(0.01, eased));
      this.surfaceMat.uniforms.uOpenProgress.value = eased;
    } else if (this.isClosing) {
      this.animProgress = Math.max(0, this.animProgress - dt / Math.max(0.05, CONFIG.vfx.portalCloseDuration));
      const eased = this.animProgress * this.animProgress;
      this.group.scale.setScalar(Math.max(0.001, eased));
      this.surfaceMat.uniforms.uOpenProgress.value = eased;
      if (this.animProgress <= 0) {
        this.isClosing = false;
        this.group.visible = false;
        this.hostMesh = null;
      }
    }
  }

  dispose() {
    this.rtLeft.dispose();
    this.rtRight.dispose();
    this.rtScratch.dispose();
    this.surfaceMesh.geometry.dispose();
    this.surfaceMat.dispose();
    this.rimMesh.geometry.dispose();
    this.rimMat.dispose();
    this.recursionBackMesh.geometry.dispose();
    this.recursionBackMat.dispose();
  }
}
