import * as THREE from "three";
import { disposeObjectGroup, type SceneModule } from "./SceneModule";

export type PathwayId =
  | "raw-foundation"
  | "structured-thinking"
  | "intelligence-output";

export interface PathwayScreenEndpoint {
  id: PathwayId;
  label: string;
  accentHex: string;
  x: number;
  y: number;
}

const CONDUIT_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const CONDUIT_FRAGMENT_SHADER = /* glsl */ `
  uniform float uReveal;
  uniform float uTime;
  uniform float uEmphasis;
  uniform vec3 uColor;
  uniform vec3 uGlowColor;
  varying vec2 vUv;

  void main() {
    if (uReveal <= 0.005) discard;

    // Smoothly grow conduit from brain origin (vUv.x = 0) to endpoint (vUv.x = 1)
    float head = uReveal * 1.08;
    float tipFade = 1.0 - smoothstep(head - 0.12, head, vUv.x);
    if (tipFade <= 0.005) discard;

    // Gentle traveling neural current along the conduit (accelerated when emphasized)
    float speed = 2.4 + max(0.0, uEmphasis) * 1.4;
    float flow = sin((vUv.x * 12.0) - uTime * speed) * 0.5 + 0.5;
    float headHighlight = exp(-pow(vUv.x - min(uReveal, 1.0), 2.0) * 90.0) * (1.0 - smoothstep(0.92, 1.0, uReveal));

    // Radial edge softness across tube circumference (vUv.y)
    float radial = sin(vUv.y * 3.14159265);
    float core = pow(max(radial, 0.0), 0.7);

    float boost = max(0.0, uEmphasis);
    float dim = max(0.0, -uEmphasis);

    vec3 col = mix(uColor, uGlowColor, flow * (0.45 + boost * 0.35) + headHighlight * 0.6 + boost * 0.25);
    col *= 1.0 + boost * 0.55;

    float baseAlpha = 0.58 + 0.32 * flow + headHighlight * 0.45 + boost * 0.28;
    float alpha = tipFade * core * baseAlpha * (1.0 - dim * 0.45);

    gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.98));
  }
`;

const STREAM_PARTICLES_VERTEX = /* glsl */ `
  attribute float aPathOffset;
  attribute vec3 aColor;

  uniform float uReveal;
  uniform float uTime;
  uniform float uPixelRatio;

  varying float vAlpha;
  varying vec3 vColor;

  void main() {
    vColor = aColor;

    // Visible only once the conduit has grown past this particle's curve position
    float appear = smoothstep(aPathOffset, aPathOffset + 0.12, uReveal);
    float pulse = 0.55 + 0.45 * sin(uTime * 2.2 - aPathOffset * 14.0);

    vAlpha = appear * pulse * 0.85;

    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    float dist = max(-mvPosition.z, 0.8);
    gl_PointSize = clamp(8.0 * uPixelRatio / dist, 1.0, 12.0);
  }
`;

const STREAM_PARTICLES_FRAGMENT = /* glsl */ `
  varying float vAlpha;
  varying vec3 vColor;

  void main() {
    if (vAlpha <= 0.005) discard;
    vec2 uv = gl_PointCoord * 2.0 - 1.0;
    float r2 = dot(uv, uv);
    if (r2 > 1.0) discard;
    float intensity = exp(-r2 * 5.0);
    gl_FragColor = vec4(vColor, clamp(intensity * vAlpha, 0.0, 0.95));
  }
`;

interface PathwayConfig {
  id: PathwayId;
  label: string;
  accentHex: string;
  color: number;
  glowColor: number;
  points: [THREE.Vector3, THREE.Vector3, THREE.Vector3];
}

interface PathwayRig {
  config: PathwayConfig;
  curve: THREE.CatmullRomCurve3;
  conduitMat: THREE.ShaderMaterial;
  nodeGroup: THREE.Group;
  coreMat: THREE.MeshStandardMaterial;
  ringMat: THREE.MeshBasicMaterial;
  nodeLight: THREE.PointLight;
  gatewayGroup: THREE.Group;
  gatewayOuterMat: THREE.MeshBasicMaterial;
  gatewayInnerMat: THREE.MeshBasicMaterial;
  gatewayVeilMat: THREE.MeshBasicMaterial;
  endpointWorld: THREE.Vector3;
  currentEmphasis: number;
}

const PATHWAY_CONFIGS: readonly PathwayConfig[] = [
  {
    id: "raw-foundation",
    label: "RAW FOUNDATION",
    accentHex: "#E07A38",
    color: 0xe07a38,
    glowColor: 0xfbbf24,
    points: [
      new THREE.Vector3(-1.05, 1.85, -17.3),
      new THREE.Vector3(-2.22, 2.28, -16.95),
      new THREE.Vector3(-3.18, 2.35, -16.65),
    ],
  },
  {
    id: "structured-thinking",
    label: "STRUCTURED THINKING",
    accentHex: "#7DD3FC",
    color: 0x7dd3fc,
    glowColor: 0xe2e8f0,
    points: [
      new THREE.Vector3(1.05, 1.85, -17.3),
      new THREE.Vector3(2.22, 2.28, -16.95),
      new THREE.Vector3(3.18, 2.35, -16.65),
    ],
  },
  {
    id: "intelligence-output",
    label: "INTELLIGENCE & OUTPUT",
    accentHex: "#FBBF24",
    color: 0xfbbf24,
    glowColor: 0xfef08a,
    points: [
      new THREE.Vector3(0.0, 0.38, -17.1),
      new THREE.Vector3(0.0, -0.32, -16.25),
      new THREE.Vector3(0.0, -0.82, -15.55),
    ],
  },
];

/**
 * Milestone 2: Three simultaneous neural pathways emerging from the awakened
 * cosmic brain in a balanced triangular composition.
 */
export class ParticleHighways implements SceneModule {
  public readonly group = new THREE.Group();

  private rigs: PathwayRig[] = [];
  private interactiveMeshes: THREE.Object3D[] = [];
  private streamMat: THREE.ShaderMaterial | null = null;
  private pathwayReveal = 0;
  private hoveredId: PathwayId | null = null;
  private selectedId: PathwayId | null = null;
  private entryPathwayId: PathwayId | null = null;
  private entryProgress = 0;
  private isReducedMotion = false;
  private readonly tempVec = new THREE.Vector3();

  public setReducedMotion(enabled: boolean): void {
    this.isReducedMotion = enabled;
  }

  public setPathwayReveal(reveal: number): void {
    this.pathwayReveal = Math.min(1, Math.max(0, reveal));
  }

  public setEntryProgress(id: PathwayId | null, progress: number): void {
    this.entryPathwayId = id;
    this.entryProgress = Math.min(1, Math.max(0, progress));
  }

  public getCurve(id: PathwayId): THREE.CatmullRomCurve3 | null {
    const rig = this.rigs.find((r) => r.config.id === id);
    return rig ? rig.curve : null;
  }

  public setInteractiveState(
    hovered: PathwayId | null,
    selected: PathwayId | null
  ): void {
    this.hoveredId = hovered;
    this.selectedId = selected;
  }

  public getInteractiveMeshes(): THREE.Object3D[] {
    return this.group.visible && this.pathwayReveal >= 0.99
      ? this.interactiveMeshes
      : [];
  }

  public resolvePathwayId(obj: THREE.Object3D): PathwayId | null {
    const id = obj.userData?.pathwayId as PathwayId | undefined;
    return id ?? null;
  }

  public init(scene: THREE.Scene): void {
    this.group.name = "ParticleHighways";
    this.group.visible = false;

    const particlesPerPath = 60;
    const totalParticles = PATHWAY_CONFIGS.length * particlesPerPath;
    const pPositions = new Float32Array(totalParticles * 3);
    const pOffsets = new Float32Array(totalParticles);
    const pColors = new Float32Array(totalParticles * 3);

    PATHWAY_CONFIGS.forEach((cfg, pathIdx) => {
      const curve = new THREE.CatmullRomCurve3(cfg.points);
      const tubeGeo = new THREE.TubeGeometry(curve, 52, 0.018, 8, false);

      const conduitMat = new THREE.ShaderMaterial({
        vertexShader: CONDUIT_VERTEX_SHADER,
        fragmentShader: CONDUIT_FRAGMENT_SHADER,
        uniforms: {
          uReveal: { value: 0 },
          uTime: { value: 0 },
          uEmphasis: { value: 0 },
          uColor: { value: new THREE.Color(cfg.color) },
          uGlowColor: { value: new THREE.Color(cfg.glowColor) },
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });

      const tubeMesh = new THREE.Mesh(tubeGeo, conduitMat);
      tubeMesh.frustumCulled = false;
      this.group.add(tubeMesh);

      // Generous invisible raycast proxy along the conduit + endpoint for reliable desktop & touch hit-testing
      const hitMat = new THREE.MeshBasicMaterial({
        transparent: true,
        opacity: 0,
        depthWrite: false,
        colorWrite: false,
      });
      const hitTube = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 24, 0.16, 6, false),
        hitMat
      );
      hitTube.userData.pathwayId = cfg.id;
      hitTube.frustumCulled = false;
      this.group.add(hitTube);
      this.interactiveMeshes.push(hitTube);

      // Physical-looking crystalline endpoint node
      const endpoint = cfg.points[2];
      const nodeGroup = new THREE.Group();
      nodeGroup.position.copy(endpoint);
      nodeGroup.scale.setScalar(0.001);

      const coreMat = new THREE.MeshStandardMaterial({
        color: cfg.color,
        emissive: cfg.color,
        emissiveIntensity: 0.9,
        roughness: 0.25,
        metalness: 0.65,
        transparent: true,
        opacity: 0,
      });
      const coreMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 1), coreMat);

      const ringMat = new THREE.MeshBasicMaterial({
        color: cfg.glowColor,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
      });
      const ringMesh = new THREE.Mesh(new THREE.RingGeometry(0.20, 0.222, 48), ringMat);
      ringMesh.rotation.x = -Math.PI / 2.4;

      const nodeLight = new THREE.PointLight(cfg.color, 0, 4.5, 1.8);
      const hitSphere = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), hitMat);
      hitSphere.userData.pathwayId = cfg.id;
      nodeGroup.add(coreMesh, ringMesh, nodeLight, hitSphere);
      this.group.add(nodeGroup);
      this.interactiveMeshes.push(hitSphere);

      // Milestone 3B: Destination Gateway positioned ahead of endpoint along pathway tangent
      const endTan = curve.getTangentAt(1.0).normalize();
      endTan.y = Math.max(-0.06, endTan.y);
      endTan.normalize();
      const gatewayPos = endpoint.clone().addScaledVector(endTan, 1.45);
      const gatewayGroup = new THREE.Group();
      gatewayGroup.position.copy(gatewayPos);
      gatewayGroup.lookAt(endpoint.x, gatewayPos.y, endpoint.z);
      gatewayGroup.visible = false;

      const gatewayOuterMat = new THREE.MeshBasicMaterial({
        color: cfg.glowColor,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
      });
      const gatewayOuter = new THREE.Mesh(
        new THREE.RingGeometry(0.46, 0.495, 64),
        gatewayOuterMat
      );

      const gatewayInnerMat = new THREE.MeshBasicMaterial({
        color: cfg.color,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
      });
      const gatewayInner = new THREE.Mesh(
        new THREE.RingGeometry(0.30, 0.318, 64),
        gatewayInnerMat
      );

      const gatewayVeilMat = new THREE.MeshBasicMaterial({
        color: cfg.color,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const gatewayVeil = new THREE.Mesh(
        new THREE.CircleGeometry(0.46, 48),
        gatewayVeilMat
      );

      gatewayGroup.add(gatewayOuter, gatewayInner, gatewayVeil);
      this.group.add(gatewayGroup);

      this.rigs.push({
        config: cfg,
        curve,
        conduitMat,
        nodeGroup,
        coreMat,
        ringMat,
        nodeLight,
        gatewayGroup,
        gatewayOuterMat,
        gatewayInnerMat,
        gatewayVeilMat,
        endpointWorld: endpoint.clone(),
        currentEmphasis: 0,
      });

      // Sample subtle flowing particles along this curve
      const baseCol = new THREE.Color(cfg.color);
      const glowCol = new THREE.Color(cfg.glowColor);
      const pt = new THREE.Vector3();

      for (let j = 0; j < particlesPerPath; j++) {
        const idx = pathIdx * particlesPerPath + j;
        const t = (j + 0.5) / particlesPerPath;
        curve.getPoint(t, pt);

        // Tiny deterministic radial jitter around the conduit
        const angle = (j * 2.39996 + pathIdx) % (Math.PI * 2);
        const jitter = 0.035 + ((j * 13) % 10) * 0.005;
        pPositions[idx * 3] = pt.x + Math.cos(angle) * jitter;
        pPositions[idx * 3 + 1] = pt.y + Math.sin(angle) * jitter;
        pPositions[idx * 3 + 2] = pt.z;

        pOffsets[idx] = t;
        const c = j % 3 === 0 ? glowCol : baseCol;
        pColors[idx * 3] = c.r;
        pColors[idx * 3 + 1] = c.g;
        pColors[idx * 3 + 2] = c.b;
      }
    });

    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute("position", new THREE.BufferAttribute(pPositions, 3));
    pGeo.setAttribute("aPathOffset", new THREE.BufferAttribute(pOffsets, 1));
    pGeo.setAttribute("aColor", new THREE.BufferAttribute(pColors, 3));

    this.streamMat = new THREE.ShaderMaterial({
      vertexShader: STREAM_PARTICLES_VERTEX,
      fragmentShader: STREAM_PARTICLES_FRAGMENT,
      uniforms: {
        uReveal: { value: 0 },
        uTime: { value: 0 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 1.25) },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const streamPoints = new THREE.Points(pGeo, this.streamMat);
    streamPoints.frustumCulled = false;
    this.group.add(streamPoints);

    scene.add(this.group);
  }

  public getProjectedEndpoints(
    camera: THREE.Camera,
    width: number,
    height: number
  ): PathwayScreenEndpoint[] {
    return this.rigs.map((rig) => {
      this.tempVec.copy(rig.endpointWorld).project(camera);
      return {
        id: rig.config.id,
        label: rig.config.label,
        accentHex: rig.config.accentHex,
        x: (this.tempVec.x * 0.5 + 0.5) * width,
        y: (-this.tempVec.y * 0.5 + 0.5) * height,
      };
    });
  }

  public update(_globalT: number, elapsedSeconds: number): void {
    const active = this.pathwayReveal > 0.005;
    this.group.visible = active;
    if (!active) return;

    const timeVal = this.isReducedMotion ? 0 : elapsedSeconds;
    const nodeReveal = THREE.MathUtils.smoothstep(this.pathwayReveal, 0.70, 1.0);
    const isEntering = this.entryPathwayId !== null && this.entryProgress > 0.001;
    const hasAnyActive =
      isEntering || this.hoveredId !== null || this.selectedId !== null;
    const gatewayReveal = isEntering
      ? THREE.MathUtils.smoothstep(this.entryProgress, 0.45, 0.96)
      : 0;

    for (const rig of this.rigs) {
      const isEntryTarget = isEntering && rig.config.id === this.entryPathwayId;
      const isHighlighted = isEntering
        ? isEntryTarget
        : rig.config.id === this.hoveredId || rig.config.id === this.selectedId;
      const targetEmphasis = isHighlighted
        ? isEntryTarget
          ? 1.0 + this.entryProgress * 0.5
          : 1.0
        : hasAnyActive
          ? isEntering
            ? -1.6
            : -1.0
          : 0.0;

      if (this.isReducedMotion) {
        rig.currentEmphasis = targetEmphasis;
      } else {
        rig.currentEmphasis += (targetEmphasis - rig.currentEmphasis) * 0.16;
        if (Math.abs(targetEmphasis - rig.currentEmphasis) < 0.002) {
          rig.currentEmphasis = targetEmphasis;
        }
      }

      const em = rig.currentEmphasis;
      const boost = Math.max(0, em);
      const dim = Math.max(0, -em);

      rig.conduitMat.uniforms.uReveal.value = this.pathwayReveal;
      rig.conduitMat.uniforms.uTime.value = timeVal;
      rig.conduitMat.uniforms.uEmphasis.value = em;

      rig.nodeGroup.scale.setScalar((0.2 + nodeReveal * 0.8) * (1.0 + Math.min(boost, 1.2) * 0.18));
      rig.coreMat.emissiveIntensity = 0.9 + boost * 1.1 - Math.min(dim, 1.0) * 0.45;
      rig.coreMat.opacity = Math.max(0, nodeReveal * (0.95 - dim * 0.52));
      rig.ringMat.opacity = Math.max(0, nodeReveal * (0.72 + Math.min(boost, 1.0) * 0.25 - dim * 0.45));
      rig.nodeLight.intensity = Math.max(0, nodeReveal * (1.4 + boost * 1.6 - dim * 0.85));

      // Destination Gateway reveal for the active entry pathway
      const showGateway = isEntryTarget && gatewayReveal > 0.005;
      rig.gatewayGroup.visible = showGateway;
      if (showGateway) {
        rig.gatewayOuterMat.opacity = gatewayReveal * 0.88;
        rig.gatewayInnerMat.opacity = gatewayReveal * 0.72;
        rig.gatewayVeilMat.opacity = gatewayReveal * 0.16;
        rig.gatewayGroup.scale.setScalar(0.65 + gatewayReveal * 0.35);
      }

      if (!this.isReducedMotion) {
        rig.nodeGroup.rotation.y = elapsedSeconds * (0.45 + boost * 0.35);
      }
    }

    if (this.streamMat) {
      this.streamMat.uniforms.uReveal.value = this.pathwayReveal;
      this.streamMat.uniforms.uTime.value = timeVal;
    }
  }

  public dispose(): void {
    disposeObjectGroup(this.group);
    this.rigs = [];
    this.interactiveMeshes = [];
    this.group.removeFromParent();
  }
}
