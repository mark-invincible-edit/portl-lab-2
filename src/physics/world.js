import RAPIER from '@dimforge/rapier3d-compat';
import { CONFIG } from '../config.js';

export class PhysicsWorld {
  constructor() {
    this.RAPIER = null;
    this.world = null;
    this.staticColliders = [];
    this.kinematicBodies = [];
    this.dynamicBodies = [];
    this.accumulator = 0;
  }

  async init() {
    const R = RAPIER?.init ? RAPIER : (RAPIER?.default || RAPIER);
    if (!R || typeof R.init !== 'function') {
      throw new Error('Failed to load @dimforge/rapier3d-compat module.');
    }
    await R.init();
    this.RAPIER = R;
    this.resetWorld();
  }

  resetWorld() {
    if (this.world) {
      this.world.free();
      this.world = null;
    }
    this.staticColliders.length = 0;
    this.kinematicBodies.length = 0;
    this.dynamicBodies.length = 0;
    this.accumulator = 0;

    const gravity = { x: 0.0, y: CONFIG.physics.gravity, z: 0.0 };
    this.world = new this.RAPIER.World(gravity);
  }

  createStaticBox(pos, size, quat = null) {
    const desc = this.RAPIER.ColliderDesc.cuboid(size.x * 0.5, size.y * 0.5, size.z * 0.5)
      .setTranslation(pos.x, pos.y, pos.z)
      .setFriction(0.75)
      .setRestitution(0.05);
    if (quat) {
      desc.setRotation({ x: quat.x, y: quat.y, z: quat.z, w: quat.w });
    }
    const collider = this.world.createCollider(desc);
    this.staticColliders.push(collider);
    return collider;
  }

  createKinematicBox(pos, size, quat = null) {
    const rbDesc = this.RAPIER.RigidBodyDesc.kinematicPositionBased()
      .setTranslation(pos.x, pos.y, pos.z);
    if (quat) {
      rbDesc.setRotation({ x: quat.x, y: quat.y, z: quat.z, w: quat.w });
    }
    const body = this.world.createRigidBody(rbDesc);
    const colDesc = this.RAPIER.ColliderDesc.cuboid(size.x * 0.5, size.y * 0.5, size.z * 0.5)
      .setFriction(0.85)
      .setRestitution(0.0);
    const collider = this.world.createCollider(colDesc, body);
    const entry = { body, collider };
    this.kinematicBodies.push(entry);
    return entry;
  }

  createDynamicBox(pos, halfExtents, options = {}) {
    const rbDesc = this.RAPIER.RigidBodyDesc.dynamic()
      .setTranslation(pos.x, pos.y, pos.z)
      .setLinearDamping(options.linearDamping ?? CONFIG.physics.cubeLinearDamping)
      .setAngularDamping(options.angularDamping ?? CONFIG.physics.cubeAngularDamping)
      .setCcdEnabled(true);
    const body = this.world.createRigidBody(rbDesc);
    const colDesc = this.RAPIER.ColliderDesc.cuboid(halfExtents.x, halfExtents.y, halfExtents.z)
      .setMass(options.mass ?? CONFIG.physics.cubeMass)
      .setFriction(options.friction ?? 0.72)
      .setRestitution(options.restitution ?? 0.12);
    const collider = this.world.createCollider(colDesc, body);
    const entry = { body, collider };
    this.dynamicBodies.push(entry);
    return entry;
  }

  removeRigidBody(body) {
    if (!this.world || !body) return;
    try {
      this.world.removeRigidBody(body);
    } catch (_) {}
  }

  step(dt) {
    if (!this.world) return;
    const clamped = Math.min(dt, 0.05);
    this.accumulator += clamped;
    const h = CONFIG.physics.fixedTimestep;
    let steps = 0;
    while (this.accumulator >= h && steps < CONFIG.physics.maxSubsteps) {
      this.world.timestep = h;
      this.world.step();
      this.accumulator -= h;
      steps++;
    }
  }
}
