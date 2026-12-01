import * as THREE from 'three';

/**
 * Optical Thermal Laser System.
 * Traces beams across up to 6 bounces through open Portals and Reflector Cubes,
 * powering Laser Receivers and Boss Cooling Relays with clear glowing feedback.
 */
export class LaserSystem {
  constructor(scene, assets, audio) {
    this.scene = scene;
    this.assets = assets;
    this.audio = audio;

    this.emitters = [];
    this.receivers = [];
    this.beamMeshes = [];
    this.group = new THREE.Group();
    this.scene.add(this.group);

    this._raycaster = new THREE.Raycaster();
    this._rotY180 = new THREE.Matrix4().makeRotationY(Math.PI);
    this._teleportMat = new THREE.Matrix4();
    this._teleportQuat = new THREE.Quaternion();
    this._origin = new THREE.Vector3();
    this._dir = new THREE.Vector3();
    this._mid = new THREE.Vector3();
    this._tmp = new THREE.Vector3();

    this.beamGeo = new THREE.CylinderGeometry(0.032, 0.032, 1.0, 6, 1, true);
    this.beamGeo.rotateX(Math.PI * 0.5);
    this.beamMat = new THREE.MeshBasicMaterial({
      color: 0xff2820,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
  }

  clear() {
    while (this.group.children.length > 0) {
      this.group.remove(this.group.children[0]);
    }
    this.emitters.length = 0;
    this.receivers.length = 0;
    this.beamMeshes.length = 0;
  }

  addEmitter(def) {
    const pos = new THREE.Vector3(def.pos[0], def.pos[1], def.pos[2]);
    const dir = new THREE.Vector3(def.dir[0], def.dir[1], def.dir[2]).normalize();

    const mat = this.assets.getSurfaceMaterial('machinery_metal_albedo');
    const housing = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.55, 0.35), mat);
    housing.position.copy(pos);
    housing.lookAt(pos.clone().add(dir));

    const emitterCore = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.14, 0.08, 12),
      new THREE.MeshBasicMaterial({ color: 0xff3020 })
    );
    emitterCore.rotation.x = Math.PI * 0.5;
    emitterCore.position.z = 0.19;
    housing.add(emitterCore);

    this.group.add(housing);
    const emitter = {
      id: def.id || `emitter_${this.emitters.length}`,
      origin: pos.clone().addScaledVector(dir, 0.24),
      dir,
      active: def.active !== false,
      housing
    };
    this.emitters.push(emitter);
    return emitter;
  }

  addReceiver(def) {
    const pos = new THREE.Vector3(def.pos[0], def.pos[1], def.pos[2]);
    const normal = new THREE.Vector3(
      (def.normal || [0, 0, 1])[0],
      (def.normal || [0, 0, 1])[1],
      (def.normal || [0, 0, 1])[2]
    ).normalize();

    const mat = this.assets.getSurfaceMaterial('machinery_metal_albedo');
    const housing = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.75, 0.28), mat);
    housing.position.copy(pos);
    housing.lookAt(pos.clone().add(normal));

    const lensMat = new THREE.MeshBasicMaterial({ color: 0x552222 });
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.14, 16), lensMat);
    lens.rotation.x = Math.PI * 0.5;
    lens.position.z = 0.14;
    housing.add(lens);

    this.group.add(housing);
    const rec = {
      id: def.id,
      pos,
      radius: def.radius || 0.55,
      active: false,
      wasActive: false,
      housing,
      lensMat,
      hitMesh: housing
    };
    housing.userData.laserReceiver = rec;
    this.receivers.push(rec);
    return rec;
  }

  getOrCreateBeam(index) {
    while (this.beamMeshes.length <= index) {
      const m = new THREE.Mesh(this.beamGeo, this.beamMat);
      m.visible = false;
      this.group.add(m);
      this.beamMeshes.push(m);
    }
    return this.beamMeshes[index];
  }

  update(levelRayTargets, bluePortal, orangePortal, physicsObjects, extraReceivers = []) {
    // Reset all receivers
    for (let i = 0; i < this.receivers.length; i++) {
      this.receivers[i].wasActive = this.receivers[i].active;
      this.receivers[i].active = false;
    }
    for (let i = 0; i < extraReceivers.length; i++) {
      extraReceivers[i].hitThisFrame = false;
    }

    // Build combined raycast list (static walls + props + receivers + open portal surfaces)
    const targets = levelRayTargets.slice();
    for (let i = 0; i < this.receivers.length; i++) {
      targets.push(this.receivers[i].hitMesh);
    }
    if (physicsObjects) {
      for (let i = 0; i < physicsObjects.objects.length; i++) {
        const obj = physicsObjects.objects[i];
        if (!obj.disintegrating) targets.push(obj.mesh);
      }
    }
    if (bluePortal.isOpen && orangePortal.isOpen) {
      bluePortal.surfaceMesh.userData.portalRef = bluePortal;
      orangePortal.surfaceMesh.userData.portalRef = orangePortal;
      targets.push(bluePortal.surfaceMesh, orangePortal.surfaceMesh);
    }

    let beamIdx = 0;

    for (let e = 0; e < this.emitters.length; e++) {
      const em = this.emitters[e];
      if (!em.active) continue;

      this._origin.copy(em.origin);
      this._dir.copy(em.dir).normalize();

      const visitedReflectors = new Set();

      for (let bounce = 0; bounce < 6; bounce++) {
        this._raycaster.set(this._origin, this._dir);
        this._raycaster.near = 0.04;
        this._raycaster.far = 75;

        const hits = this._raycaster.intersectObjects(targets, true);
        let endPt = this._origin.clone().addScaledVector(this._dir, 55);
        let hitObj = null;

        if (hits.length > 0) {
          endPt.copy(hits[0].point);
          hitObj = hits[0].object;
        }

        // Check extra dynamic receivers (e.g. MORROW Boss cooling relay) along segment
        for (let r = 0; r < extraReceivers.length; r++) {
          const er = extraReceivers[r];
          if (!er.active) continue;
          const segLen = this._origin.distanceTo(endPt);
          this._tmp.subVectors(er.pos, this._origin);
          const proj = this._tmp.dot(this._dir);
          if (proj > 0 && proj < segLen) {
            const perpSq = this._tmp.lengthSq() - proj * proj;
            if (perpSq <= er.radius * er.radius) {
              endPt.copy(this._origin).addScaledVector(this._dir, proj);
              er.hitThisFrame = true;
              hitObj = null;
              break;
            }
          }
        }

        // Render beam segment
        const beam = this.getOrCreateBeam(beamIdx++);
        const segDist = Math.max(0.05, this._origin.distanceTo(endPt));
        this._mid.addVectors(this._origin, endPt).multiplyScalar(0.5);
        beam.position.copy(this._mid);
        beam.lookAt(endPt);
        beam.scale.set(1, 1, segDist);
        beam.visible = true;

        if (!hitObj) break;

        // 1. Hit a laser receiver?
        if (hitObj.userData?.laserReceiver) {
          hitObj.userData.laserReceiver.active = true;
          break;
        }

        // 2. Hit an open portal? Redirect beam cleanly out the partner portal!
        if (hitObj.userData?.portalRef && bluePortal.isOpen && orangePortal.isOpen) {
          const src = hitObj.userData.portalRef;
          const dst = src === bluePortal ? orangePortal : bluePortal;
          this._teleportMat.copy(dst.matrixWorld).multiply(this._rotY180).multiply(src.matrixWorldInverse);
          this._teleportQuat.setFromRotationMatrix(this._teleportMat);

          this._origin.copy(endPt).applyMatrix4(this._teleportMat).addScaledVector(dst.normal, 0.12);
          this._dir.applyQuaternion(this._teleportQuat).normalize();
          continue;
        }

        // 3. Hit a reflector cube? Redirect beam out along cube's +Z emitter face!
        const propRef = hitObj.userData?.propRef || hitObj.parent?.userData?.propRef;
        if (propRef && propRef.kind === 'reflector_cube' && !visitedReflectors.has(propRef.id)) {
          visitedReflectors.add(propRef.id);
          this._dir.set(0, 0, 1).applyQuaternion(propRef.mesh.quaternion).normalize();
          this._origin.copy(propRef.mesh.position).addScaledVector(this._dir, propRef.half + 0.08);
          continue;
        }

        break;
      }
    }

    // Hide unused pooled beam segments
    for (let i = beamIdx; i < this.beamMeshes.length; i++) {
      this.beamMeshes[i].visible = false;
    }

    // Receiver visuals + activation audio
    for (let i = 0; i < this.receivers.length; i++) {
      const rec = this.receivers[i];
      rec.lensMat.color.setHex(rec.active ? 0x00e088 : 0x552222);
      if (rec.active && !rec.wasActive) {
        this.audio.play('button_press', rec.pos, 0.75);
      } else if (!rec.active && rec.wasActive) {
        this.audio.play('button_release', rec.pos, 0.55);
      }
    }
  }
}
