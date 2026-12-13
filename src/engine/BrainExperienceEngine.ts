import * as THREE from "three";
import { AssetLoader } from "./AssetLoader";
import { CameraRig } from "./CameraRig";
import { TimelineController } from "./TimelineController";
import { AnatomicalBrain } from "./scenes/AnatomicalBrain";
import { ConnectEndpoint } from "./scenes/ConnectEndpoint";
import {
  CopperChamber,
  type InstallationScreenAnchor,
} from "./scenes/CopperChamber";
import {
  CyanChamber,
  type StructuredTargetAnchor,
} from "./scenes/CyanChamber";
import type {
  RawFoundationInstallationId,
  StructuredThinkingTargetId,
} from "../data/portfolioData";
import {
  ParticleHighways,
  type PathwayId,
  type PathwayScreenEndpoint,
} from "./scenes/ParticleHighways";
import { PortalGateway } from "./scenes/PortalGateway";
import type { SceneModule } from "./scenes/SceneModule";
import { ThresholdCorridor } from "./scenes/ThresholdCorridor";

export type BrainInteractionState =
  | "DORMANT"
  | "HOVERED"
  | "ACTIVATING"
  | "AWAKENED"
  | "PATHWAYS_VISIBLE";

export type PathwayNavigationState = "IDLE" | "ENTERING" | "ARRIVED" | "RETURNING";

export interface EngineCallbacks {
  onContextLost?: () => void;
  onBrainStateChange?: (state: BrainInteractionState) => void;
  onPathwayEndpoints?: (endpoints: PathwayScreenEndpoint[]) => void;
  onPathwayHoverChange?: (id: PathwayId | null) => void;
  onPathwaySelectChange?: (id: PathwayId | null) => void;
  onPathwayNavigationChange?: (state: PathwayNavigationState) => void;
  onInstallationAnchors?: (anchors: InstallationScreenAnchor[]) => void;
  onInstallationHoverChange?: (id: RawFoundationInstallationId | null) => void;
  onInstallationSelectChange?: (id: RawFoundationInstallationId | null) => void;
  onStructuredAnchors?: (anchors: StructuredTargetAnchor[]) => void;
  onStructuredHoverChange?: (id: StructuredThinkingTargetId | null) => void;
  onStructuredSelectChange?: (id: StructuredThinkingTargetId | null) => void;
}

/**
 * Owns the single Three.js WebGLRenderer, scene graph, camera rig,
 * asset loader, and animation loop for the INSIDE THE MIND experience.
 */
export class BrainExperienceEngine {
  private readonly canvas: HTMLCanvasElement;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly cameraRig: CameraRig;
  private readonly timeline: TimelineController;
  private readonly assetLoader: AssetLoader;
  private readonly portalGateway: PortalGateway;
  private readonly anatomicalBrain: AnatomicalBrain;
  private readonly particleHighways: ParticleHighways;
  private readonly copperChamber: CopperChamber;
  private readonly cyanChamber: CyanChamber;
  private readonly hemiLight: THREE.HemisphereLight;
  private readonly keyLight: THREE.DirectionalLight;
  private readonly modules: SceneModule[];
  private readonly resizeObserver: ResizeObserver;
  private readonly callbacks: EngineCallbacks;

  private rafId: number | null = null;
  private lastTimestamp = 0;
  private elapsedSeconds = 0;
  private isDisposed = false;
  private isRenderPaused = false;

  // Smooth mouse-parallax state (background & particles only, zero React re-renders)
  private targetParallaxX = 0;
  private targetParallaxY = 0;
  private smoothParallaxX = 0;
  private smoothParallaxY = 0;

  // Brain raycasting & interaction state
  private readonly raycaster = new THREE.Raycaster();
  private readonly pointerNdc = new THREE.Vector2();
  private brainInteractionState: BrainInteractionState = "DORMANT";
  private pathwayNavState: PathwayNavigationState = "IDLE";
  private hoveredPathwayId: PathwayId | null = null;
  private selectedPathwayId: PathwayId | null = null;
  private pointerDownPos: { x: number; y: number } | null = null;
  private isAwakeningSequenceActive = false;
  private isClosingSequenceActive = false;
  private awakeningElapsed = 0;
  private entryElapsed = 0;
  private entryProgress = 0;
  private activeEntryCurve: THREE.CatmullRomCurve3 | null = null;
  private currentPulse = 0;
  private currentNeuralLevel = 0;
  private currentPathwayReveal = 0;
  private hoveredInstallationId: RawFoundationInstallationId | null = null;
  private selectedInstallationId: RawFoundationInstallationId | null = null;
  private hoveredStructuredId: StructuredThinkingTargetId | null = null;
  private selectedStructuredId: StructuredThinkingTargetId | null = null;
  private installationFocusPose: {
    position: THREE.Vector3;
    target: THREE.Vector3;
  } | null = null;
  private installationFocusProgress = 0;
  private installationFocusDirection: 0 | 1 | -1 = 0;

  private readonly colorCorridor = new THREE.Color(0xfafafa);
  private readonly colorChamber = new THREE.Color(0x040714);
  private readonly tempBgColor = new THREE.Color();

  constructor(
    canvas: HTMLCanvasElement,
    timeline: TimelineController,
    callbacks: EngineCallbacks = {}
  ) {
    this.canvas = canvas;
    this.timeline = timeline;
    this.callbacks = callbacks;

    // Provisional WebGLRenderer setup (no post-processing or expensive shadows in Phase 1B)
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: "high-performance",
      alpha: true,
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.0;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xfafafa);
    this.scene.fog = new THREE.Fog(0xfafafa, 26, 78);

    const width = this.canvas.clientWidth || window.innerWidth;
    const height = this.canvas.clientHeight || window.innerHeight;
    this.cameraRig = new CameraRig(width / Math.max(height, 1));
    this.renderer.setSize(width, height, false);

    this.assetLoader = new AssetLoader();

    // Bright architectural studio lighting (adapts smoothly as camera crosses the doorway)
    this.hemiLight = new THREE.HemisphereLight(0xffffff, 0xe8e6e1, 1.15);
    this.keyLight = new THREE.DirectionalLight(0xffffff, 0.85);
    this.keyLight.position.set(3.5, 9, 10);
    this.scene.add(this.hemiLight, this.keyLight);

    window.addEventListener("pointermove", this.handlePointerMove, { passive: true });
    window.addEventListener("pointerdown", this.handlePointerDown, { passive: true });
    window.addEventListener("click", this.handleClick);
    document.documentElement.addEventListener("mouseleave", this.handlePointerLeave);
    window.addEventListener("blur", this.handlePointerLeave);

    // Initialize continuous scene modules
    this.portalGateway = new PortalGateway();
    this.anatomicalBrain = new AnatomicalBrain(this.assetLoader);
    this.particleHighways = new ParticleHighways();
    this.copperChamber = new CopperChamber();
    this.cyanChamber = new CyanChamber();
    const reduced = this.timeline.getSnapshot().isReducedMotion;
    this.portalGateway.setReducedMotion(reduced);
    this.anatomicalBrain.setReducedMotion(reduced);
    this.particleHighways.setReducedMotion(reduced);
    this.copperChamber.setReducedMotion(reduced);
    this.cyanChamber.setReducedMotion(reduced);

    this.modules = [
      new ThresholdCorridor(),
      this.portalGateway,
      this.anatomicalBrain,
      this.copperChamber,
      this.cyanChamber,
      new ConnectEndpoint(),
      this.particleHighways,
    ];
    for (const mod of this.modules) {
      mod.init(this.scene);
    }

    this.canvas.addEventListener("webglcontextlost", this.handleContextLost, false);

    this.resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width: w, height: h } = entry.contentRect;
        this.resize(w, h);
      }
    });
    this.resizeObserver.observe(this.canvas);
  }

  public start(): void {
    if (this.isDisposed || this.rafId !== null) return;
    this.lastTimestamp = performance.now();
    this.rafId = requestAnimationFrame(this.tick);
  }

  public resize(width: number, height: number): void {
    if (this.isDisposed || width <= 0 || height <= 0) return;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
    this.renderer.setSize(width, height, false);
    this.cameraRig.resize(width, height);
    if (this.brainInteractionState === "PATHWAYS_VISIBLE") {
      this.emitProjectedEndpoints();
    }
    if (
      this.pathwayNavState === "ARRIVED" &&
      this.selectedPathwayId === "raw-foundation"
    ) {
      this.emitProjectedInstallations();
    } else if (
      this.pathwayNavState === "ARRIVED" &&
      this.selectedPathwayId === "structured-thinking"
    ) {
      this.emitProjectedStructuredTargets();
    }
  }

  public dispose(): void {
    if (this.isDisposed) return;
    this.isDisposed = true;

    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }

    this.resizeObserver.disconnect();
    window.removeEventListener("pointermove", this.handlePointerMove);
    window.removeEventListener("pointerdown", this.handlePointerDown);
    window.removeEventListener("click", this.handleClick);
    document.documentElement.removeEventListener("mouseleave", this.handlePointerLeave);
    window.removeEventListener("blur", this.handlePointerLeave);
    this.canvas.removeEventListener("webglcontextlost", this.handleContextLost, false);
    this.timeline.setPathwayEntryLock(false);
    document.body.style.cursor = "";

    for (const mod of this.modules) {
      mod.dispose();
    }
    this.assetLoader.dispose();
    this.scene.clear();
    this.renderer.dispose();
  }

  public activateBrain(): boolean {
    if (
      this.isDisposed ||
      !this.isBrainInteractive() ||
      this.isClosingSequenceActive ||
      this.isPostActivationState()
    ) {
      return false;
    }
    this.anatomicalBrain.setHovered(false);
    document.body.style.cursor = "";

    if (this.timeline.getSnapshot().isReducedMotion) {
      this.currentPulse = 0;
      this.currentNeuralLevel = 1.0;
      this.currentPathwayReveal = 1.0;
      this.anatomicalBrain.setAwakening(0, 1.0);
      this.particleHighways.setPathwayReveal(1.0);
      this.setBrainInteractionState("PATHWAYS_VISIBLE");
      this.emitProjectedEndpoints();
      return true;
    }

    this.isAwakeningSequenceActive = true;
    this.isClosingSequenceActive = false;
    this.awakeningElapsed = 0;
    this.setBrainInteractionState("ACTIVATING");
    return true;
  }

  public hoverPathway(id: PathwayId | null): void {
    if (
      this.isDisposed ||
      !this.isBrainInteractive() ||
      this.isClosingSequenceActive ||
      this.brainInteractionState !== "PATHWAYS_VISIBLE" ||
      this.pathwayNavState !== "IDLE"
    ) {
      return;
    }
    if (this.hoveredPathwayId === id) return;
    this.hoveredPathwayId = id;
    this.particleHighways.setInteractiveState(
      this.hoveredPathwayId,
      this.selectedPathwayId
    );
    this.callbacks.onPathwayHoverChange?.(id);
  }

  public selectPathway(id: PathwayId | null): boolean {
    if (
      this.isDisposed ||
      !this.isBrainInteractive() ||
      this.isClosingSequenceActive ||
      this.brainInteractionState !== "PATHWAYS_VISIBLE" ||
      this.pathwayNavState !== "IDLE"
    ) {
      return false;
    }
    if (this.selectedPathwayId === id) return true;
    this.selectedPathwayId = id;
    this.particleHighways.setInteractiveState(
      this.hoveredPathwayId,
      this.selectedPathwayId
    );
    this.callbacks.onPathwaySelectChange?.(id);
    return true;
  }

  public enterSelectedPathway(id?: PathwayId): boolean {
    const targetId = id ?? this.selectedPathwayId;
    if (
      this.isDisposed ||
      !this.isBrainInteractive() ||
      this.isClosingSequenceActive ||
      this.brainInteractionState !== "PATHWAYS_VISIBLE" ||
      this.pathwayNavState !== "IDLE" ||
      !targetId
    ) {
      return false;
    }

    const curve = this.particleHighways.getCurve(targetId);
    if (!curve) return false;

    if (this.selectedPathwayId !== targetId) {
      this.selectedPathwayId = targetId;
      this.callbacks.onPathwaySelectChange?.(targetId);
    }
    if (this.hoveredPathwayId !== null) {
      this.hoveredPathwayId = null;
      this.callbacks.onPathwayHoverChange?.(null);
    }

    document.body.style.cursor = "";
    this.particleHighways.setInteractiveState(null, targetId);
    this.timeline.setPathwayEntryLock(true);
    this.activeEntryCurve = curve;

    if (this.timeline.getSnapshot().isReducedMotion) {
      this.entryProgress = 1.0;
      this.particleHighways.setEntryProgress(targetId, 1.0);
      this.copperChamber.setChamberReveal(targetId === "raw-foundation" ? 1.0 : 0);
      this.cyanChamber.setChamberReveal(targetId === "structured-thinking" ? 1.0 : 0);
      this.cameraRig.updatePathwayEntry(curve, 1.0);
      this.setPathwayNavigationState("ARRIVED");
      if (targetId === "raw-foundation") {
        this.emitProjectedInstallations();
      } else if (targetId === "structured-thinking") {
        this.emitProjectedStructuredTargets();
      } else if (targetId === "intelligence-output") {
        this.isRenderPaused = true;
      }
      return true;
    }

    this.isRenderPaused = false;
    this.entryElapsed = 0;
    this.entryProgress = 0;
    this.particleHighways.setEntryProgress(targetId, 0);
    this.copperChamber.setChamberReveal(0);
    this.cyanChamber.setChamberReveal(0);
    this.setPathwayNavigationState("ENTERING");
    return true;
  }

  public returnToBrain(): boolean {
    if (
      this.isDisposed ||
      this.pathwayNavState !== "ARRIVED" ||
      !this.activeEntryCurve
    ) {
      return false;
    }

    document.body.style.cursor = "";
    this.clearInstallationInteraction();
    this.isRenderPaused = false;

    if (this.timeline.getSnapshot().isReducedMotion) {
      this.finishReturnToBrain();
      if (this.rafId === null) {
        this.lastTimestamp = performance.now();
        this.rafId = requestAnimationFrame(this.tick);
      }
      return true;
    }

    this.entryElapsed = 3.0;
    this.entryProgress = 1.0;
    this.setPathwayNavigationState("RETURNING");
    if (this.rafId === null) {
      this.lastTimestamp = performance.now();
      this.rafId = requestAnimationFrame(this.tick);
    }
    return true;
  }

  public hoverInstallation(id: RawFoundationInstallationId | null): void {
    if (
      this.isDisposed ||
      this.pathwayNavState !== "ARRIVED" ||
      this.selectedPathwayId !== "raw-foundation" ||
      this.selectedInstallationId !== null ||
      this.installationFocusDirection !== 0
    ) {
      return;
    }
    if (this.hoveredInstallationId === id) return;
    this.hoveredInstallationId = id;
    this.copperChamber.setInteractiveState(
      this.hoveredInstallationId,
      this.selectedInstallationId
    );
    this.callbacks.onInstallationHoverChange?.(id);
  }

  public selectInstallation(id: RawFoundationInstallationId): boolean {
    if (
      this.isDisposed ||
      this.pathwayNavState !== "ARRIVED" ||
      this.selectedPathwayId !== "raw-foundation" ||
      this.installationFocusDirection !== 0 ||
      this.selectedInstallationId === id
    ) {
      return false;
    }

    const pose = this.copperChamber.getInstallationFocusPose(id);
    if (!pose) return false;

    document.body.style.cursor = "";
    this.hoveredInstallationId = null;
    this.callbacks.onInstallationHoverChange?.(null);

    this.selectedInstallationId = id;
    this.installationFocusPose = pose;
    this.copperChamber.setInteractiveState(null, id);
    this.callbacks.onInstallationSelectChange?.(id);

    if (this.timeline.getSnapshot().isReducedMotion) {
      this.installationFocusProgress = 1.0;
      this.installationFocusDirection = 0;
      if (this.activeEntryCurve) {
        this.cameraRig.updateInstallationFocus(
          this.activeEntryCurve,
          pose.position,
          pose.target,
          1.0
        );
      }
      return true;
    }

    this.installationFocusDirection = 1;
    return true;
  }

  public closeInstallation(): boolean {
    if (
      this.isDisposed ||
      this.pathwayNavState !== "ARRIVED" ||
      this.selectedInstallationId === null ||
      this.installationFocusDirection === -1
    ) {
      return false;
    }

    this.selectedInstallationId = null;
    this.copperChamber.setInteractiveState(null, null);
    this.callbacks.onInstallationSelectChange?.(null);

    if (this.timeline.getSnapshot().isReducedMotion) {
      this.installationFocusProgress = 0;
      this.installationFocusDirection = 0;
      this.installationFocusPose = null;
      if (this.activeEntryCurve) {
        this.cameraRig.updatePathwayEntry(this.activeEntryCurve, 1.0);
      }
      this.emitProjectedInstallations();
      return true;
    }

    this.installationFocusDirection = -1;
    return true;
  }

  public hoverStructuredTarget(id: StructuredThinkingTargetId | null): void {
    if (
      this.isDisposed ||
      this.pathwayNavState !== "ARRIVED" ||
      this.selectedPathwayId !== "structured-thinking" ||
      this.selectedStructuredId !== null ||
      this.installationFocusDirection !== 0
    ) {
      return;
    }
    if (this.hoveredStructuredId === id) return;
    this.hoveredStructuredId = id;
    this.cyanChamber.setInteractiveState(
      this.hoveredStructuredId,
      this.selectedStructuredId
    );
    this.callbacks.onStructuredHoverChange?.(id);
  }

  public selectStructuredTarget(id: StructuredThinkingTargetId): boolean {
    if (
      this.isDisposed ||
      this.pathwayNavState !== "ARRIVED" ||
      this.selectedPathwayId !== "structured-thinking" ||
      this.installationFocusDirection !== 0 ||
      this.selectedStructuredId === id
    ) {
      return false;
    }

    const pose = this.cyanChamber.getTargetFocusPose(id);
    if (!pose) return false;

    document.body.style.cursor = "";
    this.hoveredStructuredId = null;
    this.callbacks.onStructuredHoverChange?.(null);

    this.selectedStructuredId = id;
    this.installationFocusPose = pose;
    this.cyanChamber.setInteractiveState(null, id);
    this.cyanChamber.setActivePipelineStage(null);
    this.callbacks.onStructuredSelectChange?.(id);

    if (this.timeline.getSnapshot().isReducedMotion) {
      this.installationFocusProgress = 1.0;
      this.installationFocusDirection = 0;
      if (this.activeEntryCurve) {
        this.cameraRig.updateInstallationFocus(
          this.activeEntryCurve,
          pose.position,
          pose.target,
          1.0
        );
      }
      return true;
    }

    this.installationFocusDirection = 1;
    return true;
  }

  public closeStructuredTarget(): boolean {
    if (
      this.isDisposed ||
      this.pathwayNavState !== "ARRIVED" ||
      this.selectedStructuredId === null ||
      this.installationFocusDirection === -1
    ) {
      return false;
    }

    this.selectedStructuredId = null;
    this.cyanChamber.setInteractiveState(null, null);
    this.cyanChamber.setActivePipelineStage(null);
    this.callbacks.onStructuredSelectChange?.(null);

    if (this.timeline.getSnapshot().isReducedMotion) {
      this.installationFocusProgress = 0;
      this.installationFocusDirection = 0;
      this.installationFocusPose = null;
      if (this.activeEntryCurve) {
        this.cameraRig.updatePathwayEntry(this.activeEntryCurve, 1.0);
      }
      this.emitProjectedStructuredTargets();
      return true;
    }

    this.installationFocusDirection = -1;
    return true;
  }

  public setActivePipelineStage(stageIndex: number | null): void {
    this.cyanChamber.setActivePipelineStage(stageIndex);
  }

  private clearInstallationInteraction(): void {
    const hoverChanged = this.hoveredInstallationId !== null;
    const selectChanged = this.selectedInstallationId !== null;
    const sHoverChanged = this.hoveredStructuredId !== null;
    const sSelectChanged = this.selectedStructuredId !== null;
    this.hoveredInstallationId = null;
    this.selectedInstallationId = null;
    this.hoveredStructuredId = null;
    this.selectedStructuredId = null;
    this.installationFocusPose = null;
    this.installationFocusProgress = 0;
    this.installationFocusDirection = 0;
    this.copperChamber.setInteractiveState(null, null);
    this.cyanChamber.setInteractiveState(null, null);
    this.cyanChamber.setActivePipelineStage(null);
    if (hoverChanged) this.callbacks.onInstallationHoverChange?.(null);
    if (selectChanged) this.callbacks.onInstallationSelectChange?.(null);
    if (sHoverChanged) this.callbacks.onStructuredHoverChange?.(null);
    if (sSelectChanged) this.callbacks.onStructuredSelectChange?.(null);
  }

  private emitProjectedInstallations(): void {
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    const anchors = this.copperChamber.getProjectedInstallations(
      this.cameraRig.camera,
      w,
      h
    );
    this.callbacks.onInstallationAnchors?.(anchors);
  }

  private emitProjectedStructuredTargets(): void {
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    const anchors = this.cyanChamber.getProjectedTargets(
      this.cameraRig.camera,
      w,
      h
    );
    this.callbacks.onStructuredAnchors?.(anchors);
  }

  private finishReturnToBrain(): void {
    this.entryProgress = 0;
    this.entryElapsed = 0;
    this.activeEntryCurve = null;
    this.particleHighways.setEntryProgress(null, 0);
    this.copperChamber.setChamberReveal(0);
    this.cyanChamber.setChamberReveal(0);
    this.clearInstallationInteraction();
    this.clearPathwayInteraction();
    this.cameraRig.update(this.timeline.playhead);
    this.timeline.setPathwayEntryLock(false);
    this.setPathwayNavigationState("IDLE");
    this.emitProjectedEndpoints();
  }

  private setPathwayNavigationState(next: PathwayNavigationState): void {
    if (this.pathwayNavState === next) return;
    this.pathwayNavState = next;
    this.callbacks.onPathwayNavigationChange?.(next);
  }

  private clearPathwayInteraction(): void {
    const hoverChanged = this.hoveredPathwayId !== null;
    const selectChanged = this.selectedPathwayId !== null;
    this.hoveredPathwayId = null;
    this.selectedPathwayId = null;
    this.particleHighways.setInteractiveState(null, null);
    if (hoverChanged) this.callbacks.onPathwayHoverChange?.(null);
    if (selectChanged) this.callbacks.onPathwaySelectChange?.(null);
  }

  private emitProjectedEndpoints(): void {
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    const endpoints = this.particleHighways.getProjectedEndpoints(
      this.cameraRig.camera,
      w,
      h
    );
    this.callbacks.onPathwayEndpoints?.(endpoints);
  }

  private isBrainInteractive(): boolean {
    return this.timeline.playhead >= 0.92 && this.timeline.owner !== "MODAL_LOCKED";
  }

  private isPostActivationState(): boolean {
    return (
      this.brainInteractionState === "ACTIVATING" ||
      this.brainInteractionState === "AWAKENED" ||
      this.brainInteractionState === "PATHWAYS_VISIBLE"
    );
  }

  private setBrainInteractionState(next: BrainInteractionState): void {
    if (this.brainInteractionState === next) return;
    this.brainInteractionState = next;
    this.callbacks.onBrainStateChange?.(next);
  }

  private hitTestBrain(clientX: number, clientY: number): boolean {
    const meshes = this.anatomicalBrain.getInteractiveMeshes();
    if (meshes.length === 0) return false;

    const rect = this.canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return false;

    this.pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(this.pointerNdc, this.cameraRig.camera);
    return this.raycaster.intersectObjects(meshes, false).length > 0;
  }

  private hitTestPathway(clientX: number, clientY: number): PathwayId | null {
    const meshes = this.particleHighways.getInteractiveMeshes();
    if (meshes.length === 0) return null;

    const rect = this.canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;

    this.pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(this.pointerNdc, this.cameraRig.camera);
    const hits = this.raycaster.intersectObjects(meshes, false);
    if (hits.length === 0) return null;
    return this.particleHighways.resolvePathwayId(hits[0].object);
  }

  private hitTestInstallation(
    clientX: number,
    clientY: number
  ): RawFoundationInstallationId | null {
    const meshes = this.copperChamber.getInteractiveMeshes();
    if (meshes.length === 0) return null;

    const rect = this.canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;

    this.pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(this.pointerNdc, this.cameraRig.camera);
    const hits = this.raycaster.intersectObjects(meshes, false);
    if (hits.length === 0) return null;
    return this.copperChamber.resolveInstallationId(hits[0].object);
  }

  private hitTestStructuredTarget(
    clientX: number,
    clientY: number
  ): StructuredThinkingTargetId | null {
    const meshes = this.cyanChamber.getInteractiveMeshes();
    if (meshes.length === 0) return null;

    const rect = this.canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;

    this.pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(this.pointerNdc, this.cameraRig.camera);
    const hits = this.raycaster.intersectObjects(meshes, false);
    if (hits.length === 0) return null;
    return this.cyanChamber.resolveTargetId(hits[0].object);
  }

  private handlePointerMove = (e: PointerEvent): void => {
    if (e.pointerType === "touch") return;
    const w = Math.max(window.innerWidth, 1);
    const h = Math.max(window.innerHeight, 1);
    this.targetParallaxX = (e.clientX / w) * 2 - 1;
    this.targetParallaxY = -((e.clientY / h) * 2 - 1);

    if (!this.isBrainInteractive() || this.isClosingSequenceActive) {
      if (this.brainInteractionState === "HOVERED") {
        this.anatomicalBrain.setHovered(false);
        document.body.style.cursor = "";
        this.setBrainInteractionState("DORMANT");
      }
      if (this.hoveredPathwayId !== null) {
        this.hoveredPathwayId = null;
        this.particleHighways.setInteractiveState(null, this.selectedPathwayId);
        this.callbacks.onPathwayHoverChange?.(null);
      }
      return;
    }

    if (this.brainInteractionState === "PATHWAYS_VISIBLE") {
      if (
        this.pathwayNavState === "ARRIVED" &&
        this.selectedPathwayId === "raw-foundation"
      ) {
        if (
          this.selectedInstallationId !== null ||
          this.installationFocusDirection !== 0
        ) {
          document.body.style.cursor = "";
          return;
        }
        if (
          e.target instanceof HTMLElement &&
          e.target.closest("button[data-installation-id]")
        ) {
          document.body.style.cursor = "pointer";
          return;
        }
        const hitInst = this.hitTestInstallation(e.clientX, e.clientY);
        document.body.style.cursor = hitInst ? "pointer" : "";
        this.hoverInstallation(hitInst);
        return;
      }
      if (
        this.pathwayNavState === "ARRIVED" &&
        this.selectedPathwayId === "structured-thinking"
      ) {
        if (
          this.selectedStructuredId !== null ||
          this.installationFocusDirection !== 0
        ) {
          document.body.style.cursor = "";
          return;
        }
        if (
          e.target instanceof HTMLElement &&
          e.target.closest("button[data-structured-id]")
        ) {
          document.body.style.cursor = "pointer";
          return;
        }
        const hitTarget = this.hitTestStructuredTarget(e.clientX, e.clientY);
        document.body.style.cursor = hitTarget ? "pointer" : "";
        this.hoverStructuredTarget(hitTarget);
        return;
      }
      if (this.pathwayNavState !== "IDLE") {
        document.body.style.cursor = "";
        return;
      }
      // Ignore canvas raycast if pointer is over a pathway label button (its own mouseenter handles it)
      if (e.target instanceof HTMLElement && e.target.closest("button[data-pathway-id]")) {
        document.body.style.cursor = "pointer";
        return;
      }
      const hitId = this.hitTestPathway(e.clientX, e.clientY);
      document.body.style.cursor = hitId ? "pointer" : "";
      this.hoverPathway(hitId);
      return;
    }

    if (this.isPostActivationState()) {
      return;
    }

    const hit = this.hitTestBrain(e.clientX, e.clientY);
    this.anatomicalBrain.setHovered(hit);
    document.body.style.cursor = hit ? "pointer" : "";
    this.setBrainInteractionState(hit ? "HOVERED" : "DORMANT");
  };

  private handlePointerDown = (e: PointerEvent): void => {
    this.pointerDownPos = { x: e.clientX, y: e.clientY };
  };

  private handleClick = (e: MouseEvent): void => {
    if (!this.isBrainInteractive() || this.isClosingSequenceActive) {
      return;
    }

    // Ignore click if pointer dragged significantly (e.g. accidental drag)
    if (this.pointerDownPos) {
      const dist = Math.hypot(
        e.clientX - this.pointerDownPos.x,
        e.clientY - this.pointerDownPos.y
      );
      this.pointerDownPos = null;
      if (dist > 8) return;
    }

    // Ignore clicks on unrelated interactive DOM elements (buttons handle their own click)
    if (e.target instanceof HTMLElement && e.target.closest("button, a")) {
      return;
    }

    if (this.brainInteractionState === "PATHWAYS_VISIBLE") {
      if (
        this.pathwayNavState === "ARRIVED" &&
        this.selectedPathwayId === "raw-foundation"
      ) {
        if (
          this.selectedInstallationId === null &&
          this.installationFocusDirection === 0
        ) {
          const hitInst = this.hitTestInstallation(e.clientX, e.clientY);
          if (hitInst) {
            this.selectInstallation(hitInst);
          }
        }
        return;
      }
      if (
        this.pathwayNavState === "ARRIVED" &&
        this.selectedPathwayId === "structured-thinking"
      ) {
        if (
          this.selectedStructuredId === null &&
          this.installationFocusDirection === 0
        ) {
          const hitTarget = this.hitTestStructuredTarget(e.clientX, e.clientY);
          if (hitTarget) {
            this.selectStructuredTarget(hitTarget);
          }
        }
        return;
      }
      if (this.pathwayNavState !== "IDLE") return;
      const hitId = this.hitTestPathway(e.clientX, e.clientY);
      if (hitId) {
        this.enterSelectedPathway(hitId);
      }
      return;
    }

    if (this.isPostActivationState()) {
      return;
    }

    if (this.hitTestBrain(e.clientX, e.clientY)) {
      this.activateBrain();
    }
  };

  private handlePointerLeave = (): void => {
    if (this.brainInteractionState === "HOVERED") {
      this.anatomicalBrain.setHovered(false);
      document.body.style.cursor = "";
      this.setBrainInteractionState("DORMANT");
    }
    if (this.hoveredPathwayId !== null) {
      document.body.style.cursor = "";
      this.hoverPathway(null);
    }
    if (this.hoveredInstallationId !== null) {
      document.body.style.cursor = "";
      this.hoverInstallation(null);
    }
    if (this.hoveredStructuredId !== null) {
      document.body.style.cursor = "";
      this.hoverStructuredTarget(null);
    }
  };

  private handleContextLost = (event: Event): void => {
    event.preventDefault();
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.callbacks.onContextLost?.();
  };

  private tick = (now: number): void => {
    if (this.isDisposed || this.isRenderPaused) {
      this.rafId = null;
      return;
    }

    const deltaSeconds = (now - this.lastTimestamp) / 1000;
    this.lastTimestamp = now;
    const dt = Math.min(Math.max(deltaSeconds, 0), 0.1);
    this.elapsedSeconds += dt;

    const globalP = this.timeline.step(deltaSeconds);
    const isReducedMotion = this.timeline.getSnapshot().isReducedMotion;

    // Reverse scroll detection: smoothly close pathways & reset brain to DORMANT
    if (globalP < 0.915) {
      if (this.brainInteractionState === "HOVERED") {
        this.anatomicalBrain.setHovered(false);
        document.body.style.cursor = "";
        this.setBrainInteractionState("DORMANT");
      }
      if (this.isAwakeningSequenceActive || this.isPostActivationState()) {
        this.isAwakeningSequenceActive = false;
        this.isClosingSequenceActive = true;
        this.anatomicalBrain.setHovered(false);
        document.body.style.cursor = "";
        this.clearPathwayInteraction();
        this.setBrainInteractionState("DORMANT");
      }
    }

    this.portalGateway.setReducedMotion(isReducedMotion);
    this.anatomicalBrain.setReducedMotion(isReducedMotion);
    this.particleHighways.setReducedMotion(isReducedMotion);
    this.copperChamber.setReducedMotion(isReducedMotion);
    this.cyanChamber.setReducedMotion(isReducedMotion);

    // Milestone 3B + 4A + 4B + 4C: Pathway-following camera entry & destination arrival
    if (this.pathwayNavState === "ENTERING" && this.activeEntryCurve) {
      if (isReducedMotion) {
        this.entryProgress = 1.0;
        this.particleHighways.setEntryProgress(this.selectedPathwayId, 1.0);
        this.copperChamber.setChamberReveal(
          this.selectedPathwayId === "raw-foundation" ? 1.0 : 0
        );
        this.cyanChamber.setChamberReveal(
          this.selectedPathwayId === "structured-thinking" ? 1.0 : 0
        );
        this.cameraRig.updatePathwayEntry(this.activeEntryCurve, 1.0);
        this.setPathwayNavigationState("ARRIVED");
        if (this.selectedPathwayId === "raw-foundation") {
          this.emitProjectedInstallations();
        } else if (this.selectedPathwayId === "structured-thinking") {
          this.emitProjectedStructuredTargets();
        } else if (this.selectedPathwayId === "intelligence-output") {
          this.isRenderPaused = true;
        }
      } else {
        this.entryElapsed += dt;
        this.entryProgress = THREE.MathUtils.clamp(this.entryElapsed / 3.2, 0, 1);
        this.particleHighways.setEntryProgress(
          this.selectedPathwayId,
          this.entryProgress
        );
        if (this.selectedPathwayId === "raw-foundation") {
          this.copperChamber.setChamberReveal(
            THREE.MathUtils.smoothstep(this.entryProgress, 0.45, 1.0)
          );
        } else if (this.selectedPathwayId === "structured-thinking") {
          this.cyanChamber.setChamberReveal(
            THREE.MathUtils.smoothstep(this.entryProgress, 0.45, 1.0)
          );
        }
        this.cameraRig.updatePathwayEntry(
          this.activeEntryCurve,
          this.entryProgress
        );
        if (this.entryProgress >= 1.0) {
          this.setPathwayNavigationState("ARRIVED");
          if (this.selectedPathwayId === "raw-foundation") {
            this.emitProjectedInstallations();
          } else if (this.selectedPathwayId === "structured-thinking") {
            this.emitProjectedStructuredTargets();
          } else if (this.selectedPathwayId === "intelligence-output") {
            this.isRenderPaused = true;
          }
        }
      }
    } else if (this.pathwayNavState === "ARRIVED" && this.activeEntryCurve) {
      if (this.installationFocusDirection !== 0 && this.installationFocusPose) {
        this.installationFocusProgress = THREE.MathUtils.clamp(
          this.installationFocusProgress +
            this.installationFocusDirection * (dt / 0.72),
          0,
          1
        );
        this.cameraRig.updateInstallationFocus(
          this.activeEntryCurve,
          this.installationFocusPose.position,
          this.installationFocusPose.target,
          this.installationFocusProgress
        );
        if (
          this.installationFocusDirection === 1 &&
          this.installationFocusProgress >= 1.0
        ) {
          this.installationFocusDirection = 0;
        } else if (
          this.installationFocusDirection === -1 &&
          this.installationFocusProgress <= 0
        ) {
          this.installationFocusDirection = 0;
          this.installationFocusPose = null;
          if (this.selectedPathwayId === "raw-foundation") {
            this.emitProjectedInstallations();
          } else if (this.selectedPathwayId === "structured-thinking") {
            this.emitProjectedStructuredTargets();
          }
        }
      } else if (this.installationFocusPose && this.installationFocusProgress > 0) {
        this.cameraRig.updateInstallationFocus(
          this.activeEntryCurve,
          this.installationFocusPose.position,
          this.installationFocusPose.target,
          this.installationFocusProgress
        );
      } else {
        this.cameraRig.updatePathwayEntry(this.activeEntryCurve, 1.0);
      }
    } else if (this.pathwayNavState === "RETURNING" && this.activeEntryCurve) {
      if (isReducedMotion) {
        this.finishReturnToBrain();
      } else {
        this.entryElapsed = Math.max(0, this.entryElapsed - dt);
        this.entryProgress = THREE.MathUtils.clamp(this.entryElapsed / 3.0, 0, 1);
        this.particleHighways.setEntryProgress(
          this.selectedPathwayId,
          this.entryProgress
        );
        if (this.selectedPathwayId === "raw-foundation") {
          this.copperChamber.setChamberReveal(
            THREE.MathUtils.smoothstep(this.entryProgress, 0.45, 1.0)
          );
        } else if (this.selectedPathwayId === "structured-thinking") {
          this.cyanChamber.setChamberReveal(
            THREE.MathUtils.smoothstep(this.entryProgress, 0.45, 1.0)
          );
        }
        this.cameraRig.updatePathwayEntry(
          this.activeEntryCurve,
          this.entryProgress
        );
        if (this.entryProgress <= 0) {
          this.finishReturnToBrain();
        }
      }
    } else {
      this.cameraRig.update(globalP);
    }

    // Milestone 2: Deterministic awakening & simultaneous 3-pathway emergence
    if (this.isAwakeningSequenceActive) {
      if (isReducedMotion) {
        this.isAwakeningSequenceActive = false;
        this.currentPulse = 0;
        this.currentNeuralLevel = 1.0;
        this.currentPathwayReveal = 1.0;
        this.anatomicalBrain.setAwakening(0, 1.0);
        this.particleHighways.setPathwayReveal(1.0);
        this.setBrainInteractionState("PATHWAYS_VISIBLE");
        this.emitProjectedEndpoints();
      } else {
        this.awakeningElapsed += dt;
        const t = this.awakeningElapsed;
        this.currentPulse = THREE.MathUtils.clamp(t / 1.1, 0, 1);
        this.currentNeuralLevel = THREE.MathUtils.smoothstep(t, 0.35, 1.55);
        this.currentPathwayReveal = THREE.MathUtils.smoothstep(t, 1.05, 2.8);

        this.anatomicalBrain.setAwakening(this.currentPulse, this.currentNeuralLevel);
        this.particleHighways.setPathwayReveal(this.currentPathwayReveal);

        if (t >= 1.15 && this.brainInteractionState === "ACTIVATING") {
          this.setBrainInteractionState("AWAKENED");
        }
        if (t >= 2.8 && this.brainInteractionState === "AWAKENED") {
          this.isAwakeningSequenceActive = false;
          this.setBrainInteractionState("PATHWAYS_VISIBLE");
          this.emitProjectedEndpoints();
        }
      }
    } else if (this.isClosingSequenceActive) {
      if (isReducedMotion) {
        this.currentPulse = 0;
        this.currentNeuralLevel = 0;
        this.currentPathwayReveal = 0;
      } else {
        this.currentPulse = Math.max(0, this.currentPulse - dt * 3.0);
        this.currentNeuralLevel = Math.max(0, this.currentNeuralLevel - dt * 1.8);
        this.currentPathwayReveal = Math.max(0, this.currentPathwayReveal - dt * 2.4);
      }

      this.anatomicalBrain.setAwakening(this.currentPulse, this.currentNeuralLevel);
      this.particleHighways.setPathwayReveal(this.currentPathwayReveal);

      if (
        this.currentPulse === 0 &&
        this.currentNeuralLevel === 0 &&
        this.currentPathwayReveal === 0
      ) {
        this.isClosingSequenceActive = false;
        this.awakeningElapsed = 0;
      }
    }

    // Smooth mouse parallax damping (disabled for reduced motion)
    if (isReducedMotion) {
      this.smoothParallaxX = 0;
      this.smoothParallaxY = 0;
    } else {
      const pFactor = 1 - Math.exp(-dt / 0.18);
      this.smoothParallaxX += (this.targetParallaxX - this.smoothParallaxX) * pFactor;
      this.smoothParallaxY += (this.targetParallaxY - this.smoothParallaxY) * pFactor;
    }
    this.anatomicalBrain.setParallax(this.smoothParallaxX, this.smoothParallaxY);

    // Smooth atmospheric & lighting adaptation once visitor scrolls past the doorway (P: 0.34 -> 0.60)
    const rawMix = Math.min(1, Math.max(0, (globalP - 0.34) / 0.26));
    const chamberMix = rawMix * rawMix * (3 - 2 * rawMix);

    this.hemiLight.intensity = 1.15 - chamberMix * 0.93;
    this.keyLight.intensity = 0.85 - chamberMix * 0.6;

    this.tempBgColor.lerpColors(this.colorCorridor, this.colorChamber, chamberMix);
    if (this.scene.background instanceof THREE.Color) {
      this.scene.background.copy(this.tempBgColor);
    }
    if (this.scene.fog instanceof THREE.Fog) {
      this.scene.fog.color.copy(this.tempBgColor);
    }

    for (const mod of this.modules) {
      mod.update(globalP, this.elapsedSeconds);
    }

    this.renderer.render(this.scene, this.cameraRig.camera);
    if (this.isRenderPaused) {
      this.rafId = null;
      return;
    }
    this.rafId = requestAnimationFrame(this.tick);
  };
}
