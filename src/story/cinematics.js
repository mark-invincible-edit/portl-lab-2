import * as THREE from 'three';

/**
 * Interactive In-Engine Cinematics:
 * 1. Act II Betrayal: Overhead mechanical claw grabs the player, moves smoothly along
 *    an industrial ceiling rail past warning signage, and drops them onto the moving
 *    incinerator conveyor belt while keeping free VR/Desktop head look active!
 * 2. Ending Sequence: Surface Access Elevator rises from dark industrial depth into
 *    natural daylight, opens onto the sunlit outside world, lets the player step out
 *    and look around, then fades to PORTALLAB — END OF TESTING PROGRAM + credits.
 */
export class CinematicManager {
  constructor(scene, assets, audio, dialogue) {
    this.scene = scene;
    this.assets = assets;
    this.audio = audio;
    this.dialogue = dialogue;

    this.activeType = null; // 'betrayal_claw' | 'ending_ascent' | null
    this.timer = 0;
    this.phase = 0;
    this.clawGroup = null;
    this.fadeAlpha = 0;
    this.endingCardVisible = false;
    this.onEndingComplete = null;

    // 3D Fade/Title overlay quad attached to camera so it works identically in VR and Desktop!
    this.fadeMesh = null;
    this.titleMesh = null;
    this.titleCanvas = null;
    this.titleCtx = null;
    this.titleTex = null;
  }

  attachCameraOverlays(camera) {
    const fadeGeo = new THREE.PlaneGeometry(3.2, 3.2);
    const fadeMat = new THREE.MeshBasicMaterial({
      color: 0x090b0d,
      transparent: true,
      opacity: 0,
      depthTest: false,
      depthWrite: false
    });
    this.fadeMesh = new THREE.Mesh(fadeGeo, fadeMat);
    this.fadeMesh.position.set(0, 0, -0.35);
    this.fadeMesh.renderOrder = 998;
    this.fadeMesh.visible = false;
    camera.add(this.fadeMesh);

    this.titleCanvas = document.createElement('canvas');
    this.titleCanvas.width = 1024;
    this.titleCanvas.height = 512;
    this.titleCtx = this.titleCanvas.getContext('2d');
    this.titleTex = new THREE.CanvasTexture(this.titleCanvas);
    this.titleTex.colorSpace = THREE.SRGBColorSpace;

    const titleMat = new THREE.MeshBasicMaterial({
      map: this.titleTex,
      transparent: true,
      opacity: 0,
      depthTest: false,
      depthWrite: false
    });
    this.titleMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 0.58), titleMat);
    this.titleMesh.position.set(0, 0, -1.05);
    this.titleMesh.renderOrder = 999;
    this.titleMesh.visible = false;
    camera.add(this.titleMesh);
  }

  drawEndingCard(showCredits = false) {
    const ctx = this.titleCtx;
    const w = this.titleCanvas.width;
    const h = this.titleCanvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(10, 13, 16, 0.0)';
    ctx.fillRect(0, 0, w, h);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#eaece8';
    ctx.font = 'bold 74px monospace';
    ctx.fillText('PORTALLAB', w * 0.5, 175);

    ctx.fillStyle = '#f2741f';
    ctx.fillRect(w * 0.5 - 240, 202, 480, 4);

    ctx.fillStyle = '#c8d1d8';
    ctx.font = 'bold 30px monospace';
    ctx.fillText('END OF TESTING PROGRAM', w * 0.5, 260);

    if (showCredits) {
      ctx.fillStyle = '#8b96a0';
      ctx.font = '20px monospace';
      ctx.fillText('FACILITY SUPERVISORY CORE: OFFLINE', w * 0.5, 330);
      ctx.fillText('SUBJECT STATUS: OUTSIDE CONTAINMENT', w * 0.5, 366);
      ctx.fillText('RETURNING TO MAIN TERMINAL...', w * 0.5, 425);
    }
    this.titleTex.needsUpdate = true;
  }

  clear() {
    this.activeType = null;
    this.timer = 0;
    this.phase = 0;
    this.fadeAlpha = 0;
    if (this.fadeMesh) {
      this.fadeMesh.visible = false;
      this.fadeMesh.material.opacity = 0;
    }
    if (this.titleMesh) {
      this.titleMesh.visible = false;
      this.titleMesh.material.opacity = 0;
    }
    if (this.clawGroup) {
      this.scene.remove(this.clawGroup);
      this.clawGroup = null;
    }
  }

  startBetrayalClaw(levelLoader) {
    this.clear();
    this.activeType = 'betrayal_claw';
    this.timer = 0;
    this.phase = 0;

    // Build visible industrial overhead claw + rail carriage
    const g = new THREE.Group();
    const metal = this.assets.getSurfaceMaterial('machinery_metal_albedo');
    const hazard = this.assets.getSurfaceMaterial('hazard_stripe_albedo');

    const carriage = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.45, 1.4), hazard);
    carriage.position.y = 4.2;
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 3.2, 10), metal);
    shaft.position.y = 2.6;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.65, 0.09, 8, 16), hazard);
    ring.rotation.x = Math.PI * 0.5;
    ring.position.y = 1.1;

    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const prong = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.85, 0.14), metal);
      prong.position.set(Math.cos(a) * 0.62, 0.72, Math.sin(a) * 0.62);
      g.add(prong);
    }

    g.add(carriage, shaft, ring);
    g.position.set(0, 2.0, 12.0);
    this.scene.add(g);
    this.clawGroup = g;
    this.levelLoader = levelLoader;
  }

  startEndingSequence(levelLoader, onComplete) {
    this.clear();
    this.activeType = 'ending_ascent';
    this.timer = 0;
    this.phase = 0;
    this.levelLoader = levelLoader;
    this.onEndingComplete = onComplete;
    this.audio.setAmbience('elevator_ride');
  }

  isMovementLocked() {
    if (this.activeType === 'betrayal_claw' && this.phase === 1) return true;
    if (this.activeType === 'ending_ascent' && this.phase === 0) return true;
    return false;
  }

  update(dt, characterPhysics, gameState) {
    if (!this.activeType) return;
    this.timer += dt;

    if (this.activeType === 'betrayal_claw') {
      const p = characterPhysics.position;

      // Phase 0: Wait until player steps into the disposal bay trigger (z < 9.5)
      if (this.phase === 0) {
        if (p.z < 9.5) {
          this.phase = 1;
          this.timer = 0;
          this.dialogue.playKey('betrayal_claw', true);
          this.audio.play('door_move', p, 0.9);
          this.audio.setAlarm(true);
        }
        return;
      }

      // Phase 1: Mechanical claw grabs player, lifts them, rides ceiling rail to conveyor start (0, 2.1, -2.5)
      if (this.phase === 1) {
        const dur = 8.5;
        const u = Math.min(1, this.timer / dur);
        const smooth = u * u * (3 - 2 * u);

        const targetX = THREE.MathUtils.lerp(p.x, 0, Math.min(1, dt * 3.0));
        const liftY = u < 0.22
          ? THREE.MathUtils.lerp(0.5, 3.6, u / 0.22)
          : u > 0.85
            ? THREE.MathUtils.lerp(3.6, 2.25, (u - 0.85) / 0.15)
            : 3.6;
        const travelZ = THREE.MathUtils.lerp(9.0, -2.2, smooth);

        characterPhysics.setPosition(new THREE.Vector3(targetX, liftY, travelZ), true);
        if (this.clawGroup) {
          this.clawGroup.position.set(targetX, liftY + 0.6, travelZ);
        }

        if (u >= 1) {
          // Drop player cleanly onto the conveyor belt and release full control with ZERO hints!
          this.phase = 2;
          this.activeType = null;
          this.audio.play('cube_impact', characterPhysics.position, 0.8);
          if (this.levelLoader) {
            this.levelLoader.activeCheckpoint = {
              spawnPos: new THREE.Vector3(0, 2.25, -2.0),
              spawnYaw: 0
            };
          }
        }
      }
      return;
    }

    if (this.activeType === 'ending_ascent') {
      // Phase 0 (0..6.5s): Elevator ascends from underground into natural daylight
      if (this.phase === 0) {
        const u = Math.min(1, this.timer / 6.5);
        const skyColor = new THREE.Color(0x1b2126).lerp(new THREE.Color(0x9bc4e2), u);
        this.scene.background = skyColor;
        if (this.scene.fog) {
          this.scene.fog.color.copy(skyColor);
        }
        if (this.levelLoader && this.levelLoader.lights.length > 0) {
          this.levelLoader.lights[0].intensity = 0.45 + u * 0.95;
        }

        if (u >= 1) {
          this.phase = 1;
          this.timer = 0;
          this.audio.setAmbience('ambience_outside');
          const door = this.levelLoader?.getDoor('surface_elevator_door');
          if (door) door.forcedState = true;
        }
        return;
      }

      // Phase 1: Player is free to step out of the elevator and look around for 9 seconds
      if (this.phase === 1) {
        const steppedOut = characterPhysics.position.z < -3.0;
        if ((steppedOut && this.timer > 6.5) || this.timer > 13.0) {
          this.phase = 2;
          this.timer = 0;
          this.drawEndingCard(false);
          if (this.fadeMesh) this.fadeMesh.visible = true;
          if (this.titleMesh) this.titleMesh.visible = true;
          gameState.markCampaignComplete();
        }
        return;
      }

      // Phase 2: Fade screen to black, show PORTALLAB — END OF TESTING PROGRAM & credits, return to menu
      if (this.phase === 2) {
        const fadeU = Math.min(1, this.timer / 2.8);
        if (this.fadeMesh) this.fadeMesh.material.opacity = fadeU;
        if (this.titleMesh) {
          this.titleMesh.material.opacity = THREE.MathUtils.clamp((this.timer - 1.4) / 1.5, 0, 1);
        }
        if (this.timer > 4.2 && !this.endingCardVisible) {
          this.endingCardVisible = true;
          this.drawEndingCard(true);
        }
        if (this.timer > 9.5) {
          const cb = this.onEndingComplete;
          this.clear();
          if (cb) cb();
        }
      }
    }
  }
}
