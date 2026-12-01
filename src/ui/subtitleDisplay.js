import * as THREE from 'three';
import { CONFIG } from '../config.js';

/**
 * 3D World-Space Subtitle Strip attached to the player camera so MORROW dialogue
 * is crisp and comfortable to read in both Meta Quest 2/3 VR and Desktop.
 */
export class SubtitleDisplay {
  constructor(camera) {
    this.canvas = document.createElement('canvas');
    this.canvas.width = 1024;
    this.canvas.height = 180;
    this.ctx = this.canvas.getContext('2d');

    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;

    const mat = new THREE.MeshBasicMaterial({
      map: this.texture,
      transparent: true,
      depthTest: false,
      depthWrite: false
    });
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(1.18, 0.21), mat);
    this.mesh.position.set(0, -0.34, -1.32);
    this.mesh.renderOrder = 950;
    this.mesh.visible = false;
    camera.add(this.mesh);
  }

  show(speaker, text, mood = 'clinical') {
    if (!CONFIG.audio.subtitlesEnabled) {
      this.mesh.visible = false;
      return;
    }

    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    ctx.clearRect(0, 0, w, h);

    ctx.fillStyle = 'rgba(20, 24, 29, 0.86)';
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = mood === 'hostile' ? '#f2741f' : mood === 'glitch' ? '#ff3b2f' : '#0099e5';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, w - 4, h - 4);
    ctx.fillStyle = ctx.strokeStyle;
    ctx.fillRect(2, 2, 12, h - 4);

    ctx.fillStyle = ctx.strokeStyle;
    ctx.font = 'bold 24px monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(`[${speaker}]`, 30, 18);

    // Simple crisp word wrap
    ctx.fillStyle = '#eaece8';
    ctx.font = '24px monospace';
    const words = text.split(' ');
    let line = '';
    let y = 58;
    const maxW = w - 60;
    for (let i = 0; i < words.length; i++) {
      const test = line ? `${line} ${words[i]}` : words[i];
      if (ctx.measureText(test).width > maxW && line) {
        ctx.fillText(line, 30, y);
        line = words[i];
        y += 32;
      } else {
        line = test;
      }
    }
    if (line) ctx.fillText(line, 30, y);

    this.texture.needsUpdate = true;
    this.mesh.visible = true;
  }

  clear() {
    this.mesh.visible = false;
  }
}
