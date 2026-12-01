import * as THREE from 'three';
import { CONFIG } from '../config.js';

/**
 * Ring-buffer Scorch & Impact Decal Pool using manifest decal_scorch_sprite.png.
 */
export class DecalPool {
  constructor(scene, assets) {
    this.decals = [];
    this.cursor = 0;

    const geo = new THREE.PlaneGeometry(0.42, 0.42);
    const mat = new THREE.MeshBasicMaterial({
      map: assets.getTexture('decal_scorch_sprite'),
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      opacity: 0.78
    });

    const max = CONFIG.vfx.maxDecals;
    for (let i = 0; i < max; i++) {
      const mesh = new THREE.Mesh(geo, mat);
      mesh.visible = false;
      scene.add(mesh);
      this.decals.push(mesh);
    }

    this._lookTarget = new THREE.Vector3();
  }

  spawn(point, normal, scale = 1.0) {
    const mesh = this.decals[this.cursor];
    this.cursor = (this.cursor + 1) % this.decals.length;

    mesh.position.copy(point).addScaledVector(normal, 0.012);
    this._lookTarget.copy(mesh.position).add(normal);
    mesh.lookAt(this._lookTarget);
    mesh.rotateZ(Math.random() * Math.PI * 2);
    mesh.scale.setScalar(scale);
    mesh.visible = true;
  }

  clear() {
    for (let i = 0; i < this.decals.length; i++) {
      this.decals[i].visible = false;
    }
  }
}
