import * as THREE from 'three';
import { SURFACE_TYPES } from './surfaceTypes.js';

/**
 * Draws stenciled industrial signage or lore terminal screens onto CanvasTextures.
 */
export function createSignCanvasMesh(options, assets) {
  const w = options.width || 2.4;
  const h = options.height || 1.4;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = Math.round(512 * (h / w));
  const ctx = canvas.getContext('2d');

  const isTerminal = options.style === 'terminal';
  ctx.fillStyle = isTerminal ? '#161b1f' : '#e5e7e2';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Border frame
  ctx.strokeStyle = isTerminal ? '#3b464f' : '#252a2f';
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, canvas.width - 16, canvas.height - 16);

  // Accent bar
  ctx.fillStyle = options.accent || (isTerminal ? '#0099e5' : '#f2741f');
  ctx.fillRect(16, 16, canvas.width - 32, 14);

  // Header number / title
  ctx.fillStyle = isTerminal ? '#eaece8' : '#1c2024';
  ctx.font = 'bold 46px monospace';
  ctx.fillText(options.title || '01', 28, 82);

  if (options.subtitle) {
    ctx.font = 'bold 20px monospace';
    ctx.fillStyle = isTerminal ? '#85a6ba' : '#4a525a';
    ctx.fillText(options.subtitle, 28, 118);
  }

  // Body lines (for terminals, warnings, chamber icons/stats)
  if (Array.isArray(options.lines)) {
    ctx.font = '18px monospace';
    ctx.fillStyle = isTerminal ? '#cdd6dc' : '#2e343a';
    let y = 156;
    for (let i = 0; i < options.lines.length; i++) {
      ctx.fillText(options.lines[i], 28, y);
      y += 28;
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshBasicMaterial({ map: tex });
  const backingMat = assets.getSurfaceMaterial('machinery_metal_albedo');

  const group = new THREE.Group();
  const frame = new THREE.Mesh(new THREE.BoxGeometry(w + 0.12, h + 0.12, 0.08), backingMat);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  face.position.z = 0.044;
  group.add(frame, face);

  group.position.set(options.pos[0], options.pos[1], options.pos[2]);
  if (options.rot) {
    group.rotation.set(
      THREE.MathUtils.degToRad(options.rot[0] || 0),
      THREE.MathUtils.degToRad(options.rot[1] || 0),
      THREE.MathUtils.degToRad(options.rot[2] || 0)
    );
  }
  return { group, canvas, ctx, texture: tex };
}

/**
 * Heavy Industrial Floor Pressure Button (activated by player or weighted/reflector cubes).
 */
export class PressureButton {
  constructor(def, assets, audio) {
    this.id = def.id;
    this.position = new THREE.Vector3(def.pos[0], def.pos[1], def.pos[2]);
    this.radius = def.radius || 0.88;
    this.holdDuration = def.timerSec || 0;
    this.timerRemaining = 0;
    this.pressed = false;
    this.active = false;
    this.audio = audio;

    this.group = new THREE.Group();
    this.group.position.copy(this.position);

    const baseMat = assets.getSurfaceMaterial('machinery_metal_albedo', { roughness: 0.5, metalness: 0.55 });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(this.radius, this.radius * 1.12, 0.14, 16), baseMat);
    base.position.y = 0.07;

    this.padMat = new THREE.MeshStandardMaterial({
      map: assets.getTexture('hazard_stripe_albedo'),
      color: 0xcc4433,
      emissive: 0x441108,
      emissiveIntensity: 0.4,
      roughness: 0.5
    });
    this.padMesh = new THREE.Mesh(new THREE.CylinderGeometry(this.radius * 0.78, this.radius * 0.82, 0.12, 16), this.padMat);
    this.padMesh.position.y = 0.17;

    this.ringMat = new THREE.MeshBasicMaterial({ color: 0xf2741f });
    const ring = new THREE.Mesh(new THREE.RingGeometry(this.radius * 0.84, this.radius * 0.96, 20), this.ringMat);
    ring.rotation.x = -Math.PI * 0.5;
    ring.position.y = 0.145;

    this.group.add(base, this.padMesh, ring);
  }

  update(dt, playerFootPos, props) {
    let down = false;
    const dxP = playerFootPos.x - this.position.x;
    const dzP = playerFootPos.z - this.position.z;
    const dyP = Math.abs(playerFootPos.y - this.position.y);
    if (dyP < 0.75 && Math.hypot(dxP, dzP) < this.radius + 0.15) {
      down = true;
    }

    if (!down && props) {
      for (let i = 0; i < props.length; i++) {
        const p = props[i];
        if (p.disintegrating) continue;
        const pos = p.mesh.position;
        const dy = pos.y - this.position.y;
        if (dy > -0.2 && dy < 1.1 && Math.hypot(pos.x - this.position.x, pos.z - this.position.z) < this.radius + 0.25) {
          down = true;
          break;
        }
      }
    }

    if (down !== this.pressed) {
      this.pressed = down;
      this.audio.play(down ? 'button_press' : 'button_release', this.position, 0.8);
      if (down && this.holdDuration > 0) {
        this.timerRemaining = this.holdDuration;
      }
    }

    if (this.pressed) {
      this.active = true;
      if (this.holdDuration > 0) this.timerRemaining = this.holdDuration;
    } else if (this.timerRemaining > 0) {
      this.timerRemaining = Math.max(0, this.timerRemaining - dt);
      this.active = this.timerRemaining > 0;
    } else {
      this.active = false;
    }

    // Mechanical pad travel & color feedback
    const targetY = this.pressed ? 0.11 : 0.17;
    this.padMesh.position.y += (targetY - this.padMesh.position.y) * Math.min(1, dt * 16);
    if (this.active) {
      this.padMat.color.setHex(0x28b865);
      this.padMat.emissive.setHex(0x0d592d);
      this.ringMat.color.setHex(0x0099e5);
    } else {
      this.padMat.color.setHex(0xcc4433);
      this.padMat.emissive.setHex(0x441108);
      this.ringMat.color.setHex(0xf2741f);
    }
  }
}

/**
 * Heavy Sliding Steel Door (Blast Door / Exit Chamber Door / Shutter).
 */
export class SlidingDoor {
  constructor(def, assets, physicsWorld, audio, rayTargets) {
    this.id = def.id;
    this.linkedInputs = def.linkedInputs || [];
    this.logic = def.logic || 'all'; // 'all' | 'any'
    this.invert = Boolean(def.invert);
    this.isExit = Boolean(def.isExit);
    this.openByDefault = Boolean(def.openByDefault);
    this.audio = audio;

    this.width = def.width || 2.6;
    this.height = def.height || 3.0;
    this.thickness = def.thickness || 0.32;
    this.closedPos = new THREE.Vector3(def.pos[0], def.pos[1], def.pos[2]);
    this.rotY = THREE.MathUtils.degToRad(def.rotY || 0);
    this.openProgress = this.openByDefault ? 1 : 0;
    this.isOpen = this.openByDefault;
    this.forcedState = null; // Allows scripted/boss overrides

    this.group = new THREE.Group();
    this.group.position.copy(this.closedPos);
    this.group.rotation.y = this.rotY;

    const frameMat = assets.getSurfaceMaterial('machinery_metal_albedo', { roughness: 0.45, metalness: 0.6 });
    const leafMat = assets.getSurfaceMaterial(this.isExit ? 'hazard_stripe_albedo' : 'panel_metal_dark_albedo', {
      roughness: 0.45,
      metalness: 0.55
    });

    // Outer frame posts + lintel
    const postGeo = new THREE.BoxGeometry(0.28, this.height + 0.2, this.thickness + 0.14);
    const leftPost = new THREE.Mesh(postGeo, frameMat);
    leftPost.position.set(-this.width * 0.5 - 0.14, this.height * 0.5, 0);
    const rightPost = new THREE.Mesh(postGeo, frameMat);
    rightPost.position.set(this.width * 0.5 + 0.14, this.height * 0.5, 0);
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(this.width + 0.56, 0.34, this.thickness + 0.16), frameMat);
    lintel.position.set(0, this.height + 0.17, 0);

    // Status beacon above door
    this.beaconMat = new THREE.MeshBasicMaterial({ color: this.isOpen ? 0x26c468 : 0xf2741f });
    const beacon = new THREE.Mesh(new THREE.BoxGeometry(this.width * 0.55, 0.12, this.thickness + 0.2), this.beaconMat);
    beacon.position.set(0, this.height + 0.22, 0);

    // Dual sliding door leaves
    const leafGeo = new THREE.BoxGeometry(this.width * 0.5, this.height, this.thickness);
    this.leftLeaf = new THREE.Mesh(leafGeo, leafMat);
    this.leftLeaf.userData.surfaceType = SURFACE_TYPES.DOOR;
    this.rightLeaf = new THREE.Mesh(leafGeo, leafMat);
    this.rightLeaf.userData.surfaceType = SURFACE_TYPES.DOOR;

    this.group.add(leftPost, rightPost, lintel, beacon, this.leftLeaf, this.rightLeaf);
    rayTargets.push(this.leftLeaf, this.rightLeaf);

    // Kinematic physics blocker box that slides upward out of the doorway when open
    const quat = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), this.rotY);
    this.phys = physicsWorld.createKinematicBox(
      { x: this.closedPos.x, y: this.closedPos.y + this.height * 0.5, z: this.closedPos.z },
      { x: this.width, y: this.height, z: this.thickness },
      quat
    );

    this.applyLeafPositions();
  }

  applyLeafPositions() {
    const slide = this.openProgress * (this.width * 0.48);
    this.leftLeaf.position.set(-this.width * 0.25 - slide, this.height * 0.5, 0);
    this.rightLeaf.position.set(this.width * 0.25 + slide, this.height * 0.5, 0);

    // Move kinematic collider out of path when >= 70% open
    const colY = this.openProgress > 0.7
      ? this.closedPos.y + this.height * 2.5
      : this.closedPos.y + this.height * 0.5;
    this.phys.body.setNextKinematicTranslation({
      x: this.closedPos.x,
      y: colY,
      z: this.closedPos.z
    });
  }

  update(dt, signalMap) {
    let wantOpen = this.openByDefault;
    if (this.forcedState !== null) {
      wantOpen = this.forcedState;
    } else if (this.linkedInputs.length > 0) {
      if (this.logic === 'any') {
        wantOpen = this.linkedInputs.some((id) => Boolean(signalMap.get(id)));
      } else {
        wantOpen = this.linkedInputs.every((id) => Boolean(signalMap.get(id)));
      }
      if (this.invert) wantOpen = !wantOpen;
    }

    if (wantOpen !== this.isOpen) {
      this.isOpen = wantOpen;
      this.audio.play('door_move', this.closedPos, 0.75);
    }

    const target = this.isOpen ? 1 : 0;
    if (Math.abs(this.openProgress - target) > 0.001) {
      this.openProgress += Math.sign(target - this.openProgress) * Math.min(Math.abs(target - this.openProgress), dt * 2.4);
      this.applyLeafPositions();
    }

    this.beaconMat.color.setHex(this.isOpen ? 0x26c468 : 0xf2741f);
  }
}

/**
 * Moving / Oscillating / Collapsing Industrial Platform.
 */
export class MovingPlatform {
  constructor(def, assets, physicsWorld, rayTargets) {
    this.id = def.id || `plat_${Math.random().toString(36).slice(2, 6)}`;
    this.startPos = new THREE.Vector3(def.start[0], def.start[1], def.start[2]);
    this.endPos = new THREE.Vector3(def.end[0], def.end[1], def.end[2]);
    this.size = new THREE.Vector3(def.size[0], def.size[1], def.size[2]);
    this.speed = def.speed || 0.45;
    this.linkedInputs = def.linkedInputs || [];
    this.mode = def.mode || 'loop'; // 'loop' | 'toggle' | 'collapse'
    this.surfaceType = def.surface || SURFACE_TYPES.NON_PORTALABLE;
    this.phase = def.phase || 0;
    this.t = 0;

    // Collapsing platform state (for Escape Area 03: The Collapse)
    this.collapseTriggered = false;
    this.collapseTimer = 0;
    this.collapsed = false;
    this.collapseDelay = def.collapseDelay || 1.15;

    this.position = this.startPos.clone();
    this.prevPosition = this.startPos.clone();
    this.velocity = new THREE.Vector3();

    const texKey = def.texture || (this.surfaceType === SURFACE_TYPES.PORTALABLE ? 'panel_portalable_albedo' : 'hazard_stripe_albedo');
    const geo = new THREE.BoxGeometry(this.size.x, this.size.y, this.size.z);
    const mat = assets.getSurfaceMaterial(texKey, { roughness: 0.55, metalness: 0.35 });
    this.mesh = new THREE.Mesh(geo, mat);
    this.mesh.position.copy(this.position);
    this.mesh.userData.surfaceType = this.surfaceType;
    rayTargets.push(this.mesh);

    this.phys = physicsWorld.createKinematicBox(this.position, this.size);
  }

  resetCollapse() {
    this.collapseTriggered = false;
    this.collapseTimer = 0;
    this.collapsed = false;
    this.position.copy(this.startPos);
    this.mesh.position.copy(this.position);
    this.phys.body.setNextKinematicTranslation({ x: this.position.x, y: this.position.y, z: this.position.z });
  }

  update(dt, signalMap, characterPhysics) {
    this.prevPosition.copy(this.position);

    const active = this.linkedInputs.length === 0
      ? true
      : this.linkedInputs.every((id) => Boolean(signalMap.get(id)));

    if (this.mode === 'collapse') {
      // Detect player stepping on unstable catwalk
      const p = characterPhysics.position;
      const onTop = Math.abs(p.x - this.position.x) < this.size.x * 0.55 &&
        Math.abs(p.z - this.position.z) < this.size.z * 0.55 &&
        Math.abs(p.y - (this.position.y + this.size.y * 0.5)) < 0.65;

      if (onTop && !this.collapseTriggered) {
        this.collapseTriggered = true;
        this.collapseTimer = 0;
      }

      if (this.collapseTriggered && !this.collapsed) {
        this.collapseTimer += dt;
        const shake = Math.sin(this.collapseTimer * 48) * 0.045;
        this.mesh.position.set(this.position.x + shake, this.position.y, this.position.z);
        if (this.collapseTimer >= this.collapseDelay) {
          this.collapsed = true;
        }
      } else if (this.collapsed) {
        this.position.y -= 11.5 * dt;
        this.mesh.position.copy(this.position);
        this.phys.body.setNextKinematicTranslation({ x: this.position.x, y: this.position.y, z: this.position.z });
      }
      return;
    }

    if (this.mode === 'toggle') {
      const targetT = active ? 1 : 0;
      this.t += Math.sign(targetT - this.t) * Math.min(Math.abs(targetT - this.t), dt * this.speed);
    } else if (active) {
      this.phase += dt * this.speed;
      this.t = 0.5 - 0.5 * Math.cos(this.phase * Math.PI);
    }

    this.position.lerpVectors(this.startPos, this.endPos, this.t);
    this.velocity.subVectors(this.position, this.prevPosition).divideScalar(Math.max(dt, 0.001));

    this.mesh.position.copy(this.position);
    this.phys.body.setNextKinematicTranslation({ x: this.position.x, y: this.position.y, z: this.position.z });

    // Carry player smoothly when standing atop the moving platform
    const p = characterPhysics.position;
    const topY = this.position.y + this.size.y * 0.5;
    if (
      Math.abs(p.x - this.position.x) < this.size.x * 0.55 &&
      Math.abs(p.z - this.position.z) < this.size.z * 0.55 &&
      Math.abs(p.y - topY) < 0.55
    ) {
      characterPhysics.externalVelocity.add(this.velocity);
    }
  }
}

/**
 * Environmental Storytelling Prop Builders:
 * Tracking security cameras, damaged maintenance robots, overhead pipes, lab bed.
 */
export class SecurityCameraProp {
  constructor(def, assets) {
    this.group = new THREE.Group();
    this.group.position.set(def.pos[0], def.pos[1], def.pos[2]);

    const mat = assets.getSurfaceMaterial('machinery_metal_albedo');
    const mount = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.24), mat);
    this.head = new THREE.Group();
    const housing = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.16, 0.36), mat);
    housing.position.z = 0.14;
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.06, 10), new THREE.MeshBasicMaterial({ color: 0x111518 }));
    lens.rotation.x = Math.PI * 0.5;
    lens.position.z = 0.33;
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), new THREE.MeshBasicMaterial({ color: 0xff3020 }));
    led.position.set(0.06, 0.04, 0.33);

    this.head.add(housing, lens, led);
    this.group.add(mount, this.head);
    this._target = new THREE.Vector3();
  }

  update(playerHeadPos) {
    this._target.copy(playerHeadPos);
    this.head.lookAt(this._target);
  }
}

export function createEnvironmentDecor(def, assets) {
  const group = new THREE.Group();
  group.position.set(def.pos[0], def.pos[1], def.pos[2]);
  if (def.rot) {
    group.rotation.set(
      THREE.MathUtils.degToRad(def.rot[0] || 0),
      THREE.MathUtils.degToRad(def.rot[1] || 0),
      THREE.MathUtils.degToRad(def.rot[2] || 0)
    );
  }

  const metalMat = assets.getSurfaceMaterial('machinery_metal_albedo');
  const darkMat = assets.getSurfaceMaterial('panel_metal_dark_albedo');
  const whiteMat = assets.getSurfaceMaterial('panel_portalable_albedo');
  const hazardMat = assets.getSurfaceMaterial('hazard_stripe_albedo');

  if (def.type === 'bed') {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.42, 2.2), metalMat);
    frame.position.y = 0.21;
    const mattress = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.18, 2.08), whiteMat);
    mattress.position.y = 0.51;
    const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.12, 0.38), whiteMat);
    pillow.position.set(0, 0.65, -0.76);
    group.add(frame, mattress, pillow);
  } else if (def.type === 'damaged_robot') {
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.45, 0.78), metalMat);
    chassis.position.y = 0.24;
    chassis.rotation.z = 0.26;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.72, 0.14), hazardMat);
    arm.position.set(0.38, 0.35, 0.2);
    arm.rotation.z = -0.85;
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 10), new THREE.MeshBasicMaterial({ color: 0x332211 }));
    eye.position.set(0, 0.34, 0.42);
    group.add(chassis, arm, eye);
  } else if (def.type === 'pipe') {
    const len = def.length || 8.0;
    const rad = def.radius || 0.18;
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, len, 10), metalMat);
    pipe.rotation.z = Math.PI * 0.5;
    group.add(pipe);
  } else if (def.type === 'broken_arm') {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.45, 0.4, 10), darkMat);
    const seg1 = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.8, 0.24), hazardMat);
    seg1.position.set(0, 1.0, 0);
    seg1.rotation.z = 0.35;
    const seg2 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.4, 0.18), metalMat);
    seg2.position.set(-0.55, 1.9, 0.25);
    seg2.rotation.z = 1.25;
    group.add(base, seg1, seg2);
  } else if (def.type === 'tree') {
    const barkMat = assets.getSurfaceMaterial('foliage_bark_albedo');
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 3.2, 8), barkMat);
    trunk.position.y = 1.6;
    const crown1 = new THREE.Mesh(new THREE.ConeGeometry(1.7, 3.2, 9), barkMat);
    crown1.position.y = 3.8;
    const crown2 = new THREE.Mesh(new THREE.ConeGeometry(1.25, 2.5, 9), barkMat);
    crown2.position.y = 5.4;
    group.add(trunk, crown1, crown2);
  } else if (def.type === 'bunker_shell') {
    const concMat = assets.getSurfaceMaterial('concrete_maintenance_albedo');
    const roof = new THREE.Mesh(new THREE.BoxGeometry(6.5, 3.4, 5.2), concMat);
    roof.position.y = 1.7;
    const trim = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.35, 5.5), darkMat);
    trim.position.y = 3.45;
    group.add(roof, trim);
  }

  return group;
}
