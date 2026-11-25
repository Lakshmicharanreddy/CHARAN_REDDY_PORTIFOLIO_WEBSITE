import * as THREE from "three";
import { disposeObjectGroup, type SceneModule } from "./SceneModule";

/**
 * Scene 06 scaffold: Intelligence & Output (Gold Chamber).
 * Environment geometry deferred to Phase 3.
 */
export class GoldChamber implements SceneModule {
  public readonly group = new THREE.Group();

  public init(scene: THREE.Scene): void {
    this.group.name = "GoldChamber";
    this.group.visible = false;
    scene.add(this.group);
  }

  public update(globalT: number, _elapsedSeconds: number): void {
    this.group.visible = globalT >= 0.66 && globalT <= 0.94;
  }

  public dispose(): void {
    disposeObjectGroup(this.group);
    this.group.removeFromParent();
  }
}
