import * as THREE from "three";
import { disposeObjectGroup, type SceneModule } from "./SceneModule";

/**
 * Scene 07 scaffold: Connect Endpoint exit environment.
 * Environment geometry deferred to Phase 4.
 */
export class ConnectEndpoint implements SceneModule {
  public readonly group = new THREE.Group();

  public init(scene: THREE.Scene): void {
    this.group.name = "ConnectEndpoint";
    this.group.visible = false;
    scene.add(this.group);
  }

  public update(globalT: number, _elapsedSeconds: number): void {
    this.group.visible = globalT >= 0.82;
  }

  public dispose(): void {
    disposeObjectGroup(this.group);
    this.group.removeFromParent();
  }
}
