import * as THREE from 'three';

/**
 * MORROW Physical Boss Assembly (Escape Area 04: The Core).
 *
 * Original industrial supervisory unit suspended from overhead gantry rails:
 * - Articulated heavy core housing with rotating optical eye array
 * - Three articulated hydraulic arms (shield arm, emitter arm, claw arm)
 * - Phase 1: Shield Capacitor Socket (shattered by portaling/throwing Core-Breaker Canister)
 * - Phase 2: Optical Cooling Relay Receiver (overloaded by routing laser beam via portals/reflector)
 * - Phase 3: Overhead Thermal Core Vent (defeated by dropping the heavy counterweight canister
 *            through an overhead portal directly into MORROW's unshielded upper logic core!)
 */
export class MorrowBoss {
  constructor(def, assets, audio, vfx) {
    this.assets = assets;
    this.audio = audio;
    this.vfx = vfx;

    this.center = new THREE.Vector3(def.pos[0], def.pos[1], def.pos[2]);
    this.phase = 1; // 1, 2, 3, 4 (defeated)
    this.defeated = false;
    this.activated = false;
    this.phase2Heat = 0;
    this.armSweepTime = 0;
    this.laserSweepTimer = 0;
    this.aftermathTimer = 0;
    this.aftermathDone = false;

    this.group = new THREE.Group();
    this.group.position.copy(this.center);

    const chassisMat = assets.getSurfaceMaterial('machinery_metal_albedo', { roughness: 0.42, metalness: 0.65 });
    const darkMat = assets.getSurfaceMaterial('panel_metal_dark_albedo', { roughness: 0.48, metalness: 0.55 });
    const hazardMat = assets.getSurfaceMaterial('hazard_stripe_albedo', { roughness: 0.55, metalness: 0.25 });

    // Overhead ceiling rail & suspension piston
    const rail = new THREE.Mesh(new THREE.BoxGeometry(16, 0.55, 0.8), darkMat);
    rail.position.set(0, 5.2, 0);
    const column = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.15, 4.4, 12), chassisMat);
    column.position.set(0, 3.0, 0);

    // Main articulated core body
    this.coreBody = new THREE.Group();
    this.coreBody.position.set(0, 0.4, 0);

    const upperHousing = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 1.65, 2.2, 10), chassisMat);
    const armorCollar = new THREE.Mesh(new THREE.TorusGeometry(1.95, 0.28, 8, 16), hazardMat);
    armorCollar.rotation.x = Math.PI * 0.5;
    armorCollar.position.y = 0.7;

    // Rotating optical eye unit
    this.eyePivot = new THREE.Group();
    this.eyePivot.position.set(0, -0.35, 1.45);
    const eyeRing = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.12, 8, 18), darkMat);
    this.eyeCoreMat = new THREE.MeshBasicMaterial({ color: 0xf2741f });
    const eyeCore = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 14), this.eyeCoreMat);
    this.eyePivot.add(eyeRing, eyeCore);

    // Three articulated industrial arms
    this.arms = [];
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + Math.PI / 6;
      const armPivot = new THREE.Group();
      armPivot.position.set(Math.cos(a) * 1.9, 0.3, Math.sin(a) * 1.9);
      armPivot.rotation.y = -a;

      const upper = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.42, 0.42), chassisMat);
      upper.position.set(1.4, 0, 0);
      const joint = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.55, 10), hazardMat);
      joint.position.set(2.8, 0, 0);
      const lower = new THREE.Mesh(new THREE.BoxGeometry(0.38, 2.5, 0.38), darkMat);
      lower.position.set(2.8, -1.25, 0);
      const claw = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.35, 0.85), hazardMat);
      claw.position.set(2.8, -2.55, 0);

      armPivot.add(upper, joint, lower, claw);
      this.coreBody.add(armPivot);
      this.arms.push(armPivot);
    }

    // Phase 1 Target: Glowing Shield Capacitor on lower front ring
    this.capacitorMat = new THREE.MeshBasicMaterial({ color: 0x00c8ff });
    this.capacitorMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 0.7, 12), this.capacitorMat);
    this.capacitorMesh.position.set(0, -1.35, 1.2);
    this.coreBody.add(this.capacitorMesh);

    // Phase 2 Target: Optical Cooling Relay Receiver on flank
    this.relayMat = new THREE.MeshBasicMaterial({ color: 0x442222 });
    this.relayMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.36, 14), this.relayMat);
    this.relayMesh.rotation.x = Math.PI * 0.5;
    this.relayMesh.position.set(0, -0.35, 2.05);
    this.relayMesh.visible = false;
    this.coreBody.add(this.relayMesh);

    // Phase 3 Target: Overhead Thermal Logic Vent (opens on top of chassis in Phase 3)
    this.ventMat = new THREE.MeshBasicMaterial({ color: 0xff3b1f });
    this.ventMesh = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 0.9, 0.45, 14), this.ventMat);
    this.ventMesh.position.set(0, 1.35, 0);
    this.ventMesh.visible = false;
    this.coreBody.add(this.ventMesh);

    this.coreBody.add(upperHousing, armorCollar, this.eyePivot);
    this.group.add(rail, column, this.coreBody);

    // Dynamic laser relay descriptor inspected by LaserSystem
    this.laserRelayObj = {
      pos: new THREE.Vector3(),
      radius: 1.15,
      active: false,
      hitThisFrame: false
    };

    this._tmpPos = new THREE.Vector3();
  }

  getLaserRelays() {
    this.relayMesh.getWorldPosition(this.laserRelayObj.pos);
    this.laserRelayObj.active = this.phase === 2 && !this.defeated;
    return [this.laserRelayObj];
  }

  advancePhase(newPhase, dialogueManager, onDefeated) {
    this.phase = newPhase;
    const worldPos = this.coreBody.getWorldPosition(this._tmpPos);
    this.audio.play('boss_damage', worldPos, 1.0);
    this.vfx.spawnBossExplosion(worldPos);

    if (newPhase === 2) {
      this.capacitorMesh.visible = false;
      this.relayMesh.visible = true;
      this.eyeCoreMat.color.setHex(0xff5518);
      if (dialogueManager) dialogueManager.playKey('boss_phase2');
    } else if (newPhase === 3) {
      this.relayMesh.visible = false;
      this.ventMesh.visible = true;
      this.eyeCoreMat.color.setHex(0xff1e1e);
      if (dialogueManager) dialogueManager.playKey('boss_phase3');
    } else if (newPhase === 4) {
      this.defeated = true;
      this.ventMesh.visible = false;
      this.eyeCoreMat.color.setHex(0x202428);
      if (dialogueManager) dialogueManager.playKey('boss_defeated');
      if (onDefeated) onDefeated();
    }
  }

  update(dt, elapsedTime, playerHeadPos, physicsObjects, turrets, _rayTargets, dialogueManager, _onPlayerDamage, onDefeated) {
    // Activate encounter when player steps into the central core chamber
    const distToPlayer = this.center.distanceTo(playerHeadPos);
    if (!this.activated && distToPlayer < 22) {
      this.activated = true;
      if (dialogueManager) dialogueManager.playKey('boss_phase1');
    }
    if (!this.activated) return;

    if (this.defeated) {
      // Dramatic mechanical failure aftermath: slump arms, spark periodically, freeze motion
      this.aftermathTimer += dt;
      this.coreBody.position.y += (-1.35 - this.coreBody.position.y) * Math.min(1, dt * 1.6);
      this.coreBody.rotation.z += (0.28 - this.coreBody.rotation.z) * Math.min(1, dt * 1.4);
      for (let i = 0; i < this.arms.length; i++) {
        this.arms[i].rotation.z += (-0.72 - this.arms[i].rotation.z) * Math.min(1, dt * 1.5);
      }
      if (this.aftermathTimer < 5.0 && Math.random() < dt * 3.5) {
        const p = this.coreBody.getWorldPosition(this._tmpPos);
        this.vfx.spawnRejectSparks(p, new THREE.Vector3(0, -1, 0), 0xf2741f);
      }
      return;
    }

    // Orient optical eye array toward player
    this.coreBody.lookAt(playerHeadPos.x, this.center.y + 0.4, playerHeadPos.z);

    // Articulated hydraulic arm motion (becomes erratic and unstable in later phases)
    const speedMult = this.phase === 1 ? 1.0 : this.phase === 2 ? 1.65 : 2.35;
    this.armSweepTime += dt * speedMult;
    for (let i = 0; i < this.arms.length; i++) {
      const wobble = this.phase >= 2 ? Math.sin(elapsedTime * 11 + i * 2) * 0.14 : 0;
      this.arms[i].rotation.z = Math.sin(this.armSweepTime + i * 2.1) * 0.28 + wobble;
    }
    this.coreBody.position.y = 0.4 + Math.sin(elapsedTime * (1.2 * speedMult)) * 0.25;

    // PHASE 1: Shatter Shield Capacitor with Core-Breaker Canister (thrown or portaled into capacitor)
    if (this.phase === 1 && physicsObjects) {
      this.capacitorMesh.getWorldPosition(this._tmpPos);
      this.capacitorMat.color.setHex(Math.floor(elapsedTime * 6) % 2 === 0 ? 0x00c8ff : 0x66e6ff);
      for (let i = 0; i < physicsObjects.objects.length; i++) {
        const obj = physicsObjects.objects[i];
        if (obj.disintegrating || obj.kind !== 'canister') continue;
        if (obj.mesh.position.distanceTo(this._tmpPos) < 2.2) {
          physicsObjects.disintegrateProp(obj);
          // Disable Phase 1 turrets if still active
          for (let t = 0; t < turrets.length; t++) turrets[t].disable();
          this.advancePhase(2, dialogueManager, onDefeated);
          return;
        }
      }
    }

    // PHASE 2: Overload Optical Cooling Relay by routing laser beam into relay for 1.8s
    if (this.phase === 2) {
      if (this.laserRelayObj.hitThisFrame) {
        this.phase2Heat += dt;
        this.relayMat.color.setHex(0xffdd44);
        if (Math.random() < dt * 12) {
          this.vfx.spawnRejectSparks(this.laserRelayObj.pos, new THREE.Vector3(0, 0, 1), 0xff4422);
        }
        if (this.phase2Heat >= 1.8) {
          this.advancePhase(3, dialogueManager, onDefeated);
          return;
        }
      } else {
        this.phase2Heat = Math.max(0, this.phase2Heat - dt * 0.35);
        this.relayMat.color.setHex(0x882222);
      }
    }

    // PHASE 3: The Clever Solution — drop the counterweight canister from the overhead
    // portalable ceiling panel directly into MORROW's exposed top thermal vent!
    if (this.phase === 3 && physicsObjects) {
      this.ventMesh.getWorldPosition(this._tmpPos);
      this.ventMat.color.setHex(Math.floor(elapsedTime * 10) % 2 === 0 ? 0xff3b1f : 0xffaa22);
      for (let i = 0; i < physicsObjects.objects.length; i++) {
        const obj = physicsObjects.objects[i];
        if (obj.disintegrating) continue;
        if (obj.kind === 'canister' || obj.kind === 'weighted_cube') {
          const dist = obj.mesh.position.distanceTo(this._tmpPos);
          if (dist < 2.35 && obj.mesh.position.y >= this._tmpPos.y - 0.6) {
            physicsObjects.disintegrateProp(obj);
            this.advancePhase(4, dialogueManager, onDefeated);
            return;
          }
        }
      }
    }
  }
}
