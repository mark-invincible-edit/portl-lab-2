import * as THREE from 'three';
import { CONFIG } from '../config.js';

export class XRManager {
  constructor(renderer, playerRig) {
    this.renderer = renderer;
    this.playerRig = playerRig;
    this.isSupported = false;
    this.isPresenting = false;
    this.session = null;

    this.controllers = [];
    this.controllerGrips = [];
    this.inputSources = { left: null, right: null };
    this.handControllers = { left: null, right: null };
    this.handGrips = { left: null, right: null };
    this.handTracked = { left: false, right: false };

    this.pointerRays = { left: null, right: null };
    this.callbacks = {
      onSessionStart: [],
      onSessionEnd: [],
      onControllersChanged: []
    };

    this.setupControllers();
  }

  async checkSupport() {
    if (!navigator.xr) {
      this.isSupported = false;
      return false;
    }
    try {
      this.isSupported = await navigator.xr.isSessionSupported('immersive-vr');
    } catch (err) {
      console.warn('[XR] Support check failed:', err);
      this.isSupported = false;
    }
    return this.isSupported;
  }

  setupControllers() {
    const rayGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, 0, -5)
    ]);

    for (let i = 0; i < 2; i++) {
      const controller = this.renderer.xr.getController(i);
      const grip = this.renderer.xr.getControllerGrip(i);

      const rayMat = new THREE.LineBasicMaterial({
        color: 0x0099e5,
        transparent: true,
        opacity: 0.75
      });
      const rayLine = new THREE.Line(rayGeo, rayMat);
      rayLine.name = `xr_pointer_ray_${i}`;
      rayLine.visible = false;
      controller.add(rayLine);
      controller.userData.rayLine = rayLine;
      controller.userData.index = i;
      controller.userData.handedness = null;

      controller.addEventListener('connected', (event) => {
        const src = event.data;
        const hand = src?.handedness === 'left' || src?.handedness === 'right'
          ? src.handedness
          : (i === 0 ? 'left' : 'right');
        controller.userData.handedness = hand;
        controller.userData.inputSource = src;
        grip.userData.handedness = hand;

        this.inputSources[hand] = src;
        this.handControllers[hand] = controller;
        this.handGrips[hand] = grip;
        this.handTracked[hand] = true;
        this.pointerRays[hand] = rayLine;

        this.callbacks.onControllersChanged.forEach((fn) => fn(this));
      });

      controller.addEventListener('disconnected', () => {
        const hand = controller.userData.handedness;
        if (hand) {
          this.inputSources[hand] = null;
          this.handTracked[hand] = false;
          if (this.pointerRays[hand]) this.pointerRays[hand].visible = false;
        }
        controller.userData.handedness = null;
        controller.userData.inputSource = null;
        this.callbacks.onControllersChanged.forEach((fn) => fn(this));
      });

      this.playerRig.add(controller);
      this.playerRig.add(grip);
      this.controllers.push(controller);
      this.controllerGrips.push(grip);
    }

    this.renderer.xr.addEventListener('sessionstart', () => {
      this.isPresenting = true;
      this.session = this.renderer.xr.getSession();
      if (typeof this.renderer.xr.setFoveation === 'function') {
        try {
          this.renderer.xr.setFoveation(CONFIG.renderer.xrFoveation);
        } catch (_) {}
      }
      this.callbacks.onSessionStart.forEach((fn) => fn(this.session));
    });

    this.renderer.xr.addEventListener('sessionend', () => {
      this.isPresenting = false;
      this.session = null;
      this.handTracked.left = false;
      this.handTracked.right = false;
      this.callbacks.onSessionEnd.forEach((fn) => fn());
    });
  }

  async enterVR() {
    if (!navigator.xr) {
      throw new Error('WebXR is not available in this browser.');
    }
    if (this.isPresenting) return;
    const sessionInit = {
      optionalFeatures: ['local-floor', 'bounded-floor', 'hand-tracking']
    };
    const session = await navigator.xr.requestSession('immersive-vr', sessionInit);
    await this.renderer.xr.setSession(session);
  }

  async exitVR() {
    if (this.session) {
      await this.session.end();
    }
  }

  onSessionStart(fn) {
    this.callbacks.onSessionStart.push(fn);
  }

  onSessionEnd(fn) {
    this.callbacks.onSessionEnd.push(fn);
  }

  onControllersChanged(fn) {
    this.callbacks.onControllersChanged.push(fn);
  }

  getGunHand() {
    return CONFIG.player.handedness === 'left' ? 'left' : 'right';
  }

  getOffHand() {
    return CONFIG.player.handedness === 'left' ? 'right' : 'left';
  }

  getGrip(hand) {
    return this.handGrips[hand] || null;
  }

  getController(hand) {
    return this.handControllers[hand] || null;
  }

  setPointerRayVisible(hand, visible, colorHex = 0x0099e5) {
    const line = this.pointerRays[hand];
    if (!line) return;
    line.visible = visible;
    line.material.color.setHex(colorHex);
  }

  pulseHaptics(hand, intensity = 0.5, durationMs = 55) {
    const src = this.inputSources[hand];
    const gp = src?.gamepad;
    if (!gp || !gp.hapticActuators || gp.hapticActuators.length === 0) return;
    const act = gp.hapticActuators[0];
    if (act && typeof act.pulse === 'function') {
      try {
        act.pulse(Math.min(1, Math.max(0, intensity)), durationMs);
      } catch (_) {}
    }
  }
}
