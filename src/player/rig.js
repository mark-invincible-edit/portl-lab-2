import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { ArmIKSolver } from './bodyIK.js';
import { ProceduralWalkAnimator } from './walkAnimation.js';
import { PortalGun } from './portalGun.js';

const REQUIRED_BONE_SUFFIXES = [
  'hips', 'spine', 'spine1', 'spine2', 'neck', 'head',
  'leftshoulder', 'leftarm', 'leftforearm', 'lefthand',
  'leftupleg', 'leftleg', 'leftfoot', 'lefttoebase',
  'rightshoulder', 'rightarm', 'rightforearm', 'righthand',
  'rightupleg', 'rightleg', 'rightfoot', 'righttoebase'
];

/**
 * Player Rig, Mixamo Humanoid Avatar, Bone Discovery, IK + Walk Integration,
 * Portal Gun Attachment, and XR Offset Correction.
 */
export class PlayerRig {
  constructor(scene, camera, assets) {
    this.scene = scene;
    this.camera = camera;
    this.assets = assets;

    // Root rig positioned at the player's ground/foot location
    this.rig = new THREE.Group();
    this.rig.name = 'player_xr_rig';
    this.scene.add(this.rig);

    // Desktop pitch/yaw hierarchy (bypassed automatically during WebXR tracking)
    this.desktopPitch = 0;
    this.camera.position.set(0, CONFIG.player.eyeHeightDesktop, 0);
    this.rig.add(this.camera);

    // Humanoid body root rendered in world space from neck down
    this.bodyRoot = new THREE.Group();
    this.bodyRoot.name = 'player_body_root';
    this.scene.add(this.bodyRoot);

    this.bodyModelPivot = new THREE.Group();
    this.bodyRoot.add(this.bodyModelPivot);

    this.bones = {};
    this.bodyYaw = 0;
    this.normalizedBodyScale = 1.0;

    this.armIK = new ArmIKSolver();
    this.walkAnim = new ProceduralWalkAnimator();
    this.portalGun = new PortalGun(assets);

    // Grounded fake blob shadow beneath player feet
    const shadowGeo = new THREE.PlaneGeometry(0.95, 0.95);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: assets.getTexture('blob_shadow_sprite'),
      transparent: true,
      depthWrite: false,
      opacity: 0.55
    });
    this.playerShadow = new THREE.Mesh(shadowGeo, shadowMat);
    this.playerShadow.rotation.x = -Math.PI * 0.5;
    this.scene.add(this.playerShadow);

    // Scratch math objects
    this._headWorldPos = new THREE.Vector3();
    this._headWorldDir = new THREE.Vector3();
    this._headLocal = new THREE.Vector3();
    this._bodyFwd = new THREE.Vector3();
    this._bodyRight = new THREE.Vector3();
    this._tmpVel = new THREE.Vector3();
    this._lastFootPos = new THREE.Vector3();

    this.loadPlayerModel();
    this.attachPortalGunDesktop();
  }

  loadPlayerModel() {
    const gltf = this.assets.getModel('playermodel');
    if (gltf && gltf.scene) {
      const model = gltf.scene;

      // Preserve embedded materials unless config explicitly overrides
      if (CONFIG.playerModel.overrideMaterials) {
        const mat = this.assets.getSurfaceMaterial('panel_metal_dark_albedo');
        model.traverse((n) => { if (n.isMesh) n.material = mat; });
      }

      // Log complete node hierarchy as required
      if (CONFIG.debug.logBoneHierarchy) {
        console.groupCollapsed('[PlayerModel] Loaded assets/playermodel.glb Node Hierarchy');
        const dump = (node, depth = 0) => {
          console.log(`${'  '.repeat(depth)}- ${node.name || '(unnamed)'} [${node.type}]`);
          for (let i = 0; i < node.children.length; i++) dump(node.children[i], depth + 1);
        };
        dump(model);
        console.groupEnd();
      }

      // Auto-normalize height from bounding box to CONFIG.player.targetHeight
      model.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(model);
      const size = new THREE.Vector3();
      box.getSize(size);
      const rawHeight = Math.max(size.y, 0.1);
      this.normalizedBodyScale = CONFIG.player.targetHeight / rawHeight;
      model.position.y -= box.min.y;

      this.bodyModelPivot.add(model);
      this.discoverMixamoBones(model);
      this.applyPlayerModelTransforms();

      // Hide player head mesh by scaling Head bone nearly to zero
      if (this.bones.head) {
        const hs = CONFIG.playerModel.headScale;
        this.bones.head.scale.set(hs, hs, hs);
      }

      // Initialize IK chains from rest T-pose before any animation runs
      this.bodyRoot.updateMatrixWorld(true);
      this.armIK.setupChain('left', this.bones.leftarm, this.bones.leftforearm, this.bones.lefthand);
      this.armIK.setupChain('right', this.bones.rightarm, this.bones.rightforearm, this.bones.righthand);
      this.walkAnim.bind(this.bones);
    } else {
      // Minimal procedural torso/leg proxy if playermodel.glb is not yet present
      this.buildProceduralBodyFallback();
    }
  }

  /**
   * Case-insensitive suffix matching resilient to mixamorig:, mixamorig1:, or stripped prefixes.
   */
  discoverMixamoBones(root) {
    this.bones = {};
    const allBones = [];
    root.traverse((obj) => {
      if (obj.isBone || obj.type === 'Bone') {
        allBones.push(obj);
      }
    });

    for (let i = 0; i < REQUIRED_BONE_SUFFIXES.length; i++) {
      const suffix = REQUIRED_BONE_SUFFIXES[i];
      // Match exact suffix after stripping punctuation/prefixes, preferring exact end match
      let match = null;
      for (let j = 0; j < allBones.length; j++) {
        const clean = allBones[j].name.toLowerCase().replace(/[^a-z0-9]/g, '');
        if (clean === suffix || clean.endsWith(suffix)) {
          // Guard against 'spine' matching 'spine1' or 'leftarm' matching 'leftforearm'
          if (suffix === 'spine' && (clean.endsWith('spine1') || clean.endsWith('spine2'))) continue;
          if (suffix === 'leftarm' && clean.endsWith('leftforearm')) continue;
          if (suffix === 'rightarm' && clean.endsWith('rightforearm')) continue;
          if (suffix === 'leftleg' && clean.endsWith('leftupleg')) continue;
          if (suffix === 'rightleg' && clean.endsWith('rightupleg')) continue;
          match = allBones[j];
          break;
        }
      }
      if (match) {
        this.bones[suffix] = match;
      } else {
        console.warn(`[PlayerModel] Missing expected Mixamo bone matching suffix "${suffix}".`);
      }
    }
  }

  buildProceduralBodyFallback() {
    const suitMat = this.assets.getSurfaceMaterial('panel_metal_dark_albedo', { roughness: 0.65 });
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.56, 0.22), suitMat);
    torso.position.set(0, 1.15, 0);
    const legL = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.82, 0.14), suitMat);
    legL.position.set(-0.11, 0.44, 0);
    const legR = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.82, 0.14), suitMat);
    legR.position.set(0.11, 0.44, 0);
    this.bodyModelPivot.add(torso, legL, legR);
  }

  applyPlayerModelTransforms() {
    const cfg = CONFIG.playerModel;
    const s = this.normalizedBodyScale * cfg.scale;
    this.bodyModelPivot.scale.setScalar(s);
    this.bodyModelPivot.position.set(cfg.positionOffset.x, cfg.positionOffset.y, cfg.positionOffset.z);
    this.bodyModelPivot.rotation.set(
      THREE.MathUtils.degToRad(cfg.rotationOffsetDeg.x),
      THREE.MathUtils.degToRad(cfg.rotationOffsetDeg.y),
      THREE.MathUtils.degToRad(cfg.rotationOffsetDeg.z)
    );
  }

  attachPortalGunDesktop() {
    this.camera.add(this.portalGun.root);
    this.portalGun.root.position.set(0, 0, 0);
    this.portalGun.root.rotation.set(0, 0, 0);
    this.portalGun.applyConfigTransforms(false);
  }

  attachPortalGunToVR(xrManager) {
    const gunHand = xrManager.getGunHand();
    const grip = xrManager.getGrip(gunHand);
    if (grip) {
      grip.add(this.portalGun.root);
      this.portalGun.root.position.set(0, 0, 0);
      this.portalGun.root.rotation.set(0, 0, 0);
      this.portalGun.applyConfigTransforms(true);
    } else {
      this.attachPortalGunDesktop();
    }
  }

  getForwardHorizontal(out = new THREE.Vector3()) {
    this.camera.getWorldDirection(out);
    out.y = 0;
    if (out.lengthSq() < 1e-5) {
      out.set(0, 0, -1).applyAxisAngle(new THREE.Vector3(0, 1, 0), this.rig.rotation.y);
    } else {
      out.normalize();
    }
    return out;
  }

  setSpawnPose(pos, yawRad = 0) {
    this.rig.position.copy(pos);
    this.rig.rotation.set(0, yawRad, 0);
    this.desktopPitch = 0;
    this.camera.rotation.set(0, 0, 0);
    this.bodyYaw = yawRad;
    this._lastFootPos.copy(pos);
    this.bodyRoot.position.copy(pos);
    this.bodyRoot.rotation.set(0, yawRad, 0);
  }

  /**
   * Corrects XR rig position when rotating yaw during portal exit so the headset
   * lands cleanly on the destination point without roomscale offset popping.
   */
  applyPortalYawAndOffset(deltaYaw, newFootPos) {
    this.rig.rotation.y += deltaYaw;
    this.bodyYaw += deltaYaw;

    // Account for roomscale horizontal head offset inside the XR playspace
    this._headLocal.set(this.camera.position.x, 0, this.camera.position.z);
    this._headLocal.applyAxisAngle(new THREE.Vector3(0, 1, 0), this.rig.rotation.y);

    this.rig.position.set(
      newFootPos.x - this._headLocal.x,
      newFootPos.y,
      newFootPos.z - this._headLocal.z
    );
    this.rig.updateMatrixWorld(true);
  }

  update(dt, xrManager, characterPhysics) {
    const isVR = xrManager.isPresenting;

    // Synchronize rig position with physics foot position (preserving roomscale local offset in VR)
    if (isVR) {
      this._headLocal.set(this.camera.position.x, 0, this.camera.position.z);
      this._headLocal.applyAxisAngle(new THREE.Vector3(0, 1, 0), this.rig.rotation.y);
      this.rig.position.set(
        characterPhysics.position.x - this._headLocal.x,
        characterPhysics.position.y,
        characterPhysics.position.z - this._headLocal.z
      );
    } else {
      this.rig.position.copy(characterPhysics.position);
      this.camera.position.set(0, CONFIG.player.eyeHeightDesktop, 0);
    }

    // Position body root under headset XZ and foot Y
    this.camera.getWorldPosition(this._headWorldPos);
    this.camera.getWorldDirection(this._headWorldDir);
    this.bodyRoot.position.set(this._headWorldPos.x, characterPhysics.position.y, this._headWorldPos.z);

    // Smooth body yaw follow with deadzone
    const headYaw = Math.atan2(this._headWorldDir.x, this._headWorldDir.z);
    let yawDiff = Math.atan2(Math.sin(headYaw - this.bodyYaw), Math.cos(headYaw - this.bodyYaw));
    const deadzone = THREE.MathUtils.degToRad(CONFIG.playerModel.bodyYawDeadzoneDeg);
    if (Math.abs(yawDiff) > deadzone) {
      const targetYaw = headYaw - Math.sign(yawDiff) * deadzone;
      const stepDiff = Math.atan2(Math.sin(targetYaw - this.bodyYaw), Math.cos(targetYaw - this.bodyYaw));
      this.bodyYaw += stepDiff * Math.min(1, CONFIG.playerModel.bodyYawFollowSpeed * dt);
    }
    this.bodyRoot.rotation.set(0, this.bodyYaw, 0);

    // Procedural walk animation driven by horizontal movement velocity
    this._bodyFwd.set(Math.sin(this.bodyYaw), 0, Math.cos(this.bodyYaw));
    this._bodyRight.set(Math.cos(this.bodyYaw), 0, -Math.sin(this.bodyYaw));
    const fwdSpeed = characterPhysics.velocity.x * this._bodyFwd.x + characterPhysics.velocity.z * this._bodyFwd.z;
    const rightSpeed = characterPhysics.velocity.x * this._bodyRight.x + characterPhysics.velocity.z * this._bodyRight.z;
    this.walkAnim.update(dt, fwdSpeed, rightSpeed, characterPhysics.grounded);

    // Two-Bone Arm IK driven by tracked VR grips (or relaxed pose when untracked)
    this.bodyRoot.updateMatrixWorld(true);
    this.armIK.solveArm('left', this.bodyRoot, xrManager.getGrip('left'), isVR && xrManager.handTracked.left);
    this.armIK.solveArm('right', this.bodyRoot, xrManager.getGrip('right'), isVR && xrManager.handTracked.right);

    // Hide body on desktop if camera is right inside shoulders unless looking down, keep visible in VR
    this.bodyRoot.visible = isVR || this.desktopPitch < -0.25;

    // Grounded player fake blob shadow
    this.playerShadow.position.set(
      characterPhysics.position.x,
      characterPhysics.position.y + 0.02,
      characterPhysics.position.z
    );

    this.portalGun.update(dt, isVR);
  }
}
