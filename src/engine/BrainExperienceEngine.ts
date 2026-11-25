import * as THREE from "three";
import { AssetLoader } from "./AssetLoader";
import { CameraRig } from "./CameraRig";
import { TimelineController } from "./TimelineController";
import { AnatomicalBrain } from "./scenes/AnatomicalBrain";
import { ConnectEndpoint } from "./scenes/ConnectEndpoint";
import { CopperChamber } from "./scenes/CopperChamber";
import { CyanChamber } from "./scenes/CyanChamber";
import { GoldChamber } from "./scenes/GoldChamber";
import { ParticleHighways } from "./scenes/ParticleHighways";
import type { SceneModule } from "./scenes/SceneModule";
import { ThresholdCorridor } from "./scenes/ThresholdCorridor";

export interface EngineCallbacks {
  onContextLost?: () => void;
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
  private readonly modules: SceneModule[];
  private readonly resizeObserver: ResizeObserver;
  private readonly callbacks: EngineCallbacks;

  private rafId: number | null = null;
  private lastTimestamp = 0;
  private elapsedSeconds = 0;
  private isDisposed = false;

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
    this.scene.background = null;

    const width = this.canvas.clientWidth || window.innerWidth;
    const height = this.canvas.clientHeight || window.innerHeight;
    this.cameraRig = new CameraRig(width / Math.max(height, 1));
    this.renderer.setSize(width, height, false);

    this.assetLoader = new AssetLoader();

    // Basic studio lighting initialization
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.85);
    const keyLight = new THREE.DirectionalLight(0xffffff, 0.9);
    keyLight.position.set(5, 10, 7);
    this.scene.add(ambientLight, keyLight);

    // Initialize continuous scene modules
    this.modules = [
      new ThresholdCorridor(),
      new AnatomicalBrain(),
      new CopperChamber(),
      new CyanChamber(),
      new GoldChamber(),
      new ConnectEndpoint(),
      new ParticleHighways(),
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
  }

  public dispose(): void {
    if (this.isDisposed) return;
    this.isDisposed = true;

    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }

    this.resizeObserver.disconnect();
    this.canvas.removeEventListener("webglcontextlost", this.handleContextLost, false);

    for (const mod of this.modules) {
      mod.dispose();
    }
    this.assetLoader.dispose();
    this.scene.clear();
    this.renderer.dispose();
  }

  private handleContextLost = (event: Event): void => {
    event.preventDefault();
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.callbacks.onContextLost?.();
  };

  private tick = (now: number): void => {
    if (this.isDisposed) return;

    const deltaSeconds = (now - this.lastTimestamp) / 1000;
    this.lastTimestamp = now;
    this.elapsedSeconds += Math.min(Math.max(deltaSeconds, 0), 0.1);

    const globalT = this.timeline.step(deltaSeconds);
    this.cameraRig.update(globalT);

    for (const mod of this.modules) {
      mod.update(globalT, this.elapsedSeconds);
    }

    this.renderer.render(this.scene, this.cameraRig.camera);
    this.rafId = requestAnimationFrame(this.tick);
  };
}
