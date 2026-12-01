import * as THREE from 'three';
import { buildStaticLevelGeometry } from './geometry.js';
import {
  PressureButton,
  SlidingDoor,
  MovingPlatform,
  SecurityCameraProp,
  createSignCanvasMesh,
  createEnvironmentDecor
} from './props.js';
import { FizzlerField, HazardZone, ConveyorBelt, CheckpointZone } from './hazards.js';
import { SecurityTurret } from '../enemies/turret.js';
import { MorrowBoss } from '../enemies/morrow.js';

/**
 * Modular Level Loader.
 * Builds any chamber, lobby, escape area, boss arena, or ending world
 * purely from a declarative level definition file in src/levels/.
 */
export class LevelLoader {
  constructor(scene, assets, physicsWorld, physicsObjects, laserSystem, audio, vfx) {
    this.scene = scene;
    this.assets = assets;
    this.physics = physicsWorld;
    this.physicsObjects = physicsObjects;
    this.lasers = laserSystem;
    this.audio = audio;
    this.vfx = vfx;

    this.levelRoot = new THREE.Group();
    this.levelRoot.name = 'active_level_root';
    this.scene.add(this.levelRoot);

    this.currentLevel = null;
    this.rayTargets = [];
    this.buttons = [];
    this.doors = [];
    this.platforms = [];
    this.fizzlers = [];
    this.hazards = [];
    this.conveyors = [];
    this.checkpoints = [];
    this.cameras = [];
    this.turrets = [];
    this.boss = null;
    this.lights = [];
    this.signalMap = new Map();
    this.exitTrigger = null;
    this.activeCheckpoint = null;
  }

  unload() {
    while (this.levelRoot.children.length > 0) {
      const c = this.levelRoot.children[0];
      this.levelRoot.remove(c);
      c.traverse((node) => {
        if (node.geometry) node.geometry.dispose();
      });
    }
    this.physicsObjects.clear();
    this.lasers.clear();
    this.rayTargets.length = 0;
    this.buttons.length = 0;
    this.doors.length = 0;
    this.platforms.length = 0;
    this.fizzlers.length = 0;
    this.hazards.length = 0;
    this.conveyors.length = 0;
    this.checkpoints.length = 0;
    this.cameras.length = 0;
    this.turrets.length = 0;
    this.boss = null;
    this.lights.length = 0;
    this.signalMap.clear();
    this.exitTrigger = null;
    this.activeCheckpoint = null;
    this.audio.setAlarm(false);
  }

  load(levelDef, characterPhysics, playerRig, portalPlacement) {
    this.unload();
    this.currentLevel = levelDef;

    // Reset physics world cleanly for the new level
    this.physics.resetWorld();
    portalPlacement.clearPortals(true);
    this.vfx.clear();

    // Background & fog
    const bgHex = levelDef.skyColor ?? 0x1a1f24;
    this.scene.background = new THREE.Color(bgHex);
    if (levelDef.fog) {
      this.scene.fog = new THREE.Fog(levelDef.fog.color ?? bgHex, levelDef.fog.near ?? 16, levelDef.fog.far ?? 68);
    } else {
      this.scene.fog = null;
    }

    // Lighting (no real-time shadows on Quest; crisp directional + hemisphere + accent lights)
    const amb = new THREE.HemisphereLight(
      levelDef.lighting?.sky ?? 0xeef3f7,
      levelDef.lighting?.ground ?? 0x3b4248,
      levelDef.lighting?.hemiIntensity ?? 0.92
    );
    this.levelRoot.add(amb);
    this.lights.push(amb);

    const key = new THREE.DirectionalLight(
      levelDef.lighting?.dirColor ?? 0xffffff,
      levelDef.lighting?.dirIntensity ?? 0.85
    );
    key.position.set(8, 18, 10);
    this.levelRoot.add(key);
    this.lights.push(key);

    if (Array.isArray(levelDef.pointLights)) {
      for (let i = 0; i < levelDef.pointLights.length; i++) {
        const pl = levelDef.pointLights[i];
        const light = new THREE.PointLight(pl.color ?? 0xddeeff, pl.intensity ?? 2.2, pl.distance ?? 22, 1.5);
        light.position.set(pl.pos[0], pl.pos[1], pl.pos[2]);
        this.levelRoot.add(light);
        this.lights.push(light);
      }
    }

    // 1. Static geometry (merged by material + Rapier static colliders)
    buildStaticLevelGeometry(levelDef.geometry || [], this.assets, this.physics, this.levelRoot, this.rayTargets);

    // 2. Spawn character physics + player rig
    const spawnPos = new THREE.Vector3(levelDef.spawn.pos[0], levelDef.spawn.pos[1], levelDef.spawn.pos[2]);
    const spawnYaw = THREE.MathUtils.degToRad(levelDef.spawn.yaw || 0);
    characterPhysics.create(spawnPos);
    playerRig.setSpawnPose(spawnPos, spawnYaw);
    this.activeCheckpoint = { spawnPos: spawnPos.clone(), spawnYaw };

    // 3. Physics props (weighted cubes, reflector cubes, canisters)
    if (Array.isArray(levelDef.props)) {
      for (let i = 0; i < levelDef.props.length; i++) {
        this.physicsObjects.createProp(levelDef.props[i]);
      }
    }

    // 4. Pressure buttons
    if (Array.isArray(levelDef.buttons)) {
      for (let i = 0; i < levelDef.buttons.length; i++) {
        const btn = new PressureButton(levelDef.buttons[i], this.assets, this.audio);
        this.levelRoot.add(btn.group);
        this.buttons.push(btn);
      }
    }

    // 5. Doors (regular, timed, exit)
    if (Array.isArray(levelDef.doors)) {
      for (let i = 0; i < levelDef.doors.length; i++) {
        const door = new SlidingDoor(levelDef.doors[i], this.assets, this.physics, this.audio, this.rayTargets);
        this.levelRoot.add(door.group);
        this.doors.push(door);
      }
    }

    // 6. Moving / Collapsing platforms
    if (Array.isArray(levelDef.platforms)) {
      for (let i = 0; i < levelDef.platforms.length; i++) {
        const plat = new MovingPlatform(levelDef.platforms[i], this.assets, this.physics, this.rayTargets);
        this.levelRoot.add(plat.mesh);
        this.platforms.push(plat);
      }
    }

    // 7. Fizzlers
    if (Array.isArray(levelDef.fizzlers)) {
      for (let i = 0; i < levelDef.fizzlers.length; i++) {
        const fiz = new FizzlerField(levelDef.fizzlers[i], this.assets, this.audio, this.rayTargets);
        this.levelRoot.add(fiz.group);
        this.fizzlers.push(fiz);
      }
    }

    // 8. Hazards (toxic pits, incinerator)
    if (Array.isArray(levelDef.hazards)) {
      for (let i = 0; i < levelDef.hazards.length; i++) {
        const hz = new HazardZone(levelDef.hazards[i], this.assets);
        this.levelRoot.add(hz.mesh);
        this.hazards.push(hz);
      }
    }

    // 9. Conveyors
    if (Array.isArray(levelDef.conveyors)) {
      for (let i = 0; i < levelDef.conveyors.length; i++) {
        const conv = new ConveyorBelt(levelDef.conveyors[i], this.assets, this.physics, this.rayTargets);
        this.levelRoot.add(conv.mesh);
        this.conveyors.push(conv);
      }
    }

    // 10. Lasers
    if (Array.isArray(levelDef.lasers?.emitters)) {
      for (let i = 0; i < levelDef.lasers.emitters.length; i++) {
        this.lasers.addEmitter(levelDef.lasers.emitters[i]);
      }
    }
    if (Array.isArray(levelDef.lasers?.receivers)) {
      for (let i = 0; i < levelDef.lasers.receivers.length; i++) {
        this.lasers.addReceiver(levelDef.lasers.receivers[i]);
      }
    }

    // 11. Signage & lore terminals
    if (Array.isArray(levelDef.signs)) {
      for (let i = 0; i < levelDef.signs.length; i++) {
        const sign = createSignCanvasMesh(levelDef.signs[i], this.assets);
        this.levelRoot.add(sign.group);
      }
    }

    // 12. Security cameras & environmental storytelling decor
    if (Array.isArray(levelDef.cameras)) {
      for (let i = 0; i < levelDef.cameras.length; i++) {
        const cam = new SecurityCameraProp(levelDef.cameras[i], this.assets);
        this.levelRoot.add(cam.group);
        this.cameras.push(cam);
      }
    }
    if (Array.isArray(levelDef.decor)) {
      for (let i = 0; i < levelDef.decor.length; i++) {
        this.levelRoot.add(createEnvironmentDecor(levelDef.decor[i], this.assets));
      }
    }

    // 13. Checkpoints
    if (Array.isArray(levelDef.checkpoints)) {
      for (let i = 0; i < levelDef.checkpoints.length; i++) {
        this.checkpoints.push(new CheckpointZone(levelDef.checkpoints[i]));
      }
    }

    // 14. Security Turrets
    if (Array.isArray(levelDef.turrets)) {
      for (let i = 0; i < levelDef.turrets.length; i++) {
        const turret = new SecurityTurret(levelDef.turrets[i], this.assets, this.audio, this.vfx);
        this.levelRoot.add(turret.group);
        this.turrets.push(turret);
      }
    }

    // 15. MORROW Physical Boss Unit (Escape Area 04: The Core)
    if (levelDef.boss) {
      this.boss = new MorrowBoss(levelDef.boss, this.assets, this.audio, this.vfx);
      this.levelRoot.add(this.boss.group);
    }

    // 16. Exit trigger
    if (levelDef.exit) {
      this.exitTrigger = {
        pos: new THREE.Vector3(levelDef.exit.pos[0], levelDef.exit.pos[1], levelDef.exit.pos[2]),
        radius: levelDef.exit.radius || 1.9,
        nextLevelId: levelDef.exit.nextLevelId || null
      };
    }

    // 17. Audio ambience
    this.audio.setAmbience(levelDef.ambience || 'ambience_lab');
    if (levelDef.alarmActive) {
      this.audio.setAlarm(true);
    }
  }

  respawnAtCheckpoint(characterPhysics, playerRig, portalPlacement) {
    if (!this.activeCheckpoint) return;
    portalPlacement.clearPortals(true);
    characterPhysics.setPosition(this.activeCheckpoint.spawnPos, true);
    playerRig.setSpawnPose(this.activeCheckpoint.spawnPos, this.activeCheckpoint.spawnYaw);
    // Reset any collapsed platforms so the player can cleanly retry
    for (let i = 0; i < this.platforms.length; i++) {
      if (this.platforms[i].mode === 'collapse') {
        this.platforms[i].resetCollapse();
      }
    }
  }

  getDoor(id) {
    return this.doors.find((d) => d.id === id) || null;
  }

  update(dt, elapsedTime, characterPhysics, playerRig, portalPlacement, bluePortal, orangePortal, onPlayerDamage, onPlayerKill, onExitReached, dialogueManager) {
    const footPos = characterPhysics.position;
    const centerPos = characterPhysics.getCenterPosition(new THREE.Vector3());
    const headPos = new THREE.Vector3();
    playerRig.camera.getWorldPosition(headPos);

    // 1. Update pressure buttons & gather logic signals
    this.signalMap.clear();
    for (let i = 0; i < this.buttons.length; i++) {
      const btn = this.buttons[i];
      btn.update(dt, footPos, this.physicsObjects.objects);
      this.signalMap.set(btn.id, btn.active);
    }

    // 2. Update optical lasers & laser receiver signals
    const bossRelays = this.boss ? this.boss.getLaserRelays() : [];
    this.lasers.update(this.rayTargets, bluePortal, orangePortal, this.physicsObjects, bossRelays);
    for (let i = 0; i < this.lasers.receivers.length; i++) {
      const rec = this.lasers.receivers[i];
      this.signalMap.set(rec.id, rec.active);
    }
    if (this.boss && this.boss.defeated) {
      this.signalMap.set('boss_defeated', true);
    }

    // 3. Update doors & moving/collapsing platforms
    for (let i = 0; i < this.doors.length; i++) {
      this.doors[i].update(dt, this.signalMap);
    }
    for (let i = 0; i < this.platforms.length; i++) {
      this.platforms[i].update(dt, this.signalMap, characterPhysics);
    }

    // 4. Update fizzlers & conveyors
    for (let i = 0; i < this.fizzlers.length; i++) {
      this.fizzlers[i].update(elapsedTime, centerPos, portalPlacement, this.physicsObjects);
    }
    for (let i = 0; i < this.conveyors.length; i++) {
      this.conveyors[i].update(characterPhysics, this.physicsObjects);
    }

    // 5. Tracking security cameras
    for (let i = 0; i < this.cameras.length; i++) {
      this.cameras[i].update(headPos);
    }

    // 6. Checkpoints
    for (let i = 0; i < this.checkpoints.length; i++) {
      const cp = this.checkpoints[i];
      if (cp.check(footPos)) {
        this.activeCheckpoint = { spawnPos: cp.spawnPos.clone(), spawnYaw: cp.spawnYaw };
      }
    }

    // 7. Hazards (toxic pits / incinerator / out-of-bounds fall)
    let killed = false;
    for (let i = 0; i < this.hazards.length; i++) {
      if (this.hazards[i].contains(centerPos)) {
        killed = true;
        onPlayerKill(this.hazards[i].kind);
        break;
      }
    }
    if (!killed && footPos.y < -32) {
      onPlayerKill('fall');
    }

    // 8. Security turrets
    for (let i = 0; i < this.turrets.length; i++) {
      this.turrets[i].update(dt, headPos, this.rayTargets, this.physicsObjects.objects, onPlayerDamage);
    }

    // 9. MORROW Boss Encounter
    if (this.boss) {
      this.boss.update(
        dt,
        elapsedTime,
        headPos,
        this.physicsObjects,
        this.turrets,
        this.rayTargets,
        dialogueManager,
        onPlayerDamage,
        () => {
          // Turn arena lights dim emergency amber on defeat and open elevator door
          for (let l = 0; l < this.lights.length; l++) {
            this.lights[l].intensity *= 0.45;
          }
          const exitDoor = this.getDoor('core_elevator_door');
          if (exitDoor) exitDoor.forcedState = true;
        }
      );
    }

    // 10. Exit trigger
    if (this.exitTrigger && footPos.distanceTo(this.exitTrigger.pos) <= this.exitTrigger.radius) {
      onExitReached(this.exitTrigger.nextLevelId);
    }
  }
}
