import * as THREE from "three";
import { disposeObjectGroup, type SceneModule } from "./SceneModule";

/**
 * Scenes 02-03 scaffold: Exterior anatomical brain, region markers & cutaway gateway.
 * Asset acquisition and sectional geometry deferred to Phase 2B.
 */
export class AnatomicalBrain implements SceneModule {
  public readonly group = new THREE.Group();

  public init(scene: THREE.Scene): void {
    this.group.name = "AnatomicalBrain";
    scene.add(this.group);
  }

  public update(globalT: number, _elapsedSeconds: number): void {
    this.group.visible = globalT >= 0.08;
  }

  public dispose(): void {
    disposeObjectGroup(this.group);
    this.group.removeFromParent();
  }
}
