import { CONFIG } from '../config.js';
import { CanvasUIPanel } from './canvasPanel.js';

/**
 * Physical Wall-Mounted Main Menu Console placed inside the Lobby chamber.
 * Views: main | levels | settings | credits
 */
export class MainMenuUI {
  constructor(gameState, levels, callbacks) {
    this.gameState = gameState;
    this.levels = levels;
    this.callbacks = callbacks;
    this.view = 'main';
    this.levelPage = 0;

    this.panel = new CanvasUIPanel({
      width: 2.6,
      height: 1.75,
      pixelWidth: 1024,
      pixelHeight: 690
    });
    this.panel.group.position.set(0, 1.85, -4.35);
    this.redraw();
  }

  redraw() {
    const p = this.panel;
    const save = this.gameState.saveData;

    if (this.view === 'main') {
      p.beginDraw('PORTALLAB // TERMINAL 00', save.campaignCompleted ? 'PROGRAM COMPLETE' : 'STATUS: ACTIVE');
      p.drawTextLine('SPATIAL MANIPULATION TESTING INITIATIVE', 32, 126, '#9ba6b0', 18);

      const hasContinue = save.unlockedLevelIndex > 1;
      p.addButton({
        id: 'start_new',
        label: 'START TESTING PROGRAM',
        rightLabel: 'CHAMBER 01',
        x: 32, y: 162, w: 540, h: 68,
        onClick: () => this.callbacks.onStartLevel('chamber01')
      });
      p.addButton({
        id: 'continue',
        label: 'CONTINUE CAMPAIGN',
        rightLabel: hasContinue ? save.currentLevelId.toUpperCase() : 'LOCKED',
        disabled: !hasContinue,
        accent: 'orange',
        x: 32, y: 244, w: 540, h: 68,
        onClick: () => this.callbacks.onStartLevel(save.currentLevelId || 'chamber01')
      });
      p.addButton({
        id: 'levels',
        label: 'LEVEL SELECTION',
        rightLabel: `${save.unlockedLevelIndex} / ${this.levels.length - 1} UNLOCKED`,
        x: 32, y: 326, w: 540, h: 68,
        onClick: () => { this.view = 'levels'; }
      });
      p.addButton({
        id: 'settings',
        label: 'FACILITY SETTINGS',
        rightLabel: 'VR / AUDIO',
        x: 32, y: 408, w: 540, h: 68,
        onClick: () => { this.view = 'settings'; }
      });
      p.addButton({
        id: 'credits',
        label: 'SYSTEM CREDITS',
        x: 32, y: 490, w: 540, h: 68,
        onClick: () => { this.view = 'credits'; }
      });

      // Right info column
      p.drawTextLine('SUPERVISOR: MORROW', 610, 185, '#eaece8', 21);
      p.drawTextLine('ACT I : 10 TEST CHAMBERS', 610, 228, '#9ba6b0', 18);
      p.drawTextLine('ACT II: TERMINATION + ESCAPE', 610, 260, '#9ba6b0', 18);
      p.drawTextLine('FINAL : CENTRAL CORE', 610, 292, '#9ba6b0', 18);
      p.drawTextLine('AIM AT PANEL + TRIGGER / CLICK', 610, 520, '#f2741f', 17);
      p.finishDraw();
      return;
    }

    if (this.view === 'levels') {
      p.beginDraw('LEVEL SELECTION', `PAGE ${this.levelPage + 1} / 2`);
      const selectable = this.levels.filter((l) => l.id !== 'lobby');
      const perPage = 8;
      const start = this.levelPage * perPage;
      const slice = selectable.slice(start, start + perPage);

      for (let i = 0; i < slice.length; i++) {
        const lvl = slice[i];
        const globalIdx = this.levels.findIndex((x) => x.id === lvl.id);
        const unlocked = this.gameState.isLevelUnlocked(globalIdx);
        const col = i % 2;
        const row = Math.floor(i / 2);
        p.addButton({
          id: `lvl_${lvl.id}`,
          label: lvl.shortTitle || lvl.title,
          rightLabel: unlocked ? 'OPEN' : 'LOCKED',
          disabled: !unlocked,
          accent: globalIdx >= 11 ? 'orange' : 'blue',
          x: 32 + col * 486,
          y: 120 + row * 102,
          w: 468,
          h: 82,
          fontSize: 19,
          onClick: () => this.callbacks.onStartLevel(lvl.id)
        });
      }

      p.addButton({
        id: 'lvl_prev',
        label: '< PREV PAGE',
        disabled: this.levelPage === 0,
        x: 32, y: 580, w: 220, h: 66,
        onClick: () => { this.levelPage = Math.max(0, this.levelPage - 1); }
      });
      p.addButton({
        id: 'lvl_next',
        label: 'NEXT PAGE >',
        disabled: (this.levelPage + 1) * perPage >= selectable.length,
        x: 272, y: 580, w: 220, h: 66,
        onClick: () => { this.levelPage += 1; }
      });
      p.addButton({
        id: 'back_main',
        label: 'BACK',
        accent: 'orange',
        x: 760, y: 580, w: 230, h: 66,
        onClick: () => { this.view = 'main'; }
      });
      p.finishDraw();
      return;
    }

    if (this.view === 'settings') {
      this.drawSettingsView(p, () => { this.view = 'main'; });
      return;
    }

    if (this.view === 'credits') {
      p.beginDraw('SYSTEM CREDITS', 'PORTALLAB');
      p.drawTextLine('PORTALLAB — WEBXR SPATIAL PUZZLE ADVENTURE', 36, 150, '#eaece8', 24);
      p.drawTextLine('ENGINE: THREE.JS ES MODULES + RAPIER3D WASM PHYSICS', 36, 206, '#b8c2cc', 19);
      p.drawTextLine('PORTALS: PER-EYE STEREOSCOPIC OBLIQUE FRUSTUM RENDERING', 36, 246, '#b8c2cc', 19);
      p.drawTextLine('HUMANOID IK: ANALYTIC TWO-BONE ARM IK + PROCEDURAL WALK', 36, 286, '#b8c2cc', 19);
      p.drawTextLine('AUDIO: WEBAUDIO POSITIONAL MIXER + SYNTHETIC FALLBACKS', 36, 326, '#b8c2cc', 19);
      p.drawTextLine('ORIGINAL NARRATIVE & ANTAGONIST: MORROW SUPERVISORY AI', 36, 366, '#f2741f', 19);
      p.addButton({
        id: 'back_credits',
        label: 'RETURN TO MENU',
        x: 36, y: 560, w: 320, h: 72,
        onClick: () => { this.view = 'main'; }
      });
      p.finishDraw();
    }
  }

  drawSettingsView(p, onBack) {
    p.beginDraw('FACILITY SETTINGS', 'SAVED AUTOMATICALLY');

    const cycle = (arr, cur) => arr[(arr.indexOf(cur) + 1) % arr.length];

    p.addButton({
      id: 'set_turn',
      label: 'TURNING MODE',
      rightLabel: CONFIG.player.turnMode.toUpperCase(),
      x: 32, y: 120, w: 465, h: 72,
      onClick: () => {
        CONFIG.player.turnMode = CONFIG.player.turnMode === 'snap' ? 'smooth' : 'snap';
        this.gameState.saveSettings();
      }
    });
    p.addButton({
      id: 'set_snap_angle',
      label: 'SNAP TURN ANGLE',
      rightLabel: `${CONFIG.player.snapTurnAngleDeg} DEG`,
      x: 525, y: 120, w: 465, h: 72,
      onClick: () => {
        CONFIG.player.snapTurnAngleDeg = cycle([15, 30, 45, 60], CONFIG.player.snapTurnAngleDeg);
        this.gameState.saveSettings();
      }
    });
    p.addButton({
      id: 'set_hand',
      label: 'GUN HANDEDNESS',
      rightLabel: CONFIG.player.handedness.toUpperCase(),
      x: 32, y: 210, w: 465, h: 72,
      onClick: () => {
        CONFIG.player.handedness = CONFIG.player.handedness === 'right' ? 'left' : 'right';
        this.gameState.saveSettings();
        this.callbacks.onHandednessChanged();
      }
    });
    p.addButton({
      id: 'set_vig',
      label: 'COMFORT VIGNETTE',
      rightLabel: CONFIG.player.comfortVignette ? 'ON' : 'OFF',
      x: 525, y: 210, w: 465, h: 72,
      onClick: () => {
        CONFIG.player.comfortVignette = !CONFIG.player.comfortVignette;
        this.gameState.saveSettings();
      }
    });
    p.addButton({
      id: 'set_speed',
      label: 'MOVE SPEED',
      rightLabel: `${CONFIG.player.moveSpeed.toFixed(1)} M/S`,
      x: 32, y: 300, w: 465, h: 72,
      onClick: () => {
        CONFIG.player.moveSpeed = cycle([3.5, 4.6, 5.6], CONFIG.player.moveSpeed);
        this.gameState.saveSettings();
      }
    });
    p.addButton({
      id: 'set_loco_ref',
      label: 'MOVE DIRECTION',
      rightLabel: CONFIG.player.locomotionReference.toUpperCase(),
      x: 525, y: 300, w: 465, h: 72,
      onClick: () => {
        CONFIG.player.locomotionReference = CONFIG.player.locomotionReference === 'head' ? 'controller' : 'head';
        this.gameState.saveSettings();
      }
    });
    p.addButton({
      id: 'set_master',
      label: 'MASTER VOLUME',
      rightLabel: `${Math.round(CONFIG.audio.masterVolume * 100)}%`,
      x: 32, y: 390, w: 465, h: 72,
      onClick: () => {
        CONFIG.audio.masterVolume = cycle([0.0, 0.35, 0.65, 0.85, 1.0], Math.round(CONFIG.audio.masterVolume * 100) / 100);
        this.gameState.saveSettings();
      }
    });
    p.addButton({
      id: 'set_sfx',
      label: 'SFX VOLUME',
      rightLabel: `${Math.round(CONFIG.audio.sfxVolume * 100)}%`,
      x: 525, y: 390, w: 465, h: 72,
      onClick: () => {
        CONFIG.audio.sfxVolume = cycle([0.0, 0.4, 0.7, 0.9, 1.0], Math.round(CONFIG.audio.sfxVolume * 100) / 100);
        this.gameState.saveSettings();
      }
    });
    p.addButton({
      id: 'set_amb',
      label: 'AMBIENCE VOLUME',
      rightLabel: `${Math.round(CONFIG.audio.ambienceVolume * 100)}%`,
      x: 32, y: 480, w: 465, h: 72,
      onClick: () => {
        CONFIG.audio.ambienceVolume = cycle([0.0, 0.3, 0.55, 0.8, 1.0], Math.round(CONFIG.audio.ambienceVolume * 100) / 100);
        this.gameState.saveSettings();
      }
    });
    p.addButton({
      id: 'set_subs',
      label: 'SUBTITLES',
      rightLabel: CONFIG.audio.subtitlesEnabled ? 'ON' : 'OFF',
      x: 525, y: 480, w: 465, h: 72,
      onClick: () => {
        CONFIG.audio.subtitlesEnabled = !CONFIG.audio.subtitlesEnabled;
        this.gameState.saveSettings();
      }
    });

    p.addButton({
      id: 'set_back',
      label: 'BACK',
      accent: 'orange',
      x: 760, y: 580, w: 230, h: 66,
      onClick: onBack
    });
    p.finishDraw();
  }
}
