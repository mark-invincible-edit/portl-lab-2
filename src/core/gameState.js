import { loadSaveData, writeSaveData, captureSettingsFromConfig } from './save.js';

export class GameState {
  constructor(levelOrder) {
    this.levelOrder = levelOrder;
    this.saveData = loadSaveData();
    this.currentLevelId = 'lobby';
    this.currentLevelIndex = 0;
    this.paused = false;
    this.inCinematic = false;
    this.cinematicLockMovement = false;
    this.playerDead = false;
    this.health = 100;
    this.activeCheckpoint = null;
    this.levelElapsed = 0;
    this.flags = new Set();
    this.listeners = new Map();
  }

  on(event, fn) {
    if (!this.listeners.has(event)) this.listeners.set(event, []);
    this.listeners.get(event).push(fn);
  }

  emit(event, payload) {
    const list = this.listeners.get(event);
    if (!list) return;
    for (let i = 0; i < list.length; i++) {
      list[i](payload);
    }
  }

  setLevel(levelId) {
    const idx = this.levelOrder.findIndex((l) => l.id === levelId);
    this.currentLevelId = levelId;
    this.currentLevelIndex = idx >= 0 ? idx : 0;
    this.levelElapsed = 0;
    this.playerDead = false;
    this.health = 100;
    this.flags.clear();
    if (this.currentLevelIndex > 0) {
      if (this.currentLevelIndex > this.saveData.unlockedLevelIndex) {
        this.saveData.unlockedLevelIndex = this.currentLevelIndex;
      }
      this.saveData.currentLevelId = levelId;
      writeSaveData(this.saveData);
    }
    this.emit('levelChanged', { levelId, index: this.currentLevelIndex });
  }

  unlockNextLevel() {
    const nextIdx = Math.min(this.levelOrder.length - 1, this.currentLevelIndex + 1);
    if (nextIdx > this.saveData.unlockedLevelIndex) {
      this.saveData.unlockedLevelIndex = nextIdx;
      writeSaveData(this.saveData);
    }
    return this.levelOrder[nextIdx] || null;
  }

  markCampaignComplete() {
    this.saveData.campaignCompleted = true;
    this.saveData.unlockedLevelIndex = this.levelOrder.length - 1;
    writeSaveData(this.saveData);
    this.emit('campaignCompleted');
  }

  isLevelUnlocked(index) {
    return index <= this.saveData.unlockedLevelIndex;
  }

  setPaused(paused) {
    if (this.paused === paused) return;
    this.paused = paused;
    this.emit('pauseChanged', paused);
  }

  saveSettings() {
    captureSettingsFromConfig(this.saveData);
    this.emit('settingsChanged', this.saveData.settings);
  }
}
