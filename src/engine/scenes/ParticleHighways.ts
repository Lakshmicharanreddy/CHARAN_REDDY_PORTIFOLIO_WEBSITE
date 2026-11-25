import * as THREE from "three";
import { disposeObjectGroup, type SceneModule } from "./SceneModule";

/**
 * Shared synaptic particle highway scaffold.
 * InstancedMesh implementation deferred to Phase 3.
 */
export class ParticleHighways implements SceneModule {
  public readonly group = new THREE.Group();

  public init(scene: THREE.Scene): void {
    this.group.name = "ParticleHighways";
    scene.add(this.group);
  }

  public update(_globalT: number, _elapsedSeconds: number): void {
    // Particle updates deferred to Phase 3
  }

  public dispose(): void {
    disposeObjectGroup(this.group);
    this.group.removeFromParent();
  }
}
