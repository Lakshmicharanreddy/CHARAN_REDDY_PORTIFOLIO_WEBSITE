import { STAGE_DEFINITIONS, type SceneStageId } from "../data/portfolioData";

export type InputOwner =
  | "SCROLL"
  | "DIRECT_NAV_TWEEN"
  | "MODAL_LOCKED"
  | "PATHWAY_ENTRY";

export interface DiscreteTimelineSnapshot {
  activeStageIndex: number;
  activeStageId: SceneStageId;
  inputOwner: InputOwner;
  isModalLocked: boolean;
  isCorridorApproach: boolean;
  isAtDoorway: boolean;
  isDarkPhase: boolean;
  isBrainSettled: boolean;
  isReducedMotion: boolean;
}

const DARK_PHASE_P = 0.44;
const BRAIN_SETTLED_P = 0.92;

// Cascaded dual-stage exponential smoothing (C1-continuous velocity for both wheel & trackpad)
const SMOOTHING_TAU_1 = 0.10;
const SMOOTHING_TAU_2 = 0.10;

/**
 * Single source of truth for the continuous, reversible journey P in [0.00, 1.00]:
 * - 0.00 - 0.21: Corridor approach to doorway (Scene 01 preserved)
 * - 0.21 - 0.31: Complete doorway stop ("SCROLL TO ENTER", waiting for manual scroll)
 * - 0.31 - 0.92: Progressive cosmic background, dark chamber, platform & brain reveal
 * - 0.92 - 1.00: Final settled front-facing brain composition & text reveal
 *
 * Scroll DOWN increases P (0 -> 1); Scroll UP decreases P (1 -> 0).
 */
export class TimelineController {
  private pRaw = 0;
  private pMid = 0;
  private pPlayhead = 0;
  private pFrozen: number | null = null;
  private inputOwner: InputOwner = "SCROLL";
  private isReducedMotion = false;
  private activeTween: { kill: () => void } | null = null;
  private navToken = 0;

  private listeners = new Set<() => void>();
  private playheadListeners = new Set<(p: number) => void>();
  private snapshot: DiscreteTimelineSnapshot;

  constructor(reducedMotion = false) {
    this.isReducedMotion = reducedMotion;
    if (reducedMotion) {
      this.pRaw = 1;
      this.pMid = 1;
      this.pPlayhead = 1;
    }
    this.snapshot = this.buildSnapshot();
  }

  public get playhead(): number {
    return this.pPlayhead;
  }

  public get rawTarget(): number {
    return this.pRaw;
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

  public subscribePlayhead = (listener: (p: number) => void): (() => void) => {
    this.playheadListeners.add(listener);
    listener(this.pPlayhead);
    return () => {
      this.playheadListeners.delete(listener);
    };
  };

  public getSnapshot = (): DiscreteTimelineSnapshot => {
    return this.snapshot;
  };

  public setReducedMotion(enabled: boolean): void {
    if (this.isReducedMotion === enabled) return;
    this.isReducedMotion = enabled;
    if (enabled) {
      this.pRaw = 1;
      this.pMid = 1;
      this.pPlayhead = 1;
      this.notifyPlayhead();
    }
    this.emitIfChanged();
  }

  public step(deltaSeconds: number): number {
    if (this.inputOwner === "MODAL_LOCKED" && this.pFrozen !== null) {
      this.pPlayhead = this.pFrozen;
      return this.pPlayhead;
    }

    const prev = this.pPlayhead;

    if (this.isReducedMotion) {
      this.pMid = this.pRaw;
      this.pPlayhead = this.pRaw;
    } else {
      const clampedDt = Math.min(Math.max(deltaSeconds, 0), 0.1);
      const f1 = 1 - Math.exp(-clampedDt / SMOOTHING_TAU_1);
      const f2 = 1 - Math.exp(-clampedDt / SMOOTHING_TAU_2);

      this.pMid += (this.pRaw - this.pMid) * f1;
      this.pPlayhead += (this.pMid - this.pPlayhead) * f2;

      if (
        Math.abs(this.pRaw - this.pMid) < 1e-6 &&
        Math.abs(this.pRaw - this.pPlayhead) < 1e-6
      ) {
        this.pMid = this.pRaw;
        this.pPlayhead = this.pRaw;
      }
    }

    if (Math.abs(this.pPlayhead - prev) > 1e-7) {
      this.notifyPlayhead();
    }

    this.emitIfChanged();
    return this.pPlayhead;
  }

  /**
   * Single continuous reversible input writer:
   * - Positive delta (scroll DOWN) advances P toward 1.00.
   * - Negative delta (scroll UP) reverses P toward 0.00.
   */
  public addScrollDelta(deltaP: number): void {
    if (
      this.inputOwner === "MODAL_LOCKED" ||
      this.inputOwner === "DIRECT_NAV_TWEEN" ||
      this.inputOwner === "PATHWAY_ENTRY"
    ) {
      return;
    }
    this.pRaw = Math.min(Math.max(this.pRaw + deltaP, 0), 1);
    this.inputOwner = "SCROLL";
    this.emitIfChanged();
  }

  public tweenTo(targetP: number): void {
    if (this.inputOwner === "MODAL_LOCKED" || this.inputOwner === "PATHWAY_ENTRY") {
      return;
    }
    const clampedTarget = Math.min(Math.max(targetP, 0), 1);

    this.killActiveTween();
    this.inputOwner = "DIRECT_NAV_TWEEN";

    if (this.isReducedMotion) {
      this.pRaw = clampedTarget;
      this.pMid = clampedTarget;
      this.pPlayhead = clampedTarget;
      this.inputOwner = "SCROLL";
      this.notifyPlayhead();
      this.emitIfChanged();
      return;
    }

    const proxy = { p: this.pRaw };
    const distance = Math.abs(clampedTarget - this.pRaw);
    const duration = Math.min(3.4, Math.max(0.9, distance * 3.4));
    const currentToken = ++this.navToken;

    void import("gsap").then(({ default: gsapLib }) => {
      if (currentToken !== this.navToken || this.inputOwner !== "DIRECT_NAV_TWEEN") {
        return;
      }
      this.activeTween = gsapLib.to(proxy, {
        p: clampedTarget,
        duration,
        ease: "power2.inOut",
        onUpdate: () => {
          this.pRaw = proxy.p;
        },
        onComplete: () => {
          this.activeTween = null;
          this.inputOwner = "SCROLL";
          this.emitIfChanged();
        },
      });
    });

    this.emitIfChanged();
  }

  public interruptDirectNavigation(): void {
    if (this.inputOwner !== "DIRECT_NAV_TWEEN") return;
    this.killActiveTween();
    this.inputOwner = "SCROLL";
    this.emitIfChanged();
  }

  public freezeForModal(): number {
    this.killActiveTween();
    this.pFrozen = this.pPlayhead;
    this.pRaw = this.pFrozen;
    this.pMid = this.pFrozen;
    this.inputOwner = "MODAL_LOCKED";
    this.emitIfChanged();
    return this.pFrozen;
  }

  public resumeFromModal(): void {
    if (this.inputOwner !== "MODAL_LOCKED") return;
    const restored = this.pFrozen ?? this.pPlayhead;
    this.pRaw = restored;
    this.pMid = restored;
    this.pPlayhead = restored;
    this.pFrozen = null;
    this.inputOwner = "SCROLL";
    this.notifyPlayhead();
    this.emitIfChanged();
  }

  public setPathwayEntryLock(locked: boolean): void {
    if (locked) {
      this.killActiveTween();
      this.inputOwner = "PATHWAY_ENTRY";
      this.emitIfChanged();
    } else if (this.inputOwner === "PATHWAY_ENTRY") {
      this.inputOwner = "SCROLL";
      this.emitIfChanged();
    }
  }

  public dispose(): void {
    this.killActiveTween();
    this.listeners.clear();
    this.playheadListeners.clear();
  }

  private killActiveTween(): void {
    this.navToken++;
    if (this.activeTween) {
      this.activeTween.kill();
      this.activeTween = null;
    }
  }

  private notifyPlayhead(): void {
    this.playheadListeners.forEach((cb) => cb(this.pPlayhead));
  }

  private buildSnapshot(): DiscreteTimelineSnapshot {
    const p = this.pPlayhead;
    const isCorridorApproach = p < 0.21;
    const isAtDoorway = p >= 0.21 && p <= 0.31;
    const isDarkPhase = p >= DARK_PHASE_P;
    const isBrainSettled = p >= BRAIN_SETTLED_P;

    const stageIndex = p < 0.21 ? 0 : p < 0.36 ? 1 : 2;
    const stage = STAGE_DEFINITIONS[stageIndex] ?? STAGE_DEFINITIONS[0];

    return {
      activeStageIndex: stage.index,
      activeStageId: stage.id,
      inputOwner: this.inputOwner,
      isModalLocked: this.inputOwner === "MODAL_LOCKED",
      isCorridorApproach,
      isAtDoorway,
      isDarkPhase,
      isBrainSettled,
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
      next.isCorridorApproach !== prev.isCorridorApproach ||
      next.isAtDoorway !== prev.isAtDoorway ||
      next.isDarkPhase !== prev.isDarkPhase ||
      next.isBrainSettled !== prev.isBrainSettled ||
      next.isReducedMotion !== prev.isReducedMotion
    ) {
      this.snapshot = next;
      this.listeners.forEach((listener) => listener());
    }
  }
}
