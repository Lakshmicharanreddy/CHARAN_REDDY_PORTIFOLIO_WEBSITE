import * as THREE from "three";
import { disposeObjectGroup, type SceneModule } from "./SceneModule";

/**
 * Scene 01 scaffold: Bright white architectural corridor & threshold entry.
 * Visual geometry and upward-scroll choreography deferred to Phase 2A.
 */
export class ThresholdCorridor implements SceneModule {
  public readonly group = new THREE.Group();

  public init(scene: THREE.Scene): void {
    this.group.name = "ThresholdCorridor";
    scene.add(this.group);
  }

  public update(globalT: number, _elapsedSeconds: number): void {
    this.group.visible = globalT <= 0.25;
  }

  public dispose(): void {
    disposeObjectGroup(this.group);
    this.group.removeFromParent();
  }
}
