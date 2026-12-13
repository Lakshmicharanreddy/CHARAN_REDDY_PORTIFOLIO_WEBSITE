import * as THREE from "three";
import {
  PORTFOLIO_DATA,
  type StructuredThinkingTargetId,
} from "../../data/portfolioData";
import { disposeObjectGroup, type SceneModule } from "./SceneModule";

export interface StructuredTargetAnchor {
  id: StructuredThinkingTargetId;
  number: string;
  title: string;
  shortDescription: string;
  isCentral?: boolean;
  x: number;
  y: number;
}

interface TargetRig {
  id: StructuredThinkingTargetId;
  number: string;
  title: string;
  shortDescription: string;
  isCentral?: boolean;
  group: THREE.Group;
  sculptureGroup: THREE.Group;
  accentMats: THREE.MeshStandardMaterial[];
  glowMats: THREE.MeshBasicMaterial[];
  focusLocalPos: THREE.Vector3;
  focusLocalTarget: THREE.Vector3;
  labelLocalPos: THREE.Vector3;
  baseSculptureY: number;
  currentEmphasis: number;
}

/**
 * Milestone 4B: 02 — STRUCTURED THINKING Crystalline Data Environment.
 * Anchored seamlessly beyond the Cyan Gateway (+4.52, 2.37, -16.11) along
 * the cyan pathway exit tangent.
 */
export class CyanChamber implements SceneModule {
  public readonly group = new THREE.Group();

  private rigs: TargetRig[] = [];
  private interactiveMeshes: THREE.Object3D[] = [];
  private chamberLights: Array<{ light: THREE.Light; maxIntensity: number }> = [];
  private dustPoints: THREE.Points | null = null;
  private dustMat: THREE.PointsMaterial | null = null;

  private centralPulseNode: THREE.Mesh | null = null;
  private centralSpokeCurves: THREE.CatmullRomCurve3[] = [];
  private pipelineStageMeshes: THREE.Mesh[] = [];
  private pipelineStageMats: THREE.MeshStandardMaterial[] = [];
  private pipelineSignalNode: THREE.Mesh | null = null;
  private pipelineNodePositions: THREE.Vector3[] = [];

  private chamberReveal = 0;
  private hoveredId: StructuredThinkingTargetId | null = null;
  private selectedId: StructuredThinkingTargetId | null = null;
  private activePipelineStage: number | null = null;
  private isReducedMotion = false;

  private readonly tempVec = new THREE.Vector3();

  // Matches ParticleHighways structured-thinking endpoint & tangent
  private readonly gatewayOrigin = new THREE.Vector3(4.52, 2.37, -16.11);
  private readonly chamberYaw = Math.atan2(0.927, 0.374);

  public setReducedMotion(enabled: boolean): void {
    this.isReducedMotion = enabled;
  }

  public setChamberReveal(reveal: number): void {
    this.chamberReveal = Math.min(1, Math.max(0, reveal));
  }

  public setInteractiveState(
    hovered: StructuredThinkingTargetId | null,
    selected: StructuredThinkingTargetId | null
  ): void {
    this.hoveredId = hovered;
    this.selectedId = selected;
  }

  public setActivePipelineStage(stageIndex: number | null): void {
    this.activePipelineStage = stageIndex;
  }

  public getInteractiveMeshes(): THREE.Object3D[] {
    return this.group.visible && this.chamberReveal >= 0.92
      ? this.interactiveMeshes
      : [];
  }

  public resolveTargetId(
    obj: THREE.Object3D
  ): StructuredThinkingTargetId | null {
    const id = obj.userData?.structuredTargetId as
      | StructuredThinkingTargetId
      | undefined;
    return id ?? null;
  }

  public getTargetFocusPose(
    id: StructuredThinkingTargetId
  ): { position: THREE.Vector3; target: THREE.Vector3 } | null {
    const rig = this.rigs.find((r) => r.id === id);
    if (!rig) return null;
    this.group.updateMatrixWorld(true);
    return {
      position: rig.focusLocalPos.clone().applyMatrix4(this.group.matrixWorld),
      target: rig.focusLocalTarget.clone().applyMatrix4(this.group.matrixWorld),
    };
  }

  public getProjectedTargets(
    camera: THREE.Camera,
    width: number,
    height: number
  ): StructuredTargetAnchor[] {
    this.group.updateMatrixWorld(true);
    return this.rigs.map((rig) => {
      this.tempVec
        .copy(rig.labelLocalPos)
        .applyMatrix4(this.group.matrixWorld)
        .project(camera);
      return {
        id: rig.id,
        number: rig.number,
        title: rig.title,
        shortDescription: rig.shortDescription,
        isCentral: rig.isCentral,
        x: (this.tempVec.x * 0.5 + 0.5) * width,
        y: (-this.tempVec.y * 0.5 + 0.5) * height,
      };
    });
  }

  public init(scene: THREE.Scene): void {
    this.group.name = "CyanChamber";
    this.group.position.copy(this.gatewayOrigin);
    this.group.rotation.y = this.chamberYaw;
    this.group.visible = false;

    this.buildArchitecture();
    this.buildTargets();
    this.buildAmbientParticles();
    this.buildLighting();

    scene.add(this.group);
  }

  private buildArchitecture(): void {
    const floorY = -1.75;

    // Graphite reflective crystalline floor
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x090d12,
      roughness: 0.22,
      metalness: 0.68,
    });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(17, 18), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, floorY, 7.2);
    this.group.add(floor);

    // Subtle cool cyan radial floor illumination beneath the central data structure
    const floorGlow = new THREE.Mesh(
      new THREE.CircleGeometry(4.6, 48),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.08,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    floorGlow.rotation.x = -Math.PI / 2;
    floorGlow.position.set(0, floorY + 0.01, 6.2);
    this.group.add(floorGlow);

    // Crisp silver-cyan floor grid lines (precision engineering aesthetic)
    const seamMat = new THREE.MeshBasicMaterial({
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const centerLine = new THREE.Mesh(new THREE.PlaneGeometry(0.04, 5.2), seamMat);
    centerLine.rotation.x = -Math.PI / 2;
    centerLine.position.set(0, floorY + 0.014, 2.8);
    this.group.add(centerLine);

    // Receding graphite-silver architectural ribs & cyan light inlays
    const ribCount = 6;
    const pillarGeo = new THREE.BoxGeometry(0.36, 6.4, 0.44);
    const ribMat = new THREE.MeshStandardMaterial({
      color: 0x161b22,
      roughness: 0.4,
      metalness: 0.6,
    });
    const lintelGeo = new THREE.BoxGeometry(12.2, 0.3, 0.4);
    const stripGeo = new THREE.BoxGeometry(0.024, 6.2, 0.024);
    const stripMat = new THREE.MeshBasicMaterial({
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.55,
    });

    const leftPillars = new THREE.InstancedMesh(pillarGeo, ribMat, ribCount);
    const rightPillars = new THREE.InstancedMesh(pillarGeo, ribMat, ribCount);
    const lintels = new THREE.InstancedMesh(lintelGeo, ribMat, ribCount);
    const leftStrips = new THREE.InstancedMesh(stripGeo, stripMat, ribCount);
    const rightStrips = new THREE.InstancedMesh(stripGeo, stripMat, ribCount);

    const dummy = new THREE.Object3D();
    for (let i = 0; i < ribCount; i++) {
      const z = 1.6 + i * 2.35;

      dummy.position.set(-5.9, floorY + 3.2, z);
      dummy.updateMatrix();
      leftPillars.setMatrixAt(i, dummy.matrix);

      dummy.position.set(5.9, floorY + 3.2, z);
      dummy.updateMatrix();
      rightPillars.setMatrixAt(i, dummy.matrix);

      dummy.position.set(0, floorY + 6.25, z);
      dummy.updateMatrix();
      lintels.setMatrixAt(i, dummy.matrix);

      dummy.position.set(-5.7, floorY + 3.15, z - 0.2);
      dummy.updateMatrix();
      leftStrips.setMatrixAt(i, dummy.matrix);

      dummy.position.set(5.7, floorY + 3.15, z - 0.2);
      dummy.updateMatrix();
      rightStrips.setMatrixAt(i, dummy.matrix);
    }

    leftPillars.instanceMatrix.needsUpdate = true;
    rightPillars.instanceMatrix.needsUpdate = true;
    lintels.instanceMatrix.needsUpdate = true;
    leftStrips.instanceMatrix.needsUpdate = true;
    rightStrips.instanceMatrix.needsUpdate = true;

    this.group.add(leftPillars, rightPillars, lintels, leftStrips, rightStrips);
  }

  private buildTargets(): void {
    const floorY = -1.75;
    const dataMap = new Map(
      PORTFOLIO_DATA.structuredThinking.installations.map((item) => [
        item.id,
        item,
      ])
    );

    const plinthMat = new THREE.MeshStandardMaterial({
      color: 0x131820,
      roughness: 0.28,
      metalness: 0.72,
    });
    const silverMat = new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      roughness: 0.22,
      metalness: 0.85,
    });
    const hitMat = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
      colorWrite: false,
    });

    const placements: Array<{
      id: StructuredThinkingTargetId;
      pos: THREE.Vector3;
      focusPos: THREE.Vector3;
      focusTarget: THREE.Vector3;
      labelPos: THREE.Vector3;
      hitRadius: number;
    }> = [
      {
        id: "central-structure",
        pos: new THREE.Vector3(0, floorY, 6.2),
        focusPos: new THREE.Vector3(0, 0.22, 2.85),
        focusTarget: new THREE.Vector3(0, -0.35, 6.2),
        labelPos: new THREE.Vector3(0, 1.32, 6.2),
        hitRadius: 1.05,
      },
      {
        id: "technical-toolkit",
        pos: new THREE.Vector3(-2.85, floorY, 4.6),
        focusPos: new THREE.Vector3(-1.15, 0.12, 2.15),
        focusTarget: new THREE.Vector3(-2.85, -0.42, 4.6),
        labelPos: new THREE.Vector3(-2.85, 0.85, 4.6),
        hitRadius: 0.95,
      },
      {
        id: "data-engineering",
        pos: new THREE.Vector3(2.85, floorY, 4.8),
        focusPos: new THREE.Vector3(1.12, 0.12, 2.25),
        focusTarget: new THREE.Vector3(2.85, -0.45, 4.8),
        labelPos: new THREE.Vector3(2.85, 0.88, 4.8),
        hitRadius: 1.05,
      },
      {
        id: "analytics",
        pos: new THREE.Vector3(2.25, floorY, 8.8),
        focusPos: new THREE.Vector3(0.85, 0.08, 5.6),
        focusTarget: new THREE.Vector3(2.25, -0.45, 8.8),
        labelPos: new THREE.Vector3(2.25, 0.88, 8.8),
        hitRadius: 0.95,
      },
      {
        id: "engineering-approach",
        pos: new THREE.Vector3(-2.25, floorY, 9.0),
        focusPos: new THREE.Vector3(-0.85, 0.08, 5.8),
        focusTarget: new THREE.Vector3(-2.25, -0.45, 9.0),
        labelPos: new THREE.Vector3(-2.25, 0.88, 9.0),
        hitRadius: 0.95,
      },
    ];

    // Connective silver-cyan pathways from Central Data Structure to all 4 installations
    const centralCenter = new THREE.Vector3(0, floorY + 0.03, 6.2);
    const spokeMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.28,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    for (const p of placements) {
      if (p.id === "central-structure") continue;
      const curve = new THREE.CatmullRomCurve3([
        centralCenter,
        new THREE.Vector3(
          p.pos.x * 0.5,
          floorY + 0.03,
          (6.2 + p.pos.z) * 0.5
        ),
        new THREE.Vector3(p.pos.x, floorY + 0.03, p.pos.z),
      ]);
      this.centralSpokeCurves.push(curve);
      this.group.add(
        new THREE.Mesh(new THREE.TubeGeometry(curve, 18, 0.015, 6, false), spokeMat)
      );
    }

    for (const p of placements) {
      const meta = dataMap.get(p.id)!;
      const rigGroup = new THREE.Group();
      rigGroup.position.copy(p.pos);

      const sculptureGroup = new THREE.Group();
      const accentMats: THREE.MeshStandardMaterial[] = [];
      const glowMats: THREE.MeshBasicMaterial[] = [];

      const plinthR = p.id === "central-structure" ? 1.1 : 0.86;
      const plinth = new THREE.Mesh(
        new THREE.CylinderGeometry(plinthR, plinthR + 0.12, 0.22, 6),
        plinthMat
      );
      plinth.position.y = 0.11;
      rigGroup.add(plinth);

      const plinthRingMat = new THREE.MeshBasicMaterial({
        color: 0x7dd3fc,
        transparent: true,
        opacity: 0.5,
        side: THREE.DoubleSide,
      });
      glowMats.push(plinthRingMat);
      const plinthRing = new THREE.Mesh(
        new THREE.RingGeometry(plinthR + 0.02, plinthR + 0.055, 6),
        plinthRingMat
      );
      plinthRing.rotation.x = -Math.PI / 2;
      plinthRing.position.y = 0.225;
      rigGroup.add(plinthRing);

      const cyanMat = new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 0.45,
        roughness: 0.2,
        metalness: 0.8,
      });
      accentMats.push(cyanMat);

      let baseSculptureY = 0.26;

      if (p.id === "central-structure") {
        // Signature Central Data Structure: Crystalline core + outer wireframe + 4 orbiting nodes + pulse
        baseSculptureY = 1.25;
        const core = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.42, 0),
          cyanMat
        );
        const cageMat = new THREE.MeshBasicMaterial({
          color: 0xe2e8f0,
          wireframe: true,
          transparent: true,
          opacity: 0.35,
        });
        glowMats.push(cageMat);
        const cage = new THREE.Mesh(new THREE.IcosahedronGeometry(0.74, 0), cageMat);

        const orbitRing = new THREE.Mesh(
          new THREE.TorusGeometry(0.92, 0.018, 10, 48),
          silverMat
        );
        orbitRing.rotation.x = Math.PI / 2.3;

        const nodeGeo = new THREE.OctahedronGeometry(0.09, 0);
        for (let k = 0; k < 4; k++) {
          const ang = (k * Math.PI) / 2 + Math.PI / 4;
          const n = new THREE.Mesh(nodeGeo, silverMat);
          n.position.set(Math.cos(ang) * 0.92, 0, Math.sin(ang) * 0.92);
          sculptureGroup.add(n);
        }

        const pulseMat = new THREE.MeshBasicMaterial({
          color: 0xe0f2fe,
          transparent: true,
          opacity: 0.92,
        });
        glowMats.push(pulseMat);
        this.centralPulseNode = new THREE.Mesh(
          new THREE.SphereGeometry(0.06, 12, 10),
          pulseMat
        );
        this.group.add(this.centralPulseNode);

        sculptureGroup.add(core, cage, orbitRing);
      } else if (p.id === "technical-toolkit") {
        // 01: Precision crystalline prism array
        const heights = [0.85, 1.35, 1.65, 1.1];
        const offsets = [
          [-0.36, -0.18],
          [-0.12, 0.2],
          [0.18, -0.14],
          [0.4, 0.22],
        ];
        for (let idx = 0; idx < heights.length; idx++) {
          const h = heights[idx];
          const prism = new THREE.Mesh(
            new THREE.CylinderGeometry(0.11, 0.14, h, 6),
            idx % 2 === 0 ? silverMat : cyanMat
          );
          prism.position.set(offsets[idx][0], h / 2, offsets[idx][1]);
          sculptureGroup.add(prism);
        }
      } else if (p.id === "data-engineering") {
        // 02: Interactive 5-Stage 3D Data Pipeline (INGESTION -> ANALYTICS-READY OUTPUT)
        baseSculptureY = 0.35;
        const stageCoords = [
          new THREE.Vector3(-0.62, 0.18, 0.32),
          new THREE.Vector3(-0.31, 0.45, 0.16),
          new THREE.Vector3(0.0, 0.72, 0.0),
          new THREE.Vector3(0.31, 0.99, -0.16),
          new THREE.Vector3(0.62, 1.26, -0.32),
        ];
        this.pipelineNodePositions = stageCoords;
        this.pipelineStageMeshes = [];
        this.pipelineStageMats = [];

        const stageGeo = new THREE.OctahedronGeometry(0.12, 0);
        for (let s = 0; s < stageCoords.length; s++) {
          const sMat = new THREE.MeshStandardMaterial({
            color: 0x7dd3fc,
            emissive: 0x0284c7,
            emissiveIntensity: 0.45,
            roughness: 0.2,
            metalness: 0.8,
          });
          this.pipelineStageMats.push(sMat);
          const sMesh = new THREE.Mesh(stageGeo, sMat);
          sMesh.position.copy(stageCoords[s]);
          this.pipelineStageMeshes.push(sMesh);
          sculptureGroup.add(sMesh);
        }

        const pipeCurve = new THREE.CatmullRomCurve3(stageCoords);
        const pipeMat = new THREE.MeshBasicMaterial({
          color: 0x38bdf8,
          transparent: true,
          opacity: 0.6,
        });
        glowMats.push(pipeMat);
        sculptureGroup.add(
          new THREE.Mesh(new THREE.TubeGeometry(pipeCurve, 32, 0.018, 6, false), pipeMat)
        );

        const sigMat = new THREE.MeshBasicMaterial({
          color: 0xe0f2fe,
          transparent: true,
          opacity: 0.95,
        });
        glowMats.push(sigMat);
        this.pipelineSignalNode = new THREE.Mesh(
          new THREE.SphereGeometry(0.055, 12, 10),
          sigMat
        );
        sculptureGroup.add(this.pipelineSignalNode);
      } else if (p.id === "analytics") {
        // 03: Ascending crystalline analytical bar lattice
        const barHeights = [0.45, 0.75, 1.05, 1.38, 1.7];
        for (let b = 0; b < barHeights.length; b++) {
          const bh = barHeights[b];
          const bar = new THREE.Mesh(
            new THREE.BoxGeometry(0.16, bh, 0.16),
            b === barHeights.length - 1 ? cyanMat : silverMat
          );
          bar.position.set((b - 2) * 0.22, bh / 2, (b % 2 === 0 ? 1 : -1) * 0.12);
          sculptureGroup.add(bar);
        }
      } else {
        // 04: Engineering Approach — 5-step rising geometric sequence
        const stepPts: THREE.Vector3[] = [];
        for (let k = 0; k < 5; k++) {
          const ang = k * 0.85;
          const pt = new THREE.Vector3(
            Math.cos(ang) * 0.36,
            0.22 + k * 0.32,
            Math.sin(ang) * 0.36
          );
          stepPts.push(pt);
          const node = new THREE.Mesh(
            new THREE.BoxGeometry(0.18, 0.18, 0.18),
            k === 4 ? cyanMat : silverMat
          );
          node.position.copy(pt);
          node.rotation.y = ang;
          sculptureGroup.add(node);
        }
        const seqCurve = new THREE.CatmullRomCurve3(stepPts);
        const seqMat = new THREE.MeshBasicMaterial({
          color: 0x7dd3fc,
          transparent: true,
          opacity: 0.55,
        });
        glowMats.push(seqMat);
        sculptureGroup.add(
          new THREE.Mesh(new THREE.TubeGeometry(seqCurve, 28, 0.015, 6, false), seqMat)
        );
      }

      sculptureGroup.position.y = baseSculptureY;
      rigGroup.add(sculptureGroup);

      const hitCylinder = new THREE.Mesh(
        new THREE.CylinderGeometry(p.hitRadius, p.hitRadius, 2.5, 12),
        hitMat
      );
      hitCylinder.position.y = 1.25;
      hitCylinder.userData.structuredTargetId = p.id;
      rigGroup.add(hitCylinder);
      this.interactiveMeshes.push(hitCylinder);

      this.group.add(rigGroup);
      this.rigs.push({
        id: p.id,
        number: meta.number,
        title: meta.title,
        shortDescription: meta.shortDescription,
        isCentral: meta.isCentral,
        group: rigGroup,
        sculptureGroup,
        accentMats,
        glowMats,
        focusLocalPos: p.focusPos,
        focusLocalTarget: p.focusTarget,
        labelLocalPos: p.labelPos,
        baseSculptureY,
        currentEmphasis: 0,
      });
    }
  }

  private buildAmbientParticles(): void {
    const count = 120;
    const positions = new Float32Array(count * 3);
    const rand = (i: number, salt: number): number => {
      const x = Math.sin(i * 19.31 + salt * 41.17) * 43758.5453;
      return x - Math.floor(x);
    };

    for (let i = 0; i < count; i++) {
      positions[i * 3] = (rand(i, 1) - 0.5) * 11.0;
      positions[i * 3 + 1] = -1.4 + rand(i, 2) * 5.0;
      positions[i * 3 + 2] = 1.2 + rand(i, 3) * 12.0;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));

    this.dustMat = new THREE.PointsMaterial({
      size: 0.042,
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    this.dustPoints = new THREE.Points(geo, this.dustMat);
    this.dustPoints.frustumCulled = false;
    this.group.add(this.dustPoints);
  }

  private buildLighting(): void {
    const mainCool = new THREE.PointLight(0xe0f2fe, 0, 24, 1.4);
    mainCool.position.set(0, 3.6, 6.2);

    const cyanLeft = new THREE.PointLight(0x38bdf8, 0, 18, 1.5);
    cyanLeft.position.set(-3.6, 2.0, 6.2);

    const cyanRight = new THREE.PointLight(0x7dd3fc, 0, 18, 1.5);
    cyanRight.position.set(3.6, 2.0, 6.2);

    const softFill = new THREE.PointLight(0xf8fafc, 0, 18, 1.6);
    softFill.position.set(0, 2.4, 1.4);

    this.chamberLights = [
      { light: mainCool, maxIntensity: 6.5 },
      { light: cyanLeft, maxIntensity: 4.5 },
      { light: cyanRight, maxIntensity: 4.5 },
      { light: softFill, maxIntensity: 3.2 },
    ];

    this.group.add(mainCool, cyanLeft, cyanRight, softFill);
  }

  public update(_globalT: number, elapsedSeconds: number): void {
    const active = this.chamberReveal > 0.005;
    this.group.visible = active;
    if (!active) return;

    for (const item of this.chamberLights) {
      item.light.intensity = item.maxIntensity * this.chamberReveal;
    }

    if (this.dustMat) {
      this.dustMat.opacity = this.chamberReveal * 0.48;
    }
    if (this.dustPoints && !this.isReducedMotion) {
      this.dustPoints.position.y = Math.sin(elapsedSeconds * 0.35) * 0.08;
    }

    for (let i = 0; i < this.rigs.length; i++) {
      const rig = this.rigs[i];
      const isHighlighted =
        rig.id === this.hoveredId || rig.id === this.selectedId;
      const targetEmphasis = isHighlighted ? 1.0 : 0.0;

      if (this.isReducedMotion) {
        rig.currentEmphasis = targetEmphasis;
      } else {
        rig.currentEmphasis += (targetEmphasis - rig.currentEmphasis) * 0.14;
        if (Math.abs(targetEmphasis - rig.currentEmphasis) < 0.002) {
          rig.currentEmphasis = targetEmphasis;
        }
      }

      const em = rig.currentEmphasis;
      for (const m of rig.accentMats) {
        m.emissiveIntensity = 0.45 + em * 0.7;
      }
      for (const gm of rig.glowMats) {
        gm.opacity = Math.min(1, (0.55 + em * 0.42) * this.chamberReveal);
      }

      if (!this.isReducedMotion) {
        rig.sculptureGroup.position.y =
          rig.baseSculptureY +
          em * 0.08 +
          Math.sin(elapsedSeconds * 0.85 + i * 1.2) * 0.032;
        if (rig.id === "central-structure") {
          rig.sculptureGroup.rotation.y = elapsedSeconds * 0.22;
        }
      }
    }

    // Highlight active 5-stage pipeline node when exploring Data Engineering
    for (let s = 0; s < this.pipelineStageMeshes.length; s++) {
      const isStageActive = this.activePipelineStage === s;
      const scale = isStageActive ? 1.45 : 1.0;
      this.pipelineStageMeshes[s].scale.setScalar(scale);
      this.pipelineStageMats[s].emissiveIntensity = isStageActive ? 1.4 : 0.45;
    }

    if (!this.isReducedMotion) {
      // Controlled cyan signal traveling along central data spokes
      if (this.centralPulseNode && this.centralSpokeCurves.length > 0) {
        const spokeIdx =
          Math.floor(elapsedSeconds * 0.7) % this.centralSpokeCurves.length;
        const frac = (elapsedSeconds * 0.7) % 1;
        this.centralSpokeCurves[spokeIdx].getPoint(
          frac,
          this.centralPulseNode.position
        );
      }
      // Controlled cyan signal traveling through the 5-stage Data Engineering pipeline
      if (this.pipelineSignalNode && this.pipelineNodePositions.length >= 2) {
        const segCount = this.pipelineNodePositions.length - 1;
        const seg = Math.floor(elapsedSeconds * 1.1) % segCount;
        const frac = (elapsedSeconds * 1.1) % 1;
        this.pipelineSignalNode.position.lerpVectors(
          this.pipelineNodePositions[seg],
          this.pipelineNodePositions[seg + 1],
          frac
        );
      }
    }
  }

  public dispose(): void {
    disposeObjectGroup(this.group);
    this.rigs = [];
    this.interactiveMeshes = [];
    this.chamberLights = [];
    this.centralSpokeCurves = [];
    this.pipelineStageMeshes = [];
    this.pipelineStageMats = [];
    this.pipelineNodePositions = [];
    this.group.removeFromParent();
  }
}
