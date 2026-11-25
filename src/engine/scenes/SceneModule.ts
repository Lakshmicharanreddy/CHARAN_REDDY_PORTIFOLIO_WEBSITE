import * as THREE from "three";

export interface SceneModule {
  readonly group: THREE.Group;
  init(scene: THREE.Scene): void;
  update(globalT: number, elapsedSeconds: number): void;
  dispose(): void;
}

export function disposeObjectGroup(group: THREE.Group): void {
  group.traverse((obj) => {
    if (obj instanceof THREE.Mesh || obj instanceof THREE.Points || obj instanceof THREE.Line) {
      obj.geometry?.dispose();
      const materials = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const mat of materials) {
        mat?.dispose();
      }
    }
  });
}
