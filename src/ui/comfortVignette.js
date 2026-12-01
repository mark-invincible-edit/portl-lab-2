import * as THREE from 'three';

/**
 * Lightweight peripheral comfort vignette for VR locomotion/turning.
 */
export class ComfortVignette {
  constructor(camera) {
    this.mat = new THREE.ShaderMaterial({
      uniforms: {
        uStrength: { value: 0.0 }
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uStrength;
        varying vec2 vUv;
        void main() {
          float d = length((vUv - 0.5) * 2.0);
          float alpha = smoothstep(0.55, 1.15, d) * uStrength;
          gl_FragColor = vec4(0.05, 0.06, 0.08, alpha);
        }
      `,
      transparent: true,
      depthTest: false,
      depthWrite: false
    });

    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.4), this.mat);
    this.mesh.position.set(0, 0, -0.32);
    this.mesh.renderOrder = 940;
    this.mesh.visible = false;
    camera.add(this.mesh);
  }

  setStrength(value) {
    this.mat.uniforms.uStrength.value = value;
    this.mesh.visible = value > 0.01;
  }
}
