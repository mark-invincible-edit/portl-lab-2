/**
 * PortalLab Central Configuration
 * Every tunable parameter, model path, transform offset, portal setting,
 * locomotion parameter, IK constant, physics value, VFX intensity, and audio
 * setting lives here so both gameplay systems and Debug Tuning Mode stay in sync.
 */
export const CONFIG = {
  assets: {
    basePath: './assets/',
    playerModelPath: './assets/playermodel.glb',
    portalGunPath: './assets/portalgun.glb',
    texturesPath: './assets/textures/',
    soundsPath: './assets/sounds/',
    fontsPath: './assets/fonts/'
  },

  renderer: {
    antialiasDesktop: true,
    antialiasVR: false,
    maxPixelRatioDesktop: 2.0,
    xrFramebufferScale: 0.9,
    xrFoveation: 0.75,
    maxAnisotropy: 4,
    shadowsEnabled: false,
    toneMappingExposure: 1.05
  },

  player: {
    targetHeight: 1.72,
    eyeHeightDesktop: 1.60,
    capsuleRadius: 0.34,
    capsuleHalfHeight: 0.52,
    handedness: 'right', // 'right' | 'left'
    locomotionReference: 'head', // 'head' | 'controller'
    moveSpeed: 4.6,
    sprintMultiplier: 1.0,
    airControl: 0.42,
    jumpSpeed: 5.8,
    turnMode: 'snap', // 'snap' | 'smooth'
    snapTurnAngleDeg: 30,
    smoothTurnSpeedDeg: 115,
    comfortVignette: true,
    vignetteStrength: 0.42,
    reachDistance: 2.6,
    holdDistance: 1.35,
    maxHealth: 100
  },

  playerModel: {
    scale: 1.0,
    positionOffset: { x: 0.0, y: 0.0, z: -0.05 },
    rotationOffsetDeg: { x: 0.0, y: 180.0, z: 0.0 },
    overrideMaterials: false,
    headScale: 0.001,
    bodyYawDeadzoneDeg: 24,
    bodyYawFollowSpeed: 7.5
  },

  portalGun: {
    targetLength: 0.48,
    scale: 1.0,
    positionOffset: { x: 0.0, y: -0.02, z: -0.08 },
    rotationOffsetDeg: { x: 0.0, y: 180.0, z: 0.0 },
    desktopOffset: { x: 0.24, y: -0.22, z: -0.45 },
    desktopRotationDeg: { x: 0.0, y: 180.0, z: 0.0 },
    muzzleOffset: { x: 0.0, y: 0.03, z: -0.26 },
    overrideMaterials: false,
    recoilDistance: 0.055,
    recoilRecoverySpeed: 10.0,
    projectileSpeed: 68.0
  },

  ik: {
    enabled: true,
    elbowPoleOutward: 0.55,
    elbowPoleDownward: -0.75,
    elbowPoleBackward: -0.35,
    handPositionOffsetRight: { x: 0.0, y: 0.0, z: 0.0 },
    handRotationOffsetRightDeg: { x: 0.0, y: 0.0, z: 0.0 },
    handPositionOffsetLeft: { x: 0.0, y: 0.0, z: 0.0 },
    handRotationOffsetLeftDeg: { x: 0.0, y: 0.0, z: 0.0 },
    maxReachRatio: 0.992,
    minReach: 0.08
  },

  walkAnimation: {
    strideFrequency: 2.15,
    hipSwingRad: 0.58,
    kneeFlexRad: 0.78,
    footCompRad: 0.35,
    hipBobAmp: 0.038,
    pelvisTwistRad: 0.12,
    strafeAbductionRad: 0.28,
    blendSpeed: 9.0
  },

  portals: {
    width: 1.15,
    height: 2.1,
    surfaceOffset: 0.014,
    recursionDepthVR: 1,
    recursionDepthDesktop: 2,
    renderTargetScaleVR: 0.65,
    renderTargetScaleDesktop: 0.85,
    maxExitSpeed: 24.0,
    minFloorExitSpeed: 3.4,
    teleportCooldown: 0.16,
    maxAutoNudgeSteps: 3,
    nudgeStepMeters: 0.14,
    blueColor: 0x0099e5,
    orangeColor: 0xf2741f
  },

  physics: {
    gravity: -16.5,
    fixedTimestep: 1 / 72,
    maxSubsteps: 4,
    cubeMass: 12.0,
    cubeLinearDamping: 0.45,
    cubeAngularDamping: 0.85,
    throwSpeed: 6.5
  },

  vfx: {
    intensity: 1.0,
    maxParticles: 240,
    maxDecals: 48,
    portalOpenDuration: 0.28,
    portalCloseDuration: 0.22,
    beamDuration: 0.16,
    muzzleFlashDuration: 0.09
  },

  audio: {
    masterVolume: 0.85,
    sfxVolume: 0.9,
    ambienceVolume: 0.55,
    voiceVolume: 0.9,
    subtitlesEnabled: true
  },

  debug: {
    enabled: false,
    showPhysicsColliders: false,
    showPortalFrustums: false,
    showIkTargets: false,
    logBoneHierarchy: true
  }
};

export function createConfigSnapshot() {
  return JSON.stringify({
    playerModel: CONFIG.playerModel,
    portalGun: CONFIG.portalGun,
    ik: CONFIG.ik,
    portals: {
      width: CONFIG.portals.width,
      height: CONFIG.portals.height,
      recursionDepthVR: CONFIG.portals.recursionDepthVR,
      recursionDepthDesktop: CONFIG.portals.recursionDepthDesktop,
      renderTargetScaleVR: CONFIG.portals.renderTargetScaleVR,
      renderTargetScaleDesktop: CONFIG.portals.renderTargetScaleDesktop
    },
    player: {
      targetHeight: CONFIG.player.targetHeight,
      moveSpeed: CONFIG.player.moveSpeed,
      handedness: CONFIG.player.handedness,
      turnMode: CONFIG.player.turnMode,
      snapTurnAngleDeg: CONFIG.player.snapTurnAngleDeg,
      comfortVignette: CONFIG.player.comfortVignette
    }
  }, null, 2);
}
