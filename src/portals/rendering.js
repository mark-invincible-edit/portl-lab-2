import * as THREE from 'three';
import { CONFIG } from '../config.js';

/**
 * Stereoscopic Live Portal Renderer (WebXR Per-Eye + Desktop).
 *
 * Strategy:
 * 1. For each open portal pair (src -> dst), compute the virtual camera transform:
 *      M_teleport = M_dst * R_180_Y * M_src^-1
 *      M_vcam     = M_teleport * M_eye
 *    where R_180_Y rotates 180 degrees around local +Y so looking into src (+Z outward)
 *    maps to looking out of dst (+Z outward).
 * 2. Replace the virtual camera's near clip plane with the destination portal plane
 *    using Eric Lengyel's oblique view frustum projection matrix modification so any
 *    wall or room geometry physically behind the destination portal is cleanly clipped.
 * 3. In WebXR, read renderer.xr.getCamera().cameras[0] (left eye) and cameras[1] (right eye)
 *    and render separate per-eye render targets (rtLeft, rtRight) with renderer.xr.enabled
 *    temporarily paused so WebGL draws single-view into the offscreen target cleanly.
 * 4. Portal surfaces sample their matching eye RT using clip-space projected UVs, producing
 *    true stereoscopic parallax inside Meta Quest 2/3 headsets and on Desktop.
 * 5. Recursion depth defaults to 1 on Quest (72 FPS budget) and 2 on Desktop.
 */
export class PortalRenderer {
  constructor(renderer, scene, bluePortal, orangePortal) {
    this.renderer = renderer;
    this.scene = scene;
    this.blue = bluePortal;
    this.orange = orangePortal;

    this.virtualCamera = new THREE.PerspectiveCamera();
    this.virtualCamera.matrixAutoUpdate = false;

    // Pre-allocated scratch math objects (zero per-frame allocations)
    this._rotY180 = new THREE.Matrix4().makeRotationY(Math.PI);
    this._teleportMat = new THREE.Matrix4();
    this._vcamMat = new THREE.Matrix4();
    this._invProj = new THREE.Matrix4();
    this._projView = new THREE.Matrix4();
    this._frustum = new THREE.Frustum();
    this._portalSphere = new THREE.Sphere();

    this._camPos = new THREE.Vector3();
    this._toCam = new THREE.Vector3();
    this._clipNormal = new THREE.Vector3();
    this._clipPoint = new THREE.Vector3();
    this._clipPlane = new THREE.Vector4();
    this._qClip = new THREE.Vector4();
    this._qView = new THREE.Vector4();
    this._cVec = new THREE.Vector4();
    this._row3 = new THREE.Vector4(0, 0, -1, 0);
    this._viewport = new THREE.Vector4();
  }

  /**
   * Computes M_teleport = M_dst * R_180_Y * M_src^-1.
   */
  computeTeleportMatrix(src, dst, outMat) {
    return outMat.copy(dst.matrixWorld).multiply(this._rotY180).multiply(src.matrixWorldInverse);
  }

  /**
   * Checks whether `portal` is facing `camPos` and lies within `camera`'s view frustum.
   */
  isPortalVisibleToCamera(portal, camera) {
    if (!portal.isOpen || !portal.group.visible) return false;
    this._camPos.setFromMatrixPosition(camera.matrixWorld);
    this._toCam.subVectors(this._camPos, portal.position);
    // Backface cull: viewer must be on the front (+normal) side of the portal plane
    if (this._toCam.dot(portal.normal) <= -0.08) return false;

    this._projView.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    this._frustum.setFromProjectionMatrix(this._projView);
    this._portalSphere.center.copy(portal.position);
    this._portalSphere.radius = Math.max(portal.width, portal.height) * 0.65;
    return this._frustum.intersectsSphere(this._portalSphere);
  }

  /**
   * Modifies `projMatrix` in-place so its near clipping plane matches the destination
   * portal's outward-facing plane (Lengyel 2007 oblique frustum projection).
   */
  applyObliqueNearPlane(vcam, dstPortal) {
    // Destination plane in world space: outward normal = dst.normal, point slightly nudged forward
    this._clipPoint.copy(dstPortal.position).addScaledVector(dstPortal.normal, 0.008);
    this._clipNormal.copy(dstPortal.normal);

    // Transform plane into virtual camera view space
    this._clipPoint.applyMatrix4(vcam.matrixWorldInverse);
    this._clipNormal.transformDirection(vcam.matrixWorldInverse).normalize();

    // Orient plane normal TOWARD camera (c_toward . v <= 0 is visible half-space)
    // Because vcam looks out along +dst.normal, clipNormal.z < 0, so negating points toward camera.
    this._clipNormal.negate();
    const d = -this._clipNormal.dot(this._clipPoint);

    // Avoid degenerate oblique plane when camera is grazing or past the destination plane
    if (d > -0.02) return;

    this._clipPlane.set(this._clipNormal.x, this._clipNormal.y, this._clipNormal.z, d);

    const p = vcam.projectionMatrix.elements;
    this._invProj.copy(vcam.projectionMatrix).invert();

    // Opposite corner of clip-space frustum on the far plane
    this._qClip.set(
      Math.sign(this._clipPlane.x),
      Math.sign(this._clipPlane.y),
      1.0,
      1.0
    );
    this._qView.copy(this._qClip).applyMatrix4(this._invProj);

    const dotCQ = this._clipPlane.dot(this._qView);
    if (Math.abs(dotCQ) < 1e-5) return;

    // Row 3 of perspective projection matrix is (0, 0, -1, 0), so row3 . qView = -qView.z
    const scale = (2.0 * (-this._qView.z)) / dotCQ;
    this._cVec.copy(this._clipPlane).multiplyScalar(scale);

    // Replace Row 2 (indices 2, 6, 10, 14 in Three.js column-major Matrix4)
    p[2] = this._cVec.x - this._row3.x;
    p[6] = this._cVec.y - this._row3.y;
    p[10] = this._cVec.z - this._row3.z;
    p[14] = this._cVec.w - this._row3.w;
  }

  /**
   * Renders a single portal view for a given eye camera into `targetRT`.
   */
  renderPortalForCamera(src, dst, eyeCamera, targetRT, recursionDepth) {
    // Compute virtual camera world matrix through src -> dst
    this.computeTeleportMatrix(src, dst, this._teleportMat);
    this._vcamMat.multiplyMatrices(this._teleportMat, eyeCamera.matrixWorld);

    this.virtualCamera.matrixWorld.copy(this._vcamMat);
    this.virtualCamera.matrixWorldInverse.copy(this._vcamMat).invert();
    this.virtualCamera.projectionMatrix.copy(eyeCamera.projectionMatrix);
    this.applyObliqueNearPlane(this.virtualCamera, dst);

    // Optional depth-2 recursion (default on desktop): render nested view into src.rtScratch first
    if (recursionDepth >= 2) {
      const innerCam = this.virtualCamera.clone();
      this._vcamMat.multiplyMatrices(this._teleportMat, innerCam.matrixWorld);
      this.virtualCamera.matrixWorld.copy(this._vcamMat);
      this.virtualCamera.matrixWorldInverse.copy(this._vcamMat).invert();
      this.virtualCamera.projectionMatrix.copy(eyeCamera.projectionMatrix);
      this.applyObliqueNearPlane(this.virtualCamera, dst);

      src.surfaceMesh.visible = false;
      src.recursionBackMesh.visible = true;
      dst.surfaceMesh.visible = false;
      dst.recursionBackMesh.visible = true;

      this.renderer.setRenderTarget(src.rtScratch);
      this.renderer.clear();
      this.renderer.render(this.scene, this.virtualCamera);

      // Restore primary virtual camera and bind scratch RT to src surface for depth-2 pass
      this.virtualCamera.matrixWorld.copy(innerCam.matrixWorld);
      this.virtualCamera.matrixWorldInverse.copy(innerCam.matrixWorldInverse);
      this.virtualCamera.projectionMatrix.copy(innerCam.projectionMatrix);

      src.recursionBackMesh.visible = false;
      src.surfaceMesh.visible = true;
      src.surfaceMat.uniforms.uPortalMap.value = src.rtScratch.texture;
      dst.surfaceMesh.visible = false;
      dst.recursionBackMesh.visible = true;

      this.renderer.setRenderTarget(targetRT);
      this.renderer.clear();
      this.renderer.render(this.scene, this.virtualCamera);

      dst.recursionBackMesh.visible = false;
      dst.surfaceMesh.visible = true;
      return;
    }

    // Depth-1 pass (Quest default): hide destination portal surface and show tinted recursion cap
    const prevSrcVis = src.surfaceMesh.visible;
    const prevDstVis = dst.surfaceMesh.visible;
    src.surfaceMesh.visible = false;
    src.recursionBackMesh.visible = true;
    dst.surfaceMesh.visible = false;
    dst.recursionBackMesh.visible = false;

    this.renderer.setRenderTarget(targetRT);
    this.renderer.clear();
    this.renderer.render(this.scene, this.virtualCamera);

    src.recursionBackMesh.visible = false;
    src.surfaceMesh.visible = prevSrcVis;
    dst.surfaceMesh.visible = prevDstVis;
  }

  /**
   * Main per-frame entry point invoked right before `renderer.render(scene, camera)`.
   */
  render(mainCamera) {
    if (!this.blue.isOpen || !this.orange.isOpen) return;

    const isVR = this.renderer.xr.isPresenting;
    const prevXrEnabled = this.renderer.xr.enabled;
    const prevRenderTarget = this.renderer.getRenderTarget();

    // Pause XR state while rendering offscreen single-camera portal views
    this.renderer.xr.enabled = false;

    if (isVR) {
      const xrCam = this.renderer.xr.getCamera();
      const subCams = xrCam.cameras && xrCam.cameras.length >= 2 ? xrCam.cameras : [mainCamera];
      const scale = CONFIG.portals.renderTargetScaleVR;
      const depth = CONFIG.portals.recursionDepthVR;

      for (let i = 0; i < subCams.length; i++) {
        const eyeCam = subCams[i];
        const eyeW = eyeCam.viewport ? eyeCam.viewport.z : 1024;
        const eyeH = eyeCam.viewport ? eyeCam.viewport.w : 1024;
        this.blue.ensureRenderTargetSize(eyeW * scale, eyeH * scale);
        this.orange.ensureRenderTargetSize(eyeW * scale, eyeH * scale);

        const blueTarget = i === 1 ? this.blue.rtRight : this.blue.rtLeft;
        const orangeTarget = i === 1 ? this.orange.rtRight : this.orange.rtLeft;

        if (this.isPortalVisibleToCamera(this.blue, eyeCam)) {
          this.renderPortalForCamera(this.blue, this.orange, eyeCam, blueTarget, depth);
        }
        if (this.isPortalVisibleToCamera(this.orange, eyeCam)) {
          this.renderPortalForCamera(this.orange, this.blue, eyeCam, orangeTarget, depth);
        }
      }
    } else {
      this.renderer.getCurrentViewport(this._viewport);
      const scale = CONFIG.portals.renderTargetScaleDesktop;
      const depth = CONFIG.portals.recursionDepthDesktop;
      const w = Math.max(256, this._viewport.z * scale);
      const h = Math.max(256, this._viewport.w * scale);
      this.blue.ensureRenderTargetSize(w, h);
      this.orange.ensureRenderTargetSize(w, h);

      mainCamera.updateMatrixWorld();
      if (this.isPortalVisibleToCamera(this.blue, mainCamera)) {
        this.renderPortalForCamera(this.blue, this.orange, mainCamera, this.blue.rtLeft, depth);
      }
      if (this.isPortalVisibleToCamera(this.orange, mainCamera)) {
        this.renderPortalForCamera(this.orange, this.blue, mainCamera, this.orange.rtLeft, depth);
      }
    }

    this.renderer.setRenderTarget(prevRenderTarget);
    this.renderer.xr.enabled = prevXrEnabled;
  }
}
