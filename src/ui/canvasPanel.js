import * as THREE from 'three';

/**
 * Reusable 3D Industrial CanvasTexture UI Panel.
 * Enforces the sterile industrial visual direction:
 * - Off-white (#eaece8), graphite (#1e2328), industrial gray (#4f5861),
 *   functional blue (#0099e5) and orange (#f2741f) accents.
 * - Hard-edged rectangular frames, stenciled monospace text, mechanical 200ms open shutter.
 * - Full VR controller raycast + Desktop mouse raycast interaction with hover & click states.
 */
export class CanvasUIPanel {
  constructor(options) {
    this.width = options.width || 1.6;
    this.height = options.height || 1.0;
    this.pixelWidth = options.pixelWidth || 960;
    this.pixelHeight = options.pixelHeight || Math.round(this.pixelWidth * (this.height / this.width));

    this.canvas = document.createElement('canvas');
    this.canvas.width = this.pixelWidth;
    this.canvas.height = this.pixelHeight;
    this.ctx = this.canvas.getContext('2d');

    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.minFilter = THREE.LinearFilter;

    this.group = new THREE.Group();
    this.frameMesh = new THREE.Mesh(
      new THREE.BoxGeometry(this.width + 0.06, this.height + 0.06, 0.04),
      new THREE.MeshStandardMaterial({ color: 0x262c32, roughness: 0.65, metalness: 0.45 })
    );
    this.screenMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(this.width, this.height),
      new THREE.MeshBasicMaterial({ map: this.texture, side: THREE.FrontSide })
    );
    this.screenMesh.position.z = 0.024;
    this.screenMesh.userData.uiPanel = this;

    this.group.add(this.frameMesh, this.screenMesh);

    this.buttons = [];
    this.hoveredId = null;
    this.visible = true;
    this.openAnim = 1.0; // Mechanical shutter open progress 0..1
    this.targetOpen = 1.0;
  }

  setOpen(open, immediate = false) {
    this.targetOpen = open ? 1.0 : 0.0;
    if (open) {
      this.group.visible = true;
      this.visible = true;
    }
    if (immediate) {
      this.openAnim = this.targetOpen;
      this.group.visible = open;
      this.visible = open;
      this.group.scale.set(1, Math.max(0.01, this.openAnim), 1);
    }
  }

  updateAnimation(dt) {
    if (Math.abs(this.openAnim - this.targetOpen) > 0.002) {
      // Crisp 220ms mechanical vertical shutter transition
      const step = dt / 0.22;
      this.openAnim += Math.sign(this.targetOpen - this.openAnim) * Math.min(Math.abs(this.targetOpen - this.openAnim), step);
      this.group.scale.set(1, Math.max(0.01, this.openAnim), 1);
      if (this.openAnim <= 0.01 && this.targetOpen === 0) {
        this.group.visible = false;
        this.visible = false;
      }
    }
  }

  beginDraw(title, subtitle = '') {
    this.buttons.length = 0;
    const ctx = this.ctx;
    const w = this.pixelWidth;
    const h = this.pixelHeight;

    // Graphite backing
    ctx.fillStyle = '#1b2025';
    ctx.fillRect(0, 0, w, h);

    // Outer hard border
    ctx.strokeStyle = '#4e5862';
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, w - 6, h - 6);

    // Header band
    ctx.fillStyle = '#252c33';
    ctx.fillRect(6, 6, w - 12, 84);

    // Sparse hazard stripe bar at top edge
    ctx.save();
    ctx.beginPath();
    ctx.rect(6, 6, w - 12, 10);
    ctx.clip();
    ctx.fillStyle = '#d4a11e';
    ctx.fillRect(6, 6, w - 12, 10);
    ctx.fillStyle = '#1b2025';
    for (let x = -20; x < w + 20; x += 28) {
      ctx.beginPath();
      ctx.moveTo(x, 6);
      ctx.lineTo(x + 14, 6);
      ctx.lineTo(x + 4, 16);
      ctx.lineTo(x - 10, 16);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    ctx.fillStyle = '#eaece8';
    ctx.font = 'bold 34px monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, 26, 48);

    if (subtitle) {
      ctx.fillStyle = '#8b96a0';
      ctx.font = 'bold 17px monospace';
      ctx.textAlign = 'right';
      ctx.fillText(subtitle, w - 26, 50);
    }

    ctx.strokeStyle = '#3b454f';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(6, 90);
    ctx.lineTo(w - 6, 90);
    ctx.stroke();
  }

  addButton(def) {
    const ctx = this.ctx;
    const isHover = this.hoveredId === def.id && !def.disabled;
    const x = def.x;
    const y = def.y;
    const w = def.w;
    const h = def.h;

    let bg = '#272f36';
    let border = '#5a6672';
    let fg = '#eaece8';

    if (def.disabled) {
      bg = '#1e2328';
      border = '#353d44';
      fg = '#626c75';
    } else if (isHover) {
      bg = def.accent === 'orange' ? '#f2741f' : '#0099e5';
      border = '#eaece8';
      fg = '#121619';
    } else if (def.active) {
      bg = '#1b3546';
      border = '#0099e5';
      fg = '#eaece8';
    }

    ctx.fillStyle = bg;
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = border;
    ctx.lineWidth = 3;
    ctx.strokeRect(x, y, w, h);

    // Functional left accent pip
    if (!def.disabled) {
      ctx.fillStyle = def.accent === 'orange' ? '#f2741f' : '#0099e5';
      ctx.fillRect(x + 4, y + 4, 8, h - 8);
    }

    ctx.fillStyle = fg;
    ctx.font = `bold ${def.fontSize || 22}px monospace`;
    ctx.textAlign = def.align || 'left';
    ctx.textBaseline = 'middle';
    const textX = def.align === 'center' ? x + w * 0.5 : x + 22;
    ctx.fillText(def.label, textX, y + h * 0.5);

    if (def.rightLabel) {
      ctx.textAlign = 'right';
      ctx.fillStyle = isHover ? '#121619' : '#9ba6b0';
      ctx.font = `bold ${Math.max(15, (def.fontSize || 22) - 4)}px monospace`;
      ctx.fillText(def.rightLabel, x + w - 18, y + h * 0.5);
    }

    this.buttons.push({
      id: def.id,
      x,
      y,
      w,
      h,
      disabled: Boolean(def.disabled),
      onClick: def.onClick
    });
  }

  drawTextLine(text, x, y, color = '#cfd6dc', size = 20, align = 'left') {
    const ctx = this.ctx;
    ctx.fillStyle = color;
    ctx.font = `${size}px monospace`;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y);
  }

  finishDraw() {
    this.texture.needsUpdate = true;
  }

  /**
   * Resolves a UV hit (0..1, 0..1) on the panel into a hovered button id.
   */
  hitTestUV(uv) {
    if (!uv || !this.visible) return null;
    const px = uv.x * this.pixelWidth;
    const py = (1 - uv.y) * this.pixelHeight;
    for (let i = 0; i < this.buttons.length; i++) {
      const b = this.buttons[i];
      if (!b.disabled && px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h) {
        return b;
      }
    }
    return null;
  }

  handlePointer(uv, clicked, onRedraw, audio, xr, hand) {
    const hitBtn = this.hitTestUV(uv);
    const nextHover = hitBtn ? hitBtn.id : null;
    if (nextHover !== this.hoveredId) {
      this.hoveredId = nextHover;
      if (nextHover && xr) xr.pulseHaptics(hand, 0.14, 18);
      if (onRedraw) onRedraw();
    }
    if (clicked && hitBtn && typeof hitBtn.onClick === 'function') {
      if (audio) audio.play('ui_click', null, 0.75);
      if (xr) xr.pulseHaptics(hand, 0.32, 35);
      hitBtn.onClick();
      if (onRedraw) onRedraw();
      return true;
    }
    return false;
  }
}
