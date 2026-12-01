import * as THREE from 'three';
import { CONFIG } from '../config.js';

export const SOUND_MANIFEST = {
  portal_fire_blue: { file: 'portal_fire_blue.mp3', loop: false, group: 'sfx' },
  portal_fire_orange: { file: 'portal_fire_orange.mp3', loop: false, group: 'sfx' },
  portal_open: { file: 'portal_open.mp3', loop: false, group: 'sfx' },
  portal_close: { file: 'portal_close.mp3', loop: false, group: 'sfx' },
  portal_reject: { file: 'portal_reject.mp3', loop: false, group: 'sfx' },
  portal_enter: { file: 'portal_enter.mp3', loop: false, group: 'sfx' },
  cube_pickup: { file: 'cube_pickup.mp3', loop: false, group: 'sfx' },
  cube_impact: { file: 'cube_impact.mp3', loop: false, group: 'sfx' },
  button_press: { file: 'button_press.mp3', loop: false, group: 'sfx' },
  button_release: { file: 'button_release.mp3', loop: false, group: 'sfx' },
  door_move: { file: 'door_move.mp3', loop: false, group: 'sfx' },
  fizzler_disintegrate: { file: 'fizzler_disintegrate.mp3', loop: false, group: 'sfx' },
  laser_hum: { file: 'laser_hum.mp3', loop: true, group: 'sfx' },
  turret_alert: { file: 'turret_alert.mp3', loop: false, group: 'sfx' },
  turret_fire: { file: 'turret_fire.mp3', loop: false, group: 'sfx' },
  turret_disable: { file: 'turret_disable.mp3', loop: false, group: 'sfx' },
  footstep: { file: 'footstep.mp3', loop: false, group: 'sfx' },
  alarm_security: { file: 'alarm_security.mp3', loop: true, group: 'sfx' },
  ambience_lab: { file: 'ambience_lab.mp3', loop: true, group: 'ambience' },
  ambience_industrial: { file: 'ambience_industrial.mp3', loop: true, group: 'ambience' },
  ambience_outside: { file: 'ambience_outside.mp3', loop: true, group: 'ambience' },
  boss_damage: { file: 'boss_damage.mp3', loop: false, group: 'sfx' },
  elevator_ride: { file: 'elevator_ride.mp3', loop: true, group: 'ambience' },
  ui_click: { file: 'ui_click.mp3', loop: false, group: 'sfx' }
};

export class AudioManager {
  constructor(camera) {
    this.camera = camera;
    this.ctx = null;
    this.masterGain = null;
    this.sfxGain = null;
    this.ambienceGain = null;
    this.voiceGain = null;

    this.buffers = new Map();
    this.activeAmbience = null;
    this.activeAmbienceKey = null;
    this.activeAlarm = null;
    this.initialized = false;
    this.loadingStarted = false;

    this._listenerPos = new THREE.Vector3();
    this._listenerForward = new THREE.Vector3();
    this._listenerUp = new THREE.Vector3();
  }

  ensureContext() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return true;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return false;

    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.sfxGain = this.ctx.createGain();
    this.ambienceGain = this.ctx.createGain();
    this.voiceGain = this.ctx.createGain();

    this.sfxGain.connect(this.masterGain);
    this.ambienceGain.connect(this.masterGain);
    this.voiceGain.connect(this.masterGain);
    this.masterGain.connect(this.ctx.destination);

    this.applyVolumes();
    this.initialized = true;

    if (!this.loadingStarted) {
      this.loadingStarted = true;
      this.preloadOptionalMp3s();
    }
    return true;
  }

  applyVolumes() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.setTargetAtTime(CONFIG.audio.masterVolume, now, 0.03);
    this.sfxGain.gain.setTargetAtTime(CONFIG.audio.sfxVolume, now, 0.03);
    this.ambienceGain.gain.setTargetAtTime(CONFIG.audio.ambienceVolume, now, 0.03);
    this.voiceGain.gain.setTargetAtTime(CONFIG.audio.voiceVolume, now, 0.03);
  }

  async preloadOptionalMp3s() {
    // Load any supplied MP3 files quietly; missing ones automatically use WebAudio synthesis
    const entries = Object.entries(SOUND_MANIFEST);
    await Promise.all(entries.map(async ([key, def]) => {
      try {
        const resp = await fetch(`${CONFIG.assets.soundsPath}${def.file}`);
        if (!resp.ok) return;
        const arr = await resp.arrayBuffer();
        if (!this.ctx) return;
        const decoded = await this.ctx.decodeAudioData(arr);
        this.buffers.set(key, decoded);
      } catch (_) {
        // Silent fallback to procedural WebAudio synthesis
      }
    }));
  }

  updateListener() {
    if (!this.ctx || !this.camera) return;
    const listener = this.ctx.listener;
    this.camera.getWorldPosition(this._listenerPos);
    this.camera.getWorldDirection(this._listenerForward);
    this._listenerUp.set(0, 1, 0).applyQuaternion(this.camera.getWorldQuaternion(new THREE.Quaternion())).normalize();

    if (listener.positionX) {
      listener.positionX.value = this._listenerPos.x;
      listener.positionY.value = this._listenerPos.y;
      listener.positionZ.value = this._listenerPos.z;
      listener.forwardX.value = this._listenerForward.x;
      listener.forwardY.value = this._listenerForward.y;
      listener.forwardZ.value = this._listenerForward.z;
      listener.upX.value = this._listenerUp.x;
      listener.upY.value = this._listenerUp.y;
      listener.upZ.value = this._listenerUp.z;
    }
  }

  createPanner(position) {
    if (!position || !this.ctx) return null;
    const panner = this.ctx.createPanner();
    panner.panningModel = 'HRTF';
    panner.distanceModel = 'inverse';
    panner.refDistance = 1.5;
    panner.maxDistance = 42;
    panner.rolloffFactor = 1.1;
    panner.positionX.value = position.x;
    panner.positionY.value = position.y;
    panner.positionZ.value = position.z;
    return panner;
  }

  play(key, position = null, volume = 1.0) {
    if (!this.ensureContext()) return;
    const def = SOUND_MANIFEST[key];
    const targetBus = def?.group === 'ambience' ? this.ambienceGain : this.sfxGain;

    if (this.buffers.has(key)) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.buffers.get(key);
      src.loop = Boolean(def?.loop);
      const gain = this.ctx.createGain();
      gain.gain.value = volume;

      const panner = this.createPanner(position);
      if (panner) {
        src.connect(gain);
        gain.connect(panner);
        panner.connect(targetBus);
      } else {
        src.connect(gain);
        gain.connect(targetBus);
      }
      src.start();
      return src;
    }

    this.playSynthFallback(key, position, volume, targetBus);
    return null;
  }

  setAmbience(key) {
    if (this.activeAmbienceKey === key) return;
    this.stopAmbience();
    this.activeAmbienceKey = key;
    if (!key || !this.ensureContext()) return;

    if (this.buffers.has(key)) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.buffers.get(key);
      src.loop = true;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, this.ctx.currentTime);
      g.gain.linearRampToValueAtTime(0.55, this.ctx.currentTime + 1.0);
      src.connect(g);
      g.connect(this.ambienceGain);
      src.start();
      this.activeAmbience = { stop: () => { try { src.stop(); } catch (_) {} } };
      return;
    }

    // Procedural WebAudio ambient bed
    const oscA = this.ctx.createOscillator();
    const oscB = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    if (key === 'ambience_industrial' || key === 'elevator_ride') {
      oscA.type = 'sawtooth';
      oscA.frequency.value = key === 'elevator_ride' ? 68 : 48;
      oscB.type = 'triangle';
      oscB.frequency.value = key === 'elevator_ride' ? 102 : 73;
      filter.type = 'lowpass';
      filter.frequency.value = 180;
    } else if (key === 'ambience_outside') {
      oscA.type = 'sine';
      oscA.frequency.value = 196;
      oscB.type = 'sine';
      oscB.frequency.value = 294;
      filter.type = 'lowpass';
      filter.frequency.value = 420;
    } else {
      oscA.type = 'sine';
      oscA.frequency.value = 58;
      oscB.type = 'triangle';
      oscB.frequency.value = 116;
      filter.type = 'lowpass';
      filter.frequency.value = 160;
    }

    gain.gain.setValueAtTime(0.001, this.ctx.currentTime);
    gain.gain.linearRampToValueAtTime(key === 'ambience_outside' ? 0.04 : 0.09, this.ctx.currentTime + 1.2);

    oscA.connect(filter);
    oscB.connect(filter);
    filter.connect(gain);
    gain.connect(this.ambienceGain);
    oscA.start();
    oscB.start();

    this.activeAmbience = {
      stop: () => {
        try {
          oscA.stop();
          oscB.stop();
        } catch (_) {}
      }
    };
  }

  stopAmbience() {
    if (this.activeAmbience) {
      this.activeAmbience.stop();
      this.activeAmbience = null;
    }
    this.activeAmbienceKey = null;
  }

  setAlarm(active) {
    if (active && !this.activeAlarm && this.ensureContext()) {
      const interval = window.setInterval(() => {
        if (!this.ctx || this.ctx.state !== 'running') return;
        this.playSynthTone(620, 440, 0.35, 'sawtooth', 0.14, this.sfxGain, null);
      }, 1500);
      this.activeAlarm = { stop: () => window.clearInterval(interval) };
    } else if (!active && this.activeAlarm) {
      this.activeAlarm.stop();
      this.activeAlarm = null;
    }
  }

  /**
   * Generates a distinct, calm synthetic robotic cadence for MORROW dialogue
   * when external voice audio files are not supplied.
   */
  playMorrowVoiceCadence(text, mood = 'clinical') {
    if (!this.ensureContext()) return;
    const now = this.ctx.currentTime;
    const syllables = Math.min(18, Math.max(4, Math.floor(text.length / 8)));
    const baseFreq = mood === 'hostile' ? 145 : mood === 'glitch' ? 115 : 178;

    for (let i = 0; i < syllables; i++) {
      const t = now + i * 0.105;
      const osc = this.ctx.createOscillator();
      const mod = this.ctx.createOscillator();
      const modGain = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      osc.type = mood === 'hostile' ? 'sawtooth' : 'triangle';
      const pitchStep = ((text.charCodeAt(i * 4 % text.length) || 65) % 9) - 4;
      const f = baseFreq + pitchStep * (mood === 'glitch' ? 19 : 7);
      osc.frequency.setValueAtTime(f, t);

      mod.type = 'sine';
      mod.frequency.setValueAtTime(mood === 'glitch' ? 58 : 34, t);
      modGain.gain.setValueAtTime(mood === 'hostile' ? 28 : 14, t);
      mod.connect(modGain);
      modGain.connect(osc.frequency);

      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(920 + (i % 3) * 260, t);
      filter.Q.value = 3.2;

      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.11, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.095);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.voiceGain);

      osc.start(t);
      mod.start(t);
      osc.stop(t + 0.1);
      mod.stop(t + 0.1);
    }
  }

  playSynthTone(fStart, fEnd, dur, type, vol, bus, position) {
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(fStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, fEnd), now + dur);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    const panner = this.createPanner(position);
    osc.connect(gain);
    if (panner) {
      gain.connect(panner);
      panner.connect(bus);
    } else {
      gain.connect(bus);
    }
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  playNoiseBurst(dur, filterFreq, vol, bus, position) {
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    const gain = this.ctx.createGain();
    gain.gain.value = vol;

    const panner = this.createPanner(position);
    src.connect(filter);
    filter.connect(gain);
    if (panner) {
      gain.connect(panner);
      panner.connect(bus);
    } else {
      gain.connect(bus);
    }
    src.start();
  }

  playSynthFallback(key, position, volume, bus) {
    const v = 0.25 * volume;
    switch (key) {
      case 'portal_fire_blue':
        this.playSynthTone(620, 180, 0.28, 'sine', v, bus, position);
        this.playSynthTone(940, 320, 0.18, 'triangle', v * 0.6, bus, position);
        break;
      case 'portal_fire_orange':
        this.playSynthTone(460, 140, 0.3, 'sine', v, bus, position);
        this.playSynthTone(720, 240, 0.2, 'triangle', v * 0.6, bus, position);
        break;
      case 'portal_open':
        this.playSynthTone(240, 560, 0.35, 'sine', v * 0.9, bus, position);
        this.playNoiseBurst(0.24, 1200, v * 0.4, bus, position);
        break;
      case 'portal_close':
        this.playSynthTone(480, 95, 0.28, 'triangle', v * 0.85, bus, position);
        break;
      case 'portal_reject':
        this.playSynthTone(220, 130, 0.16, 'sawtooth', v * 0.7, bus, position);
        this.playNoiseBurst(0.14, 2400, v * 0.5, bus, position);
        break;
      case 'portal_enter':
        this.playSynthTone(180, 420, 0.22, 'sine', v * 0.85, bus, position);
        this.playNoiseBurst(0.18, 900, v * 0.45, bus, position);
        break;
      case 'cube_pickup':
        this.playSynthTone(260, 390, 0.14, 'triangle', v * 0.65, bus, position);
        break;
      case 'cube_impact':
        this.playSynthTone(125, 48, 0.18, 'triangle', v * 0.85, bus, position);
        this.playNoiseBurst(0.08, 420, v * 0.45, bus, position);
        break;
      case 'button_press':
        this.playSynthTone(310, 520, 0.22, 'square', v * 0.45, bus, position);
        break;
      case 'button_release':
        this.playSynthTone(460, 240, 0.2, 'square', v * 0.35, bus, position);
        break;
      case 'door_move':
        this.playSynthTone(110, 82, 0.55, 'sawtooth', v * 0.45, bus, position);
        this.playNoiseBurst(0.45, 520, v * 0.3, bus, position);
        break;
      case 'fizzler_disintegrate':
        this.playSynthTone(980, 140, 0.5, 'sawtooth', v * 0.65, bus, position);
        this.playNoiseBurst(0.45, 3200, v * 0.55, bus, position);
        break;
      case 'turret_alert':
        this.playSynthTone(780, 1080, 0.18, 'square', v * 0.45, bus, position);
        break;
      case 'turret_fire':
        this.playSynthTone(440, 120, 0.1, 'sawtooth', v * 0.55, bus, position);
        this.playNoiseBurst(0.08, 1800, v * 0.45, bus, position);
        break;
      case 'turret_disable':
        this.playSynthTone(620, 85, 0.65, 'sawtooth', v * 0.6, bus, position);
        break;
      case 'boss_damage':
        this.playSynthTone(160, 42, 0.85, 'sawtooth', v * 1.1, bus, position);
        this.playNoiseBurst(0.75, 650, v * 0.85, bus, position);
        break;
      case 'footstep':
        this.playNoiseBurst(0.07, 460, v * 0.32, bus, position);
        break;
      case 'ui_click':
        this.playSynthTone(840, 620, 0.05, 'triangle', v * 0.55, bus, position);
        break;
      default:
        this.playSynthTone(360, 280, 0.12, 'sine', v * 0.5, bus, position);
        break;
    }
  }
}
