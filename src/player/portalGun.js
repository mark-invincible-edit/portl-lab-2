import * as THREE from 'three';
import { CONFIG } from '../config.js';

/**
 * Portal Gun Controller & Auto-Normalizing GLB Loader.
 *
 * Loads assets/portalgun.glb, preserves embedded materials by default,
 * auto-measures its bounding box to normalize to CONFIG.portalGun.targetLength,
 * detects an optional child node named `muzzle` (falling back to muzzleOffset),
 * and provides recoil, muzzle flash, and active portal indicator strips.
 */
export class PortalGun {
  constructor(assets) {
    this.assets = assets;
    this.root = new THREE.Group();
    this.root.name = 'portal_gun_root';

    this.modelPivot = new THREE.Group();
    this.root.add(this.modelPivot);

    this.modelContainer = new THREE.Group();
    this.modelPivot.add(this.modelContainer);

    this.muzzleAnchor = new THREE.Object3D();
    this.muzzleAnchor.name = 'portal_gun_muzzle_anchor';
    this.modelPivot.add(this.muzzleAnchor);

    this.detectedMuzzleNode = null;
    this.normalizedBaseScale = 1.0;
    this.recoilAmount = 0;

    this.blueIndicatorMat = null;
    this.orangeIndicatorMat = null;
    this.muzzleFlashMesh = null;
    this.muzzleFlashTimer = 0;

    this._tmpPos = new THREE.Vector3();
    this._tmpQuat = new THREE.Quaternion();
    this._tmpDir = new THREE.Vector3();

    this.buildModel();
    this.applyConfigTransforms(false);
  }

  buildModel() {
    const gltf = this.assets.getModel('portalgun');
    if (gltf && gltf.scene) {
      const model = gltf.scene.clone(true);
      // Preserve embedded materials unless explicitly overridden
      if (CONFIG.portalGun.overrideMaterials) {
        const overrideMat = this.assets.getSurfaceMaterial('machinery_metal_albedo');
        model.traverse((child) => {
          if (child.isMesh) child.material = overrideMat;
        });
      }

      // Measure raw bounding box to auto-normalize to targetLength
      model.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(model);
      const size = new THREE.Vector3();
      const center = new THREE.Vector3();
      box.getSize(size);
      box.getCenter(center);

      const maxDim = Math.max(size.x, size.y, size.z, 0.001);
      this.normalizedBaseScale = CONFIG.portalGun.targetLength / maxDim;
      model.position.sub(center);

      // Search for optional child node named "muzzle" (case-insensitive)
      model.traverse((child) => {
        if (!this.detectedMuzzleNode && child.name && child.name.toLowerCase().includes('muzzle')) {
          this.detectedMuzzleNode = child;
        }
      });

      this.modelContainer.add(model);
      console.info(
        `[PortalGun] Loaded assets/portalgun.glb (raw maxDim=${maxDim.toFixed(3)}m, autoScale=${this.normalizedBaseScale.toFixed(3)}, muzzleNode=${this.detectedMuzzleNode ? this.detectedMuzzleNode.name : 'fallback offset'}).`
      );
    } else {
      // Textured procedural fallback if portalgun.glb is not yet present
      this.buildProceduralFallback();
    }

    // Functional blue/orange status indicator strips + muzzle flash quad
    const indGeo = new THREE.BoxGeometry(0.016, 0.014, 0.075);
    this.blueIndicatorMat = new THREE.MeshBasicMaterial({ color: 0x1e2c36 });
    this.orangeIndicatorMat = new THREE.MeshBasicMaterial({ color: 0x36241a });

    const leftInd = new THREE.Mesh(indGeo, this.blueIndicatorMat);
    leftInd.position.set(-0.042, 0.048, -0.02);
    const rightInd = new THREE.Mesh(indGeo, this.orangeIndicatorMat);
    rightInd.position.set(0.042, 0.048, -0.02);
    this.modelPivot.add(leftInd, rightInd);

    const flashGeo = new THREE.PlaneGeometry(0.24, 0.24);
    const flashMat = new THREE.MeshBasicMaterial({
      map: this.assets.getTexture('vfx_spark_sprite'),
      color: CONFIG.portals.blueColor,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide
    });
    this.muzzleFlashMesh = new THREE.Mesh(flashGeo, flashMat);
    this.muzzleFlashMesh.visible = false;
    this.muzzleAnchor.add(this.muzzleFlashMesh);
  }

  buildProceduralFallback() {
    const shellMat = this.assets.getSurfaceMaterial('panel_portalable_albedo', { roughness: 0.4, metalness: 0.15 });
    const coreMat = this.assets.getSurfaceMaterial('machinery_metal_albedo', { roughness: 0.45, metalness: 0.65 });

    const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, 0.32), shellMat);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.052, 0.22, 14), coreMat);
    barrel.rotation.x = Math.PI * 0.5;
    barrel.position.z = -0.22;

    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.054, 0.008, 8, 18), coreMat);
    ring.position.z = -0.30;

    // Three front prong emitter arms
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + Math.PI / 6;
      const prong = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.012, 0.085), coreMat);
      prong.position.set(Math.cos(a) * 0.058, Math.sin(a) * 0.058, -0.34);
      this.modelContainer.add(prong);
    }

    this.modelContainer.add(chassis, barrel, ring);
    this.normalizedBaseScale = CONFIG.portalGun.targetLength / 0.48;
  }

  applyConfigTransforms(isVR) {
    const cfg = CONFIG.portalGun;
    const finalScale = this.normalizedBaseScale * cfg.scale;
    this.modelContainer.scale.setScalar(finalScale);

    const pos = isVR ? cfg.positionOffset : cfg.desktopOffset;
    const rot = isVR ? cfg.rotationOffsetDeg : cfg.desktopRotationDeg;

    this.modelPivot.position.set(pos.x, pos.y, pos.z);
    this.modelPivot.rotation.set(
      THREE.MathUtils.degToRad(rot.x),
      THREE.MathUtils.degToRad(rot.y),
      THREE.MathUtils.degToRad(rot.z)
    );

    if (!this.detectedMuzzleNode) {
      this.muzzleAnchor.position.set(cfg.muzzleOffset.x, cfg.muzzleOffset.y, cfg.muzzleOffset.z);
    }
  }

  getMuzzleWorldPosition(out = new THREE.Vector3()) {
    if (this.detectedMuzzleNode) {
      return this.detectedMuzzleNode.getWorldPosition(out);
    }
    return this.muzzleAnchor.getWorldPosition(out);
  }

  getAimDirection(out = new THREE.Vector3()) {
    this.root.getWorldQuaternion(this._tmpQuat);
    return out.set(0, 0, -1).applyQuaternion(this._tmpQuat).normalize();
  }

  triggerFireFeedback(colorHex) {
    this.recoilAmount = CONFIG.portalGun.recoilDistance;
    this.muzzleFlashTimer = CONFIG.vfx.muzzleFlashDuration;
    this.muzzleFlashMesh.visible = true;
    this.muzzleFlashMesh.material.color.setHex(colorHex);
    this.muzzleFlashMesh.rotation.z = Math.random() * Math.PI * 2;
    if (this.detectedMuzzleNode) {
      this.detectedMuzzleNode.getWorldPosition(this._tmpPos);
      this.modelPivot.worldToLocal(this._tmpPos);
      this.muzzleAnchor.position.copy(this._tmpPos);
    }
  }

  setPortalIndicators(blueActive, orangeActive) {
    this.blueIndicatorMat.color.setHex(blueActive ? CONFIG.portals.blueColor : 0x1e2c36);
    this.orangeIndicatorMat.color.setHex(orangeActive ? CONFIG.portals.orangeColor : 0x36241a);
  }

  update(dt, isVR) {
    if (this.recoilAmount > 0.0001) {
      this.recoilAmount = Math.max(0, this.recoilAmount - dt * CONFIG.portalGun.recoilRecoverySpeed * CONFIG.portalGun.recoilDistance);
    }
    const basePos = isVR ? CONFIG.portalGun.positionOffset : CONFIG.portalGun.desktopOffset;
    this.modelPivot.position.set(basePos.x, basePos.y, basePos.z + this.recoilAmount);

    if (this.muzzleFlashTimer > 0) {
      this.muzzleFlashTimer -= dt;
      if (this.muzzleFlashTimer <= 0) {
        this.muzzleFlashMesh.visible = false;
      }
    }
  }
}
