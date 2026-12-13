import * as THREE from "three";

/**
 * Deterministic, single-spline camera rig across P in [0.00, 1.00]:
 * - 0.00 - 0.21: Corridor approach to doorway
 * - 0.21 - 0.31: Complete stationary stop at doorway (z = 1.4)
 * - 0.31 - 0.92: Continuous forward & downward descent into cosmic brain world
 * - 0.92 - 1.00: Complete stationary stop at final front-facing brain view
 */
export class CameraRig {
  public readonly camera: THREE.PerspectiveCamera;

  private readonly posCurve: THREE.CatmullRomCurve3;
  private readonly targetCurve: THREE.CatmullRomCurve3;

  private readonly tempPos = new THREE.Vector3();
  private readonly tempTarget = new THREE.Vector3();
  private readonly settledBrainPos = new THREE.Vector3(0, 1.15, -10.4);
  private readonly settledBrainTarget = new THREE.Vector3(0, 0.72, -17.5);
  private readonly tempVecA = new THREE.Vector3();
  private readonly tempVecB = new THREE.Vector3();
  private readonly tempVecC = new THREE.Vector3();
  private baseFov = 46;

  constructor(aspect = 16 / 9) {
    this.camera = new THREE.PerspectiveCamera(this.baseFov, aspect, 0.1, 160);

    // Uniformly spaced control points along Z so CatmullRom velocity is natural and continuous
    this.posCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 1.42, 17.5),   // Corridor start
      new THREE.Vector3(0, 1.44, 10.0),   // Mid corridor
      new THREE.Vector3(0, 1.46, 1.4),    // Doorway stop vantage (z = -4.0 doorway ahead)
      new THREE.Vector3(0, 1.45, -4.6),   // Crossing doorway
      new THREE.Vector3(0, 1.32, -8.2),   // Descending into cosmic chamber
      new THREE.Vector3(0, 1.15, -10.4),  // Settled direct front view at brain height
    ]);

    this.targetCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 1.42, -17.5),
      new THREE.Vector3(0, 1.44, -17.5),
      new THREE.Vector3(0, 1.45, -17.5),
      new THREE.Vector3(0, 1.34, -17.5),
      new THREE.Vector3(0, 0.98, -17.5),
      new THREE.Vector3(0, 0.72, -17.5),
    ]);

    this.resize(aspect * 1000, 1000);
    this.update(0);
  }

  public resize(width: number, height: number): void {
    if (height <= 0) return;
    const aspect = width / height;
    this.camera.aspect = aspect;

    // Gentle FOV widening on portrait screens so brain and side pillars remain framed
    this.camera.fov =
      aspect < 1 ? Math.min(62, this.baseFov + (1 - aspect) * 22) : this.baseFov;
    this.camera.updateProjectionMatrix();
  }

  private mapProgressToSpline(p: number): number {
    // Stage A: Corridor approach (0.00 -> 0.21) eases smoothly to doorway stop (t = 0.38)
    if (p <= 0.21) {
      const u = p / 0.21;
      const eased = u * 0.5 + (u * u * (3 - 2 * u)) * 0.5;
      return eased * 0.38;
    }
    // Stage B: Complete, stable stop at doorway (0.21 -> 0.31)
    if (p <= 0.31) {
      return 0.38;
    }
    // Stage C/D: Continuous forward & downward descent into final brain view (0.31 -> 0.92)
    if (p <= 0.92) {
      const u = (p - 0.31) / (0.92 - 0.31);
      const eased = u * u * (3 - 2 * u);
      return 0.38 + (1.0 - 0.38) * eased;
    }
    // Stage E: Stationary final front-facing composition (0.92 -> 1.00)
    return 1.0;
  }

  public update(globalP: number): void {
    const p = Math.min(Math.max(globalP, 0), 1);
    const shapedP = this.mapProgressToSpline(p);

    this.posCurve.getPoint(shapedP, this.tempPos);
    this.targetCurve.getPoint(shapedP, this.tempTarget);

    this.camera.up.set(0, 1, 0);
    this.camera.position.copy(this.tempPos);
    this.camera.lookAt(this.tempTarget);
  }

  /**
   * Milestone 3B: Continuous pathway-following camera entry along the selected
   * CatmullRomCurve3 (progress in [0, 1]) with stable world up-vector (0, 1, 0).
   * - 0.00 - 0.30: Smoothly align from settled brain view into pathway entrance
   * - 0.30 - 0.85: Travel inside the actual 3D neural stream curve
   * - 0.85 - 1.00: Settle at the destination gateway arrival position
   */
  public updatePathwayEntry(
    curve: THREE.CatmullRomCurve3,
    progress: number
  ): void {
    const p = Math.min(Math.max(progress, 0), 1);

    const entrancePos = curve.getPointAt(0.05, this.tempVecA);
    const entranceLook = curve.getPointAt(0.32, this.tempVecB);
    const endTan = curve.getTangentAt(1.0, this.tempVecC).normalize();
    endTan.y = Math.max(-0.06, endTan.y);
    endTan.normalize();
    const endPos = curve.getPointAt(1.0);
    const gatewayTarget = endPos.clone().addScaledVector(endTan, 1.45);
    const arrivalPos = endPos.clone().addScaledVector(endTan, 0.35);

    if (p <= 0.30) {
      const u = p / 0.30;
      const eased = u * u * (3 - 2 * u);
      this.tempPos.lerpVectors(this.settledBrainPos, entrancePos, eased);
      this.tempTarget.lerpVectors(this.settledBrainTarget, entranceLook, eased);
    } else if (p <= 0.85) {
      const u = (p - 0.30) / 0.55;
      const eased = u * 0.65 + (u * u * (3 - 2 * u)) * 0.35;
      const curveU = 0.05 + eased * 0.95;

      curve.getPointAt(curveU, this.tempPos);

      const lookAheadU = Math.min(1.0, curveU + 0.18);
      curve.getPointAt(lookAheadU, this.tempTarget);

      if (curveU > 0.80) {
        const blend = THREE.MathUtils.smoothstep(curveU, 0.80, 1.0);
        this.tempTarget.lerp(gatewayTarget, blend);
      }
    } else {
      const u = (p - 0.85) / 0.15;
      const eased = u * u * (3 - 2 * u);
      this.tempPos.lerpVectors(endPos, arrivalPos, eased);
      this.tempTarget.copy(gatewayTarget);
    }

    this.camera.up.set(0, 1, 0);
    this.camera.position.copy(this.tempPos);
    this.camera.lookAt(this.tempTarget);
  }

  /**
   * Milestone 4A: Subtle, controlled camera focus from Raw Foundation arrival pose
   * toward an individual installation (focusProgress in [0, 1]).
   */
  public updateInstallationFocus(
    curve: THREE.CatmullRomCurve3,
    focusPos: THREE.Vector3,
    focusTarget: THREE.Vector3,
    focusProgress: number
  ): void {
    this.updatePathwayEntry(curve, 1.0);
    const p = Math.min(Math.max(focusProgress, 0), 1);
    if (p <= 0.001) return;

    const eased = p * p * (3 - 2 * p);
    this.tempVecA.copy(this.camera.position);
    this.tempVecB.copy(this.tempTarget);

    this.tempPos.lerpVectors(this.tempVecA, focusPos, eased);
    this.tempTarget.lerpVectors(this.tempVecB, focusTarget, eased);

    this.camera.up.set(0, 1, 0);
    this.camera.position.copy(this.tempPos);
    this.camera.lookAt(this.tempTarget);
  }
}
