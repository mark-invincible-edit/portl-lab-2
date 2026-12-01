import * as THREE from 'three';
import { CONFIG } from './config.js';
import { AssetManager } from './core/assets.js';
import { AudioManager } from './core/audio.js';
import { GameState } from './core/gameState.js';
import { InputManager } from './core/input.js';
import { createRenderer } from './core/renderer.js';
import { PhysicsWorld } from './physics/world.js';
import { CharacterPhysics } from './physics/character.js';
import { PhysicsObjectManager } from './physics/objects.js';
import { Portal } from './portals/portal.js';
import { PortalPlacementSystem } from './portals/placement.js';
import { PortalRenderer } from './portals/rendering.js';
import { PortalTeleportationSystem } from './portals/teleportation.js';
import { PlayerRig } from './player/rig.js';
import { LocomotionController } from './player/locomotion.js';
import { LaserSystem } from './world/lasers.js';
import { LevelLoader } from './world/levelLoader.js';
import { VFXManager } from './vfx/effects.js';
import { XRManager } from './core/xr.js';
import { DialogueManager } from './story/dialogue.js';
import { StoryEventManager } from './story/events.js';
import { CinematicManager } from './story/cinematics.js';
import { MainMenuUI } from './ui/mainMenu.js';
import { PauseMenuUI } from './ui/pauseMenu.js';
import { WristMenuUI } from './ui/wristMenu.js';
import { SubtitleDisplay } from './ui/subtitleDisplay.js';
import { ComfortVignette } from './ui/comfortVignette.js';
import { DebugTuningUI } from './ui/debugGui.js';
import { LEVELS, getLevelById } from './levels/index.js';

const $ = (id) => document.getElementById(id);
const elements = {
  canvas: $('game-canvas'),
  boot: $('boot-overlay'),
  progress: $('progress-fill'),
  percent: $('loading-pct'),
  status: $('loading-status'),
  desktop: $('btn-start-desktop'),
  vr: $('btn-enter-vr'),
  vrHud: $('btn-enter-vr-hud'),
  vrBar: $('desktop-vr-bar'),
  xrNote: $('xr-support-note'),
  fatal: $('fatal-error'),
  crosshair: $('desktop-crosshair'),
  bluePip: $('pip-blue'),
  orangePip: $('pip-orange')
};

function setProgress(pct, label) {
  const value = Math.max(0, Math.min(100, Math.round(pct)));
  if (elements.progress) elements.progress.style.width = `${value}%`;
  if (elements.percent) elements.percent.textContent = `${value}%`;
  if (elements.status && label) elements.status.textContent = label;
}

function showFatal(error) {
  console.error('[PortalLab] Startup error:', error);
  if (elements.status) elements.status.textContent = 'INITIALIZATION INTERRUPTED';
  if (elements.fatal) {
    elements.fatal.style.display = 'block';
    elements.fatal.textContent = `${error?.message || error}\n\nCheck the browser console and confirm the project is served over HTTPS or localhost.`;
  }
}

async function boot() {
  if (!elements.canvas) throw new Error('The game canvas could not be found.');

  setProgress(4, 'Preparing the spatial renderer...');
  const { renderer } = createRenderer(elements.canvas);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(72, window.innerWidth / window.innerHeight, 0.06, 180);
  camera.name = 'player_head_camera';

  setProgress(10, 'Loading facility surfaces and optional models...');
  const assets = new AssetManager(renderer);
  await assets.loadAll((pct, label) => setProgress(10 + pct * 0.54, label || 'Loading facility assets...'));

  setProgress(68, 'Starting collision and object physics...');
  const physics = new PhysicsWorld();
  await physics.init();

  const audio = new AudioManager(camera);
  const vfx = new VFXManager(scene, assets);
  const character = new CharacterPhysics(physics);
  const rig = new PlayerRig(scene, camera, assets);
  const xr = new XRManager(renderer, rig.rig);
  const input = new InputManager(elements.canvas, xr);
  const locomotion = new LocomotionController(rig, character, xr, audio);

  const bluePortal = new Portal('blue', CONFIG.portals.blueColor);
  const orangePortal = new Portal('orange', CONFIG.portals.orangeColor);
  scene.add(bluePortal.group, orangePortal.group);
  const portalPlacement = new PortalPlacementSystem(bluePortal, orangePortal, audio, vfx);
  const portalTeleportation = new PortalTeleportationSystem(bluePortal, orangePortal, audio, vfx);
  const portalRenderer = new PortalRenderer(renderer, scene, bluePortal, orangePortal);
  const physicsObjects = new PhysicsObjectManager(scene, physics, assets, audio, vfx);
  const lasers = new LaserSystem(scene, assets, audio);
  const levels = new LevelLoader(scene, assets, physics, physicsObjects, lasers, audio, vfx);
  const gameState = new GameState(LEVELS);

  const subtitles = new SubtitleDisplay(camera);
  const dialogue = new DialogueManager(audio, subtitles);
  const storyEvents = new StoryEventManager(dialogue);
  const cinematics = new CinematicManager(scene, assets, audio, dialogue);
  cinematics.attachCameraOverlays(camera);
  const vignette = new ComfortVignette(camera);
  const debugUI = new DebugTuningUI(rig, { blue: bluePortal, orange: orangePortal }, xr);

  let pendingLevelId = null;
  let transitionLocked = false;
  let bootHidden = false;

  const hideBoot = () => {
    if (bootHidden) return;
    bootHidden = true;
    elements.boot?.classList.add('hidden');
    window.setTimeout(() => { if (elements.boot) elements.boot.style.display = 'none'; }, 300);
    elements.vrBar.style.display = xr.isSupported && !xr.isPresenting ? 'flex' : 'none';
  };

  const mainMenu = new MainMenuUI(gameState, LEVELS, {
    onStartLevel: (id) => {
      hideBoot();
      loadLevel(id);
      if (!xr.isPresenting) input.requestPointerLock();
    },
    onHandednessChanged: () => rig.portalGun.applyConfigTransforms(xr.isPresenting)
  });
  scene.add(mainMenu.panel.group);

  const pauseMenu = new PauseMenuUI(gameState, {
    onResume: () => closePause(true),
    onRestartCheckpoint: () => {
      levels.respawnAtCheckpoint(character, rig, portalPlacement);
      gameState.health = CONFIG.player.maxHealth;
      dialogue.playKey('hazard_respawn', true);
      closePause(true);
    },
    onRestartChamber: () => {
      const id = gameState.currentLevelId;
      closePause(false);
      loadLevel(id);
    },
    onMainMenu: () => {
      closePause(false);
      loadLevel('lobby');
    },
    onHandednessChanged: () => rig.portalGun.applyConfigTransforms(xr.isPresenting)
  });
  scene.add(pauseMenu.panel.group);

  const wristMenu = new WristMenuUI({
    onRestartCheckpoint: () => {
      levels.respawnAtCheckpoint(character, rig, portalPlacement);
      gameState.health = CONFIG.player.maxHealth;
      dialogue.playKey('hazard_respawn', true);
    },
    onOpenPause: () => openPause(),
    onToggleDebug: () => {
      debugUI.toggle();
      wristMenu.redraw();
    }
  });

  function loadLevel(id) {
    const level = getLevelById(id);
    if (!level) {
      console.error(`[PortalLab] Unknown area: ${id}`);
      return;
    }
    transitionLocked = false;
    pendingLevelId = null;
    dialogue.resetLevelMemory();
    cinematics.clear();
    gameState.setLevel(id);
    levels.load(level, character, rig, portalPlacement);
    storyEvents.loadForLevel(level);
    mainMenu.panel.group.visible = id === 'lobby';
    pauseMenu.panel.setOpen(false, true);
    if (id === 'betrayal') cinematics.startBetrayalClaw(levels);
    if (id === 'ending') cinematics.startEndingSequence(levels, () => { pendingLevelId = 'lobby'; });
    audio.setAmbience(level.ambience || 'ambience_lab');
    if (id === 'lobby') mainMenu.redraw();
  }

  function openPause() {
    if (gameState.paused || gameState.currentLevelId === 'lobby') return;
    gameState.setPaused(true);
    input.exitPointerLock();
  }

  function closePause(relock = false) {
    gameState.setPaused(false);
    if (relock && !xr.isPresenting) input.requestPointerLock();
  }

  function killPlayer(reason = 'hazard') {
    if (gameState.playerDead) return;
    gameState.playerDead = true;
    gameState.health = 0;
    audio.play(reason === 'incinerator' ? 'boss_damage' : 'portal_close', character.position, 0.75);
    window.setTimeout(() => {
      if (!gameState.playerDead) return;
      levels.respawnAtCheckpoint(character, rig, portalPlacement);
      gameState.health = CONFIG.player.maxHealth;
      gameState.playerDead = false;
      dialogue.playKey('hazard_respawn', true);
    }, 550);
  }

  function damagePlayer(amount = 18) {
    if (gameState.playerDead || gameState.paused) return;
    gameState.health = Math.max(0, gameState.health - (Number.isFinite(amount) ? amount : 18));
    if (gameState.health <= 0) killPlayer('turret');
  }

  gameState.on('pauseChanged', (paused) => {
    if (paused) pauseMenu.openInFrontOfCamera(camera);
    else pauseMenu.close();
  });

  xr.onSessionStart(() => {
    hideBoot();
    elements.vrBar.style.display = 'none';
    rig.attachPortalGunToVR(xr);
    wristMenu.attachToOffHand(xr);
    audio.ensureContext();
  });
  xr.onSessionEnd(() => {
    rig.attachPortalGunDesktop();
    wristMenu.panel.setOpen(false, true);
    elements.vrBar.style.display = xr.isSupported ? 'flex' : 'none';
    elements.crosshair.style.display = 'none';
  });
  xr.onControllersChanged(() => {
    if (xr.isPresenting) {
      rig.attachPortalGunToVR(xr);
      wristMenu.attachToOffHand(xr);
    }
  });

  input.onFirstGesture(() => audio.ensureContext());

  const uiRaycaster = new THREE.Raycaster();
  const desktopRay = new THREE.Vector2();
  const uiMeshes = () => {
    const list = [];
    if (mainMenu.panel.group.visible && gameState.currentLevelId === 'lobby') list.push(mainMenu.panel.screenMesh);
    if (pauseMenu.panel.group.visible) list.push(pauseMenu.panel.screenMesh);
    if (xr.isPresenting && wristMenu.panel.group.visible) list.push(wristMenu.panel.screenMesh);
    return list;
  };

  function updateUiInteraction(state) {
    let consumed = false;
    const targets = uiMeshes();
    const panelsHit = new Set();
    if (xr.isPresenting) {
      for (const hand of ['left', 'right']) {
        const controller = xr.getController(hand);
        if (!controller) continue;
        controller.updateMatrixWorld(true);
        const origin = new THREE.Vector3();
        const dir = new THREE.Vector3(0, 0, -1);
        controller.getWorldPosition(origin);
        controller.getWorldDirection(dir);
        uiRaycaster.set(origin, dir);
        const hit = uiRaycaster.intersectObjects(targets, false)[0];
        xr.setPointerRayVisible(hand, Boolean(hit), hand === xr.getGunHand() ? CONFIG.portals.blueColor : CONFIG.portals.orangeColor);
        if (!hit) continue;
        const panel = hit.object.userData.uiPanel;
        if (!panel) continue;
        panelsHit.add(panel);
        const redraw = () => {
          if (panel === mainMenu.panel) mainMenu.redraw();
          else if (panel === pauseMenu.panel) pauseMenu.redraw();
          else wristMenu.redraw();
        };
        const clicked = state.uiClickPressed && !consumed;
        if (panel.handlePointer(hit.uv, clicked, redraw, audio, xr, hand) && clicked) consumed = true;
      }
    } else {
      desktopRay.set(input.pointerLocked ? 0 : input.mouseNdcX, input.pointerLocked ? 0 : input.mouseNdcY);
      camera.updateMatrixWorld(true);
      uiRaycaster.setFromCamera(desktopRay, camera);
      const hit = uiRaycaster.intersectObjects(targets, false)[0];
      if (hit) {
        const panel = hit.object.userData.uiPanel;
        if (panel) {
          panelsHit.add(panel);
          const redraw = () => {
            if (panel === mainMenu.panel) mainMenu.redraw();
            else pauseMenu.redraw();
          };
          consumed = panel.handlePointer(hit.uv, state.uiClickPressed, redraw, audio, xr, null);
        }
      }
    }
    if (mainMenu.panel.hoveredId && !panelsHit.has(mainMenu.panel)) {
      mainMenu.panel.hoveredId = null;
      mainMenu.redraw();
    }
    if (pauseMenu.panel.hoveredId && !panelsHit.has(pauseMenu.panel)) {
      pauseMenu.panel.hoveredId = null;
      pauseMenu.redraw();
    }
    return consumed;
  }

  function firePortal(colorId) {
    const isVR = xr.isPresenting;
    const aimOrigin = new THREE.Vector3();
    const aimDir = new THREE.Vector3();
    const muzzle = rig.portalGun.getMuzzleWorldPosition(new THREE.Vector3());
    let reference = rig.getForwardHorizontal(new THREE.Vector3());
    if (isVR) {
      aimOrigin.copy(muzzle);
      rig.portalGun.getAimDirection(aimDir);
      reference.set(aimDir.x, 0, aimDir.z).normalize();
    } else {
      camera.getWorldPosition(aimOrigin);
      camera.getWorldDirection(aimDir);
      reference = rig.getForwardHorizontal(reference);
    }
    const result = portalPlacement.firePortal(colorId, aimOrigin, aimDir, muzzle, reference, levels.rayTargets);
    rig.portalGun.triggerFireFeedback(colorId === 'blue' ? CONFIG.portals.blueColor : CONFIG.portals.orangeColor);
    if (isVR) xr.pulseHaptics(xr.getGunHand(), result.placed ? 0.42 : 0.16, 45);
    return result;
  }

  const holdOrigin = new THREE.Vector3();
  const holdDirection = new THREE.Vector3(0, 0, -1);

  function getAim(origin, aimDir) {
    if (xr.isPresenting) {
      rig.portalGun.getAimDirection(aimDir);
      rig.portalGun.getMuzzleWorldPosition(origin);
    } else {
      camera.getWorldDirection(aimDir);
      camera.getWorldPosition(origin);
    }
    return { origin, direction: aimDir };
  }

  function interact(state) {
    const aim = getAim(holdOrigin, holdDirection);
    if (state.grabPressed) physicsObjects.tryToggleGrab(aim.origin, aim.direction);
    if (state.clearPortalsPressed) portalPlacement.clearPortals();
    if (state.fireBluePressed) firePortal('blue');
    if (state.fireOrangePressed) firePortal('orange');
  }

  function handleBootButtons() {
    elements.desktop?.addEventListener('click', () => {
      audio.ensureContext();
      hideBoot();
      if (gameState.currentLevelId !== 'lobby') loadLevel('lobby');
      elements.canvas.focus?.();
    });
    const enterVR = async () => {
      audio.ensureContext();
      try {
        await xr.enterVR();
      } catch (error) {
        if (elements.xrNote) elements.xrNote.textContent = `WebXR could not start: ${error.message}`;
        console.warn('[XR] Could not enter immersive VR:', error);
      }
    };
    elements.vr?.addEventListener('click', enterVR);
    elements.vrHud?.addEventListener('click', enterVR);
  }
  handleBootButtons();

  setProgress(88, 'Building the first room and activating the test console...');
  loadLevel('lobby');
  setProgress(100, 'Facility ready. Choose desktop or immersive VR.');
  if (elements.desktop) elements.desktop.disabled = false;

  const xrSupported = await xr.checkSupport();
  elements.vr.disabled = !xrSupported;
  elements.vrHud.disabled = !xrSupported;
  if (elements.xrNote) {
    elements.xrNote.textContent = xrSupported
      ? 'WebXR immersive VR available. Use a secure HTTPS origin or localhost.'
      : 'WebXR unavailable here. Desktop mode remains available.';
  }
  elements.vrBar.style.display = xrSupported ? 'flex' : 'none';

  let previousTime = 0;
  let elapsedTime = 0;
  renderer.setAnimationLoop((timeMs) => {
    const now = timeMs * 0.001;
    const dt = previousTime ? Math.min(0.05, Math.max(0, now - previousTime)) : 0;
    previousTime = now;
    elapsedTime += dt;

    const state = input.update();
    mainMenu.panel.updateAnimation(dt);
    pauseMenu.panel.updateAnimation(dt);
    wristMenu.panel.updateAnimation(dt);

    const uiConsumed = updateUiInteraction(state);
    if (state.pausePressed && gameState.currentLevelId !== 'lobby') {
      if (gameState.paused) closePause(!xr.isPresenting);
      else openPause();
    }
    if (state.debugPressed) debugUI.toggle();

    if (!bootHidden) {
      portalRenderer.render(camera);
      renderer.render(scene, camera);
      return;
    }

    elements.crosshair.style.display = (!xr.isPresenting && input.pointerLocked && !gameState.paused) ? 'block' : 'none';
    elements.bluePip.classList.toggle('active', bluePortal.isOpen);
    elements.orangePip.classList.toggle('active', orangePortal.isOpen);

    const locked = gameState.paused || gameState.playerDead || cinematics.isMovementLocked();
    if (!gameState.paused && !gameState.playerDead) {
      locomotion.update(dt, state, locked);
      rig.update(dt, xr, character);
      camera.updateMatrixWorld(true);

      getAim(holdOrigin, holdDirection);
      const uiClickConsumed = uiConsumed;
      if (!uiClickConsumed) {
        if (!xr.isPresenting && state.uiClickPressed && !input.pointerLocked) {
          input.requestPointerLock();
        } else {
          interact(state);
        }
      }

      physics.step(dt);
      portalTeleportation.update(dt, rig, character, physicsObjects, levels.turrets);
      physicsObjects.update(dt, holdOrigin, holdDirection, levels.rayTargets);
      bluePortal.update(dt, elapsedTime, orangePortal.isOpen);
      orangePortal.update(dt, elapsedTime, bluePortal.isOpen);
      storyEvents.update(character.position, levels);
      dialogue.update(dt);
      cinematics.update(dt, character, gameState);
      levels.update(
        dt,
        gameState.levelElapsed,
        character,
        rig,
        portalPlacement,
        bluePortal,
        orangePortal,
        damagePlayer,
        killPlayer,
        (nextId) => {
          if (nextId && !transitionLocked) {
            transitionLocked = true;
            const next = gameState.unlockNextLevel();
            pendingLevelId = nextId || next?.id || null;
          }
        },
        dialogue
      );
      vfx.update(dt);
      audio.updateListener();
      vignette.setStrength(locomotion.vignetteAmount);
      wristMenu.updateStatus(gameState.currentLevelId, bluePortal.isOpen, orangePortal.isOpen);
      gameState.levelElapsed += dt;
    } else {
      // Menus and captions remain responsive while the simulation is paused.
      dialogue.update(dt * 0.25);
      vfx.update(dt);
      audio.updateListener();
      bluePortal.update(dt, elapsedTime, orangePortal.isOpen);
      orangePortal.update(dt, elapsedTime, bluePortal.isOpen);
    }

    if (pendingLevelId) {
      const next = pendingLevelId;
      pendingLevelId = null;
      loadLevel(next);
    }

    portalRenderer.render(camera);
    renderer.render(scene, camera);
  });
}

boot().catch(showFatal);
