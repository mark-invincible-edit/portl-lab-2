import { CONFIG } from '../config.js';
import { CanvasUIPanel } from './canvasPanel.js';

/**
 * Compact 3D Wrist Panel attached to the non-gun VR controller.
 * Displays current chamber, blue/orange portal status, restart, settings/pause, and debug toggle.
 */
export class WristMenuUI {
  constructor(callbacks) {
    this.callbacks = callbacks;
    this.levelTitle = 'LOBBY';
    this.blueOpen = false;
    this.orangeOpen = false;

    this.panel = new CanvasUIPanel({
      width: 0.24,
      height: 0.16,
      pixelWidth: 512,
      pixelHeight: 340
    });
    this.panel.group.position.set(0.0, 0.07, 0.04);
    this.panel.group.rotation.set(-0.65, 0, 0);
    this.panel.setOpen(false, true);
    this.redraw();
  }

  attachToOffHand(xrManager) {
    const offHand = xrManager.getOffHand();
    const grip = xrManager.getGrip(offHand);
    if (grip && xrManager.isPresenting) {
      grip.add(this.panel.group);
      this.panel.setOpen(true, true);
    } else {
      this.panel.setOpen(false, true);
    }
  }

  updateStatus(levelTitle, blueOpen, orangeOpen) {
    if (this.levelTitle !== levelTitle || this.blueOpen !== blueOpen || this.orangeOpen !== orangeOpen) {
      this.levelTitle = levelTitle;
      this.blueOpen = blueOpen;
      this.orangeOpen = orangeOpen;
      this.redraw();
    }
  }

  redraw() {
    const p = this.panel;
    p.beginDraw('WRIST // HUD', this.levelTitle.slice(0, 14));

    const ctx = p.ctx;
    // Portal placement status boxes
    ctx.fillStyle = this.blueOpen ? '#0099e5' : '#232a30';
    ctx.fillRect(24, 110, 220, 48);
    ctx.strokeStyle = '#0099e5';
    ctx.lineWidth = 3;
    ctx.strokeRect(24, 110, 220, 48);
    p.drawTextLine(this.blueOpen ? 'BLUE: OPEN' : 'BLUE: ---', 134, 134, this.blueOpen ? '#111518' : '#7f8c96', 20, 'center');

    ctx.fillStyle = this.orangeOpen ? '#f2741f' : '#232a30';
    ctx.fillRect(268, 110, 220, 48);
    ctx.strokeStyle = '#f2741f';
    ctx.lineWidth = 3;
    ctx.strokeRect(268, 110, 220, 48);
    p.drawTextLine(this.orangeOpen ? 'ORANGE: OPEN' : 'ORANGE: ---', 378, 134, this.orangeOpen ? '#111518' : '#7f8c96', 20, 'center');

    p.addButton({
      id: 'w_restart',
      label: 'RESTART',
      align: 'center',
      fontSize: 20,
      x: 24, y: 178, w: 220, h: 64,
      onClick: () => this.callbacks.onRestartCheckpoint()
    });
    p.addButton({
      id: 'w_pause',
      label: 'SETTINGS',
      align: 'center',
      fontSize: 20,
      x: 268, y: 178, w: 220, h: 64,
      onClick: () => this.callbacks.onOpenPause()
    });
    p.addButton({
      id: 'w_debug',
      label: `DEBUG TUNING: ${CONFIG.debug.enabled ? 'ON' : 'OFF'}`,
      align: 'center',
      accent: 'orange',
      fontSize: 18,
      x: 24, y: 256, w: 464, h: 58,
      onClick: () => this.callbacks.onToggleDebug()
    });

    p.finishDraw();
  }
}
