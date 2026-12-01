import * as THREE from 'three';
import { CONFIG } from '../config.js';

/**
 * Procedural Leg Walk Cycle for the Mixamo-rigged player model.
 * Drives ONLY hips, spine counter-rotation, upper legs, lower legs, and feet;
 * arms are intentionally untouched because they are driven by two-bone IK.
 */
export class ProceduralWalkAnimator {
  constructor() {
    this.bones = null;
    this.restQuats = new Map();
    this.restHipsY = 0;
    this.phase = 0;
    this.blend = 0;

    this._qTmp = new THREE.Quaternion();
    this._qStrafe = new THREE.Quaternion();
    this._axisX = new THREE.Vector3(1, 0, 0);
    this._axisY = new THREE.Vector3(0, 1, 0);
    this._axisZ = new THREE.Vector3(0, 0, 1);
  }

  bind(boneMap) {
    this.bones = boneMap;
    this.restQuats.clear();
    const keys = [
      'hips', 'spine', 'spine1',
      'leftupleg', 'leftleg', 'leftfoot',
      'rightupleg', 'rightleg', 'rightfoot'
    ];
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      if (boneMap[k]) {
        this.restQuats.set(k, boneMap[k].quaternion.clone());
      }
    }
    if (boneMap.hips) {
      this.restHipsY = boneMap.hips.position.y;
    }
  }

  applyLegDelta(key, pitchRad, rollRad = 0) {
    const bone = this.bones?.[key];
    const rest = this.restQuats.get(key);
    if (!bone || !rest) return;
    this._qTmp.setFromAxisAngle(this._axisX, pitchRad);
    if (Math.abs(rollRad) > 1e-4) {
      this._qStrafe.setFromAxisAngle(this._axisZ, rollRad);
      this._qTmp.multiply(this._qStrafe);
    }
    bone.quaternion.copy(rest).multiply(this._qTmp);
  }

  update(dt, forwardSpeed, rightSpeed, grounded) {
    if (!this.bones) return;

    const cfg = CONFIG.walkAnimation;
    const horizSpeed = Math.hypot(forwardSpeed, rightSpeed);
    const moving = grounded && horizSpeed > 0.08;
    const targetBlend = moving ? THREE.MathUtils.clamp(horizSpeed / 3.2, 0.15, 1.0) : 0.0;
    this.blend += (targetBlend - this.blend) * Math.min(1, cfg.blendSpeed * dt);

    if (moving) {
      const dirSign = forwardSpeed >= -0.05 ? 1 : -1;
      const rate = Math.max(0.8, horizSpeed * 0.55) * cfg.strideFrequency * Math.PI;
      this.phase += dt * rate * dirSign;
    }

    const b = this.blend;
    const fwdFactor = horizSpeed > 0.05 ? forwardSpeed / horizSpeed : 0;
    const strafeFactor = horizSpeed > 0.05 ? rightSpeed / horizSpeed : 0;

    const sinL = Math.sin(this.phase);
    const sinR = Math.sin(this.phase + Math.PI);
    const cosL = Math.cos(this.phase);
    const cosR = Math.cos(this.phase + Math.PI);

    // Upper-leg forward/backward swing + lateral strafe abduction
    const leftHipPitch = -sinL * cfg.hipSwingRad * b * (0.4 + 0.6 * Math.abs(fwdFactor));
    const rightHipPitch = -sinR * cfg.hipSwingRad * b * (0.4 + 0.6 * Math.abs(fwdFactor));
    const leftStrafe = sinL * cfg.strafeAbductionRad * strafeFactor * b;
    const rightStrafe = sinR * cfg.strafeAbductionRad * strafeFactor * b;

    // Knee bends posteriorly (positive pitch during swing phase)
    const leftKnee = Math.max(0, -cosL * 0.5 + 0.5) * cfg.kneeFlexRad * b;
    const rightKnee = Math.max(0, -cosR * 0.5 + 0.5) * cfg.kneeFlexRad * b;

    // Foot ankle compensation keeps sole roughly parallel to floor during stride
    const leftFoot = -(leftHipPitch * 0.35 + leftKnee * 0.45) * (cfg.footCompRad / 0.35);
    const rightFoot = -(rightHipPitch * 0.35 + rightKnee * 0.45) * (cfg.footCompRad / 0.35);

    this.applyLegDelta('leftupleg', leftHipPitch, leftStrafe);
    this.applyLegDelta('rightupleg', rightHipPitch, rightStrafe);
    this.applyLegDelta('leftleg', leftKnee, 0);
    this.applyLegDelta('rightleg', rightKnee, 0);
    this.applyLegDelta('leftfoot', leftFoot, 0);
    this.applyLegDelta('rightfoot', rightFoot, 0);

    // Subtle hip bob and pelvis/spine counter-rotation
    if (this.bones.hips && this.restQuats.has('hips')) {
      const bob = Math.abs(Math.sin(this.phase)) * cfg.hipBobAmp * b;
      this.bones.hips.position.y = this.restHipsY + bob;
      this._qTmp.setFromAxisAngle(this._axisY, sinL * cfg.pelvisTwistRad * b);
      this.bones.hips.quaternion.copy(this.restQuats.get('hips')).multiply(this._qTmp);
    }
    if (this.bones.spine && this.restQuats.has('spine')) {
      this._qTmp.setFromAxisAngle(this._axisY, -sinL * cfg.pelvisTwistRad * 0.75 * b);
      this.bones.spine.quaternion.copy(this.restQuats.get('spine')).multiply(this._qTmp);
    }
  }
}
