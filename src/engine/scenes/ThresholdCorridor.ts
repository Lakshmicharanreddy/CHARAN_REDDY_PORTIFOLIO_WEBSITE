import * as THREE from "three";
import { disposeObjectGroup, type SceneModule } from "./SceneModule";

/**
 * Scene 01: Bright architectural threshold corridor (#FAFAFA / #FFFFFF)
 * with narrow, razor-sharp charcoal/obsidian side edges (#111114) and
 * instanced perspective ribs for low draw-call performance.
 */
export class ThresholdCorridor implements SceneModule {
  public readonly group = new THREE.Group();

  private readonly ribCount = 16;

  public init(scene: THREE.Scene): void {
    this.group.name = "ThresholdCorridor";

    const floorMat = new THREE.MeshStandardMaterial({
      color: 0xf3f2ee,
      roughness: 0.92,
      metalness: 0.02,
    });

    const wallMat = new THREE.MeshStandardMaterial({
      color: 0xf8f7f4,
      roughness: 0.88,
      metalness: 0.02,
    });

    const ceilingMat = new THREE.MeshStandardMaterial({
      color: 0xfcfcfc,
      roughness: 0.95,
      metalness: 0.0,
    });

    const ribMat = new THREE.MeshStandardMaterial({
      color: 0xeae8e2,
      roughness: 0.82,
      metalness: 0.04,
    });

    const obsidianEdgeMat = new THREE.MeshBasicMaterial({
      color: 0x111114,
    });

    // Corridor enclosure (z: -4 -> 22, width: 7.2, height: 4.2)
    const length = 26;
    const centerZ = 9;
    const halfW = 3.6;
    const height = 4.2;

    const floor = new THREE.Mesh(new THREE.PlaneGeometry(halfW * 2, length), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, 0, centerZ);

    const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(halfW * 2, length), ceilingMat);
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.set(0, height, centerZ);

    const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(length, height), wallMat);
    leftWall.rotation.y = Math.PI / 2;
    leftWall.position.set(-halfW, height / 2, centerZ);

    const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(length, height), wallMat);
    rightWall.rotation.y = -Math.PI / 2;
    rightWall.position.set(halfW, height / 2, centerZ);

    this.group.add(floor, ceiling, leftWall, rightWall);

    // Narrow razor-sharp charcoal/obsidian floor perspective seams
    const seamGeo = new THREE.BoxGeometry(0.018, 0.004, length);
    const leftSeam = new THREE.Mesh(seamGeo, obsidianEdgeMat);
    leftSeam.position.set(-1.35, 0.002, centerZ);
    const rightSeam = new THREE.Mesh(seamGeo, obsidianEdgeMat);
    rightSeam.position.set(1.35, 0.002, centerZ);

    // Narrow obsidian corner edge reveals where walls meet floor/ceiling
    const cornerRevealGeo = new THREE.BoxGeometry(0.035, 0.035, length);
    const leftBaseReveal = new THREE.Mesh(cornerRevealGeo, obsidianEdgeMat);
    leftBaseReveal.position.set(-halfW + 0.018, 0.018, centerZ);
    const rightBaseReveal = new THREE.Mesh(cornerRevealGeo, obsidianEdgeMat);
    rightBaseReveal.position.set(halfW - 0.018, 0.018, centerZ);

    this.group.add(leftSeam, rightSeam, leftBaseReveal, rightBaseReveal);

    // Instanced receding architectural ribs & narrow charcoal edge inlays
    const pilasterGeo = new THREE.BoxGeometry(0.14, height, 0.16);
    const lintelGeo = new THREE.BoxGeometry(halfW * 2, 0.14, 0.16);
    const edgeInlayGeo = new THREE.BoxGeometry(0.022, height, 0.022);

    const leftPilasters = new THREE.InstancedMesh(pilasterGeo, ribMat, this.ribCount);
    const rightPilasters = new THREE.InstancedMesh(pilasterGeo, ribMat, this.ribCount);
    const lintels = new THREE.InstancedMesh(lintelGeo, ribMat, this.ribCount);
    const leftEdges = new THREE.InstancedMesh(edgeInlayGeo, obsidianEdgeMat, this.ribCount);
    const rightEdges = new THREE.InstancedMesh(edgeInlayGeo, obsidianEdgeMat, this.ribCount);

    const dummy = new THREE.Object3D();
    for (let i = 0; i < this.ribCount; i++) {
      const z = 19.5 - i * 1.45;

      dummy.position.set(-halfW + 0.07, height / 2, z);
      dummy.updateMatrix();
      leftPilasters.setMatrixAt(i, dummy.matrix);

      dummy.position.set(halfW - 0.07, height / 2, z);
      dummy.updateMatrix();
      rightPilasters.setMatrixAt(i, dummy.matrix);

      dummy.position.set(0, height - 0.07, z);
      dummy.updateMatrix();
      lintels.setMatrixAt(i, dummy.matrix);

      dummy.position.set(-halfW + 0.15, height / 2, z + 0.075);
      dummy.updateMatrix();
      leftEdges.setMatrixAt(i, dummy.matrix);

      dummy.position.set(halfW - 0.15, height / 2, z + 0.075);
      dummy.updateMatrix();
      rightEdges.setMatrixAt(i, dummy.matrix);
    }

    leftPilasters.instanceMatrix.needsUpdate = true;
    rightPilasters.instanceMatrix.needsUpdate = true;
    lintels.instanceMatrix.needsUpdate = true;
    leftEdges.instanceMatrix.needsUpdate = true;
    rightEdges.instanceMatrix.needsUpdate = true;

    this.group.add(leftPilasters, rightPilasters, lintels, leftEdges, rightEdges);

    // Architectural threshold end-wall framing at z = -4.0 (prevents blank-white void)
    const portalZ = -4.0;
    const apertureW = 2.6;
    const apertureH = 3.1;
    const sideWallW = (halfW * 2 - apertureW) / 2;

    const endWallLeft = new THREE.Mesh(
      new THREE.BoxGeometry(sideWallW, height, 0.25),
      wallMat
    );
    endWallLeft.position.set(-halfW + sideWallW / 2, height / 2, portalZ);

    const endWallRight = new THREE.Mesh(
      new THREE.BoxGeometry(sideWallW, height, 0.25),
      wallMat
    );
    endWallRight.position.set(halfW - sideWallW / 2, height / 2, portalZ);

    const endWallTop = new THREE.Mesh(
      new THREE.BoxGeometry(apertureW, height - apertureH, 0.25),
      wallMat
    );
    endWallTop.position.set(0, apertureH + (height - apertureH) / 2, portalZ);

    // Narrow charcoal portal frame around the recessed threshold aperture
    const portalVEdgeGeo = new THREE.BoxGeometry(0.035, apertureH, 0.28);
    const portalLeftEdge = new THREE.Mesh(portalVEdgeGeo, obsidianEdgeMat);
    portalLeftEdge.position.set(-apertureW / 2, apertureH / 2, portalZ);

    const portalRightEdge = new THREE.Mesh(portalVEdgeGeo, obsidianEdgeMat);
    portalRightEdge.position.set(apertureW / 2, apertureH / 2, portalZ);

    const portalTopEdge = new THREE.Mesh(
      new THREE.BoxGeometry(apertureW + 0.035, 0.035, 0.28),
      obsidianEdgeMat
    );
    portalTopEdge.position.set(0, apertureH, portalZ);

    this.group.add(
      endWallLeft,
      endWallRight,
      endWallTop,
      portalLeftEdge,
      portalRightEdge,
      portalTopEdge
    );

    scene.add(this.group);
  }

  public update(globalP: number, _elapsedSeconds: number): void {
    // Keep corridor visible until completely behind camera after crossing the doorway
    this.group.visible = globalP < 0.60;
  }

  public dispose(): void {
    disposeObjectGroup(this.group);
    this.group.removeFromParent();
  }
}
