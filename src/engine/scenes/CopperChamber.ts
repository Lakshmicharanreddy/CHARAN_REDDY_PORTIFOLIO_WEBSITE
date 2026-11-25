import * as THREE from "three";
import { disposeObjectGroup, type SceneModule } from "./SceneModule";

/**
 * Scene 04 scaffold: Raw Foundation (Copper Chamber).
 * Environment geometry deferred to Phase 3.
 */
export class CopperChamber implements SceneModule {
  public readonly group = new THREE.Group();

  public init(scene: THREE.Scene): void {
    this.group.name = "CopperChamber";
    this.group.visible = false;
    scene.add(this.group);
  }

  public update(globalT: number, _elapsedSeconds: number): void {
    this.group.visible = globalT >= 0.30 && globalT <= 0.62;
  }

  public dispose(): void {
    disposeObjectGroup(this.group);
    this.group.removeFromParent();
  }
}
