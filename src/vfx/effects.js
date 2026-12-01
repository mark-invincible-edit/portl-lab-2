import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { ParticlePool } from './particlePool.js';
import { PortalBeamPool } from './portalVfx.js';
import { DecalPool } from './decals.js';

/**
 * Unified VFX Facade coordinating pooled sparks, smoke, portal beams,
 * scorch decals, fizzler disintegration, turret fire, and boss damage bursts.
 */
export class VFXManager {
  constructor(scene, assets) {
    this.scene = scene;
    const halfMax = Math.floor(CONFIG.vfx.maxParticles * 0.5);
    this.sparks = new ParticlePool(scene, assets.getTexture('vfx_spark_sprite'), halfMax, true);
    this.smoke = new ParticlePool(scene, assets.getTexture('vfx_smoke_sprite'), halfMax, false);
    this.beams = new PortalBeamPool(scene, 10);
    this.decals = new DecalPool(scene, assets);

    this._vel = new THREE.Vector3();
    this._pos = new THREE.Vector3();
  }

  spawnPortalBeam(start, end, colorHex) {
    this.beams.spawn(start, end, colorHex, CONFIG.vfx.beamDuration);
  }

  spawnTurretTracer(start, end) {
    this.beams.spawn(start, end, 0xff3b2f, 0.09);
  }

  spawnPortalBurst(center, colorHex, count = 14) {
    const n = Math.max(4, Math.round(count * CONFIG.vfx.intensity));
    for (let i = 0; i < n; i++) {
      this._vel.set(
        (Math.random() - 0.5) * 4.5,
        (Math.random() - 0.3) * 4.5,
        (Math.random() - 0.5) * 4.5
      );
      this.sparks.spawn(center, this._vel, colorHex, 0.35 + Math.random() * 0.25, -2.0);
    }
  }

  spawnRejectSparks(point, normal, colorHex) {
    const n = Math.max(6, Math.round(16 * CONFIG.vfx.intensity));
    for (let i = 0; i < n; i++) {
      this._vel.set(
        normal.x * (2.5 + Math.random() * 3.0) + (Math.random() - 0.5) * 3.2,
        normal.y * (2.5 + Math.random() * 3.0) + (Math.random() - 0.2) * 3.2,
        normal.z * (2.5 + Math.random() * 3.0) + (Math.random() - 0.5) * 3.2
      );
      this.sparks.spawn(point, this._vel, i % 3 === 0 ? 0xffffff : colorHex, 0.28 + Math.random() * 0.2, -9.8);
    }
  }

  spawnFizzleBurst(center) {
    for (let i = 0; i < 18; i++) {
      this._pos.set(
        center.x + (Math.random() - 0.5) * 0.6,
        center.y + (Math.random() - 0.5) * 0.6,
        center.z + (Math.random() - 0.5) * 0.6
      );
      this._vel.set((Math.random() - 0.5) * 2.4, 1.2 + Math.random() * 2.5, (Math.random() - 0.5) * 2.4);
      this.sparks.spawn(this._pos, this._vel, 0x66ccff, 0.55 + Math.random() * 0.3, -1.2);
      if (i % 2 === 0) {
        this.smoke.spawn(this._pos, this._vel.multiplyScalar(0.5), 0x8ea0b0, 0.75, 0.6);
      }
    }
  }

  spawnBossExplosion(center) {
    for (let i = 0; i < 28; i++) {
      this._vel.set(
        (Math.random() - 0.5) * 9.0,
        1.5 + Math.random() * 6.0,
        (Math.random() - 0.5) * 9.0
      );
      this.sparks.spawn(center, this._vel, i % 2 === 0 ? 0xf2741f : 0xffd27a, 0.6 + Math.random() * 0.45, -8.0);
    }
    for (let i = 0; i < 16; i++) {
      this._vel.set((Math.random() - 0.5) * 3.5, 1.5 + Math.random() * 2.8, (Math.random() - 0.5) * 3.5);
      this.smoke.spawn(center, this._vel, 0x454b52, 1.1 + Math.random() * 0.6, 0.8);
    }
  }

  spawnScorchDecal(point, normal, scale = 1.0) {
    this.decals.spawn(point, normal, scale);
  }

  update(dt) {
    this.sparks.update(dt);
    this.smoke.update(dt);
    this.beams.update(dt);
  }

  clear() {
    this.sparks.clear();
    this.smoke.clear();
    this.beams.clear();
    this.decals.clear();
  }
}
