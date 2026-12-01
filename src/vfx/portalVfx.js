import * as THREE from 'three';
import { CONFIG } from '../config.js';

/**
 * Pooled short-lived portal shot beams (raycast + beam visual strategy).
 * Using instant raycast + glowing tapered trail beam gives crisp, reliable VR aiming
 * at 72 FPS with unmistakable spatial trajectory from gun muzzle to impact point.
 */
export class PortalBeamPool {
  constructor(scene, poolSize = 8) {
    this.beams = [];
    this.cursor = 0;

    const geo = new THREE.CylinderGeometry(0.018, 0.032, 1.0, 6, 1, true);
    geo.rotateX(Math.PI * 0.5); // Align along Z axis for lookAt

    for (let i = 0; i < poolSize; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0x0099e5,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.visible = false;
      scene.add(mesh);
      this.beams.push({ mesh, age: 999, duration: CONFIG.vfx.beamDuration });
    }

    this._mid = new THREE.Vector3();
  }

  spawn(start, end, colorHex, duration = CONFIG.vfx.beamDuration) {
    const b = this.beams[this.cursor];
    this.cursor = (this.cursor + 1) % this.beams.length;

    const dist = Math.max(0.05, start.distanceTo(end));
    this._mid.addVectors(start, end).multiplyScalar(0.5);

    b.mesh.position.copy(this._mid);
    b.mesh.lookAt(end);
    b.mesh.scale.set(1, 1, dist);
    b.mesh.material.color.setHex(colorHex);
    b.mesh.material.opacity = 0.95;
    b.mesh.visible = true;
    b.age = 0;
    b.duration = duration;
  }

  update(dt) {
    for (let i = 0; i < this.beams.length; i++) {
      const b = this.beams[i];
      if (!b.mesh.visible) continue;
      b.age += dt;
      if (b.age >= b.duration) {
        b.mesh.visible = false;
      } else {
        const t = 1 - b.age / b.duration;
        b.mesh.material.opacity = t * 0.92;
        b.mesh.scale.x = 0.35 + t * 0.85;
        b.mesh.scale.y = 0.35 + t * 0.85;
      }
    }
  }

  clear() {
    for (let i = 0; i < this.beams.length; i++) {
      this.beams[i].mesh.visible = false;
      this.beams[i].age = 999;
    }
  }
}
