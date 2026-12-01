import { CONFIG } from '../config.js';

const SAVE_KEY = 'portallab_save_v1';

const DEFAULT_SAVE = {
  unlockedLevelIndex: 1, // 0 = lobby, 1 = chamber01 unlocked by default
  currentLevelId: 'chamber01',
  campaignCompleted: false,
  settings: {
    handedness: CONFIG.player.handedness,
    locomotionReference: CONFIG.player.locomotionReference,
    moveSpeed: CONFIG.player.moveSpeed,
    turnMode: CONFIG.player.turnMode,
    snapTurnAngleDeg: CONFIG.player.snapTurnAngleDeg,
    comfortVignette: CONFIG.player.comfortVignette,
    masterVolume: CONFIG.audio.masterVolume,
    sfxVolume: CONFIG.audio.sfxVolume,
    ambienceVolume: CONFIG.audio.ambienceVolume,
    subtitlesEnabled: CONFIG.audio.subtitlesEnabled
  }
};

export function loadSaveData() {
  try {
    const raw = window.localStorage.getItem(SAVE_KEY);
    if (!raw) {
      return structuredClone(DEFAULT_SAVE);
    }
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') {
      return structuredClone(DEFAULT_SAVE);
    }
    const merged = {
      unlockedLevelIndex: Number.isInteger(parsed.unlockedLevelIndex)
        ? Math.max(1, parsed.unlockedLevelIndex)
        : 1,
      currentLevelId: typeof parsed.currentLevelId === 'string'
        ? parsed.currentLevelId
        : 'chamber01',
      campaignCompleted: Boolean(parsed.campaignCompleted),
      settings: {
        ...DEFAULT_SAVE.settings,
        ...(parsed.settings && typeof parsed.settings === 'object' ? parsed.settings : {})
      }
    };
    applySettingsToConfig(merged.settings);
    return merged;
  } catch (err) {
    console.warn('[Save] Failed to read localStorage, using defaults:', err);
    return structuredClone(DEFAULT_SAVE);
  }
}

export function writeSaveData(saveData) {
  try {
    window.localStorage.setItem(SAVE_KEY, JSON.stringify(saveData));
    return true;
  } catch (err) {
    console.warn('[Save] Failed to write localStorage:', err);
    return false;
  }
}

export function applySettingsToConfig(settings) {
  if (!settings) return;
  if (settings.handedness === 'left' || settings.handedness === 'right') {
    CONFIG.player.handedness = settings.handedness;
  }
  if (settings.locomotionReference === 'head' || settings.locomotionReference === 'controller') {
    CONFIG.player.locomotionReference = settings.locomotionReference;
  }
  if (typeof settings.moveSpeed === 'number' && Number.isFinite(settings.moveSpeed)) {
    CONFIG.player.moveSpeed = Math.min(8, Math.max(2, settings.moveSpeed));
  }
  if (settings.turnMode === 'snap' || settings.turnMode === 'smooth') {
    CONFIG.player.turnMode = settings.turnMode;
  }
  if (typeof settings.snapTurnAngleDeg === 'number' && Number.isFinite(settings.snapTurnAngleDeg)) {
    CONFIG.player.snapTurnAngleDeg = Math.min(90, Math.max(15, settings.snapTurnAngleDeg));
  }
  if (typeof settings.comfortVignette === 'boolean') {
    CONFIG.player.comfortVignette = settings.comfortVignette;
  }
  if (typeof settings.masterVolume === 'number') {
    CONFIG.audio.masterVolume = Math.min(1, Math.max(0, settings.masterVolume));
  }
  if (typeof settings.sfxVolume === 'number') {
    CONFIG.audio.sfxVolume = Math.min(1, Math.max(0, settings.sfxVolume));
  }
  if (typeof settings.ambienceVolume === 'number') {
    CONFIG.audio.ambienceVolume = Math.min(1, Math.max(0, settings.ambienceVolume));
  }
  if (typeof settings.subtitlesEnabled === 'boolean') {
    CONFIG.audio.subtitlesEnabled = settings.subtitlesEnabled;
  }
}

export function captureSettingsFromConfig(saveData) {
  saveData.settings = {
    handedness: CONFIG.player.handedness,
    locomotionReference: CONFIG.player.locomotionReference,
    moveSpeed: CONFIG.player.moveSpeed,
    turnMode: CONFIG.player.turnMode,
    snapTurnAngleDeg: CONFIG.player.snapTurnAngleDeg,
    comfortVignette: CONFIG.player.comfortVignette,
    masterVolume: CONFIG.audio.masterVolume,
    sfxVolume: CONFIG.audio.sfxVolume,
    ambienceVolume: CONFIG.audio.ambienceVolume,
    subtitlesEnabled: CONFIG.audio.subtitlesEnabled
  };
  writeSaveData(saveData);
}
