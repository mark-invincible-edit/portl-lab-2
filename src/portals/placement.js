import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { SURFACE_TYPES } from '../world/surfaceTypes.js';

/**
 * Portal Placement Validator.
 * Raycasts against level surfaces, validates the entire rectangular/elliptical
 * portal footprint against portalable surfaces, applies forgiving inward nudges
 * near edges for VR comfort, and rejects non-portalable/glass/fizzler/overlapping hits.
 */
export class PortalPlacementSystem {
  constructor(bluePortal, orangePortal, audio, vfx) {
    this.blue = bluePortal;
    this.orange = orangePortal;
    this.audio = audio;
    this.vfx = vfx;

    this._raycaster = new THREE.Raycaster();
    this._sampleRay = new THREE.Raycaster();
    this._normalMatrix = new THREE.Matrix3();
    this._worldNormal = new THREE.Vector3();
    this._worldUp = new THREE.Vector3(0, 1, 0);
    this._right = new THREE.Vector3();
    this._up = new THREE.Vector3();
    this._center = new THREE.Vector3();
    this._sampleOrigin = new THREE.Vector3();
    this._negNormal = new THREE.Vector3();
    this._delta = new THREE.Vector3();
    this._fallbackDir = new THREE.Vector3();
  }

  getPortal(colorId) {
    return colorId === 'blue' ? this.blue : this.orange;
  }

  getOtherPortal(colorId) {
    return colorId === 'blue' ? this.orange : this.blue;
  }

  clearPortals(immediate = false) {
    const anyOpen = this.blue.isOpen || this.orange.isOpen;
    this.blue.close(immediate);
    this.orange.close(immediate);
    if (anyOpen && !immediate) {
      this.audio.play('portal_close', null, 0.8);
    }
  }

  /**
   * Fires a portal ray from aimOrigin along aimDir against collidable level meshes.
   * Visual beam always starts at muzzleOrigin for tactile feedback.
   */
  firePortal(colorId, aimOrigin, aimDir, muzzleOrigin, referenceForward, levelRayTargets) {
    const colorHex = colorId === 'blue' ? CONFIG.portals.blueColor : CONFIG.portals.orangeColor;
    this.audio.play(colorId === 'blue' ? 'portal_fire_blue' : 'portal_fire_orange', muzzleOrigin, 0.85);

    this._raycaster.set(aimOrigin, aimDir);
    this._raycaster.near = 0.05;
    this._raycaster.far = 95;

    const hits = this._raycaster.intersectObjects(levelRayTargets, false);
    if (hits.length === 0) {
      const endPt = aimOrigin.clone().addScaledVector(aimDir, 45);
      this.vfx.spawnPortalBeam(muzzleOrigin, endPt, colorHex);
      return { placed: false, reason: 'miss' };
    }

    const hit = hits[0];
    this.vfx.spawnPortalBeam(muzzleOrigin, hit.point, colorHex);

    const mesh = hit.object;
    const surfaceType = mesh.userData?.surfaceType || SURFACE_TYPES.NON_PORTALABLE;

    // Extract outward surface normal in world space
    this._normalMatrix.getNormalMatrix(mesh.matrixWorld);
    this._worldNormal.copy(hit.face.normal).applyMatrix3(this._normalMatrix).normalize();

    // Reject non-portalable, glass, fizzlers, hazards, doors, and props
    if (surfaceType !== SURFACE_TYPES.PORTALABLE) {
      this.rejectShot(hit.point, this._worldNormal, colorHex, surfaceType);
      return { placed: false, reason: surfaceType };
    }

    // Build orthonormal portal frame (right x up = normal)
    this.buildPortalBasis(this._worldNormal, referenceForward, this._right, this._up);

    // Validate footprint with up to maxAutoNudgeSteps forgiving edge corrections
    this._center.copy(hit.point);
    const validCenter = this.findValidFootprint(
      this._center,
      this._worldNormal,
      this._right,
      this._up,
      levelRayTargets,
      this.getOtherPortal(colorId)
    );

    if (!validCenter) {
      this.rejectShot(hit.point, this._worldNormal, colorHex, 'footprint_invalid');
      return { placed: false, reason: 'footprint_invalid' };
    }

    const portal = this.getPortal(colorId);
    portal.openAt(validCenter, this._worldNormal, this._right, this._up, mesh);
    this.audio.play('portal_open', validCenter, 0.9);
    this.vfx.spawnPortalBurst(validCenter, colorHex, 18);

    return { placed: true, point: validCenter.clone(), normal: this._worldNormal.clone() };
  }

  buildPortalBasis(normal, referenceForward, outRight, outUp) {
    if (Math.abs(normal.y) < 0.72) {
      // Wall or sloped surface: keep portal upright relative to world +Y
      outRight.crossVectors(this._worldUp, normal).normalize();
      outUp.crossVectors(normal, outRight).normalize();
    } else {
      // Floor or ceiling: align portal "up" with player's horizontal facing direction
      this._fallbackDir.set(referenceForward.x, 0, referenceForward.z);
      if (this._fallbackDir.lengthSq() < 0.001) {
        this._fallbackDir.set(0, 0, -1);
      } else {
        this._fallbackDir.normalize();
      }
      outUp.copy(this._fallbackDir).addScaledVector(normal, -this._fallbackDir.dot(normal)).normalize();
      outRight.crossVectors(outUp, normal).normalize();
    }
  }

  findValidFootprint(center, normal, right, up, rayTargets, otherPortal) {
    const candidate = center.clone();
    const halfW = CONFIG.portals.width * 0.46;
    const halfH = CONFIG.portals.height * 0.46;

    // 9-point footprint offsets in portal local (x, y)
    const samples = [
      [0, 0],
      [-halfW, -halfH],
      [halfW, -halfH],
      [-halfW, halfH],
      [halfW, halfH],
      [0, -halfH],
      [0, halfH],
      [-halfW, 0],
      [halfW, 0]
    ];

    for (let step = 0; step <= CONFIG.portals.maxAutoNudgeSteps; step++) {
      let allGood = true;
      let nudgeX = 0;
      let nudgeY = 0;

      for (let i = 0; i < samples.length; i++) {
        const sx = samples[i][0];
        const sy = samples[i][1];

        this._sampleOrigin
          .copy(candidate)
          .addScaledVector(right, sx)
          .addScaledVector(up, sy)
          .addScaledVector(normal, 0.08);
        this._negNormal.copy(normal).negate();

        this._sampleRay.set(this._sampleOrigin, this._negNormal);
        this._sampleRay.near = 0.0;
        this._sampleRay.far = 0.22;

        const hits = this._sampleRay.intersectObjects(rayTargets, false);
        let sampleValid = false;
        if (hits.length > 0) {
          const h = hits[0];
          const sType = h.object.userData?.surfaceType;
          if (sType === SURFACE_TYPES.PORTALABLE) {
            this._normalMatrix.getNormalMatrix(h.object.matrixWorld);
            const hNorm = this._delta.copy(h.face.normal).applyMatrix3(this._normalMatrix).normalize();
            const distPlane = Math.abs(h.distance - 0.08);
            if (hNorm.dot(normal) > 0.97 && distPlane < 0.05) {
              sampleValid = true;
            }
          }
        }

        if (!sampleValid) {
          allGood = false;
          // Push candidate inward away from the failing edge sample
          if (sx !== 0) nudgeX -= Math.sign(sx);
          if (sy !== 0) nudgeY -= Math.sign(sy);
        }
      }

      if (allGood) {
        if (this.overlapsOtherPortal(candidate, normal, otherPortal)) {
          return null;
        }
        return candidate;
      }

      if (nudgeX === 0 && nudgeY === 0) break;
      const nLen = Math.hypot(nudgeX, nudgeY);
      candidate.addScaledVector(right, (nudgeX / nLen) * CONFIG.portals.nudgeStepMeters);
      candidate.addScaledVector(up, (nudgeY / nLen) * CONFIG.portals.nudgeStepMeters);
    }

    return null;
  }

  overlapsOtherPortal(candidatePos, candidateNormal, other) {
    if (!other || !other.isOpen) return false;
    // Only need tight rejection if roughly coplanar & facing same direction
    if (other.normal.dot(candidateNormal) < 0.85) return false;
    const planeDist = Math.abs(this._delta.subVectors(candidatePos, other.position).dot(other.normal));
    if (planeDist > 0.25) return false;

    const dx = this._delta.dot(other.right);
    const dy = this._delta.dot(other.up);
    const minW = CONFIG.portals.width * 0.92;
    const minH = CONFIG.portals.height * 0.92;
    return Math.abs(dx) < minW && Math.abs(dy) < minH;
  }

  rejectShot(point, normal, colorHex, reason) {
    this.audio.play('portal_reject', point, 0.8);
    this.vfx.spawnRejectSparks(point, normal, colorHex);
    if (reason !== SURFACE_TYPES.FIZZLER && reason !== SURFACE_TYPES.GLASS) {
      this.vfx.spawnScorchDecal(point, normal);
    }
  }
}
