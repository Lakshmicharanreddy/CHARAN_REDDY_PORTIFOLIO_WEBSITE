import { STAGE_DEFINITIONS, type SceneStageId } from "../data/portfolioData";

export type InputOwner =
  | "THRESHOLD"
  | "MANUAL_SCROLL"
  | "DIRECT_NAV_TWEEN"
  | "MODAL_LOCKED";

export interface DiscreteTimelineSnapshot {
  activeStageIndex: number;
  activeStageId: SceneStageId;
  inputOwner: InputOwner;
  isModalLocked: boolean;
  isThresholdComplete: boolean;
  isReducedMotion: boolean;
}

const THRESHOLD_BOUNDARY = 0.12;
const SMOOTHING_TAU = 0.8;

/**
 * Single authoritative controller for the global timeline T in [0, 1].
 * Continuous playhead updates remain inside the engine; React only receives
 * discrete state snapshots when stage or ownership boundaries change.
 */
export class TimelineController {
  private tRaw = 0;
  private tPlayhead = 0;
  private tFrozen: number | null = null;
  private inputOwner: InputOwner = "THRESHOLD";
  private isThresholdComplete = false;
  private isReducedMotion = false;
  private activeTween: { kill: () => void } | null = null;
  private navToken = 0;

  private listeners = new Set<() => void>();
  private snapshot: DiscreteTimelineSnapshot;

  constructor(reducedMotion = false) {
    this.isReducedMotion = reducedMotion;
    this.snapshot = this.buildSnapshot();
  }

  public get playhead(): number {
    return this.tPlayhead;
  }

  public get rawTarget(): number {
    return this.tRaw;
  }

  public get owner(): InputOwner {
    return this.inputOwner;
  }

  public subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  public getSnapshot = (): DiscreteTimelineSnapshot => {
    return this.snapshot;
  };

  public setReducedMotion(enabled: boolean): void {
    if (this.isReducedMotion === enabled) return;
    this.isReducedMotion = enabled;
    if (enabled) {
      this.tPlayhead = this.tRaw;
    }
    this.emitIfChanged();
  }

  /**
   * Advances the smoothed playhead using frame-rate-independent exponential smoothing.
   * Called exclusively by the engine animation loop.
   */
  public step(deltaSeconds: number): number {
    if (this.inputOwner === "MODAL_LOCKED" && this.tFrozen !== null) {
      this.tPlayhead = this.tFrozen;
      return this.tPlayhead;
    }

    if (this.isReducedMotion) {
      this.tPlayhead = this.tRaw;
    } else {
      const clampedDt = Math.min(Math.max(deltaSeconds, 0), 0.1);
      const factor = 1 - Math.exp(-clampedDt / SMOOTHING_TAU);
      this.tPlayhead += (this.tRaw - this.tPlayhead) * factor;

      if (Math.abs(this.tRaw - this.tPlayhead) < 1e-5) {
        this.tPlayhead = this.tRaw;
      }
    }

    this.emitIfChanged();
    return this.tPlayhead;
  }

  /**
   * Updates threshold progress p in [0, 1] -> global [0.00, 0.12].
   */
  public setThresholdProgress(pThresh: number): void {
    if (this.inputOwner === "MODAL_LOCKED" || this.inputOwner === "DIRECT_NAV_TWEEN") {
      return;
    }
    const clamped = Math.min(Math.max(pThresh, 0), 1);
    this.tRaw = THRESHOLD_BOUNDARY * clamped;

    if (clamped >= 1 && !this.isThresholdComplete) {
      this.isThresholdComplete = true;
      this.inputOwner = "MANUAL_SCROLL";
    } else if (clamped < 1) {
      this.isThresholdComplete = false;
      this.inputOwner = "THRESHOLD";
    }
    this.emitIfChanged();
  }

  /**
   * Updates journey scroll progress p in [0, 1] -> global [0.12, 1.00].
   */
  public setJourneyProgress(pJourney: number): void {
    if (this.inputOwner === "MODAL_LOCKED" || this.inputOwner === "DIRECT_NAV_TWEEN") {
      return;
    }
    const clamped = Math.min(Math.max(pJourney, 0), 1);
    this.inputOwner = "MANUAL_SCROLL";
    this.isThresholdComplete = true;
    this.tRaw = THRESHOLD_BOUNDARY + (1 - THRESHOLD_BOUNDARY) * clamped;
    this.emitIfChanged();
  }

  /**
   * Claims exclusive DIRECT_NAV_TWEEN ownership to animate toward a target stage.
   */
  public navigateToStage(
    stageIndex: number,
    onSyncScroll?: (globalT: number) => void
  ): void {
    if (this.inputOwner === "MODAL_LOCKED") return;
    const targetStage = STAGE_DEFINITIONS[stageIndex];
    if (!targetStage) return;

    this.killActiveTween();
    this.inputOwner = "DIRECT_NAV_TWEEN";

    const targetT =
      targetStage.index === 0
        ? 0
        : (targetStage.startProgress + targetStage.endProgress) * 0.5;

    if (this.isReducedMotion) {
      this.tRaw = targetT;
      this.tPlayhead = targetT;
      this.isThresholdComplete = targetT >= THRESHOLD_BOUNDARY;
      this.inputOwner = this.isThresholdComplete ? "MANUAL_SCROLL" : "THRESHOLD";
      onSyncScroll?.(targetT);
      this.emitIfChanged();
      return;
    }

    const proxy = { t: this.tRaw };
    const distance = Math.abs(targetT - this.tRaw);
    const duration = Math.min(2.0, Math.max(0.6, distance * 2.2));
    const currentToken = ++this.navToken;

    void import("gsap").then(({ default: gsapLib }) => {
      if (currentToken !== this.navToken || this.inputOwner !== "DIRECT_NAV_TWEEN") {
        return;
      }
      this.activeTween = gsapLib.to(proxy, {
        t: targetT,
        duration,
        ease: "power3.inOut",
        onUpdate: () => {
          this.tRaw = proxy.t;
          onSyncScroll?.(this.tRaw);
        },
        onComplete: () => {
          this.activeTween = null;
          this.isThresholdComplete = this.tRaw >= THRESHOLD_BOUNDARY;
          this.inputOwner = this.isThresholdComplete ? "MANUAL_SCROLL" : "THRESHOLD";
          this.emitIfChanged();
        },
      });
    });

    this.emitIfChanged();
  }

  /**
   * Immediately yields DIRECT_NAV_TWEEN ownership back to manual scroll on user input.
   */
  public interruptDirectNavigation(): void {
    if (this.inputOwner !== "DIRECT_NAV_TWEEN") return;
    this.killActiveTween();
    this.inputOwner = this.tRaw >= THRESHOLD_BOUNDARY ? "MANUAL_SCROLL" : "THRESHOLD";
    this.emitIfChanged();
  }

  /**
   * Freezes the playhead at its exact rendered position while a modal is open.
   */
  public freezeForModal(): number {
    this.killActiveTween();
    this.tFrozen = this.tPlayhead;
    this.tRaw = this.tFrozen;
    this.inputOwner = "MODAL_LOCKED";
    this.emitIfChanged();
    return this.tFrozen;
  }

  /**
   * Restores input ownership without discontinuities after a modal closes.
   */
  public resumeFromModal(onSyncScroll?: (globalT: number) => void): void {
    if (this.inputOwner !== "MODAL_LOCKED") return;
    const restoredT = this.tFrozen ?? this.tPlayhead;
    this.tRaw = restoredT;
    this.tPlayhead = restoredT;
    this.tFrozen = null;
    this.isThresholdComplete = restoredT >= THRESHOLD_BOUNDARY;
    this.inputOwner = this.isThresholdComplete ? "MANUAL_SCROLL" : "THRESHOLD";
    onSyncScroll?.(restoredT);
    this.emitIfChanged();
  }

  public dispose(): void {
    this.killActiveTween();
    this.listeners.clear();
  }

  private killActiveTween(): void {
    this.navToken++;
    if (this.activeTween) {
      this.activeTween.kill();
      this.activeTween = null;
    }
  }

  private resolveStageIndex(t: number): number {
    for (let i = STAGE_DEFINITIONS.length - 1; i >= 0; i--) {
      if (t >= STAGE_DEFINITIONS[i].startProgress - 1e-6) {
        return STAGE_DEFINITIONS[i].index;
      }
    }
    return 0;
  }

  private buildSnapshot(): DiscreteTimelineSnapshot {
    const activeStageIndex = this.resolveStageIndex(this.tPlayhead);
    const stage = STAGE_DEFINITIONS[activeStageIndex] ?? STAGE_DEFINITIONS[0];
    return {
      activeStageIndex: stage.index,
      activeStageId: stage.id,
      inputOwner: this.inputOwner,
      isModalLocked: this.inputOwner === "MODAL_LOCKED",
      isThresholdComplete: this.isThresholdComplete,
      isReducedMotion: this.isReducedMotion,
    };
  }

  private emitIfChanged(): void {
    const next = this.buildSnapshot();
    const prev = this.snapshot;
    if (
      next.activeStageIndex !== prev.activeStageIndex ||
      next.inputOwner !== prev.inputOwner ||
      next.isModalLocked !== prev.isModalLocked ||
      next.isThresholdComplete !== prev.isThresholdComplete ||
      next.isReducedMotion !== prev.isReducedMotion
    ) {
      this.snapshot = next;
      this.listeners.forEach((listener) => listener());
    }
  }
}
