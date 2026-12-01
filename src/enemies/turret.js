import * as THREE from 'three';

/**
 * Automated Facility Security Turret.
 * Features clear visual & audio warning states (IDLE -> ALERT -> FIRING) with
 * fair reaction windows, line-of-sight occlusion by walls/doors/cubes, and
 * portal/environmental countermeasures (tipping via cube impact or portal drop).
 */
export class SecurityTurret {
  constructor(def, assets, audio, vfx) {
    this.id = def.id || `turret_${Math.random().toString(36).slice(2, 6)}`;
    this.audio = audio;
    this.vfx = vfx;

    this.basePos = new THREE.Vector3(def.pos[0], def.pos[1], def.pos[2]);
    this.baseYaw = THREE.MathUtils.degToRad(def.yaw || 0);
    this.range = def.range || 16.0;
    this.fovCos = Math.cos(THREE.MathUtils.degToRad(def.fovDeg || 58));

    this.state = 'idle'; // 'idle' | 'alert' | 'firing' | 'disabled'
    this.disabled = false;
    this.alertTimer = 0;
    this.fireCooldown = 0;
    this.sweepPhase = Math.random() * Math.PI * 2;
    this.teleportCooldown = 0;
    this.active = def.active !== false;

    this.group = new THREE.Group();
    this.group.position.copy(this.basePos);
    this.group.rotation.y = this.baseYaw;

    const shellMat = assets.getSurfaceMaterial('panel_portalable_albedo', { roughness: 0.42, metalness: 0.25 });
    const frameMat = assets.getSurfaceMaterial('machinery_metal_albedo', { roughness: 0.48, metalness: 0.6 });

    // Tripod legs
    const legGeo = new THREE.BoxGeometry(0.08, 0.72, 0.08);
    const legOffsets = [
      [-0.26, 0.34, -0.18, 0.24],
      [0.26, 0.34, -0.18, -0.24],
      [0.0, 0.34, 0.28, 0]
    ];
    for (let i = 0; i < legOffsets.length; i++) {
      const l = new THREE.Mesh(legGeo, frameMat);
      l.position.set(legOffsets[i][0], legOffsets[i][1], legOffsets[i][2]);
      l.rotation.z = legOffsets[i][3];
      this.group.add(l);
    }

    // Swiveling upper body
    this.head = new THREE.Group();
    this.head.position.set(0, 0.92, 0);
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.62, 0.36), shellMat);
    const wingL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.44, 0.24), frameMat);
    wingL.position.set(-0.28, 0.0, 0.04);
    const wingR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.44, 0.24), frameMat);
    wingR.position.set(0.28, 0.0, 0.04);

    this.eyeMat = new THREE.MeshBasicMaterial({ color: 0xf2741f });
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 10), this.eyeMat);
    eye.position.set(0, 0.06, 0.19);

    // Visible targeting laser sightline
    const sightGeo = new THREE.CylinderGeometry(0.01, 0.01, 1.0, 5, 1, true);
    sightGeo.rotateX(Math.PI * 0.5);
    sightGeo.translate(0, 0, 0.5);
    this.sightMat = new THREE.MeshBasicMaterial({
      color: 0xff3b2f,
      transparent: true,
      opacity: 0.45,
      depthWrite: false
    });
    this.sightBeam = new THREE.Mesh(sightGeo, this.sightMat);
    this.sightBeam.position.set(0, 0.06, 0.22);

    this.head.add(torso, wingL, wingR, eye, this.sightBeam);
    this.group.add(this.head);

    // Fake blob shadow
    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(0.95, 0.95),
      new THREE.MeshBasicMaterial({
        map: assets.getTexture('blob_shadow_sprite'),
        transparent: true,
        depthWrite: false,
        opacity: 0.55
      })
    );
    shadow.rotation.x = -Math.PI * 0.5;
    shadow.position.y = 0.02;
    this.group.add(shadow);

    this._raycaster = new THREE.Raycaster();
    this._eyePos = new THREE.Vector3();
    this._toPlayer = new THREE.Vector3();
    this._forward = new THREE.Vector3();
  }

  disable() {
    if (this.disabled) return;
    this.disabled = true;
    this.state = 'disabled';
    this.sightBeam.visible = false;
    this.eyeMat.color.setHex(0x22262a);
    this.group.rotation.z = Math.PI * 0.46;
    this.group.position.y = Math.max(0.28, this.group.position.y - 0.18);
    this.audio.play('turret_disable', this.group.position, 0.85);
    this.vfx.spawnRejectSparks(this.group.position, new THREE.Vector3(0, 1, 0), 0xf2741f);
  }

  teleportAndTipOver(newPos, exitNormal) {
    this.teleportCooldown = 0.6;
    this.group.position.copy(newPos).addScaledVector(exitNormal, 0.35);
    this.disable();
  }

  update(dt, playerHeadPos, rayTargets, props, onPlayerDamage) {
    if (this.teleportCooldown > 0) this.teleportCooldown = Math.max(0, this.teleportCooldown - dt);
    if (!this.active || this.disabled) {
      this.sightBeam.visible = false;
      return;
    }

    // Tip over if struck swiftly by a weighted/reflector cube or canister
    if (props) {
      for (let i = 0; i < props.length; i++) {
        const p = props[i];
        if (p.disintegrating) continue;
        const dist = p.mesh.position.distanceTo(this.group.position);
        if (dist < 0.88) {
          const lv = p.body.linvel();
          const speed = Math.hypot(lv.x, lv.y, lv.z);
          if (speed > 2.0 || p.mesh.position.y > this.group.position.y + 0.35) {
            this.disable();
            return;
          }
        }
      }
    }

    this.sightBeam.visible = true;
    this.head.getWorldPosition(this._eyePos);
    this._toPlayer.subVectors(playerHeadPos, this._eyePos);
    const dist = this._toPlayer.length();
    const dir = this._toPlayer.clone().divideScalar(dist || 1);

    // Compute turret forward vector
    this._forward.set(0, 0, 1).applyQuaternion(this.group.quaternion).normalize();
    const inCone = dist < this.range && this._forward.dot(dir) > this.fovCos;

    // Line-of-sight check against walls, doors, and cover cubes
    let hasLOS = false;
    let sightLength = this.range;
    const occluders = rayTargets.slice();
    if (props) {
      for (let i = 0; i < props.length; i++) {
        if (!props[i].disintegrating) occluders.push(props[i].mesh);
      }
    }

    if (inCone) {
      this._raycaster.set(this._eyePos, dir);
      this._raycaster.near = 0.2;
      this._raycaster.far = dist;
      const hits = this._raycaster.intersectObjects(occluders, true);
      if (hits.length === 0) {
        hasLOS = true;
        sightLength = dist;
      } else {
        sightLength = hits[0].distance;
      }
    }

    if (hasLOS) {
      // Track player smoothly
      const targetWorldYaw = Math.atan2(dir.x, dir.z);
      const localYaw = targetWorldYaw - this.group.rotation.y;
      this.head.rotation.y = THREE.MathUtils.clamp(localYaw, -0.95, 0.95);

      if (this.state === 'idle') {
        this.state = 'alert';
        this.alertTimer = 1.05; // Generous fair warning reaction window before firing!
        this.audio.play('turret_alert', this._eyePos, 0.85);
      }

      if (this.state === 'alert') {
        this.alertTimer -= dt;
        this.eyeMat.color.setHex(Math.floor(this.alertTimer * 16) % 2 === 0 ? 0xffcc00 : 0xff2200);
        this.sightMat.opacity = 0.82;
        if (this.alertTimer <= 0) {
          this.state = 'firing';
          this.fireCooldown = 0;
        }
      } else if (this.state === 'firing') {
        this.eyeMat.color.setHex(0xff1810);
        this.sightMat.opacity = 0.95;
        this.fireCooldown -= dt;
        if (this.fireCooldown <= 0) {
          this.fireCooldown = 0.42;
          this.audio.play('turret_fire', this._eyePos, 0.78);
          this.vfx.spawnTurretTracer(this._eyePos, playerHeadPos);
          onPlayerDamage(14, this._eyePos);
        }
      }
    } else {
      // Calm scanning sweep
      this.state = 'idle';
      this.sweepPhase += dt * 1.1;
      this.head.rotation.y = Math.sin(this.sweepPhase) * 0.55;
      this.eyeMat.color.setHex(0xf2741f);
      this.sightMat.opacity = 0.32;

      const scanDir = new THREE.Vector3(0, 0, 1).applyQuaternion(this.head.getWorldQuaternion(new THREE.Quaternion())).normalize();
      this._raycaster.set(this._eyePos, scanDir);
      this._raycaster.near = 0.2;
      this._raycaster.far = this.range;
      const hits = this._raycaster.intersectObjects(occluders, true);
      sightLength = hits.length > 0 ? hits[0].distance : this.range;
    }

    this.sightBeam.scale.set(1, 1, Math.max(0.2, sightLength));
  }
}
