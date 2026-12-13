import * as THREE from "three";
import {
  PORTFOLIO_DATA,
  type RawFoundationInstallationId,
} from "../../data/portfolioData";
import { disposeObjectGroup, type SceneModule } from "./SceneModule";

export interface InstallationScreenAnchor {
  id: RawFoundationInstallationId;
  number: string;
  title: string;
  shortDescription: string;
  x: number;
  y: number;
}

interface InstallationRig {
  id: RawFoundationInstallationId;
  number: string;
  title: string;
  shortDescription: string;
  group: THREE.Group;
  sculptureGroup: THREE.Group;
  accentMats: THREE.MeshStandardMaterial[];
  glowMats: THREE.MeshBasicMaterial[];
  localPos: THREE.Vector3;
  focusLocalPos: THREE.Vector3;
  focusLocalTarget: THREE.Vector3;
  labelLocalPos: THREE.Vector3;
  baseSculptureY: number;
  currentEmphasis: number;
}

/**
 * Milestone 4A: 01 — RAW FOUNDATION Immersive Exhibition Chamber.
 * Anchored seamlessly beyond the Copper Gateway (local z = 0) along the
 * horizontalized copper pathway exit tangent.
 */
export class CopperChamber implements SceneModule {
  public readonly group = new THREE.Group();

  private rigs: InstallationRig[] = [];
  private interactiveMeshes: THREE.Object3D[] = [];
  private chamberLights: Array<{ light: THREE.Light; maxIntensity: number }> = [];
  private dustPoints: THREE.Points | null = null;
  private dustMat: THREE.PointsMaterial | null = null;
  private neuralPulseNode: THREE.Mesh | null = null;
  private neuralNodePositions: THREE.Vector3[] = [];
  private chamberReveal = 0;
  private hoveredId: RawFoundationInstallationId | null = null;
  private selectedId: RawFoundationInstallationId | null = null;
  private isReducedMotion = false;

  private readonly tempVec = new THREE.Vector3();

  // Matches ParticleHighways raw-foundation endpoint & tangent
  private readonly gatewayOrigin = new THREE.Vector3(-4.52, 2.37, -16.11);
  private readonly chamberYaw = Math.atan2(-0.927, 0.374);

  public setReducedMotion(enabled: boolean): void {
    this.isReducedMotion = enabled;
  }

  public setChamberReveal(reveal: number): void {
    this.chamberReveal = Math.min(1, Math.max(0, reveal));
  }

  public setInteractiveState(
    hovered: RawFoundationInstallationId | null,
    selected: RawFoundationInstallationId | null
  ): void {
    this.hoveredId = hovered;
    this.selectedId = selected;
  }

  public getInteractiveMeshes(): THREE.Object3D[] {
    return this.group.visible && this.chamberReveal >= 0.92
      ? this.interactiveMeshes
      : [];
  }

  public resolveInstallationId(
    obj: THREE.Object3D
  ): RawFoundationInstallationId | null {
    const id = obj.userData?.installationId as
      | RawFoundationInstallationId
      | undefined;
    return id ?? null;
  }

  public getInstallationFocusPose(
    id: RawFoundationInstallationId
  ): { position: THREE.Vector3; target: THREE.Vector3 } | null {
    const rig = this.rigs.find((r) => r.id === id);
    if (!rig) return null;
    this.group.updateMatrixWorld(true);
    return {
      position: rig.focusLocalPos.clone().applyMatrix4(this.group.matrixWorld),
      target: rig.focusLocalTarget.clone().applyMatrix4(this.group.matrixWorld),
    };
  }

  public getProjectedInstallations(
    camera: THREE.Camera,
    width: number,
    height: number
  ): InstallationScreenAnchor[] {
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
        x: (this.tempVec.x * 0.5 + 0.5) * width,
        y: (-this.tempVec.y * 0.5 + 0.5) * height,
      };
    });
  }

  public init(scene: THREE.Scene): void {
    this.group.name = "CopperChamber";
    this.group.position.copy(this.gatewayOrigin);
    this.group.rotation.y = this.chamberYaw;
    this.group.visible = false;

    this.buildArchitecture();
    this.buildInstallations();
    this.buildAmbientParticles();
    this.buildLighting();

    scene.add(this.group);
  }

  private buildArchitecture(): void {
    const floorY = -1.75;

    // Dark charcoal reflective exhibition floor
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x0c0a09,
      roughness: 0.28,
      metalness: 0.58,
    });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(16, 17), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, floorY, 7.2);
    this.group.add(floor);

    // Subtle warm amber radial floor illumination in the central open area
    const floorGlow = new THREE.Mesh(
      new THREE.CircleGeometry(4.4, 48),
      new THREE.MeshBasicMaterial({
        color: 0xe07a38,
        transparent: true,
        opacity: 0.08,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    floorGlow.rotation.x = -Math.PI / 2;
    floorGlow.position.set(0, floorY + 0.01, 6.8);
    this.group.add(floorGlow);

    // Threshold seam connecting the Copper Gateway (z = 0) into the chamber floor
    const thresholdLine = new THREE.Mesh(
      new THREE.PlaneGeometry(0.06, 4.2),
      new THREE.MeshBasicMaterial({
        color: 0xfbbf24,
        transparent: true,
        opacity: 0.32,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    thresholdLine.rotation.x = -Math.PI / 2;
    thresholdLine.position.set(0, floorY + 0.015, 2.2);
    this.group.add(thresholdLine);

    // Receding bronze-charcoal architectural ribs & copper edge strips
    const ribCount = 6;
    const pillarGeo = new THREE.BoxGeometry(0.38, 6.2, 0.45);
    const ribMat = new THREE.MeshStandardMaterial({
      color: 0x1a1512,
      roughness: 0.52,
      metalness: 0.48,
    });
    const lintelGeo = new THREE.BoxGeometry(11.6, 0.32, 0.42);
    const stripGeo = new THREE.BoxGeometry(0.025, 6.0, 0.025);
    const stripMat = new THREE.MeshBasicMaterial({
      color: 0xe07a38,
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
      const z = 1.6 + i * 2.3;

      dummy.position.set(-5.6, floorY + 3.1, z);
      dummy.updateMatrix();
      leftPillars.setMatrixAt(i, dummy.matrix);

      dummy.position.set(5.6, floorY + 3.1, z);
      dummy.updateMatrix();
      rightPillars.setMatrixAt(i, dummy.matrix);

      dummy.position.set(0, floorY + 6.05, z);
      dummy.updateMatrix();
      lintels.setMatrixAt(i, dummy.matrix);

      dummy.position.set(-5.39, floorY + 3.05, z - 0.21);
      dummy.updateMatrix();
      leftStrips.setMatrixAt(i, dummy.matrix);

      dummy.position.set(5.39, floorY + 3.05, z - 0.21);
      dummy.updateMatrix();
      rightStrips.setMatrixAt(i, dummy.matrix);
    }

    leftPillars.instanceMatrix.needsUpdate = true;
    rightPillars.instanceMatrix.needsUpdate = true;
    lintels.instanceMatrix.needsUpdate = true;
    leftStrips.instanceMatrix.needsUpdate = true;
    rightStrips.instanceMatrix.needsUpdate = true;

    this.group.add(leftPillars, rightPillars, lintels, leftStrips, rightStrips);

    // Subtle organic floor filaments radiating from gateway entrance toward the 4 plinths
    const filamentRoutes: Array<[number, number, number, number]> = [
      [0, 0.2, -2.75, 5.4],
      [0, 0.2, 2.65, 4.8],
      [0, 0.2, 2.1, 8.6],
      [0, 0.2, -2.05, 9.2],
    ];
    const filMat = new THREE.MeshBasicMaterial({
      color: 0xe07a38,
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    for (const [sx, sz, ex, ez] of filamentRoutes) {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sx, floorY + 0.02, sz),
        new THREE.Vector3(ex * 0.45, floorY + 0.02, (sz + ez) * 0.48),
        new THREE.Vector3(ex, floorY + 0.02, ez),
      ]);
      const geo = new THREE.TubeGeometry(curve, 24, 0.014, 6, false);
      this.group.add(new THREE.Mesh(geo, filMat));
    }
  }

  private buildInstallations(): void {
    const floorY = -1.75;
    const dataMap = new Map(
      PORTFOLIO_DATA.rawFoundation.installations.map((item) => [item.id, item])
    );

    const plinthMat = new THREE.MeshStandardMaterial({
      color: 0x161311,
      roughness: 0.35,
      metalness: 0.62,
    });
    const darkBronzeMat = new THREE.MeshStandardMaterial({
      color: 0x3b2618,
      roughness: 0.32,
      metalness: 0.72,
    });
    const hitMat = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
      colorWrite: false,
    });

    const placements: Array<{
      id: RawFoundationInstallationId;
      pos: THREE.Vector3;
      focusPos: THREE.Vector3;
      focusTarget: THREE.Vector3;
      labelPos: THREE.Vector3;
    }> = [
      {
        id: "my-story",
        pos: new THREE.Vector3(-2.75, floorY, 5.4),
        focusPos: new THREE.Vector3(-1.05, 0.1, 2.65),
        focusTarget: new THREE.Vector3(-2.75, -0.35, 5.4),
        labelPos: new THREE.Vector3(-2.75, 0.95, 5.4),
      },
      {
        id: "education",
        pos: new THREE.Vector3(2.65, floorY, 4.8),
        focusPos: new THREE.Vector3(0.95, 0.1, 2.15),
        focusTarget: new THREE.Vector3(2.65, -0.42, 4.8),
        labelPos: new THREE.Vector3(2.65, 0.85, 4.8),
      },
      {
        id: "beyond-technology",
        pos: new THREE.Vector3(2.1, floorY, 8.6),
        focusPos: new THREE.Vector3(0.75, 0.02, 5.45),
        focusTarget: new THREE.Vector3(2.1, -0.45, 8.6),
        labelPos: new THREE.Vector3(2.1, 0.88, 8.6),
      },
      {
        id: "how-i-learn",
        pos: new THREE.Vector3(-2.05, floorY, 9.2),
        focusPos: new THREE.Vector3(-0.72, 0.05, 6.05),
        focusTarget: new THREE.Vector3(-2.05, -0.42, 9.2),
        labelPos: new THREE.Vector3(-2.05, 0.92, 9.2),
      },
    ];

    for (const p of placements) {
      const meta = dataMap.get(p.id)!;
      const rigGroup = new THREE.Group();
      rigGroup.position.copy(p.pos);

      const sculptureGroup = new THREE.Group();
      const accentMats: THREE.MeshStandardMaterial[] = [];
      const glowMats: THREE.MeshBasicMaterial[] = [];

      // Shared dark charcoal plinth + warm copper trim ring
      const plinth = new THREE.Mesh(
        new THREE.CylinderGeometry(0.86, 0.98, 0.24, 32),
        plinthMat
      );
      plinth.position.y = 0.12;
      rigGroup.add(plinth);

      const plinthRingMat = new THREE.MeshBasicMaterial({
        color: 0xe07a38,
        transparent: true,
        opacity: 0.45,
        side: THREE.DoubleSide,
      });
      glowMats.push(plinthRingMat);
      const plinthRing = new THREE.Mesh(
        new THREE.RingGeometry(0.88, 0.92, 48),
        plinthRingMat
      );
      plinthRing.rotation.x = -Math.PI / 2;
      plinthRing.position.y = 0.245;
      rigGroup.add(plinthRing);

      const copperMat = new THREE.MeshStandardMaterial({
        color: 0xd97736,
        emissive: 0xb45309,
        emissiveIntensity: 0.35,
        roughness: 0.28,
        metalness: 0.78,
      });
      accentMats.push(copperMat);

      let baseSculptureY = 0.26;

      if (p.id === "my-story") {
        // Installation 01: Bronze/copper monolith with recessed glowing amber seam & orbital ring
        const monolith = new THREE.Mesh(
          new THREE.BoxGeometry(0.68, 1.85, 0.42),
          darkBronzeMat
        );
        monolith.position.y = 0.92;
        monolith.rotation.y = 0.28;

        const seamMat = new THREE.MeshBasicMaterial({
          color: 0xfbbf24,
          transparent: true,
          opacity: 0.82,
        });
        glowMats.push(seamMat);
        const seam = new THREE.Mesh(
          new THREE.BoxGeometry(0.05, 1.55, 0.44),
          seamMat
        );
        seam.position.y = 0.92;
        seam.rotation.y = 0.28;

        const halo = new THREE.Mesh(
          new THREE.TorusGeometry(0.56, 0.022, 12, 48),
          copperMat
        );
        halo.position.y = 1.25;
        halo.rotation.set(Math.PI / 3, 0.4, 0);

        sculptureGroup.add(monolith, seam, halo);
      } else if (p.id === "education") {
        // Installation 02: Layered geometric architectural progression (5 ascending rotated tiers)
        for (let t = 0; t < 5; t++) {
          const size = 0.92 - t * 0.13;
          const tier = new THREE.Mesh(
            new THREE.BoxGeometry(size, 0.22, size),
            t % 2 === 0 ? darkBronzeMat : copperMat
          );
          tier.position.y = 0.15 + t * 0.28;
          tier.rotation.y = t * 0.34;
          sculptureGroup.add(tier);
        }
        const crownMat = new THREE.MeshBasicMaterial({
          color: 0xfbbf24,
          transparent: true,
          opacity: 0.85,
        });
        glowMats.push(crownMat);
        const crown = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.14, 0),
          crownMat
        );
        crown.position.y = 1.68;
        sculptureGroup.add(crown);
      } else if (p.id === "beyond-technology") {
        // Installation 03: Organic flowing bronze forms
        baseSculptureY = 1.05;
        const knot = new THREE.Mesh(
          new THREE.TorusKnotGeometry(0.42, 0.095, 72, 12, 2, 3),
          copperMat
        );
        const outerLoop = new THREE.Mesh(
          new THREE.TorusGeometry(0.68, 0.025, 12, 56),
          darkBronzeMat
        );
        outerLoop.rotation.x = Math.PI / 2.6;
        sculptureGroup.add(knot, outerLoop);
      } else {
        // Installation 04: Interconnected neural sculpture with illuminated traveling signal
        baseSculptureY = 0.32;
        const nodeCoords = [
          new THREE.Vector3(0, 0.35, 0),
          new THREE.Vector3(-0.42, 0.82, 0.22),
          new THREE.Vector3(0.44, 0.78, -0.18),
          new THREE.Vector3(-0.22, 1.32, -0.25),
          new THREE.Vector3(0.32, 1.38, 0.24),
          new THREE.Vector3(0.02, 1.72, 0.0),
        ];
        this.neuralNodePositions = nodeCoords;

        const nodeGeo = new THREE.SphereGeometry(0.085, 16, 12);
        for (const nc of nodeCoords) {
          const nMesh = new THREE.Mesh(nodeGeo, copperMat);
          nMesh.position.copy(nc);
          sculptureGroup.add(nMesh);
        }

        const linkMat = new THREE.MeshBasicMaterial({
          color: 0xf59e0b,
          transparent: true,
          opacity: 0.52,
        });
        glowMats.push(linkMat);
        const pairs: Array<[number, number]> = [
          [0, 1],
          [0, 2],
          [1, 3],
          [2, 4],
          [1, 2],
          [3, 5],
          [4, 5],
          [3, 4],
        ];
        for (const [a, b] of pairs) {
          const curve = new THREE.LineCurve3(nodeCoords[a], nodeCoords[b]);
          const linkGeo = new THREE.TubeGeometry(curve, 4, 0.015, 6, false);
          sculptureGroup.add(new THREE.Mesh(linkGeo, linkMat));
        }

        const pulseMat = new THREE.MeshBasicMaterial({
          color: 0xfef08a,
          transparent: true,
          opacity: 0.95,
        });
        glowMats.push(pulseMat);
        this.neuralPulseNode = new THREE.Mesh(
          new THREE.SphereGeometry(0.05, 12, 10),
          pulseMat
        );
        sculptureGroup.add(this.neuralPulseNode);
      }

      sculptureGroup.position.y = baseSculptureY;
      rigGroup.add(sculptureGroup);

      // Generous invisible raycast proxy covering plinth + sculpture
      const hitCylinder = new THREE.Mesh(
        new THREE.CylinderGeometry(0.95, 0.95, 2.4, 12),
        hitMat
      );
      hitCylinder.position.y = 1.2;
      hitCylinder.userData.installationId = p.id;
      rigGroup.add(hitCylinder);
      this.interactiveMeshes.push(hitCylinder);

      this.group.add(rigGroup);
      this.rigs.push({
        id: p.id,
        number: meta.number,
        title: meta.title,
        shortDescription: meta.shortDescription,
        group: rigGroup,
        sculptureGroup,
        accentMats,
        glowMats,
        localPos: p.pos,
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
      const x = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453;
      return x - Math.floor(x);
    };

    for (let i = 0; i < count; i++) {
      positions[i * 3] = (rand(i, 1) - 0.5) * 10.5;
      positions[i * 3 + 1] = -1.4 + rand(i, 2) * 4.8;
      positions[i * 3 + 2] = 1.2 + rand(i, 3) * 11.5;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));

    this.dustMat = new THREE.PointsMaterial({
      size: 0.045,
      color: 0xfbbf24,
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
    const mainWarm = new THREE.PointLight(0xfbbf24, 0, 22, 1.4);
    mainWarm.position.set(0, 3.2, 6.5);

    const copperLeft = new THREE.PointLight(0xe07a38, 0, 16, 1.5);
    copperLeft.position.set(-3.4, 1.8, 6.2);

    const amberRight = new THREE.PointLight(0xf59e0b, 0, 16, 1.5);
    amberRight.position.set(3.4, 1.8, 6.2);

    const softFill = new THREE.PointLight(0xfef3c7, 0, 18, 1.6);
    softFill.position.set(0, 2.2, 1.5);

    this.chamberLights = [
      { light: mainWarm, maxIntensity: 6.5 },
      { light: copperLeft, maxIntensity: 4.5 },
      { light: amberRight, maxIntensity: 4.5 },
      { light: softFill, maxIntensity: 3.0 },
    ];

    this.group.add(mainWarm, copperLeft, amberRight, softFill);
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
        m.emissiveIntensity = 0.35 + em * 0.65;
      }
      for (const gm of rig.glowMats) {
        gm.opacity = Math.min(1, (0.55 + em * 0.4) * this.chamberReveal);
      }

      if (!this.isReducedMotion) {
        rig.sculptureGroup.position.y =
          rig.baseSculptureY +
          em * 0.08 +
          Math.sin(elapsedSeconds * 0.9 + i * 1.4) * 0.035;
        if (rig.id === "beyond-technology") {
          rig.sculptureGroup.rotation.y = elapsedSeconds * 0.24;
        } else if (rig.id === "how-i-learn" && this.neuralPulseNode && this.neuralNodePositions.length >= 2) {
          const seg = Math.floor(elapsedSeconds * 1.4) % (this.neuralNodePositions.length - 1);
          const frac = (elapsedSeconds * 1.4) % 1;
          this.neuralPulseNode.position.lerpVectors(
            this.neuralNodePositions[seg],
            this.neuralNodePositions[seg + 1],
            frac
          );
        }
      }
    }
  }

  public dispose(): void {
    disposeObjectGroup(this.group);
    this.rigs = [];
    this.interactiveMeshes = [];
    this.chamberLights = [];
    this.neuralNodePositions = [];
    this.group.removeFromParent();
  }
}
