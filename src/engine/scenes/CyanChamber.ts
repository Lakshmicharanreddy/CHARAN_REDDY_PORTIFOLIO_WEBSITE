import * as THREE from "three";
import { disposeObjectGroup, type SceneModule } from "./SceneModule";

/**
 * Scene 05 scaffold: Structured Thinking (Silver/Cyan Chamber).
 * Environment geometry deferred to Phase 3.
 */
export class CyanChamber implements SceneModule {
  public readonly group = new THREE.Group();

  public init(scene: THREE.Scene): void {
    this.group.name = "CyanChamber";
    this.group.visible = false;
    scene.add(this.group);
  }

  public update(globalT: number, _elapsedSeconds: number): void {
    this.group.visible = globalT >= 0.48 && globalT <= 0.80;
  }

  public dispose(): void {
    disposeObjectGroup(this.group);
    this.group.removeFromParent();
  }
}
