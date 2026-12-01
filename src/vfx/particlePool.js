import * as THREE from 'three';
import { CONFIG } from '../config.js';

/**
 * Pooled GPU Points Particle System using manifest PNG sprites.
 * Zero object allocation during gameplay updates.
 */
export class ParticlePool {
  constructor(scene, texture, maxCount = 128, additive = true) {
    this.maxCount = maxCount;
    this.cursor = 0;

    this.positions = new Float32Array(maxCount * 3);
    this.colors = new Float32Array(maxCount * 3);
    this.velocities = new Float32Array(maxCount * 3);
    this.ages = new Float32Array(maxCount);
    this.lifetimes = new Float32Array(maxCount);
    this.gravities = new Float32Array(maxCount);

    for (let i = 0; i < maxCount; i++) {
      this.ages[i] = 999;
      this.lifetimes[i] = 1;
      this.positions[i * 3 + 1] = -9999;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(this.colors, 3));

    const mat = new THREE.PointsMaterial({
      size: additive ? 0.22 : 0.45,
      map: texture,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      opacity: 0.92,
      sizeAttenuation: true
    });

    this.points = new THREE.Points(geo, mat);
    this.points.frustumCulled = false;
    scene.add(this.points);

    this._color = new THREE.Color();
  }

  spawn(pos, vel, colorHex, lifetime = 0.5, gravity = -6.0) {
    const i = this.cursor;
    this.cursor = (this.cursor + 1) % this.maxCount;
    const i3 = i * 3;

    this.positions[i3] = pos.x;
    this.positions[i3 + 1] = pos.y;
    this.positions[i3 + 2] = pos.z;

    this.velocities[i3] = vel.x;
    this.velocities[i3 + 1] = vel.y;
    this.velocities[i3 + 2] = vel.z;

    this._color.setHex(colorHex);
    this.colors[i3] = this._color.r;
    this.colors[i3 + 1] = this._color.g;
    this.colors[i3 + 2] = this._color.b;

    this.ages[i] = 0;
    this.lifetimes[i] = Math.max(0.05, lifetime);
    this.gravities[i] = gravity;
  }

  update(dt) {
    let dirty = false;
    for (let i = 0; i < this.maxCount; i++) {
      if (this.ages[i] >= this.lifetimes[i]) continue;
      dirty = true;
      this.ages[i] += dt;
      const i3 = i * 3;
      if (this.ages[i] >= this.lifetimes[i]) {
        this.positions[i3 + 1] = -9999;
        continue;
      }
      this.velocities[i3 + 1] += this.gravities[i] * dt;
      this.positions[i3] += this.velocities[i3] * dt;
      this.positions[i3 + 1] += this.velocities[i3 + 1] * dt;
      this.positions[i3 + 2] += this.velocities[i3 + 2] * dt;

      const fade = 1.0 - (this.ages[i] / this.lifetimes[i]);
      this.colors[i3] *= 0.96 + 0.04 * fade;
      this.colors[i3 + 1] *= 0.96 + 0.04 * fade;
      this.colors[i3 + 2] *= 0.96 + 0.04 * fade;
    }

    if (dirty) {
      this.points.geometry.attributes.position.needsUpdate = true;
      this.points.geometry.attributes.color.needsUpdate = true;
    }
  }

  clear() {
    for (let i = 0; i < this.maxCount; i++) {
      this.ages[i] = 999;
      this.positions[i * 3 + 1] = -9999;
    }
    this.points.geometry.attributes.position.needsUpdate = true;
  }
}
