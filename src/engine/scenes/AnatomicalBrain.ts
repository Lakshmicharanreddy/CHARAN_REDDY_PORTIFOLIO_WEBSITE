import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { AssetLoader } from "../AssetLoader";
import { disposeObjectGroup, type SceneModule } from "./SceneModule";

const NEBULA_SKY_VERTEX_SHADER = /* glsl */ `
  varying vec3 vDir;

  void main() {
    vDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const NEBULA_SKY_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform vec2 uParallax;
  uniform float uReveal;
  uniform vec3 uCorridorColor;
  varying vec3 vDir;

  float hash31(vec3 p) {
    p = fract(p * vec3(443.897, 441.423, 437.195));
    p += dot(p, p.yzx + 19.19);
    return fract((p.x + p.y) * p.z);
  }

  float noise3(vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);

    float n000 = hash31(i + vec3(0.0, 0.0, 0.0));
    float n100 = hash31(i + vec3(1.0, 0.0, 0.0));
    float n010 = hash31(i + vec3(0.0, 1.0, 0.0));
    float n110 = hash31(i + vec3(1.0, 1.0, 0.0));
    float n001 = hash31(i + vec3(0.0, 0.0, 1.0));
    float n101 = hash31(i + vec3(1.0, 0.0, 1.0));
    float n011 = hash31(i + vec3(0.0, 1.0, 1.0));
    float n111 = hash31(i + vec3(1.0, 1.0, 1.0));

    float nx00 = mix(n000, n100, f.x);
    float nx10 = mix(n010, n110, f.x);
    float nx01 = mix(n001, n101, f.x);
    float nx11 = mix(n011, n111, f.x);

    return mix(mix(nx00, nx10, f.y), mix(nx01, nx11, f.y), f.z);
  }

  float fbm(vec3 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * noise3(p);
      p = p * 2.05 + vec3(9.2, 5.7, 3.4);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec3 dir = normalize(vDir);
    vec3 parallaxShift = vec3(uParallax.x, uParallax.y, 0.0);

    // Layered nebula parallax: deep blue cosmos (0.038) vs foreground red/pink clouds (0.062)
    vec3 pBlue = (dir + parallaxShift * 0.038) * 2.6 + vec3(uTime * 0.008, -uTime * 0.004, 0.0);
    vec3 pRed  = (dir + parallaxShift * 0.062) * 2.6 + vec3(uTime * 0.008, -uTime * 0.004, 0.0);

    float warp = fbm(pBlue * 0.9);
    float blueField = fbm(pBlue * 1.25 + vec3(warp * 1.4));
    float redField = fbm(pRed * 1.45 - vec3(warp * 1.3) + vec3(4.2, -1.5, 2.1));
    float dust = fbm(pRed * 2.4 + vec3(blueField));

    // Galactic band sweeping diagonally behind the brain
    vec3 bandDir = normalize(dir + parallaxShift * 0.045);
    float band = exp(-pow(bandDir.y * 1.4 - bandDir.x * 0.45 + (warp - 0.5) * 0.65, 2.0) * 3.5);

    vec3 spaceBase    = vec3(0.018, 0.028, 0.065);
    vec3 deepBlue     = vec3(0.07, 0.25, 0.68);
    vec3 electricBlue = vec3(0.14, 0.52, 0.95);
    vec3 nebulaRed    = vec3(0.76, 0.16, 0.16);
    vec3 nebulaOrange = vec3(0.95, 0.42, 0.16);
    vec3 pinkCloud    = vec3(0.74, 0.20, 0.58);
    vec3 purpleCloud  = vec3(0.38, 0.14, 0.64);

    vec3 col = spaceBase;
    col = mix(col, deepBlue, smoothstep(0.30, 0.72, blueField) * 0.78);
    col += electricBlue * smoothstep(0.46, 0.80, blueField) * band * 0.48;

    // Red & orange nebula clusters (stronger on right/upper-right & central band like reference)
    float redMask = smoothstep(0.44, 0.78, redField) * (0.45 + 0.55 * smoothstep(-0.3, 0.6, dir.x));
    col = mix(col, nebulaRed, redMask * 0.75);
    col += nebulaOrange * pow(redMask, 1.8) * 0.55;

    // Purple & pink transitions
    float purpleMask = smoothstep(0.42, 0.78, dust * 0.7 + blueField * 0.35);
    col = mix(col, purpleCloud, purpleMask * 0.45);
    col += pinkCloud * smoothstep(0.55, 0.84, redField * 0.5 + blueField * 0.5) * 0.42;

    // Subtle dark dust lanes for depth
    col *= 0.65 + 0.45 * smoothstep(0.25, 0.75, dust);

    // Dense multi-scale background starfield with layered parallax (nearer stars 0.032, distant 0.016)
    vec3 starDirNear = normalize(dir + parallaxShift * 0.032);
    vec3 grid1 = floor(starDirNear * 120.0);
    float r1 = hash31(grid1);
    if (r1 > 0.968) {
      float d1 = length(fract(starDirNear * 120.0) - 0.5);
      float s1 = smoothstep(0.28, 0.03, d1);
      float tw = 0.7 + 0.3 * sin(uTime * 1.6 + r1 * 90.0);
      vec3 tint = r1 > 0.99 ? vec3(1.0, 0.84, 0.68) : (r1 > 0.98 ? vec3(0.68, 0.88, 1.0) : vec3(1.0));
      col += tint * s1 * tw * 0.95;
    }

    vec3 starDirFar = normalize(dir + parallaxShift * 0.016);
    vec3 grid2 = floor(starDirFar * 230.0);
    float r2 = hash31(grid2);
    if (r2 > 0.976) {
      float d2 = length(fract(starDirFar * 230.0) - 0.5);
      float s2 = smoothstep(0.32, 0.05, d2);
      col += vec3(0.85, 0.92, 1.0) * s2 * 0.55;
    }

    // Soft attenuation near floor horizon so dark architectural floor dominates foreground
    float horizonFade = smoothstep(-0.42, 0.12, dir.y);
    col *= 0.25 + 0.75 * horizonFade;

    vec3 finalCol = mix(uCorridorColor, col, uReveal);
    gl_FragColor = vec4(finalCol, 1.0);
  }
`;

const COSMIC_BRAIN_VERTEX_SHADER = /* glsl */ `
  varying vec3 vObjPos;
  varying vec3 vWorldNormal;
  varying vec3 vViewDir;

  void main() {
    vObjPos = position;
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    vViewDir = normalize(cameraPosition - worldPos.xyz);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const COSMIC_BRAIN_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uBrainReveal;
  uniform float uHoverBoost;
  uniform float uAwakeningPulse;
  uniform float uAwakeningLevel;

  varying vec3 vObjPos;
  varying vec3 vWorldNormal;
  varying vec3 vViewDir;

  float hash31(vec3 p) {
    p = fract(p * vec3(443.897, 441.423, 437.195));
    p += dot(p, p.yzx + 19.19);
    return fract((p.x + p.y) * p.z);
  }

  float noise3(vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);

    float n000 = hash31(i + vec3(0.0, 0.0, 0.0));
    float n100 = hash31(i + vec3(1.0, 0.0, 0.0));
    float n010 = hash31(i + vec3(0.0, 1.0, 0.0));
    float n110 = hash31(i + vec3(1.0, 1.0, 0.0));
    float n001 = hash31(i + vec3(0.0, 0.0, 1.0));
    float n101 = hash31(i + vec3(1.0, 0.0, 1.0));
    float n011 = hash31(i + vec3(0.0, 1.0, 1.0));
    float n111 = hash31(i + vec3(1.0, 1.0, 1.0));

    float nx00 = mix(n000, n100, f.x);
    float nx10 = mix(n010, n110, f.x);
    float nx01 = mix(n001, n101, f.x);
    float nx11 = mix(n011, n111, f.x);

    return mix(mix(nx00, nx10, f.y), mix(nx01, nx11, f.y), f.z);
  }

  float fbm(vec3 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * noise3(p);
      p = p * 2.03 + vec3(13.1, 7.7, 5.3);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec3 N = normalize(vWorldNormal);
    vec3 V = normalize(vViewDir);
    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 2.2);

    vec3 keyDir = normalize(vec3(0.45, 0.75, 0.55));
    vec3 rimDir = normalize(vec3(-0.6, 0.35, -0.7));
    float keyLight = max(dot(N, keyDir), 0.0);
    float rimLight = max(dot(N, rimDir), 0.0);
    float foldDepth = 0.36 + 0.64 * keyLight + 0.35 * rimLight;

    vec3 p = vObjPos * 1.45;
    vec3 drift = vec3(uTime * 0.032, uTime * 0.018, -uTime * 0.022);

    float warp = fbm(p * 0.8 + drift);
    float cloudA = fbm(p * 1.15 + vec3(warp * 1.6) + drift * 0.7);
    float cloudB = fbm(p * 1.85 - vec3(warp * 1.2) - drift * 0.5);

    float ridgeRaw = 1.0 - abs(noise3(p * 3.1 + vec3(cloudA * 2.2) + drift) * 2.0 - 1.0);
    float filament = pow(clamp(ridgeRaw, 0.0, 1.0), 7.2);

    float coreDist = length(vObjPos - vec3(0.08, -0.04, 0.14));
    float coreMask = exp(-coreDist * 0.82) * (0.65 + 0.65 * cloudA);

    vec3 deepCosmos    = vec3(0.025, 0.045, 0.12);
    vec3 electricBlue  = vec3(0.10, 0.48, 0.98);
    vec3 cyanHighlight = vec3(0.32, 0.82, 1.00);
    vec3 nebulaRed     = vec3(0.96, 0.22, 0.18);
    vec3 nebulaOrange  = vec3(1.00, 0.55, 0.20);
    vec3 pinkPurple    = vec3(0.84, 0.26, 0.70);
    vec3 violetCloud   = vec3(0.48, 0.18, 0.80);

    vec3 col = deepCosmos;
    col = mix(col, electricBlue, smoothstep(0.32, 0.72, cloudA) * 0.88);
    col = mix(col, violetCloud, smoothstep(0.40, 0.78, cloudB) * 0.65);
    col = mix(col, pinkPurple, smoothstep(0.48, 0.82, cloudA * 0.6 + cloudB * 0.5) * 0.74);
    col = mix(col, nebulaRed, clamp(coreMask * 0.96, 0.0, 1.0));
    col += nebulaOrange * pow(clamp(coreMask, 0.0, 1.0), 1.65) * 0.90;

    vec3 filamentCol = mix(cyanHighlight, nebulaOrange, clamp(coreMask, 0.0, 1.0));
    col += filamentCol * filament * 0.98;
    col += vec3(1.0, 0.96, 0.92) * pow(filament, 2.2) * 0.6;

    vec3 starGrid = floor(vObjPos * 28.0);
    float starRand = hash31(starGrid);
    if (starRand > 0.96) {
      vec3 cellPos = fract(vObjPos * 28.0) - 0.5;
      float d = length(cellPos);
      float star = smoothstep(0.24, 0.02, d);
      float twinkle = 0.65 + 0.35 * sin(uTime * 2.2 + starRand * 120.0);
      vec3 starTint = starRand > 0.985
        ? vec3(1.0, 0.84, 0.66)
        : (starRand > 0.972 ? vec3(0.68, 0.90, 1.0) : vec3(1.0));
      col += starTint * star * twinkle * 1.5;
    }

    col *= foldDepth;
    col += mix(electricBlue, cyanHighlight, 0.45) * fresnel * 0.92;
    col += pinkPurple * fresnel * 0.30 * cloudB;
    col += vec3(1.0, 0.66, 0.34) * exp(-coreDist * 1.65) * 0.40;

    // Subtle, restrained hover response preserving original cosmic palette
    if (uHoverBoost > 0.001) {
      col *= 1.0 + uHoverBoost * 0.14;
      col += filamentCol * filament * uHoverBoost * 0.32;
      col += mix(electricBlue, cyanHighlight, 0.45) * fresnel * uHoverBoost * 0.25;
    }

    // Stage A -> B: Concentrated central awakening pulse traveling outward through folds
    if (uAwakeningPulse > 0.001) {
      float distFromCenter = length(vObjPos);
      float waveRadius = uAwakeningPulse * 2.4;
      float waveBand = exp(-pow(distFromCenter - waveRadius, 2.0) * 3.2);
      float pulseEnvelope = sin(clamp(uAwakeningPulse, 0.0, 1.0) * 3.14159265);
      float foldHighlight = 0.45 + 0.55 * filament;
      col += mix(cyanHighlight, vec3(1.0, 0.92, 0.82), 0.45) * waveBand * pulseEnvelope * foldHighlight * 0.95;
    }

    // Awakened neural state: heightened cosmic filament activity & restrained inner warmth
    if (uAwakeningLevel > 0.001) {
      float neuralWave = 0.5 + 0.5 * sin(vObjPos.x * 4.5 + vObjPos.z * 3.5 - uTime * 2.2);
      col *= 1.0 + uAwakeningLevel * 0.16;
      col += filamentCol * filament * uAwakeningLevel * (0.42 + 0.28 * neuralWave);
      col += mix(electricBlue, pinkPurple, 0.35) * fresnel * uAwakeningLevel * 0.32;
    }

    if (uBrainReveal <= 0.001) {
      discard;
    }
    if (uBrainReveal < 0.99) {
      float mask = cloudA * 0.70 + fresnel * 0.28 + filament * 0.22;
      float cutoff = (1.0 - uBrainReveal) * 1.15;
      if (mask < cutoff) {
        discard;
      }
      float rim = smoothstep(cutoff, cutoff + 0.14, mask);
      col = mix(vec3(0.40, 0.85, 1.0), col, rim);
    }

    gl_FragColor = vec4(col, 1.0);
  }
`;

/**
 * Scene 02A: Dark monochromatic architectural chamber, 3D cosmic nebula sky dome,
 * circular platform, and floating 3D cosmic anatomical brain (Z-Anatomy / BodyParts3D CC BY-SA 4.0).
 * Always stays mounted (visible = true) so shaders pre-compile at startup with zero transitions pops.
 */
export class AnatomicalBrain implements SceneModule {
  public readonly group = new THREE.Group();

  private readonly brainPivot = new THREE.Group();
  private readonly chamberGroup = new THREE.Group();
  private readonly assetLoader: AssetLoader;
  private brainMaterial: THREE.ShaderMaterial | null = null;
  private tractsMaterial: THREE.MeshBasicMaterial | null = null;
  private cortexMesh: THREE.Mesh | null = null;
  private skyMaterial: THREE.ShaderMaterial | null = null;
  private starParticles: THREE.Points | null = null;
  private chamberLights: Array<{ light: THREE.Light; maxIntensity: number }> = [];
  private isDisposed = false;
  private isReducedMotion = false;
  private isHovered = false;
  private currentHoverBoost = 0;
  private awakeningPulse = 0;
  private awakeningLevel = 0;
  private parallaxX = 0;
  private parallaxY = 0;

  private readonly chamberCenterZ = -17.5;
  private readonly baseBrainY = 1.45;

  constructor(assetLoader: AssetLoader) {
    this.assetLoader = assetLoader;
  }

  public setParallax(x: number, y: number): void {
    this.parallaxX = x;
    this.parallaxY = y;
  }

  public setHovered(hovered: boolean): void {
    this.isHovered = hovered;
  }

  public setAwakening(pulse: number, level: number): void {
    this.awakeningPulse = pulse;
    this.awakeningLevel = level;
  }

  public getInteractiveMeshes(): THREE.Object3D[] {
    return this.cortexMesh && this.brainPivot.visible ? [this.cortexMesh] : [];
  }

  public setReducedMotion(enabled: boolean): void {
    this.isReducedMotion = enabled;
    if (enabled) {
      this.brainPivot.position.y = this.baseBrainY;
      this.brainPivot.rotation.set(0, 0.14, 0);
    }
  }

  public init(scene: THREE.Scene): void {
    this.group.name = "AnatomicalBrain";
    this.group.visible = true;

    this.buildCosmicNebulaBackdrop();
    this.buildDarkChamber();
    this.buildCosmicParticles();

    this.brainPivot.position.set(0, this.baseBrainY, this.chamberCenterZ);
    this.brainPivot.rotation.set(0, 0.14, 0);
    this.group.add(this.brainPivot);

    scene.add(this.group);
    void this.loadCosmicBrain();
  }

  private buildCosmicNebulaBackdrop(): void {
    this.skyMaterial = new THREE.ShaderMaterial({
      vertexShader: NEBULA_SKY_VERTEX_SHADER,
      fragmentShader: NEBULA_SKY_FRAGMENT_SHADER,
      uniforms: {
        uTime: { value: 0 },
        uParallax: { value: new THREE.Vector2(0, 0) },
        uReveal: { value: 0 },
        uCorridorColor: { value: new THREE.Color(0xfafafa) },
      },
      side: THREE.BackSide,
      depthWrite: false,
    });

    const skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(34, 48, 32),
      this.skyMaterial
    );
    skyDome.position.set(0, 1.5, this.chamberCenterZ);
    skyDome.frustumCulled = false;
    this.group.add(skyDome);
  }

  private buildDarkChamber(): void {
    this.chamberGroup.name = "CosmicDarkChamber";
    this.chamberGroup.visible = false;
    this.group.add(this.chamberGroup);

    const cz = this.chamberCenterZ;
    const floorY = -1.65;

    // Dark monochromatic reflective architectural floor extending from doorway (z=-4) through chamber
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x09090d,
      roughness: 0.24,
      metalness: 0.62,
    });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(58, 48), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, floorY, cz - 2);
    this.chamberGroup.add(floor);

    // Circular architectural platform beneath the brain
    const daisOuter = new THREE.Mesh(
      new THREE.CylinderGeometry(4.3, 4.55, 0.12, 64),
      new THREE.MeshStandardMaterial({
        color: 0x131318,
        roughness: 0.34,
        metalness: 0.56,
      })
    );
    daisOuter.position.set(0, floorY + 0.06, cz);

    const daisInner = new THREE.Mesh(
      new THREE.CylinderGeometry(2.8, 3.0, 0.16, 64),
      new THREE.MeshStandardMaterial({
        color: 0x17171d,
        roughness: 0.28,
        metalness: 0.62,
      })
    );
    daisInner.position.set(0, floorY + 0.08, cz);
    this.chamberGroup.add(daisOuter, daisInner);

    // Restrained white geometric platform rings
    const ringRadii = [
      { r: 2.86, opacity: 0.7 },
      { r: 4.34, opacity: 0.45 },
      { r: 6.4, opacity: 0.22 },
    ];
    for (const item of ringRadii) {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(item.r - 0.02, item.r, 96),
        new THREE.MeshBasicMaterial({
          color: 0xf4f4f5,
          transparent: true,
          opacity: item.opacity,
        })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(0, floorY + 0.166, cz);
      this.chamberGroup.add(ring);
    }

    // Restrained white floor glow directly beneath the brain
    const floorGlow = new THREE.Mesh(
      new THREE.CircleGeometry(2.1, 48),
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.12,
      })
    );
    floorGlow.rotation.x = -Math.PI / 2;
    floorGlow.position.set(0, floorY + 0.168, cz);
    this.chamberGroup.add(floorGlow);

    // Tall structural dark charcoal pillars flanking the cosmic backdrop with thin white light strips
    const pillarGeo = new THREE.BoxGeometry(0.55, 16, 0.75);
    const pillarMat = new THREE.MeshStandardMaterial({
      color: 0x141419,
      roughness: 0.45,
      metalness: 0.45,
    });
    const stripGeo = new THREE.BoxGeometry(0.025, 16, 0.025);
    const stripMat = new THREE.MeshBasicMaterial({ color: 0xf4f4f5 });

    const pillarPositions: Array<[number, number, number]> = [
      [-5.6, -13.2, 0.22],
      [5.6, -13.2, -0.22],
      [-8.4, -17.8, 0.16],
      [8.4, -17.8, -0.16],
      [-10.4, -22.8, 0.1],
      [10.4, -22.8, -0.1],
    ];

    const pillars = new THREE.InstancedMesh(pillarGeo, pillarMat, pillarPositions.length);
    const strips = new THREE.InstancedMesh(stripGeo, stripMat, pillarPositions.length);
    const dummy = new THREE.Object3D();

    pillarPositions.forEach(([x, z, rotY], idx) => {
      dummy.position.set(x, floorY + 8, z);
      dummy.rotation.set(0, rotY, 0);
      dummy.updateMatrix();
      pillars.setMatrixAt(idx, dummy.matrix);

      const inwardSign = x < 0 ? 1 : -1;
      dummy.position.set(x + inwardSign * 0.28, floorY + 8, z + 0.36);
      dummy.updateMatrix();
      strips.setMatrixAt(idx, dummy.matrix);
    });

    pillars.instanceMatrix.needsUpdate = true;
    strips.instanceMatrix.needsUpdate = true;
    this.chamberGroup.add(pillars, strips);

    // Upper curved dark architectural canopy ring framing the top of the chamber
    const canopyArch = new THREE.Mesh(
      new THREE.TorusGeometry(8.5, 0.22, 12, 64, Math.PI),
      pillarMat
    );
    canopyArch.position.set(0, 5.2, cz + 2.5);
    canopyArch.rotation.x = Math.PI * 0.35;
    this.chamberGroup.add(canopyArch);

    // Low dark architectural side ledges framing the lower-left and lower-right foreground
    const ledgeGeo = new THREE.BoxGeometry(3.8, 0.7, 9.5);
    const leftLedge = new THREE.Mesh(ledgeGeo, pillarMat);
    leftLedge.position.set(-7.6, floorY + 0.35, -13.5);
    const rightLedge = new THREE.Mesh(ledgeGeo, pillarMat);
    rightLedge.position.set(7.6, floorY + 0.35, -13.5);
    this.chamberGroup.add(leftLedge, rightLedge);

    // Restrained white overhead & cosmic bounce lights (fade in smoothly with chamberReveal)
    const whiteSpot = new THREE.SpotLight(0xf4f4f5, 0, 30, Math.PI * 0.34, 0.65, 1.4);
    whiteSpot.position.set(0, 10.5, cz + 1.5);
    whiteSpot.target.position.set(0, floorY, cz);
    this.chamberGroup.add(whiteSpot, whiteSpot.target);

    const blueBounce = new THREE.PointLight(0x38bdf8, 0, 16, 1.6);
    blueBounce.position.set(-2.4, 1.4, cz + 1.2);

    const redBounce = new THREE.PointLight(0xf97316, 0, 16, 1.6);
    redBounce.position.set(2.2, 1.1, cz + 1.0);

    const platformWhite = new THREE.PointLight(0xffffff, 0, 10, 1.8);
    platformWhite.position.set(0, floorY + 0.7, cz);

    this.chamberLights = [
      { light: whiteSpot, maxIntensity: 22 },
      { light: blueBounce, maxIntensity: 5.5 },
      { light: redBounce, maxIntensity: 4.8 },
      { light: platformWhite, maxIntensity: 2.4 },
    ];

    this.chamberGroup.add(blueBounce, redBounce, platformWhite);
  }

  private buildCosmicParticles(): void {
    const count = 360;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);

    const cBlue = new THREE.Color(0x38bdf8);
    const cRed = new THREE.Color(0xf97316);
    const cWhite = new THREE.Color(0xffffff);

    for (let i = 0; i < count; i++) {
      const theta = (i * 2.39996) % (Math.PI * 2);
      const phi = Math.acos(1 - (2 * (i + 0.5)) / count);
      const radius = 2.6 + (((i * 17) % 100) / 100) * 3.0;

      positions[i * 3] = Math.sin(phi) * Math.cos(theta) * radius;
      positions[i * 3 + 1] = Math.cos(phi) * radius * 0.72;
      positions[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * radius;

      const pick = i % 5;
      const col = pick === 0 || pick === 1 ? cBlue : pick === 2 ? cRed : cWhite;
      colors[i * 3] = col.r;
      colors[i * 3 + 1] = col.g;
      colors[i * 3 + 2] = col.b;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));

    const mat = new THREE.PointsMaterial({
      size: 0.045,
      vertexColors: true,
      transparent: true,
      opacity: 0.75,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    this.starParticles = new THREE.Points(geo, mat);
    this.starParticles.position.set(0, this.baseBrainY, this.chamberCenterZ);
    this.starParticles.frustumCulled = false;
    this.starParticles.visible = false;
    this.group.add(this.starParticles);
  }

  private async loadCosmicBrain(): Promise<void> {
    try {
      const gltf = await this.assetLoader.loadGLTF("/models/brain.glb");
      if (this.isDisposed) {
        disposeObjectGroup(gltf.scene);
        return;
      }

      const cortexGeos: THREE.BufferGeometry[] = [];
      const tractGeos: THREE.BufferGeometry[] = [];

      const excludedCats = new Set([
        "meninges_dura",
        "arteries",
        "veins_sinuses",
        "cranial_nerves",
        "ventricles",
      ]);

      gltf.scene.updateMatrixWorld(true);
      gltf.scene.traverse((obj) => {
        if (!(obj instanceof THREE.Mesh)) return;
        const cat = String(obj.userData?.bx_cat ?? "");
        if (excludedCats.has(cat)) return;

        obj.geometry.computeBoundingBox();
        const minY = obj.geometry.boundingBox?.min.y ?? 1.5;
        if (cat === "brainstem" && minY < 1.44) return;

        const geo = obj.geometry.clone();
        geo.applyMatrix4(obj.matrixWorld);

        for (const key of Object.keys(geo.attributes)) {
          if (key !== "position" && key !== "normal") {
            geo.deleteAttribute(key);
          }
        }
        if (!geo.attributes.normal) {
          geo.computeVertexNormals();
        }

        if (cat === "tracts") {
          tractGeos.push(geo);
        } else {
          cortexGeos.push(geo);
        }
      });

      const mergedGroup = new THREE.Group();
      const mergedCortex = mergeGeometries(cortexGeos, false);
      cortexGeos.forEach((g) => g.dispose());

      if (mergedCortex) {
        mergedCortex.computeBoundingBox();
        const box = mergedCortex.boundingBox!;
        const center = new THREE.Vector3();
        const size = new THREE.Vector3();
        box.getCenter(center);
        box.getSize(size);

        const maxDim = Math.max(size.x, size.y, size.z) || 1;
        const targetScale = 4.2 / maxDim;

        mergedCortex.translate(-center.x, -center.y, -center.z);
        mergedCortex.scale(targetScale, targetScale, targetScale);

        this.brainMaterial = new THREE.ShaderMaterial({
          vertexShader: COSMIC_BRAIN_VERTEX_SHADER,
          fragmentShader: COSMIC_BRAIN_FRAGMENT_SHADER,
          uniforms: {
            uTime: { value: 0 },
            uBrainReveal: { value: 0 },
            uHoverBoost: { value: 0 },
            uAwakeningPulse: { value: 0 },
            uAwakeningLevel: { value: 0 },
          },
        });

        const cortexMesh = new THREE.Mesh(mergedCortex, this.brainMaterial);
        cortexMesh.name = "CosmicBrain_Cortex";
        cortexMesh.frustumCulled = false;
        this.cortexMesh = cortexMesh;
        mergedGroup.add(cortexMesh);

        if (tractGeos.length > 0) {
          const mergedTracts = mergeGeometries(tractGeos, false);
          tractGeos.forEach((g) => g.dispose());
          if (mergedTracts) {
            mergedTracts.translate(-center.x, -center.y, -center.z);
            mergedTracts.scale(targetScale, targetScale, targetScale);
            this.tractsMaterial = new THREE.MeshBasicMaterial({
              color: 0xffa65c,
              transparent: true,
              opacity: 0,
              blending: THREE.AdditiveBlending,
              depthWrite: false,
            });
            const tractsMesh = new THREE.Mesh(mergedTracts, this.tractsMaterial);
            tractsMesh.name = "CosmicBrain_Tracts";
            tractsMesh.frustumCulled = false;
            mergedGroup.add(tractsMesh);
          }
        }
      } else {
        tractGeos.forEach((g) => g.dispose());
      }

      disposeObjectGroup(gltf.scene);
      this.brainPivot.add(mergedGroup);
    } catch (error) {
      console.error("Failed to load anatomical brain asset:", error);
    }
  }

  public update(globalP: number, elapsedSeconds: number): void {
    // Sky dome stays active so shaders pre-compile at startup; uReveal hides cosmic colors until P > 0.34
    const timeVal = this.isReducedMotion ? 0 : elapsedSeconds;

    const skyReveal = THREE.MathUtils.smoothstep(globalP, 0.34, 0.66);
    const chamberReveal = THREE.MathUtils.smoothstep(globalP, 0.44, 0.72);
    const brainReveal = THREE.MathUtils.smoothstep(globalP, 0.52, 0.80);

    if (this.skyMaterial) {
      this.skyMaterial.uniforms.uTime.value = timeVal;
      this.skyMaterial.uniforms.uParallax.value.set(this.parallaxX, this.parallaxY);
      this.skyMaterial.uniforms.uReveal.value = skyReveal;
    }

    this.chamberGroup.visible = globalP > 0.42;
    for (const item of this.chamberLights) {
      item.light.intensity = item.maxIntensity * chamberReveal;
    }

    // Brain remains hidden until visitor scrolls past the doorway into the cosmic world
    this.brainPivot.visible = globalP > 0.50;
    const targetHover = this.isHovered && !this.isReducedMotion ? 1.0 : 0.0;
    this.currentHoverBoost += (targetHover - this.currentHoverBoost) * 0.14;
    if (Math.abs(targetHover - this.currentHoverBoost) < 0.002) {
      this.currentHoverBoost = targetHover;
    }

    if (this.brainMaterial) {
      this.brainMaterial.uniforms.uTime.value = timeVal;
      this.brainMaterial.uniforms.uBrainReveal.value = brainReveal;
      this.brainMaterial.uniforms.uHoverBoost.value = this.currentHoverBoost;
      this.brainMaterial.uniforms.uAwakeningPulse.value = this.isReducedMotion ? 0 : this.awakeningPulse;
      this.brainMaterial.uniforms.uAwakeningLevel.value = this.awakeningLevel;
    }
    if (this.tractsMaterial) {
      this.tractsMaterial.opacity = brainReveal * (0.42 + this.awakeningLevel * 0.24);
    }

    if (this.starParticles) {
      const mat = this.starParticles.material as THREE.PointsMaterial;
      mat.opacity =
        THREE.MathUtils.smoothstep(globalP, 0.40, 0.68) *
        (0.75 + this.awakeningLevel * 0.18);
      this.starParticles.visible = globalP > 0.40;
    }

    if (this.isReducedMotion) return;

    this.brainPivot.position.y =
      this.baseBrainY + Math.sin(elapsedSeconds * 0.65) * 0.09;
    this.brainPivot.rotation.y = 0.14 + Math.sin(elapsedSeconds * 0.14) * 0.18;

    if (this.starParticles) {
      this.starParticles.rotation.y = elapsedSeconds * 0.032;
      this.starParticles.position.x = -this.parallaxX * 0.36;
      this.starParticles.position.y = this.baseBrainY - this.parallaxY * 0.22;
    }
  }

  public dispose(): void {
    this.isDisposed = true;
    disposeObjectGroup(this.group);
    this.group.removeFromParent();
  }
}
