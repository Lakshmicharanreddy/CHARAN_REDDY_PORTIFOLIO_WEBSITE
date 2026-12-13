import * as THREE from "three";
import { disposeObjectGroup, type SceneModule } from "./SceneModule";

const PASSAGE_PARTICLES_VERTEX = /* glsl */ `
  attribute float aPhase;
  attribute float aColorSeed;

  uniform float uProgress;
  uniform float uTime;
  uniform float uPixelRatio;

  varying float vAlpha;
  varying float vColorSeed;

  void main() {
    // Subtle depth drift along Z as visitor crosses from doorway (-4) into chamber (-15)
    vec3 pos = position;
    float drift = sin(uTime * 0.4 + aPhase * 6.2831) * 0.18;
    pos.y += drift;

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    // Hidden during corridor & doorway wait (P <= 0.32); gently visible during descent
    float fadeIn = smoothstep(0.32, 0.48, uProgress);
    float fadeOut = 1.0 - smoothstep(0.76, 0.94, uProgress);
    float twinkle = 0.72 + 0.28 * sin(uTime * 1.5 + aPhase * 40.0);

    vAlpha = fadeIn * fadeOut * twinkle * 0.75;
    vColorSeed = aColorSeed;

    float dist = max(-mvPosition.z, 0.8);
    gl_PointSize = clamp(8.5 * uPixelRatio / dist, 1.0, 12.0);
  }
`;

const PASSAGE_PARTICLES_FRAGMENT = /* glsl */ `
  varying float vAlpha;
  varying float vColorSeed;

  void main() {
    if (vAlpha <= 0.005) discard;

    vec2 uv = gl_PointCoord * 2.0 - 1.0;
    float r2 = dot(uv, uv);
    if (r2 > 1.0) discard;

    float intensity = exp(-r2 * 5.0);

    vec3 cBlue   = vec3(0.22, 0.74, 0.98);
    vec3 cPurple = vec3(0.66, 0.33, 0.97);
    vec3 cWhite  = vec3(0.96, 0.98, 1.0);

    vec3 col = vColorSeed < 0.45 ? cBlue : (vColorSeed < 0.8 ? cPurple : cWhite);
    gl_FragColor = vec4(col, clamp(intensity * vAlpha, 0.0, 0.85));
  }
`;

/**
 * Restrained cosmic passage particles bridging the doorway (z = -4.2)
 * to the cosmic chamber (z = -15.0) without any white-flashing portal ring or tunnel.
 */
export class PortalGateway implements SceneModule {
  public readonly group = new THREE.Group();

  private mat: THREE.ShaderMaterial | null = null;
  private isReducedMotion = false;

  public setReducedMotion(enabled: boolean): void {
    this.isReducedMotion = enabled;
  }

  public init(scene: THREE.Scene): void {
    this.group.name = "PortalGateway";
    this.group.visible = false;

    const count = 320;
    const positions = new Float32Array(count * 3);
    const phases = new Float32Array(count);
    const colorSeeds = new Float32Array(count);

    const rand = (i: number, salt: number): number => {
      const x = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453;
      return x - Math.floor(x);
    };

    for (let i = 0; i < count; i++) {
      const angle = rand(i, 1) * Math.PI * 2;
      const radius = 1.1 + rand(i, 2) * 3.6;
      const z = -4.2 - rand(i, 3) * 11.5;

      positions[i * 3] = Math.cos(angle) * radius;
      positions[i * 3 + 1] = 1.35 + Math.sin(angle) * radius * 0.78;
      positions[i * 3 + 2] = z;

      phases[i] = rand(i, 4);
      colorSeeds[i] = rand(i, 5);
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geo.setAttribute("aPhase", new THREE.BufferAttribute(phases, 1));
    geo.setAttribute("aColorSeed", new THREE.BufferAttribute(colorSeeds, 1));

    this.mat = new THREE.ShaderMaterial({
      vertexShader: PASSAGE_PARTICLES_VERTEX,
      fragmentShader: PASSAGE_PARTICLES_FRAGMENT,
      uniforms: {
        uProgress: { value: 0 },
        uTime: { value: 0 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 1.25) },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const points = new THREE.Points(geo, this.mat);
    points.frustumCulled = false;
    this.group.add(points);

    scene.add(this.group);
  }

  public update(globalP: number, elapsedSeconds: number): void {
    const timeVal = this.isReducedMotion ? 0 : elapsedSeconds;
    if (this.mat) {
      this.mat.uniforms.uProgress.value = globalP;
      this.mat.uniforms.uTime.value = timeVal;
    }
    this.group.visible = globalP >= 0.31 && globalP <= 0.95;
  }

  public dispose(): void {
    disposeObjectGroup(this.group);
    this.group.removeFromParent();
  }
}
