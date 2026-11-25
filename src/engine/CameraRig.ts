import * as THREE from "three";

/**
 * Deterministic camera rig scaffold.
 * Evaluates camera position and orientation directly from global timeline T in [0, 1]
 * without relying on previous-frame pose state.
 */
export class CameraRig {
  public readonly camera: THREE.PerspectiveCamera;

  private readonly positionCurve: THREE.CatmullRomCurve3;
  private readonly targetCurve: THREE.CatmullRomCurve3;
  private readonly tempPos = new THREE.Vector3();
  private readonly tempTarget = new THREE.Vector3();

  constructor(aspect = 16 / 9) {
    this.camera = new THREE.PerspectiveCamera(45, aspect, 0.1, 150);

    // Provisional baseline control points spanning Scenes 01 -> 07.
    // Scene-specific calibration and segment arc-length weights will be refined in Phases 2-3.
    this.positionCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 1.2, 18.0),   // 01 Threshold start
      new THREE.Vector3(0, 1.5, 10.5),   // 01 Threshold exit
      new THREE.Vector3(0, 6.8, 6.8),    // 02 Anatomical reveal
      new THREE.Vector3(-1.2, 0.4, 0.9), // 03 Gateway entry
      new THREE.Vector3(-4.2, -1.1, 0.4),// 04 Copper chamber
      new THREE.Vector3(0, 0, -8.2),     // 05 Cyan chamber
      new THREE.Vector3(4.5, 3.4, -16.8),// 06 Gold chamber
      new THREE.Vector3(0, 0, -27.5),    // 07 Connect endpoint
    ]);

    this.targetCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 1.2, 0),
      new THREE.Vector3(0, 0.8, 0),
      new THREE.Vector3(0, 0.2, 0),
      new THREE.Vector3(-2.0, 0, 0),
      new THREE.Vector3(-5.5, -1.2, -1.2),
      new THREE.Vector3(0, 0, -12.5),
      new THREE.Vector3(0, 1.5, -18.5),
      new THREE.Vector3(0, 0.5, -10.0),
    ]);

    this.update(0);
  }

  public resize(width: number, height: number): void {
    if (height <= 0) return;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
  }

  public update(globalT: number): void {
    const t = Math.min(Math.max(globalT, 0), 1);
    this.positionCurve.getPoint(t, this.tempPos);
    this.targetCurve.getPoint(t, this.tempTarget);

    this.camera.position.copy(this.tempPos);
    this.camera.lookAt(this.tempTarget);
  }
}
