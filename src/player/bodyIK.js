import * as THREE from 'three';
import { CONFIG } from '../config.js';

/**
 * Analytic Two-Bone Arm Inverse Kinematics Solver.
 *
 * Computes each arm bone's local aim axis directly from the loaded GLB's T-pose
 * rest hierarchy rather than assuming hardcoded Mixamo local axes. Clamps reach
 * strictly inside [minReach, (L1+L2)*maxReachRatio] to prevent NaNs and flipping.
 */
export class ArmIKSolver {
  constructor() {
    this.chains = { left: null, right: null };

    // Pre-allocated scratch math objects
    this._sPos = new THREE.Vector3();
    this._ePos = new THREE.Vector3();
    this._wPos = new THREE.Vector3();
    this._target = new THREE.Vector3();
    this._toTarget = new THREE.Vector3();
    this._dir = new THREE.Vector3();
    this._poleWorld = new THREE.Vector3();
    this._bendDir = new THREE.Vector3();
    this._elbowTarget = new THREE.Vector3();
    this._desiredDir = new THREE.Vector3();
    this._curDir = new THREE.Vector3();
    this._parentWorldQuat = new THREE.Quaternion();
    this._boneWorldQuat = new THREE.Quaternion();
    this._deltaQuat = new THREE.Quaternion();
    this._targetWorldQuat = new THREE.Quaternion();
    this._offsetPos = new THREE.Vector3();
    this._offsetQuat = new THREE.Quaternion();
    this._offsetEuler = new THREE.Euler();
    this._bodyQuat = new THREE.Quaternion();
    this._relaxedOffset = new THREE.Vector3();
  }

  /**
   * Captures T-pose bone lengths and rest-pose aim axes for a single arm chain.
   */
  setupChain(side, upperArm, foreArm, hand) {
    if (!upperArm || !foreArm || !hand) {
      this.chains[side] = null;
      return;
    }

    upperArm.updateWorldMatrix(true, true);
    upperArm.getWorldPosition(this._sPos);
    foreArm.getWorldPosition(this._ePos);
    hand.getWorldPosition(this._wPos);

    const upperLen = Math.max(0.05, this._sPos.distanceTo(this._ePos));
    const lowerLen = Math.max(0.05, this._ePos.distanceTo(this._wPos));

    // Measure local aim axis of upperArm (shoulder -> elbow) in upperArm's rest local frame
    upperArm.getWorldQuaternion(this._boneWorldQuat);
    const upperAimLocal = this._ePos.clone().sub(this._sPos).normalize()
      .applyQuaternion(this._boneWorldQuat.clone().invert()).normalize();

    // Measure local aim axis of foreArm (elbow -> wrist) in foreArm's rest local frame
    foreArm.getWorldQuaternion(this._boneWorldQuat);
    const lowerAimLocal = this._wPos.clone().sub(this._ePos).normalize()
      .applyQuaternion(this._boneWorldQuat.clone().invert()).normalize();

    this.chains[side] = {
      side,
      upperArm,
      foreArm,
      hand,
      upperLen,
      lowerLen,
      upperAimLocal,
      lowerAimLocal,
      upperRestLocalQuat: upperArm.quaternion.clone(),
      lowerRestLocalQuat: foreArm.quaternion.clone(),
      handRestLocalQuat: hand.quaternion.clone()
    };
  }

  /**
   * Solves two-bone IK for `side` ('left' | 'right') toward a world grip target.
   * When `tracked` is false, smoothly sets a relaxed resting arm pose.
   */
  solveArm(side, bodyRoot, gripObject, tracked) {
    const chain = this.chains[side];
    if (!chain || !CONFIG.ik.enabled) return;

    // Reset arm chain to rest pose before solving analytically so there is zero drift
    chain.upperArm.quaternion.copy(chain.upperRestLocalQuat);
    chain.foreArm.quaternion.copy(chain.lowerRestLocalQuat);
    chain.hand.quaternion.copy(chain.handRestLocalQuat);
    chain.upperArm.updateWorldMatrix(true, true);

    chain.upperArm.getWorldPosition(this._sPos);
    bodyRoot.getWorldQuaternion(this._bodyQuat);

    const sideSign = side === 'right' ? 1 : -1;

    if (tracked && gripObject) {
      gripObject.getWorldPosition(this._target);
      gripObject.getWorldQuaternion(this._targetWorldQuat);

      const posOff = side === 'right' ? CONFIG.ik.handPositionOffsetRight : CONFIG.ik.handPositionOffsetLeft;
      const rotOff = side === 'right' ? CONFIG.ik.handRotationOffsetRightDeg : CONFIG.ik.handRotationOffsetLeftDeg;

      this._offsetPos.set(posOff.x, posOff.y, posOff.z).applyQuaternion(this._targetWorldQuat);
      this._target.add(this._offsetPos);

      this._offsetEuler.set(
        THREE.MathUtils.degToRad(rotOff.x),
        THREE.MathUtils.degToRad(rotOff.y),
        THREE.MathUtils.degToRad(rotOff.z)
      );
      this._offsetQuat.setFromEuler(this._offsetEuler);
      this._targetWorldQuat.multiply(this._offsetQuat);
    } else {
      // Relaxed natural resting pose beside torso when controller is untracked
      this._relaxedOffset.set(
        sideSign * 0.16,
        -(chain.upperLen + chain.lowerLen) * 0.72,
        0.10
      ).applyQuaternion(this._bodyQuat);
      this._target.copy(this._sPos).add(this._relaxedOffset);
    }

    // Clamp reach distance to avoid straight-line singularities and NaNs
    this._toTarget.subVectors(this._target, this._sPos);
    const L1 = chain.upperLen;
    const L2 = chain.lowerLen;
    const maxReach = (L1 + L2) * CONFIG.ik.maxReachRatio;
    const minReach = Math.max(CONFIG.ik.minReach, Math.abs(L1 - L2) + 0.02);
    let dist = this._toTarget.length();
    if (!Number.isFinite(dist) || dist < 1e-5) {
      this._dir.set(0, -1, 0);
      dist = minReach;
    } else {
      this._dir.copy(this._toTarget).divideScalar(dist);
      dist = THREE.MathUtils.clamp(dist, minReach, maxReach);
    }

    // Law of cosines: angle alpha at shoulder between target line and upper arm
    const cosAlpha = THREE.MathUtils.clamp(
      (L1 * L1 + dist * dist - L2 * L2) / (2 * L1 * dist),
      -1.0,
      1.0
    );
    const sinAlpha = Math.sqrt(Math.max(0.0, 1.0 - cosAlpha * cosAlpha));

    // Pole vector: outward, downward, slightly backward relative to body orientation
    this._poleWorld.set(
      sideSign * CONFIG.ik.elbowPoleOutward,
      CONFIG.ik.elbowPoleDownward,
      CONFIG.ik.elbowPoleBackward
    ).applyQuaternion(this._bodyQuat).normalize();

    // Project pole orthogonal to shoulder->target axis to get stable bend plane
    this._bendDir.copy(this._poleWorld).addScaledVector(this._dir, -this._poleWorld.dot(this._dir));
    if (this._bendDir.lengthSq() < 1e-5) {
      // Fallback orthogonal vector if target aligns nearly parallel to pole
      this._bendDir.set(sideSign, 0, -0.5).applyQuaternion(this._bodyQuat);
      this._bendDir.addScaledVector(this._dir, -this._bendDir.dot(this._dir));
    }
    this._bendDir.normalize();

    // Analytic world elbow position
    this._elbowTarget
      .copy(this._sPos)
      .addScaledVector(this._dir, L1 * cosAlpha)
      .addScaledVector(this._bendDir, L1 * sinAlpha);

    // 1. Aim upperArm from shoulder -> elbow
    this._desiredDir.subVectors(this._elbowTarget, this._sPos).normalize();
    this.aimBoneToWorldDirection(chain.upperArm, chain.upperAimLocal, this._desiredDir);

    // 2. Aim foreArm from elbow -> clamped wrist target
    chain.foreArm.updateWorldMatrix(true, false);
    chain.foreArm.getWorldPosition(this._ePos);
    const clampedTarget = this._wPos.copy(this._sPos).addScaledVector(this._dir, dist);
    this._desiredDir.subVectors(clampedTarget, this._ePos).normalize();
    this.aimBoneToWorldDirection(chain.foreArm, chain.lowerAimLocal, this._desiredDir);

    // 3. Orient hand to controller grip if tracked
    if (tracked && gripObject && chain.hand.parent) {
      chain.hand.parent.updateWorldMatrix(true, false);
      chain.hand.parent.getWorldQuaternion(this._parentWorldQuat);
      chain.hand.quaternion.copy(this._parentWorldQuat).invert().multiply(this._targetWorldQuat);
    }
  }

  aimBoneToWorldDirection(bone, localAimAxis, desiredWorldDir) {
    bone.updateWorldMatrix(true, false);
    bone.getWorldQuaternion(this._boneWorldQuat);
    this._curDir.copy(localAimAxis).applyQuaternion(this._boneWorldQuat).normalize();

    const dot = THREE.MathUtils.clamp(this._curDir.dot(desiredWorldDir), -1.0, 1.0);
    if (dot > 0.9999) return;
    if (dot < -0.9999) {
      // 180-degree safe rotation around any perpendicular axis
      const ortho = Math.abs(this._curDir.y) < 0.9
        ? new THREE.Vector3(0, 1, 0).cross(this._curDir).normalize()
        : new THREE.Vector3(1, 0, 0).cross(this._curDir).normalize();
      this._deltaQuat.setFromAxisAngle(ortho, Math.PI);
    } else {
      this._deltaQuat.setFromUnitVectors(this._curDir, desiredWorldDir);
    }

    const newWorldQuat = this._boneWorldQuat.premultiply(this._deltaQuat);
    if (bone.parent) {
      bone.parent.getWorldQuaternion(this._parentWorldQuat);
      bone.quaternion.copy(this._parentWorldQuat).invert().multiply(newWorldQuat);
    } else {
      bone.quaternion.copy(newWorldQuat);
    }
    bone.updateMatrixWorld(true);
  }
}
