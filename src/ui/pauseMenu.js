import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { CanvasUIPanel } from './canvasPanel.js';

/**
 * Floating 3D Pause Menu spawned in front of the player camera on X / ESC.
 */
export class PauseMenuUI {
  constructor(gameState, callbacks) {
    this.gameState = gameState;
    this.callbacks = callbacks;
    this.view = 'main';

    this.panel = new CanvasUIPanel({
      width: 1.55,
      height: 1.12,
      pixelWidth: 880,
      pixelHeight: 636
    });
    this.panel.setOpen(false, true);

    this._headPos = new THREE.Vector3();
    this._headDir = new THREE.Vector3();
  }

  openInFrontOfCamera(camera) {
    this.view = 'main';
    camera.getWorldPosition(this._headPos);
    camera.getWorldDirection(this._headDir);
    this._headDir.y = 0;
    if (this._headDir.lengthSq() < 1e-4) this._headDir.set(0, 0, -1);
    this._headDir.normalize();

    this.panel.group.position
      .copy(this._headPos)
      .addScaledVector(this._headDir, 1.85);
    this.panel.group.position.y = Math.max(1.05, this._headPos.y - 0.08);
    this.panel.group.lookAt(this._headPos.x, this.panel.group.position.y, this._headPos.z);

    this.redraw();
    this.panel.setOpen(true, false);
  }

  close() {
    this.panel.setOpen(false, false);
  }

  redraw() {
    const p = this.panel;
    if (this.view === 'main') {
      p.beginDraw('PAUSED // TESTING SUSPENDED', this.gameState.currentLevelId.toUpperCase());
      p.addButton({
        id: 'resume',
        label: 'RESUME',
        x: 44, y: 128, w: 792, h: 78,
        onClick: () => this.callbacks.onResume()
      });
      p.addButton({
        id: 'checkpoint',
        label: 'RESTART CHECKPOINT',
        x: 44, y: 222, w: 792, h: 78,
        onClick: () => this.callbacks.onRestartCheckpoint()
      });
      p.addButton({
        id: 'chamber',
        label: 'RESTART CHAMBER',
        x: 44, y: 316, w: 792, h: 78,
        onClick: () => this.callbacks.onRestartChamber()
      });
      p.addButton({
        id: 'settings',
        label: 'SETTINGS',
        x: 44, y: 410, w: 792, h: 78,
        onClick: () => { this.view = 'settings'; }
      });
      p.addButton({
        id: 'main_menu',
        label: 'RETURN TO MAIN MENU',
        accent: 'orange',
        x: 44, y: 504, w: 792, h: 78,
        onClick: () => this.callbacks.onMainMenu()
      });
      p.finishDraw();
      return;
    }

    // Settings view inside Pause Menu
    const cycle = (arr, cur) => arr[(arr.indexOf(cur) + 1) % arr.length];
    p.beginDraw('PAUSE // SETTINGS', 'APPLIED IMMEDIATELY');
    p.addButton({
      id: 'p_turn',
      label: 'TURNING',
      rightLabel: `${CONFIG.player.turnMode.toUpperCase()} (${CONFIG.player.snapTurnAngleDeg}D)`,
      x: 36, y: 120, w: 392, h: 74,
      onClick: () => {
        CONFIG.player.turnMode = CONFIG.player.turnMode === 'snap' ? 'smooth' : 'snap';
        this.gameState.saveSettings();
      }
    });
    p.addButton({
      id: 'p_vig',
      label: 'VIGNETTE',
      rightLabel: CONFIG.player.comfortVignette ? 'ON' : 'OFF',
      x: 452, y: 120, w: 392, h: 74,
      onClick: () => {
        CONFIG.player.comfortVignette = !CONFIG.player.comfortVignette;
        this.gameState.saveSettings();
      }
    });
    p.addButton({
      id: 'p_hand',
      label: 'GUN HAND',
      rightLabel: CONFIG.player.handedness.toUpperCase(),
      x: 36, y: 214, w: 392, h: 74,
      onClick: () => {
        CONFIG.player.handedness = CONFIG.player.handedness === 'right' ? 'left' : 'right';
        this.gameState.saveSettings();
        this.callbacks.onHandednessChanged();
      }
    });
    p.addButton({
      id: 'p_master',
      label: 'MASTER VOL',
      rightLabel: `${Math.round(CONFIG.audio.masterVolume * 100)}%`,
      x: 452, y: 214, w: 392, h: 74,
      onClick: () => {
        CONFIG.audio.masterVolume = cycle([0, 0.4, 0.7, 0.85, 1.0], Math.round(CONFIG.audio.masterVolume * 100) / 100);
        this.gameState.saveSettings();
      }
    });
    p.addButton({
      id: 'p_sfx',
      label: 'SFX VOL',
      rightLabel: `${Math.round(CONFIG.audio.sfxVolume * 100)}%`,
      x: 36, y: 308, w: 392, h: 74,
      onClick: () => {
        CONFIG.audio.sfxVolume = cycle([0, 0.4, 0.7, 0.9, 1.0], Math.round(CONFIG.audio.sfxVolume * 100) / 100);
        this.gameState.saveSettings();
      }
    });
    p.addButton({
      id: 'p_amb',
      label: 'AMBIENCE VOL',
      rightLabel: `${Math.round(CONFIG.audio.ambienceVolume * 100)}%`,
      x: 452, y: 308, w: 392, h: 74,
      onClick: () => {
        CONFIG.audio.ambienceVolume = cycle([0, 0.3, 0.55, 0.8, 1.0], Math.round(CONFIG.audio.ambienceVolume * 100) / 100);
        this.gameState.saveSettings();
      }
    });
    p.addButton({
      id: 'p_subs',
      label: 'SUBTITLES',
      rightLabel: CONFIG.audio.subtitlesEnabled ? 'ON' : 'OFF',
      x: 36, y: 402, w: 392, h: 74,
      onClick: () => {
        CONFIG.audio.subtitlesEnabled = !CONFIG.audio.subtitlesEnabled;
        this.gameState.saveSettings();
      }
    });
    p.addButton({
      id: 'p_debug',
      label: 'DEBUG MODE',
      rightLabel: CONFIG.debug.enabled ? 'ON' : 'OFF',
      x: 452, y: 402, w: 392, h: 74,
      onClick: () => this.callbacks.onToggleDebug()
    });
    p.addButton({
      id: 'p_back',
      label: 'BACK',
      accent: 'orange',
      x: 36, y: 520, w: 280, h: 72,
      onClick: () => { this.view = 'main'; }
    });
    p.finishDraw();
  }
}
