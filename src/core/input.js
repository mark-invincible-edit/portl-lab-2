import { CONFIG } from '../config.js';

/**
 * Unified Desktop + WebXR Input Manager.
 * Produces clean per-frame state and edge-triggered actions with zero GC churn.
 */
export class InputManager {
  constructor(canvas, xrManager) {
    this.canvas = canvas;
    this.xr = xrManager;

    this.keys = new Set();
    this.pointerLocked = false;
    this.mouseDeltaX = 0;
    this.mouseDeltaY = 0;
    this.mouseNdcX = 0;
    this.mouseNdcY = 0;
    this.mouseDownLeft = false;
    this.mouseDownRight = false;

    this.prevButtons = {
      fireBlue: false,
      fireOrange: false,
      grab: false,
      jump: false,
      clearPortals: false,
      pause: false,
      debug: false,
      snapLeft: false,
      snapRight: false,
      uiClick: false
    };

    this.state = {
      moveX: 0,
      moveY: 0,
      turnX: 0,
      snapTurnDir: 0,
      lookDeltaX: 0,
      lookDeltaY: 0,
      fireBluePressed: false,
      fireOrangePressed: false,
      grabPressed: false,
      grabHeld: false,
      jumpPressed: false,
      clearPortalsPressed: false,
      pausePressed: false,
      debugPressed: false,
      uiClickPressed: false
    };

    this.pendingKeyActions = {
      grab: false,
      jump: false,
      clearPortals: false,
      pause: false,
      debug: false,
      fireBlue: false,
      fireOrange: false,
      uiClick: false
    };

    this.onUserGestureCallbacks = [];
    this.gestureFired = false;

    this.bindDesktopEvents();
  }

  onFirstGesture(fn) {
    if (this.gestureFired) {
      fn();
    } else {
      this.onUserGestureCallbacks.push(fn);
    }
  }

  fireGesture() {
    if (this.gestureFired) return;
    this.gestureFired = true;
    for (let i = 0; i < this.onUserGestureCallbacks.length; i++) {
      this.onUserGestureCallbacks[i]();
    }
    this.onUserGestureCallbacks.length = 0;
  }

  bindDesktopEvents() {
    window.addEventListener('keydown', (e) => {
      this.fireGesture();
      if (e.repeat) return;
      this.keys.add(e.code);

      if (e.code === 'KeyE') this.pendingKeyActions.grab = true;
      if (e.code === 'Space') this.pendingKeyActions.jump = true;
      if (e.code === 'KeyR') this.pendingKeyActions.clearPortals = true;
      if (e.code === 'Escape' || e.code === 'KeyP') this.pendingKeyActions.pause = true;
      if (e.code === 'Backquote') this.pendingKeyActions.debug = true;
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });

    window.addEventListener('mousemove', (e) => {
      const rect = this.canvas.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        this.mouseNdcX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        this.mouseNdcY = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      }
      if (this.pointerLocked) {
        this.mouseDeltaX += e.movementX || 0;
        this.mouseDeltaY += e.movementY || 0;
      }
    });

    this.canvas.addEventListener('mousedown', (e) => {
      this.fireGesture();
      if (e.button === 0) {
        this.mouseDownLeft = true;
        if (this.pointerLocked) {
          this.pendingKeyActions.fireBlue = true;
        }
        this.pendingKeyActions.uiClick = true;
      } else if (e.button === 2) {
        this.mouseDownRight = true;
        if (this.pointerLocked) {
          this.pendingKeyActions.fireOrange = true;
        }
      }
    });

    window.addEventListener('mouseup', (e) => {
      if (e.button === 0) this.mouseDownLeft = false;
      if (e.button === 2) this.mouseDownRight = false;
    });

    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    document.addEventListener('pointerlockchange', () => {
      this.pointerLocked = document.pointerLockElement === this.canvas;
    });
  }

  requestPointerLock() {
    if (this.xr.isPresenting) return;
    if (document.pointerLockElement !== this.canvas && this.canvas.requestPointerLock) {
      try {
        this.canvas.requestPointerLock();
      } catch (_) {}
    }
  }

  exitPointerLock() {
    if (document.pointerLockElement === this.canvas && document.exitPointerLock) {
      try {
        document.exitPointerLock();
      } catch (_) {}
    }
  }

  readGamepad(hand) {
    const src = this.xr.inputSources[hand];
    return src?.gamepad || null;
  }

  getAxis(gp, primaryIdx, fallbackIdx) {
    if (!gp || !gp.axes) return 0;
    const v = gp.axes.length > primaryIdx ? gp.axes[primaryIdx] : (gp.axes[fallbackIdx] || 0);
    return Math.abs(v) > 0.14 ? v : 0;
  }

  isBtnDown(gp, idx, threshold = 0.55) {
    if (!gp || !gp.buttons || !gp.buttons[idx]) return false;
    const b = gp.buttons[idx];
    return Boolean(b.pressed || b.value >= threshold);
  }

  update() {
    const s = this.state;
    s.moveX = 0;
    s.moveY = 0;
    s.turnX = 0;
    s.snapTurnDir = 0;
    s.lookDeltaX = this.mouseDeltaX;
    s.lookDeltaY = this.mouseDeltaY;
    this.mouseDeltaX = 0;
    this.mouseDeltaY = 0;

    if (this.xr.isPresenting) {
      this.fireGesture();
      const leftGp = this.readGamepad('left');
      const rightGp = this.readGamepad('right');

      // Standard xr-standard mapping:
      // axes[2], axes[3] = thumbstick X, Y (fallback axes[0], axes[1])
      // buttons[0] = trigger, buttons[1] = squeeze/grip, buttons[4] = A/X, buttons[5] = B/Y
      s.moveX = this.getAxis(leftGp, 2, 0);
      s.moveY = -this.getAxis(leftGp, 3, 1); // forward positive
      s.turnX = this.getAxis(rightGp, 2, 0);

      const snapLeftNow = s.turnX < -0.65;
      const snapRightNow = s.turnX > 0.65;
      if (snapLeftNow && !this.prevButtons.snapLeft) s.snapTurnDir = -1;
      if (snapRightNow && !this.prevButtons.snapRight) s.snapTurnDir = 1;
      this.prevButtons.snapLeft = snapLeftNow;
      this.prevButtons.snapRight = snapRightNow;

      // Handedness-aware portal firing: Right trigger = blue, Left trigger = orange (swaps if left-handed)
      const blueHandGp = CONFIG.player.handedness === 'left' ? leftGp : rightGp;
      const orangeHandGp = CONFIG.player.handedness === 'left' ? rightGp : leftGp;

      const blueNow = this.isBtnDown(blueHandGp, 0, 0.6);
      const orangeNow = this.isBtnDown(orangeHandGp, 0, 0.6);
      const grabNow = this.isBtnDown(leftGp, 1, 0.55) || this.isBtnDown(rightGp, 1, 0.55);
      const jumpNow = this.isBtnDown(rightGp, 4, 0.5); // A button
      const clearNow = this.isBtnDown(rightGp, 5, 0.5) || this.isBtnDown(leftGp, 5, 0.5); // B or Y
      const pauseNow = this.isBtnDown(leftGp, 4, 0.5); // X button

      s.fireBluePressed = blueNow && !this.prevButtons.fireBlue;
      s.fireOrangePressed = orangeNow && !this.prevButtons.fireOrange;
      s.grabPressed = grabNow && !this.prevButtons.grab;
      s.grabHeld = grabNow;
      s.jumpPressed = jumpNow && !this.prevButtons.jump;
      s.clearPortalsPressed = clearNow && !this.prevButtons.clearPortals;
      s.pausePressed = pauseNow && !this.prevButtons.pause;
      s.uiClickPressed = s.fireBluePressed || s.fireOrangePressed;
      s.debugPressed = false;

      this.prevButtons.fireBlue = blueNow;
      this.prevButtons.fireOrange = orangeNow;
      this.prevButtons.grab = grabNow;
      this.prevButtons.jump = jumpNow;
      this.prevButtons.clearPortals = clearNow;
      this.prevButtons.pause = pauseNow;
    } else {
      // Desktop keyboard + mouse controls
      if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) s.moveY += 1;
      if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) s.moveY -= 1;
      if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) s.moveX += 1;
      if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) s.moveX -= 1;
      const len = Math.hypot(s.moveX, s.moveY);
      if (len > 1) {
        s.moveX /= len;
        s.moveY /= len;
      }

      s.fireBluePressed = this.pendingKeyActions.fireBlue;
      s.fireOrangePressed = this.pendingKeyActions.fireOrange;
      s.grabPressed = this.pendingKeyActions.grab;
      s.grabHeld = this.keys.has('KeyE');
      s.jumpPressed = this.pendingKeyActions.jump;
      s.clearPortalsPressed = this.pendingKeyActions.clearPortals;
      s.pausePressed = this.pendingKeyActions.pause;
      s.debugPressed = this.pendingKeyActions.debug;
      s.uiClickPressed = this.pendingKeyActions.uiClick;

      this.pendingKeyActions.fireBlue = false;
      this.pendingKeyActions.fireOrange = false;
      this.pendingKeyActions.grab = false;
      this.pendingKeyActions.jump = false;
      this.pendingKeyActions.clearPortals = false;
      this.pendingKeyActions.pause = false;
      this.pendingKeyActions.debug = false;
      this.pendingKeyActions.uiClick = false;
    }

    return s;
  }
}
