import * as THREE from 'three';
import { CONFIG } from '../config.js';

/**
 * Player Locomotion & Turning Controller (VR + Desktop).
 * Supports smooth thumbstick locomotion (head- or controller-relative),
 * snap turning (default) or smooth turning, desktop WASD + mouse look,
 * footsteps audio cadence, and comfort vignette intensity tracking.
 */
export class LocomotionController {
  constructor(playerRig, characterPhysics, xrManager, audio) {
    this.playerRig = playerRig;
    this.character = characterPhysics;
    this.xr = xrManager;
    this.audio = audio;

    this.stepDistance = 0;
    this.vignetteAmount = 0;

    this._fwd = new THREE.Vector3();
    this._right = new THREE.Vector3();
    this._wishDir = new THREE.Vector3();
    this._up = new THREE.Vector3(0, 1, 0);
    this._ctrlQuat = new THREE.Quaternion();
  }

  update(dt, inputState, locked = false) {
    if (locked) {
      this._wishDir.set(0, 0, 0);
      this.character.update(dt, this._wishDir, false, true);
      this.vignetteAmount = Math.max(0, this.vignetteAmount - dt * 4);
      return;
    }

    const isVR = this.xr.isPresenting;

    // 1. Turning (Desktop mouse look OR VR snap/smooth turning)
    let turnIntensity = 0;
    if (!isVR) {
      const sens = 0.0022;
      if (inputState.lookDeltaX !== 0) {
        this.playerRig.rig.rotation.y -= inputState.lookDeltaX * sens;
      }
      if (inputState.lookDeltaY !== 0) {
        this.playerRig.desktopPitch = THREE.MathUtils.clamp(
          this.playerRig.desktopPitch - inputState.lookDeltaY * sens,
          -Math.PI * 0.48,
          Math.PI * 0.48
        );
        this.playerRig.camera.rotation.x = this.playerRig.desktopPitch;
      }
    } else {
      if (CONFIG.player.turnMode === 'snap') {
        if (inputState.snapTurnDir !== 0) {
          const rad = THREE.MathUtils.degToRad(CONFIG.player.snapTurnAngleDeg) * -inputState.snapTurnDir;
          this.playerRig.applyPortalYawAndOffset(rad, this.character.position);
          this.xr.pulseHaptics('right', 0.18, 25);
        }
      } else if (Math.abs(inputState.turnX) > 0.01) {
        const rad = THREE.MathUtils.degToRad(CONFIG.player.smoothTurnSpeedDeg) * -inputState.turnX * dt;
        this.playerRig.applyPortalYawAndOffset(rad, this.character.position);
        turnIntensity = Math.abs(inputState.turnX);
      }
    }

    // 2. Movement direction vector (head-relative or controller-relative in VR)
    if (isVR && CONFIG.player.locomotionReference === 'controller' && this.xr.getController('left')) {
      this.xr.getController('left').getWorldQuaternion(this._ctrlQuat);
      this._fwd.set(0, 0, -1).applyQuaternion(this._ctrlQuat);
      this._fwd.y = 0;
      if (this._fwd.lengthSq() < 1e-4) this._fwd.set(0, 0, -1);
      else this._fwd.normalize();
    } else {
      this.playerRig.getForwardHorizontal(this._fwd);
    }

    this._right.crossVectors(this._fwd, this._up).normalize();
    this._wishDir
      .set(0, 0, 0)
      .addScaledVector(this._fwd, inputState.moveY)
      .addScaledVector(this._right, inputState.moveX);

    const wishLen = this._wishDir.length();
    if (wishLen > 1) this._wishDir.divideScalar(wishLen);

    // 3. Step Rapier kinematic character controller
    this.character.update(dt, this._wishDir, inputState.jumpPressed, false);

    // 4. Footsteps cadence when grounded and walking
    const hSpeed = Math.hypot(this.character.velocity.x, this.character.velocity.z);
    if (this.character.grounded && hSpeed > 0.65) {
      this.stepDistance += hSpeed * dt;
      if (this.stepDistance >= 1.75) {
        this.stepDistance = 0;
        this.audio.play('footstep', this.character.position, 0.55);
      }
    } else {
      this.stepDistance = Math.min(this.stepDistance, 1.0);
    }

    // 5. Comfort vignette signal during VR locomotion/turning
    const motionSignal = Math.max(Math.min(1, hSpeed / CONFIG.player.moveSpeed), turnIntensity);
    const targetVig = (isVR && CONFIG.player.comfortVignette) ? motionSignal * CONFIG.player.vignetteStrength : 0;
    this.vignetteAmount += (targetVig - this.vignetteAmount) * Math.min(1, dt * 8.0);
  }
}
