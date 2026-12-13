import * as THREE from "three";
import { disposeObjectGroup, type SceneModule } from "./SceneModule";

export type GoldTargetId = "retailflow-monument";

export interface GoldTargetProjection {
  id: GoldTargetId;
  x: number;
  y: number;
  visible: boolean;
  distance: number;
}

interface MonumentRig {
  root: THREE.Group;
  bronzeTier: THREE.Mesh;
  silverTier: THREE.Mesh;
  goldTier: THREE.Mesh;
  coreBeam: THREE.Mesh;
  haloRing: THREE.Mesh;
  beaconLight: THREE.PointLight;
  accentMeshes: THREE.Mesh[];
  labelAnchor: THREE.Object3D;
  focusLocalPos: THREE.Vector3;
  focusLocalLookAt: THREE.Vector3;
}

/**
 * Destination 03 — INTELLIGENCE & OUTPUT
 *
 * A restrained graphite, gold, and warm ivory exhibition chamber housing
 * the signature RetailFlow 3D monument (Bronze -> Silver -> Gold medallion
 * transformation sculpture).
 */
export class GoldChamber implements SceneModule {
  public readonly group = new THREE.Group();

  private readonly chamberGroup = new THREE.Group();
  private readonly gatewayOrigin = new THREE.Vector3(0, -0.91, -14.1);
  private readonly chamberYaw = 0;

  private revealFactor = 0;
  private reducedMotion = false;
  private hoveredId: GoldTargetId | null = null;
  private selectedId: GoldTargetId | null = null;

  private monument: MonumentRig | null = null;
  private readonly interactiveMeshes: THREE.Mesh[] = [];
  private dustPoints: THREE.Points | null = null;
  private dustBasePositions: Float32Array | null = null;

  private keyLight!: THREE.PointLight;
  private rimLight!: THREE.PointLight;
  private fillLight!: THREE.PointLight;

  private readonly tempVec = new THREE.Vector3();
  private readonly tempCameraForward = new THREE.Vector3();
  private readonly tempToTarget = new THREE.Vector3();

  public init(scene: THREE.Scene): void {
    this.group.name = "GoldChamber";
    this.chamberGroup.name = "GoldChamberLocal";
    this.chamberGroup.position.copy(this.gatewayOrigin);
    this.chamberGroup.rotation.y = this.chamberYaw;
    this.chamberGroup.visible = false;

    this.buildLighting();
    this.buildArchitecture();
    this.buildRetailFlowMonument();
    this.buildDust();

    this.group.add(this.chamberGroup);
    scene.add(this.group);
  }

  private buildLighting(): void {
    this.keyLight = new THREE.PointLight(0xfbbf24, 0, 18, 1.4);
    this.keyLight.position.set(0, 2.8, 2.2);
    this.chamberGroup.add(this.keyLight);

    this.rimLight = new THREE.PointLight(0xfef08a, 0, 16, 1.5);
    this.rimLight.position.set(0, 1.4, 5.2);
    this.chamberGroup.add(this.rimLight);

    this.fillLight = new THREE.PointLight(0xfffbeb, 0, 14, 1.6);
    this.fillLight.position.set(-2.6, 1.0, 0.8);
    this.chamberGroup.add(this.fillLight);
  }

  private buildArchitecture(): void {
    // Graphite floor plane
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x0b0c10,
      roughness: 0.72,
      metalness: 0.35,
      transparent: true,
      opacity: 0.96,
    });
    const floor = new THREE.Mesh(new THREE.CircleGeometry(7.2, 48), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, -1.75, 2.2);
    this.chamberGroup.add(floor);

    // Subtle concentric gold & ivory floor rings
    const ringRadii = [1.35, 2.45, 3.85];
    ringRadii.forEach((radius, idx) => {
      const ringGeo = new THREE.RingGeometry(radius - 0.015, radius + 0.015, 64);
      const ringMat = new THREE.MeshBasicMaterial({
        color: idx === 0 ? 0xfbbf24 : idx === 1 ? 0xfef08a : 0x78716c,
        transparent: true,
        opacity: idx === 0 ? 0.42 : 0.2,
        side: THREE.DoubleSide,
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(0, -1.738, 2.2);
      this.chamberGroup.add(ring);
    });

    // Architectural graphite monolith pillars framing the monument
    const pillarMat = new THREE.MeshStandardMaterial({
      color: 0x15161b,
      roughness: 0.55,
      metalness: 0.48,
    });
    const trimMat = new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.36,
    });

    const pillarPositions: [number, number][] = [
      [-3.1, 0.9],
      [3.1, 0.9],
      [-3.5, 3.6],
      [3.5, 3.6],
      [-2.2, 5.4],
      [2.2, 5.4],
    ];

    pillarPositions.forEach(([px, pz]) => {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.24, 4.4, 0.24), pillarMat);
      pillar.position.set(px, 0.45, pz);
      this.chamberGroup.add(pillar);

      const trim = new THREE.Mesh(new THREE.BoxGeometry(0.03, 3.8, 0.03), trimMat);
      trim.position.set(px * 0.96, 0.45, pz - 0.13);
      this.chamberGroup.add(trim);
    });

    // Subtle overhead halo arch
    const archGeo = new THREE.TorusGeometry(3.4, 0.02, 12, 64, Math.PI);
    const archMat = new THREE.MeshBasicMaterial({
      color: 0xfef3c7,
      transparent: true,
      opacity: 0.16,
    });
    const arch = new THREE.Mesh(archGeo, archMat);
    arch.position.set(0, 1.55, 2.2);
    this.chamberGroup.add(arch);
  }

  private buildRetailFlowMonument(): void {
    const root = new THREE.Group();
    root.name = "RetailFlowMonument";
    root.position.set(0, -0.35, 2.2);

    // Graphite & warm ivory plinth
    const basePlinth = new THREE.Mesh(
      new THREE.CylinderGeometry(1.12, 1.28, 0.38, 6),
      new THREE.MeshStandardMaterial({
        color: 0x181920,
        roughness: 0.45,
        metalness: 0.62,
      })
    );
    basePlinth.position.y = -1.21;
    root.add(basePlinth);

    const plinthCap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.96, 1.04, 0.08, 6),
      new THREE.MeshStandardMaterial({
        color: 0xfffbeb,
        emissive: 0x78350f,
        emissiveIntensity: 0.25,
        roughness: 0.35,
        metalness: 0.4,
      })
    );
    plinthCap.position.y = -0.98;
    root.add(plinthCap);

    // Tier 1: Bronze (Raw Landing)
    const bronzeTier = new THREE.Mesh(
      new THREE.CylinderGeometry(0.76, 0.84, 0.14, 6),
      new THREE.MeshStandardMaterial({
        color: 0xb45309,
        emissive: 0x92400e,
        emissiveIntensity: 0.35,
        roughness: 0.35,
        metalness: 0.78,
      })
    );
    bronzeTier.position.y = -0.52;
    root.add(bronzeTier);

    // Tier 2: Silver (Cleaned & Conformed MERGE)
    const silverTier = new THREE.Mesh(
      new THREE.CylinderGeometry(0.62, 0.68, 0.14, 6),
      new THREE.MeshStandardMaterial({
        color: 0xe2e8f0,
        emissive: 0x64748b,
        emissiveIntensity: 0.3,
        roughness: 0.24,
        metalness: 0.86,
      })
    );
    silverTier.position.y = -0.05;
    root.add(silverTier);

    // Tier 3: Gold (Curated Analytical Marts)
    const goldTier = new THREE.Mesh(
      new THREE.CylinderGeometry(0.46, 0.52, 0.16, 6),
      new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        emissive: 0xd97706,
        emissiveIntensity: 0.55,
        roughness: 0.2,
        metalness: 0.9,
      })
    );
    goldTier.position.y = 0.45;
    root.add(goldTier);

    // Central golden data conduit
    const coreBeam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.05, 1.55, 16),
      new THREE.MeshBasicMaterial({
        color: 0xfef08a,
        transparent: true,
        opacity: 0.78,
      })
    );
    coreBeam.position.y = -0.05;
    root.add(coreBeam);

    // Orbiting telemetry halo ring
    const haloRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.95, 0.014, 12, 64),
      new THREE.MeshBasicMaterial({
        color: 0xfbbf24,
        transparent: true,
        opacity: 0.52,
      })
    );
    haloRing.rotation.x = Math.PI * 0.42;
    haloRing.position.y = 0.05;
    root.add(haloRing);

    const accentMeshes: THREE.Mesh[] = [bronzeTier, silverTier, goldTier];

    const beaconLight = new THREE.PointLight(0xfbbf24, 1.8, 7, 1.5);
    beaconLight.position.set(0, 0.75, 0);
    root.add(beaconLight);

    // Generous invisible raycast proxy
    const proxy = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 2.4, 2.2),
      new THREE.MeshBasicMaterial({
        transparent: true,
        opacity: 0,
        depthWrite: false,
      })
    );
    proxy.position.set(0, -0.05, 0);
    proxy.userData.goldTargetId = "retailflow-monument" satisfies GoldTargetId;
    root.add(proxy);
    this.interactiveMeshes.push(proxy);

    const labelAnchor = new THREE.Object3D();
    labelAnchor.position.set(0, 1.08, 0);
    root.add(labelAnchor);

    this.chamberGroup.add(root);

    this.monument = {
      root,
      bronzeTier,
      silverTier,
      goldTier,
      coreBeam,
      haloRing,
      beaconLight,
      accentMeshes,
      labelAnchor,
      focusLocalPos: new THREE.Vector3(0, -0.1, 0.05),
      focusLocalLookAt: new THREE.Vector3(0, -0.3, 2.2),
    };
  }

  private buildDust(): void {
    const count = 90;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const radius = 0.8 + Math.random() * 4.5;
      positions[i * 3] = Math.cos(angle) * radius;
      positions[i * 3 + 1] = -1.5 + Math.random() * 3.4;
      positions[i * 3 + 2] = 2.2 + Math.sin(angle) * radius;
    }
    this.dustBasePositions = new Float32Array(positions);

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));

    const mat = new THREE.PointsMaterial({
      color: 0xfef08a,
      size: 0.032,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    });

    this.dustPoints = new THREE.Points(geo, mat);
    this.chamberGroup.add(this.dustPoints);
  }

  public setReducedMotion(reduced: boolean): void {
    this.reducedMotion = reduced;
  }

  public setChamberReveal(factor: number): void {
    this.revealFactor = THREE.MathUtils.clamp(factor, 0, 1);
    this.chamberGroup.visible = this.revealFactor > 0.01;
  }

  public setInteractiveState(
    hoveredId: GoldTargetId | null,
    selectedId: GoldTargetId | null
  ): void {
    this.hoveredId = hoveredId;
    this.selectedId = selectedId;
  }

  public getInteractiveMeshes(): THREE.Object3D[] {
    return this.interactiveMeshes;
  }

  public resolveTargetId(object: THREE.Object3D | null): GoldTargetId | null {
    let curr: THREE.Object3D | null = object;
    while (curr) {
      if (curr.userData?.goldTargetId) {
        return curr.userData.goldTargetId as GoldTargetId;
      }
      curr = curr.parent;
    }
    return null;
  }

  public getTargetFocusPose(targetId: GoldTargetId): {
    position: THREE.Vector3;
    target: THREE.Vector3;
  } | null {
    if (!this.monument || targetId !== "retailflow-monument") {
      return null;
    }
    this.chamberGroup.updateMatrixWorld(true);
    const position = this.monument.focusLocalPos
      .clone()
      .applyMatrix4(this.chamberGroup.matrixWorld);
    const target = this.monument.focusLocalLookAt
      .clone()
      .applyMatrix4(this.chamberGroup.matrixWorld);
    return { position, target };
  }

  public getProjectedTargets(
    camera: THREE.Camera,
    width: number,
    height: number
  ): GoldTargetProjection[] {
    if (!this.monument || !this.chamberGroup.visible || this.revealFactor < 0.25) {
      return [];
    }

    this.chamberGroup.updateMatrixWorld(true);
    camera.getWorldDirection(this.tempCameraForward);

    this.monument.labelAnchor.getWorldPosition(this.tempVec);
    this.tempToTarget.subVectors(this.tempVec, camera.position);
    const distance = this.tempToTarget.length();
    const inFront = this.tempToTarget.dot(this.tempCameraForward) > 0.25;

    const projected = this.tempVec.clone().project(camera);
    const x = (projected.x * 0.5 + 0.5) * width;
    const y = (-projected.y * 0.5 + 0.5) * height;

    const visible =
      inFront &&
      projected.z >= -1 &&
      projected.z <= 1 &&
      x >= -60 &&
      x <= width + 60 &&
      y >= -40 &&
      y <= height + 40;

    return [
      {
        id: "retailflow-monument",
        x,
        y,
        visible,
        distance,
      },
    ];
  }

  public update(_globalT: number, elapsedSeconds: number): void {
    if (!this.chamberGroup.visible) return;

    const fade = this.revealFactor;
    this.keyLight.intensity = 3.2 * fade;
    this.rimLight.intensity = 2.0 * fade;
    this.fillLight.intensity = 1.1 * fade;

    if (this.monument) {
      const isHovered = this.hoveredId === "retailflow-monument";
      const isSelected = this.selectedId === "retailflow-monument";
      const boost = isSelected ? 1.55 : isHovered ? 1.28 : 1.0;

      if (!this.reducedMotion) {
        this.monument.bronzeTier.rotation.y = elapsedSeconds * 0.14;
        this.monument.silverTier.rotation.y = -elapsedSeconds * 0.2;
        this.monument.goldTier.rotation.y = elapsedSeconds * 0.26;

        this.monument.goldTier.position.y = 0.45 + Math.sin(elapsedSeconds * 1.4) * 0.03;
        this.monument.silverTier.position.y = -0.05 + Math.sin(elapsedSeconds * 1.4 + 1.0) * 0.02;
        this.monument.haloRing.rotation.z = elapsedSeconds * 0.18;
      }

      this.monument.beaconLight.intensity = 1.9 * fade * boost;
      const goldMat = this.monument.goldTier.material as THREE.MeshStandardMaterial;
      goldMat.emissiveIntensity = (0.55 + (isHovered || isSelected ? 0.35 : 0)) * fade;
    }

    if (this.dustPoints && this.dustBasePositions && !this.reducedMotion) {
      const posAttr = this.dustPoints.geometry.getAttribute(
        "position"
      ) as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      for (let i = 0; i < arr.length; i += 3) {
        arr[i + 1] =
          this.dustBasePositions[i + 1] +
          Math.sin(elapsedSeconds * 0.45 + i * 0.17) * 0.08;
      }
      posAttr.needsUpdate = true;
    }
  }

  public dispose(): void {
    disposeObjectGroup(this.group);
    this.interactiveMeshes.length = 0;
    this.monument = null;
    this.dustPoints = null;
    this.dustBasePositions = null;
  }
}
