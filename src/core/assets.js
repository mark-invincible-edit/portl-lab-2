import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { CONFIG } from '../config.js';

/**
 * Exhaustive Runtime Asset Manifest.
 * Every visible world mesh, prop, decal, fake shadow, and VFX sprite
 * references a key declared here. Missing files gracefully produce clearly
 * labeled procedural canvas fallbacks and console warnings without crashing.
 */
export const TEXTURE_MANIFEST = {
  panel_portalable_albedo: {
    file: 'panel_portalable_albedo.png',
    path: 'assets/textures/panel_portalable_albedo.png',
    size: 1024,
    tileable: true,
    colorSpace: 'srgb',
    fallbackColor: '#e4e7e2',
    accentColor: '#c3c8c2',
    pattern: 'grid'
  },
  panel_portalable_normal: {
    file: 'panel_portalable_normal.png',
    path: 'assets/textures/panel_portalable_normal.png',
    size: 512,
    tileable: true,
    colorSpace: 'linear',
    isNormal: true,
    fallbackColor: '#8080ff',
    pattern: 'flatnormal'
  },
  panel_metal_dark_albedo: {
    file: 'panel_metal_dark_albedo.png',
    path: 'assets/textures/panel_metal_dark_albedo.png',
    size: 1024,
    tileable: true,
    colorSpace: 'srgb',
    fallbackColor: '#2d3339',
    accentColor: '#20252a',
    pattern: 'metal'
  },
  panel_metal_dark_normal: {
    file: 'panel_metal_dark_normal.png',
    path: 'assets/textures/panel_metal_dark_normal.png',
    size: 512,
    tileable: true,
    colorSpace: 'linear',
    isNormal: true,
    fallbackColor: '#8080ff',
    pattern: 'flatnormal'
  },
  floor_tile_lab_albedo: {
    file: 'floor_tile_lab_albedo.png',
    path: 'assets/textures/floor_tile_lab_albedo.png',
    size: 1024,
    tileable: true,
    colorSpace: 'srgb',
    fallbackColor: '#767e86',
    accentColor: '#5c646c',
    pattern: 'grid'
  },
  concrete_maintenance_albedo: {
    file: 'concrete_maintenance_albedo.png',
    path: 'assets/textures/concrete_maintenance_albedo.png',
    size: 1024,
    tileable: true,
    colorSpace: 'srgb',
    fallbackColor: '#6d6b66',
    accentColor: '#55534e',
    pattern: 'noise'
  },
  hazard_stripe_albedo: {
    file: 'hazard_stripe_albedo.png',
    path: 'assets/textures/hazard_stripe_albedo.png',
    size: 512,
    tileable: true,
    colorSpace: 'srgb',
    fallbackColor: '#d4a11e',
    accentColor: '#1f2428',
    pattern: 'hazard'
  },
  toxic_sludge_albedo: {
    file: 'toxic_sludge_albedo.png',
    path: 'assets/textures/toxic_sludge_albedo.png',
    size: 512,
    tileable: true,
    colorSpace: 'srgb',
    fallbackColor: '#364d24',
    accentColor: '#1e2c14',
    pattern: 'sludge'
  },
  cube_weighted_albedo: {
    file: 'cube_weighted_albedo.png',
    path: 'assets/textures/cube_weighted_albedo.png',
    size: 512,
    tileable: false,
    colorSpace: 'srgb',
    fallbackColor: '#d9ddd8',
    accentColor: '#2d353c',
    pattern: 'cube'
  },
  cube_reflector_albedo: {
    file: 'cube_reflector_albedo.png',
    path: 'assets/textures/cube_reflector_albedo.png',
    size: 512,
    tileable: false,
    colorSpace: 'srgb',
    fallbackColor: '#b9c4cc',
    accentColor: '#0099e5',
    pattern: 'reflector'
  },
  machinery_metal_albedo: {
    file: 'machinery_metal_albedo.png',
    path: 'assets/textures/machinery_metal_albedo.png',
    size: 512,
    tileable: true,
    colorSpace: 'srgb',
    fallbackColor: '#485058',
    accentColor: '#32383e',
    pattern: 'metal'
  },
  glass_observation_albedo: {
    file: 'glass_observation_albedo.png',
    path: 'assets/textures/glass_observation_albedo.png',
    size: 512,
    tileable: true,
    colorSpace: 'srgb',
    transparent: true,
    fallbackColor: '#9db8c9',
    accentColor: '#4c5b66',
    pattern: 'glass'
  },
  nature_terrain_albedo: {
    file: 'nature_terrain_albedo.png',
    path: 'assets/textures/nature_terrain_albedo.png',
    size: 1024,
    tileable: true,
    colorSpace: 'srgb',
    fallbackColor: '#7a8f54',
    accentColor: '#617440',
    pattern: 'noise'
  },
  foliage_bark_albedo: {
    file: 'foliage_bark_albedo.png',
    path: 'assets/textures/foliage_bark_albedo.png',
    size: 512,
    tileable: true,
    colorSpace: 'srgb',
    fallbackColor: '#48603a',
    accentColor: '#3a3026',
    pattern: 'noise'
  },
  vfx_spark_sprite: {
    file: 'vfx_spark_sprite.png',
    path: 'assets/textures/vfx_spark_sprite.png',
    size: 256,
    tileable: false,
    colorSpace: 'srgb',
    transparent: true,
    pattern: 'spark'
  },
  vfx_smoke_sprite: {
    file: 'vfx_smoke_sprite.png',
    path: 'assets/textures/vfx_smoke_sprite.png',
    size: 256,
    tileable: false,
    colorSpace: 'srgb',
    transparent: true,
    pattern: 'smoke'
  },
  decal_scorch_sprite: {
    file: 'decal_scorch_sprite.png',
    path: 'assets/textures/decal_scorch_sprite.png',
    size: 256,
    tileable: false,
    colorSpace: 'srgb',
    transparent: true,
    pattern: 'scorch'
  },
  blob_shadow_sprite: {
    file: 'blob_shadow_sprite.png',
    path: 'assets/textures/blob_shadow_sprite.png',
    size: 256,
    tileable: false,
    colorSpace: 'srgb',
    transparent: true,
    pattern: 'shadow'
  }
};

export const MODEL_MANIFEST = {
  playermodel: {
    file: 'playermodel.glb',
    path: CONFIG.assets.playerModelPath,
    status: 'EXISTS'
  },
  portalgun: {
    file: 'portalgun.glb',
    path: CONFIG.assets.portalGunPath,
    status: 'EXISTS'
  }
};

export class AssetManager {
  constructor(renderer) {
    this.renderer = renderer;
    this.textureLoader = new THREE.TextureLoader();
    this.gltfLoader = new GLTFLoader();
    this.textures = new Map();
    this.materials = new Map();
    this.models = new Map();
    this.missingAssets = [];
  }

  async loadAll(onProgress) {
    const texKeys = Object.keys(TEXTURE_MANIFEST);
    const modelKeys = Object.keys(MODEL_MANIFEST);
    const total = texKeys.length + modelKeys.length;
    let completed = 0;

    const report = (label) => {
      completed++;
      if (onProgress) onProgress(completed / total, label);
    };

    // Load all manifest textures with graceful canvas fallbacks
    await Promise.all(texKeys.map(async (key) => {
      const def = TEXTURE_MANIFEST[key];
      const tex = await this.loadTextureWithFallback(key, def);
      this.textures.set(key, tex);
      report(`Texture: ${def.file}`);
    }));

    // Load existing GLB models (fallback gracefully if absent in local preview)
    await Promise.all(modelKeys.map(async (key) => {
      const def = MODEL_MANIFEST[key];
      const gltf = await this.loadModelSafe(key, def);
      if (gltf) this.models.set(key, gltf);
      report(`Model: ${def.file}`);
    }));

    if (this.missingAssets.length > 0) {
      console.warn(
        `[AssetManager] ${this.missingAssets.length} external asset(s) not found; using labeled procedural fallbacks:`,
        this.missingAssets
      );
    }
  }

  loadTextureWithFallback(key, def) {
    return new Promise((resolve) => {
      const url = `./${def.path}`;
      this.textureLoader.load(
        url,
        (tex) => {
          this.configureTexture(tex, def);
          resolve(tex);
        },
        undefined,
        () => {
          this.missingAssets.push(def.path);
          console.warn(`[AssetManager] Missing texture "${def.path}" -> generating labeled placeholder.`);
          const placeholder = this.createPlaceholderTexture(def);
          this.configureTexture(placeholder, def);
          resolve(placeholder);
        }
      );
    });
  }

  configureTexture(tex, def) {
    tex.colorSpace = def.colorSpace === 'linear' ? THREE.NoColorSpace : THREE.SRGBColorSpace;
    tex.generateMipmaps = true;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    if (this.renderer) {
      const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
      tex.anisotropy = Math.min(CONFIG.renderer.maxAnisotropy, maxAniso);
    }
    if (def.tileable) {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
    } else {
      tex.wrapS = THREE.ClampToEdgeWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
    }
    tex.needsUpdate = true;
  }

  createPlaceholderTexture(def) {
    const size = Math.min(def.size || 256, 512);
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');

    const p = def.pattern || 'grid';
    if (p === 'flatnormal') {
      ctx.fillStyle = '#8080ff';
      ctx.fillRect(0, 0, size, size);
      ctx.strokeStyle = '#7676f8';
      ctx.lineWidth = 4;
      ctx.strokeRect(2, 2, size - 4, size - 4);
      return new THREE.CanvasTexture(canvas);
    }

    if (p === 'spark') {
      const g = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size * 0.46);
      g.addColorStop(0, 'rgba(255,255,255,1)');
      g.addColorStop(0.35, 'rgba(255,245,210,0.85)');
      g.addColorStop(1, 'rgba(255,200,120,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, size, size);
      return new THREE.CanvasTexture(canvas);
    }

    if (p === 'smoke') {
      const g = ctx.createRadialGradient(size / 2, size / 2, size * 0.08, size / 2, size / 2, size * 0.46);
      g.addColorStop(0, 'rgba(220,224,228,0.85)');
      g.addColorStop(0.55, 'rgba(140,148,156,0.4)');
      g.addColorStop(1, 'rgba(90,96,102,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, size, size);
      return new THREE.CanvasTexture(canvas);
    }

    if (p === 'scorch') {
      const g = ctx.createRadialGradient(size / 2, size / 2, size * 0.05, size / 2, size / 2, size * 0.44);
      g.addColorStop(0, 'rgba(15,15,18,0.92)');
      g.addColorStop(0.5, 'rgba(32,28,26,0.55)');
      g.addColorStop(1, 'rgba(20,20,20,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, size, size);
      return new THREE.CanvasTexture(canvas);
    }

    if (p === 'shadow') {
      const g = ctx.createRadialGradient(size / 2, size / 2, size * 0.05, size / 2, size / 2, size * 0.48);
      g.addColorStop(0, 'rgba(0,0,0,0.62)');
      g.addColorStop(0.55, 'rgba(0,0,0,0.28)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, size, size);
      return new THREE.CanvasTexture(canvas);
    }

    if (p === 'glass') {
      ctx.clearRect(0, 0, size, size);
      ctx.fillStyle = 'rgba(165, 198, 214, 0.22)';
      ctx.fillRect(0, 0, size, size);
      ctx.strokeStyle = 'rgba(80, 96, 108, 0.75)';
      ctx.lineWidth = 10;
      ctx.strokeRect(5, 5, size - 10, size - 10);
      this.stampFilename(ctx, size, def.file, 'rgba(230,242,248,0.45)');
      return new THREE.CanvasTexture(canvas);
    }

    // Opaque industrial base
    ctx.fillStyle = def.fallbackColor || '#888888';
    ctx.fillRect(0, 0, size, size);

    if (p === 'hazard') {
      ctx.fillStyle = def.accentColor || '#1f2428';
      const step = size / 4;
      for (let i = -size; i < size * 2; i += step) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i + step * 0.5, 0);
        ctx.lineTo(i + step * 0.5 - size, size);
        ctx.lineTo(i - size, size);
        ctx.closePath();
        ctx.fill();
      }
    } else if (p === 'grid') {
      ctx.strokeStyle = def.accentColor || '#999';
      ctx.lineWidth = 3;
      const cells = 2;
      const cell = size / cells;
      for (let x = 0; x <= cells; x++) {
        ctx.beginPath();
        ctx.moveTo(x * cell, 0);
        ctx.lineTo(x * cell, size);
        ctx.stroke();
      }
      for (let y = 0; y <= cells; y++) {
        ctx.beginPath();
        ctx.moveTo(0, y * cell);
        ctx.lineTo(size, y * cell);
        ctx.stroke();
      }
      // Subtle recessed rivets
      ctx.fillStyle = def.accentColor || '#888';
      for (let gx = 0; gx < cells; gx++) {
        for (let gy = 0; gy < cells; gy++) {
          ctx.fillRect(gx * cell + 10, gy * cell + 10, 5, 5);
          ctx.fillRect((gx + 1) * cell - 15, gy * cell + 10, 5, 5);
          ctx.fillRect(gx * cell + 10, (gy + 1) * cell - 15, 5, 5);
          ctx.fillRect((gx + 1) * cell - 15, (gy + 1) * cell - 15, 5, 5);
        }
      }
    } else if (p === 'metal') {
      ctx.strokeStyle = def.accentColor || '#1c2024';
      ctx.lineWidth = 4;
      ctx.strokeRect(4, 4, size - 8, size - 8);
      ctx.beginPath();
      ctx.moveTo(0, size / 2);
      ctx.lineTo(size, size / 2);
      ctx.moveTo(size / 2, 0);
      ctx.lineTo(size / 2, size);
      ctx.stroke();
      // Subtle horizontal brushed lines
      ctx.fillStyle = 'rgba(255,255,255,0.03)';
      for (let y = 0; y < size; y += 6) {
        ctx.fillRect(0, y, size, 2);
      }
    } else if (p === 'cube' || p === 'reflector') {
      ctx.strokeStyle = def.accentColor || '#262d34';
      ctx.lineWidth = 22;
      ctx.strokeRect(16, 16, size - 32, size - 32);
      ctx.lineWidth = 6;
      ctx.strokeRect(size * 0.24, size * 0.24, size * 0.52, size * 0.52);
      if (p === 'reflector') {
        ctx.beginPath();
        ctx.arc(size / 2, size / 2, size * 0.17, 0, Math.PI * 2);
        ctx.fillStyle = '#0099e5';
        ctx.fill();
      } else {
        ctx.fillStyle = '#f2741f';
        ctx.fillRect(size * 0.43, size * 0.43, size * 0.14, size * 0.14);
      }
    } else if (p === 'sludge') {
      ctx.fillStyle = def.accentColor || '#223117';
      for (let i = 0; i < 24; i++) {
        const cx = ((i * 97) % size);
        const cy = ((i * 53) % size);
        ctx.beginPath();
        ctx.arc(cx, cy, 14 + (i % 5) * 8, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (p === 'noise') {
      for (let i = 0; i < 180; i++) {
        const x = (i * 73) % size;
        const y = (i * 139) % size;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.06)';
        ctx.fillRect(x, y, 18, 12);
      }
    }

    this.stampFilename(ctx, size, def.file, 'rgba(30,36,42,0.42)');
    return new THREE.CanvasTexture(canvas);
  }

  stampFilename(ctx, size, filename, color) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.font = `bold ${Math.max(10, Math.floor(size / 28))}px monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(filename, size * 0.5, size * 0.92);
    ctx.restore();
  }

  loadModelSafe(key, def) {
    return new Promise((resolve) => {
      this.gltfLoader.load(
        def.path,
        (gltf) => resolve(gltf),
        undefined,
        () => {
          this.missingAssets.push(def.path);
          console.warn(`[AssetManager] Optional/External GLB "${def.path}" not found yet -> using procedural fallback.`);
          resolve(null);
        }
      );
    });
  }

  getTexture(key) {
    const tex = this.textures.get(key);
    if (!tex) {
      console.warn(`[AssetManager] Requested unknown texture key: ${key}`);
      return this.textures.get('machinery_metal_albedo');
    }
    return tex;
  }

  getModel(key) {
    return this.models.get(key) || null;
  }

  /**
   * Returns a cached MeshStandardMaterial configured for a manifest texture key.
   * UV tiling scale is handled per-geometry (by scaling box UVs in world meters)
   * so merged static geometries can share one single draw call per material!
   */
  getSurfaceMaterial(textureKey, options = {}) {
    const cacheKey = `${textureKey}_${options.roughness ?? 0.78}_${options.metalness ?? 0.1}_${options.transparent ? 1 : 0}_${options.emissive ?? 0}`;
    if (this.materials.has(cacheKey)) {
      return this.materials.get(cacheKey);
    }

    const def = TEXTURE_MANIFEST[textureKey];
    const map = this.getTexture(textureKey);
    const matParams = {
      map,
      roughness: options.roughness ?? 0.78,
      metalness: options.metalness ?? 0.12
    };

    if (textureKey === 'panel_portalable_albedo') {
      matParams.normalMap = this.getTexture('panel_portalable_normal');
      matParams.normalScale = new THREE.Vector2(0.45, 0.45);
      matParams.roughness = 0.85;
      matParams.metalness = 0.04;
    } else if (textureKey === 'panel_metal_dark_albedo') {
      matParams.normalMap = this.getTexture('panel_metal_dark_normal');
      matParams.normalScale = new THREE.Vector2(0.6, 0.6);
      matParams.roughness = 0.48;
      matParams.metalness = 0.52;
    }

    if (def?.transparent || options.transparent) {
      matParams.transparent = true;
      matParams.opacity = options.opacity ?? 0.55;
      matParams.depthWrite = false;
    }

    if (options.emissive) {
      matParams.emissive = new THREE.Color(options.emissive);
      matParams.emissiveIntensity = options.emissiveIntensity ?? 0.4;
    }

    const mat = new THREE.MeshStandardMaterial(matParams);
    this.materials.set(cacheKey, mat);
    return mat;
  }
}
