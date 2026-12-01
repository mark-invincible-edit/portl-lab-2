import GUI from 'lil-gui';
import { CONFIG, createConfigSnapshot } from '../config.js';

/**
 * Debug Tuning Mode (disabled by default).
 * Desktop toggle: Backtick (`) key. VR toggle: Wrist Menu / Pause Settings.
 * Includes live sliders for model scales/offsets/rotations, IK pole vector,
 * portal rendering scales, and a "Copy Config to Clipboard" export action.
 */
export class DebugTuningUI {
  constructor(playerRig, portals, xrManager) {
    this.playerRig = playerRig;
    this.portals = portals;
    this.xr = xrManager;
    this.gui = null;
    this.open = false;
  }

  toggle() {
    CONFIG.debug.enabled = !CONFIG.debug.enabled;
    if (CONFIG.debug.enabled) {
      this.show();
    } else {
      this.hide();
    }
    return CONFIG.debug.enabled;
  }

  show() {
    if (!this.gui) {
      this.buildGui();
    }
    this.gui.show();
    this.open = true;
  }

  hide() {
    if (this.gui) {
      this.gui.hide();
    }
    this.open = false;
  }

  buildGui() {
    const gui = new GUI({ title: 'PORTALLAB // DEBUG TUNING', width: 320 });
    const applyBody = () => this.playerRig.applyPlayerModelTransforms();
    const applyGun = () => this.playerRig.portalGun.applyConfigTransforms(this.xr.isPresenting);
    const applyPortals = () => {
      this.portals.blue.applyDimensions();
      this.portals.orange.applyDimensions();
    };

    const fBody = gui.addFolder('Player Model (playermodel.glb)');
    fBody.add(CONFIG.playerModel, 'scale', 0.5, 1.8, 0.01).onChange(applyBody);
    fBody.add(CONFIG.playerModel.positionOffset, 'x', -0.5, 0.5, 0.01).name('posX').onChange(applyBody);
    fBody.add(CONFIG.playerModel.positionOffset, 'y', -0.5, 0.5, 0.01).name('posY').onChange(applyBody);
    fBody.add(CONFIG.playerModel.positionOffset, 'z', -0.5, 0.5, 0.01).name('posZ').onChange(applyBody);
    fBody.add(CONFIG.playerModel.rotationOffsetDeg, 'y', -180, 180, 1).name('rotY Deg').onChange(applyBody);
    fBody.add(CONFIG.playerModel, 'bodyYawDeadzoneDeg', 0, 60, 1);

    const fGun = gui.addFolder('Portal Gun (portalgun.glb)');
    fGun.add(CONFIG.portalGun, 'scale', 0.4, 2.0, 0.01).onChange(applyGun);
    fGun.add(CONFIG.portalGun.positionOffset, 'x', -0.3, 0.3, 0.005).name('vrPosX').onChange(applyGun);
    fGun.add(CONFIG.portalGun.positionOffset, 'y', -0.3, 0.3, 0.005).name('vrPosY').onChange(applyGun);
    fGun.add(CONFIG.portalGun.positionOffset, 'z', -0.4, 0.3, 0.005).name('vrPosZ').onChange(applyGun);
    fGun.add(CONFIG.portalGun.rotationOffsetDeg, 'x', -180, 180, 1).name('vrRotX').onChange(applyGun);
    fGun.add(CONFIG.portalGun.rotationOffsetDeg, 'y', -180, 180, 1).name('vrRotY').onChange(applyGun);
    fGun.add(CONFIG.portalGun.rotationOffsetDeg, 'z', -180, 180, 1).name('vrRotZ').onChange(applyGun);
    fGun.add(CONFIG.portalGun.muzzleOffset, 'z', -0.6, 0.1, 0.01).name('muzzleZ').onChange(applyGun);

    const fIK = gui.addFolder('Arm IK');
    fIK.add(CONFIG.ik, 'enabled');
    fIK.add(CONFIG.ik, 'elbowPoleOutward', 0.0, 1.5, 0.05);
    fIK.add(CONFIG.ik, 'elbowPoleDownward', -1.5, 0.5, 0.05);
    fIK.add(CONFIG.ik, 'elbowPoleBackward', -1.5, 0.5, 0.05);

    const fPortals = gui.addFolder('Portals');
    fPortals.add(CONFIG.portals, 'width', 0.8, 1.6, 0.05).onChange(applyPortals);
    fPortals.add(CONFIG.portals, 'height', 1.6, 2.6, 0.05).onChange(applyPortals);
    fPortals.add(CONFIG.portals, 'renderTargetScaleVR', 0.35, 1.0, 0.05);
    fPortals.add(CONFIG.portals, 'renderTargetScaleDesktop', 0.4, 1.0, 0.05);
    fPortals.add(CONFIG.portals, 'recursionDepthVR', 1, 2, 1);
    fPortals.add(CONFIG.portals, 'recursionDepthDesktop', 1, 2, 1);

    const actions = {
      copyConfig: async () => {
        const text = `// Paste into src/config.js\n${createConfigSnapshot()}`;
        try {
          await navigator.clipboard.writeText(text);
          console.info('[DebugTuning] Copied configuration snapshot to clipboard.');
        } catch (err) {
          console.info('[DebugTuning] Clipboard unavailable; snapshot printed below:\n' + text);
        }
      }
    };
    gui.add(actions, 'copyConfig').name('Copy Config to Clipboard');
    this.gui = gui;
  }
}
