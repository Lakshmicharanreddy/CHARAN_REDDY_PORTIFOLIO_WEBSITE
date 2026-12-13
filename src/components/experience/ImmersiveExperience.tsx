import {
  useState,
  useRef,
  useEffect,
  useMemo,
  useCallback,
  useSyncExternalStore,
  lazy,
  Suspense,
} from "react";
import {
  PORTFOLIO_DATA,
  STAGE_DEFINITIONS,
  type RawFoundationInstallationId,
  type StructuredThinkingTargetId,
} from "../../data/portfolioData";
import type { BrainCanvasControls } from "../ExperienceCanvas";
import type {
  BrainInteractionState,
  PathwayNavigationState,
} from "../../engine/BrainExperienceEngine";
import type { InstallationScreenAnchor } from "../../engine/scenes/CopperChamber";
import type { StructuredTargetAnchor } from "../../engine/scenes/CyanChamber";
import { IntelligencePortfolioShell } from "../intelligence/IntelligencePortfolioShell";
import { GatewayReturnControl } from "../gateway/GatewayReturnControl";
import type {
  PathwayId,
  PathwayScreenEndpoint,
} from "../../engine/scenes/ParticleHighways";
import { TimelineController } from "../../engine/TimelineController";

const ExperienceCanvas = lazy(() =>
  import("../ExperienceCanvas").then((mod) => ({
    default: mod.ExperienceCanvas,
  }))
);

interface PathwayMeta {
  number: string;
  title: string;
  accentHex: string;
  category: string;
  description: string;
}

const PATHWAY_META: Record<PathwayId, PathwayMeta> = {
  "raw-foundation": {
    number: "01",
    title: "RAW FOUNDATION",
    accentHex: "#E07A38",
    category: "BACKGROUND · CURIOSITY · LEARNING",
    description:
      "Where my journey begins: my background, education, interests, and the curiosity that drives me.",
  },
  "structured-thinking": {
    number: "02",
    title: "STRUCTURED THINKING",
    accentHex: "#7DD3FC",
    category: "SKILLS · TECHNOLOGY · THINKING",
    description:
      "How I turn raw information into structured data, reliable systems, and meaningful analysis.",
  },
  "intelligence-output": {
    number: "03",
    title: "INTELLIGENCE & OUTPUT",
    accentHex: "#FBBF24",
    category: "PROJECTS · IMPLEMENTATION · RESULTS",
    description:
      "Where I apply my knowledge to build projects and turn ideas into practical solutions.",
  },
};

function normalizeWheelDeltaY(e: WheelEvent): number {
  if (e.deltaMode === 1) return e.deltaY * 16;
  if (e.deltaMode === 2) return e.deltaY * window.innerHeight;
  return e.deltaY;
}

interface ImmersiveExperienceProps {
  onReturnToGateway: () => void;
}

export function ImmersiveExperience({
  onReturnToGateway,
}: ImmersiveExperienceProps) {
  const [webglAvailable, setWebglAvailable] = useState(true);
  const [brainState, setBrainState] = useState<BrainInteractionState>("DORMANT");
  const [pathwayNavState, setPathwayNavState] = useState<PathwayNavigationState>("IDLE");
  const [pathwayEndpoints, setPathwayEndpoints] = useState<PathwayScreenEndpoint[]>([]);
  const [hoveredPathwayId, setHoveredPathwayId] = useState<PathwayId | null>(null);
  const [selectedPathwayId, setSelectedPathwayId] = useState<PathwayId | null>(null);
  const [installationAnchors, setInstallationAnchors] = useState<
    InstallationScreenAnchor[]
  >([]);
  const [hoveredInstallationId, setHoveredInstallationId] =
    useState<RawFoundationInstallationId | null>(null);
  const [selectedInstallationId, setSelectedInstallationId] =
    useState<RawFoundationInstallationId | null>(null);
  const [structuredAnchors, setStructuredAnchors] = useState<
    StructuredTargetAnchor[]
  >([]);
  const [hoveredStructuredId, setHoveredStructuredId] =
    useState<StructuredThinkingTargetId | null>(null);
  const [selectedStructuredId, setSelectedStructuredId] =
    useState<StructuredThinkingTargetId | null>(null);
  const [activePipelineStageIdx, setActivePipelineStageIdx] = useState<
    number | null
  >(null);
  const isEditorialPortfolioActiveRef = useRef(false);
  const handleWebGLUnavailable = useCallback(() => setWebglAvailable(false), []);
  const handleBrainStateChange = useCallback(
    (next: BrainInteractionState) => setBrainState(next),
    []
  );
  const handlePathwayNavigationChange = useCallback(
    (next: PathwayNavigationState) => setPathwayNavState(next),
    []
  );
  const handlePathwayEndpoints = useCallback(
    (endpoints: PathwayScreenEndpoint[]) => setPathwayEndpoints(endpoints),
    []
  );
  const handlePathwayHoverChange = useCallback(
    (id: PathwayId | null) => setHoveredPathwayId(id),
    []
  );
  const handlePathwaySelectChange = useCallback(
    (id: PathwayId | null) => setSelectedPathwayId(id),
    []
  );
  const handleInstallationAnchors = useCallback(
    (anchors: InstallationScreenAnchor[]) => setInstallationAnchors(anchors),
    []
  );
  const handleInstallationHoverChange = useCallback(
    (id: RawFoundationInstallationId | null) => setHoveredInstallationId(id),
    []
  );
  const handleInstallationSelectChange = useCallback(
    (id: RawFoundationInstallationId | null) => setSelectedInstallationId(id),
    []
  );
  const handleStructuredAnchors = useCallback(
    (anchors: StructuredTargetAnchor[]) => setStructuredAnchors(anchors),
    []
  );
  const handleStructuredHoverChange = useCallback(
    (id: StructuredThinkingTargetId | null) => setHoveredStructuredId(id),
    []
  );
  const handleStructuredSelectChange = useCallback(
    (id: StructuredThinkingTargetId | null) => {
      setSelectedStructuredId(id);
      setActivePipelineStageIdx(null);
    },
    []
  );
  const brainControlsRef = useRef<BrainCanvasControls | null>(null);
  const handleEngineReady = useCallback((controls: BrainCanvasControls | null) => {
    brainControlsRef.current = controls;
  }, []);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const corridorIntroRef = useRef<HTMLElement>(null);
  const coachmarkDismissedRef = useRef(false);
  const lastTouchYRef = useRef<number | null>(null);

  const timeline = useMemo(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    return new TimelineController(prefersReduced);
  }, []);

  // Discrete UI state subscription only (no per-frame React re-renders)
  const timelineState = useSyncExternalStore(
    timeline.subscribe,
    timeline.getSnapshot
  );

  // Reduced-motion media query & engine lifecycle
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = (e: MediaQueryListEvent) => timeline.setReducedMotion(e.matches);
    mq.addEventListener("change", onChange);
    return () => {
      mq.removeEventListener("change", onChange);
      timeline.dispose();
    };
  }, [timeline]);

  // Direct compositor-only playhead subscription for top progress hairline & corridor coachmark dismissal
  useEffect(() => {
    return timeline.subscribePlayhead((p) => {
      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${p.toFixed(4)})`;
      }
      if (corridorIntroRef.current) {
        if (p > 0.004) {
          coachmarkDismissedRef.current = true;
        }
        if (coachmarkDismissedRef.current) {
          const raw = Math.min(1, Math.max(0, (p - 0.004) / 0.041));
          const eased = raw * raw * (3 - 2 * raw);
          const opacity = p > 0.045 ? 0 : 1 - eased;
          corridorIntroRef.current.style.opacity = opacity.toFixed(4);
          corridorIntroRef.current.style.visibility = opacity > 0.005 ? "visible" : "hidden";
        }
      }
    });
  }, [timeline]);

  // Single authoritative bidirectional scroll controller across P in [0, 1]
  // Scroll DOWN (deltaY > 0) advances forward; Scroll UP (deltaY < 0) reverses seamlessly.
  useEffect(() => {
    if (timelineState.isReducedMotion) return;

    const handleWheel = (e: WheelEvent) => {
      if (isEditorialPortfolioActiveRef.current) {
        return;
      }
      if (timeline.owner === "MODAL_LOCKED" || timeline.owner === "PATHWAY_ENTRY") {
        e.preventDefault();
        return;
      }

      if (timeline.owner === "DIRECT_NAV_TWEEN") {
        timeline.interruptDirectNavigation();
      }

      e.preventDefault();
      const rawDeltaY = normalizeWheelDeltaY(e);
      const clampedDeltaY = Math.max(-180, Math.min(180, rawDeltaY));
      timeline.addScrollDelta(clampedDeltaY / 4000);
    };

    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length > 0) {
        lastTouchYRef.current = e.touches[0].clientY;
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (isEditorialPortfolioActiveRef.current) {
        return;
      }
      if (e.touches.length === 0 || lastTouchYRef.current === null) return;
      const currentY = e.touches[0].clientY;
      const swipeUpPx = lastTouchYRef.current - currentY; // positive when swiping UP (scroll down)
      lastTouchYRef.current = currentY;

      if (timeline.owner === "MODAL_LOCKED" || timeline.owner === "PATHWAY_ENTRY") {
        e.preventDefault();
        return;
      }

      if (timeline.owner === "DIRECT_NAV_TWEEN") {
        timeline.interruptDirectNavigation();
      }

      e.preventDefault();
      timeline.addScrollDelta(swipeUpPx / 1200);
    };

    const handleTouchEnd = () => {
      lastTouchYRef.current = null;
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (timeline.owner === "MODAL_LOCKED" || timeline.owner === "PATHWAY_ENTRY") return;

      if (e.key === "ArrowDown" || e.key === "PageDown") {
        e.preventDefault();
        timeline.addScrollDelta(0.04);
      } else if (e.key === "ArrowUp" || e.key === "PageUp") {
        e.preventDefault();
        timeline.addScrollDelta(-0.04);
      }
    };

    window.addEventListener("wheel", handleWheel, { passive: false });
    window.addEventListener("touchstart", handleTouchStart, { passive: true });
    window.addEventListener("touchmove", handleTouchMove, { passive: false });
    window.addEventListener("touchend", handleTouchEnd, { passive: true });
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("wheel", handleWheel);
      window.removeEventListener("touchstart", handleTouchStart);
      window.removeEventListener("touchmove", handleTouchMove);
      window.removeEventListener("touchend", handleTouchEnd);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [timeline, timelineState.isReducedMotion]);

  const activeStage = STAGE_DEFINITIONS[timelineState.activeStageIndex] ?? STAGE_DEFINITIONS[0];
  const isDarkChamber = timelineState.isDarkPhase || !webglAvailable;
  const showDoorwayPrompt =
    timelineState.isAtDoorway && !timelineState.isReducedMotion && webglAvailable;
  const showSettledComposition = timelineState.isBrainSettled || !webglAvailable;
  const isPostActivation =
    brainState === "ACTIVATING" ||
    brainState === "AWAKENED" ||
    brainState === "PATHWAYS_VISIBLE";
  const showDormantText = showSettledComposition && !isPostActivation;
  const showPathwayLabels =
    showSettledComposition &&
    brainState === "PATHWAYS_VISIBLE" &&
    pathwayNavState === "IDLE" &&
    webglAvailable;
  const showGatewayArrival =
    showSettledComposition &&
    pathwayNavState === "ARRIVED" &&
    selectedPathwayId !== null &&
    webglAvailable;
  const arrivedMeta = selectedPathwayId ? PATHWAY_META[selectedPathwayId] : null;
  const isRawFoundationActive =
    showGatewayArrival && selectedPathwayId === "raw-foundation";
  const isStructuredThinkingActive =
    showGatewayArrival && selectedPathwayId === "structured-thinking";
  const isIntelligenceOutputActive =
    showGatewayArrival && selectedPathwayId === "intelligence-output";
  isEditorialPortfolioActiveRef.current = isIntelligenceOutputActive;
  const selectedInstallationData = selectedInstallationId
    ? PORTFOLIO_DATA.rawFoundation.installations.find(
        (inst) => inst.id === selectedInstallationId
      ) ?? null
    : null;
  const selectedStructuredData = selectedStructuredId
    ? PORTFOLIO_DATA.structuredThinking.installations.find(
        (inst) => inst.id === selectedStructuredId
      ) ?? null
    : null;

  useEffect(() => {
    if (!selectedInstallationId && !selectedStructuredId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (selectedInstallationId) {
          brainControlsRef.current?.closeInstallation();
        } else if (selectedStructuredId) {
          brainControlsRef.current?.closeStructuredTarget();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedInstallationId, selectedStructuredId]);

  return (
    <div
      className={`relative h-screen w-screen overflow-hidden transition-colors duration-700 ${
        isDarkChamber
          ? "bg-[#040714] text-[#F8FAFC] selection:bg-[#F8FAFC] selection:text-[#040714]"
          : "bg-[#FAFAFA] text-[#111114] selection:bg-[#111114] selection:text-[#FAFAFA]"
      }`}
      data-active-stage={timelineState.activeStageId}
      data-webgl={webglAvailable ? "active" : "fallback"}
      data-brain-state={brainState}
      data-hovered-pathway={hoveredPathwayId ?? "none"}
      data-selected-pathway={selectedPathwayId ?? "none"}
      data-pathway-nav={pathwayNavState}
      data-hovered-installation={hoveredInstallationId ?? "none"}
      data-selected-installation={selectedInstallationId ?? "none"}
      data-hovered-structured={hoveredStructuredId ?? "none"}
      data-selected-structured={selectedStructuredId ?? "none"}
    >
      {/* 3D WebGL Spatial Layer */}
      <Suspense fallback={null}>
        <ExperienceCanvas
          timeline={timeline}
          onWebGLUnavailable={handleWebGLUnavailable}
          onBrainStateChange={handleBrainStateChange}
          onPathwayEndpoints={handlePathwayEndpoints}
          onPathwayHoverChange={handlePathwayHoverChange}
          onPathwaySelectChange={handlePathwaySelectChange}
          onPathwayNavigationChange={handlePathwayNavigationChange}
          onInstallationAnchors={handleInstallationAnchors}
          onInstallationHoverChange={handleInstallationHoverChange}
          onInstallationSelectChange={handleInstallationSelectChange}
          onStructuredAnchors={handleStructuredAnchors}
          onStructuredHoverChange={handleStructuredHoverChange}
          onStructuredSelectChange={handleStructuredSelectChange}
          onEngineReady={handleEngineReady}
        />
      </Suspense>

      {/* Narrow Architectural Side Framing */}
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed inset-y-0 left-0 z-20 w-[3px] transition-colors duration-700 ${
          isDarkChamber ? "bg-white/25" : "bg-[#111114]"
        }`}
      />
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed inset-y-0 right-0 z-20 w-[3px] transition-colors duration-700 ${
          isDarkChamber ? "bg-white/25" : "bg-[#111114]"
        }`}
      />

      {/* Top Architectural Progress Hairline */}
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed top-0 left-0 right-0 z-30 h-[2px] ${
          isDarkChamber ? "bg-white/10" : "bg-[#111114]/10"
        }`}
      >
        <div
          ref={progressBarRef}
          className={`h-full w-full origin-left ${
            isDarkChamber ? "bg-white/80" : "bg-[#111114]"
          }`}
          style={{ transform: "scaleX(0)" }}
        />
      </div>

      {/* Minimal Architectural Stage Signpost + Universal Gateway Return (hidden when IntelligencePortfolioShell renders its own header) */}
      {!isIntelligenceOutputActive && (
        <header className="pointer-events-none fixed top-0 left-0 right-0 z-40 flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 sm:px-6 sm:py-4 md:px-12">
          <div className="flex items-center gap-3 sm:gap-4">
            <GatewayReturnControl
              onReturnToGateway={onReturnToGateway}
              variant={isDarkChamber ? "immersive-dark" : "immersive-light"}
            />
            <div
              className={`font-mono text-[10px] tracking-[0.2em] uppercase transition-colors duration-500 sm:text-[11px] sm:tracking-[0.22em] ${
                isDarkChamber ? "text-white/75" : "text-[#111114]/80"
              }`}
            >
              {activeStage.code} // {activeStage.label}
            </div>
          </div>
          {!webglAvailable && (
            <span className="font-mono text-[10px] tracking-[0.18em] text-[#A1A1AA] uppercase">
              2D ARCHITECTURAL FALLBACK
            </span>
          )}
        </header>
      )}

      <main className="relative z-10 h-full w-full">
        {/* Initial Corridor Non-Modal Onboarding Coachmark (dismissed on first accepted forward scroll) */}
        <section
          ref={corridorIntroRef}
          aria-label="Corridor Scroll Guidance"
          aria-hidden={!timelineState.isCorridorApproach || timelineState.isReducedMotion || !webglAvailable}
          className="pointer-events-none fixed inset-0 flex flex-col items-center justify-end px-6 pb-10 sm:pb-12"
          style={{
            opacity: timelineState.isReducedMotion || !webglAvailable ? 0 : 1,
            visibility: timelineState.isReducedMotion || !webglAvailable ? "hidden" : "visible",
          }}
        >
          <div className="relative flex flex-col items-center gap-2.5">
            {/* Soft, borderless localized light-pulse highlight */}
            <span
              aria-hidden="true"
              className="coachmark-light-pulse pointer-events-none absolute -inset-x-10 -inset-y-5 -z-10"
            />
            <svg
              aria-hidden="true"
              className="h-3.5 w-3.5 animate-scroll-up text-[#111114]"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.8}
                d="M5 15l7-7 7 7"
              />
            </svg>
            <span className="flex h-7 w-4 items-end justify-center rounded-full border border-[#111114]/85 p-1">
              <span className="h-1.5 w-0.5 animate-scroll-up rounded-full bg-[#111114]" />
            </span>
            <span className="coachmark-text-pulse font-mono text-[11px] font-medium tracking-[0.26em] text-[#111114] uppercase sm:text-xs">
              SCROLL UP TO MOVE FORWARD
            </span>
          </div>
        </section>

        {/* Doorway Waiting State ("SCROLL TO ENTER") */}
        <section
          aria-label="Doorway Prompt"
          aria-hidden={!showDoorwayPrompt}
          className={`pointer-events-none fixed inset-0 flex flex-col items-center justify-end px-6 pb-14 md:pb-20 transition-opacity duration-500 ease-out ${
            showDoorwayPrompt ? "opacity-100" : "opacity-0"
          }`}
        >
          <div className="flex flex-col items-center gap-2.5">
            <span className="font-mono text-[10px] tracking-[0.28em] text-[#111114]/90 uppercase">
              SCROLL TO ENTER
            </span>
            <span className="flex h-7 w-4 items-start justify-center rounded-full border border-[#111114]/75 p-1">
              <span className="h-1.5 w-0.5 animate-bounce rounded-full bg-[#111114]" />
            </span>
            <svg
              aria-hidden="true"
              className="h-3.5 w-3.5 animate-bounce text-[#111114]/85"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.6}
                d="M19 9l-7 7-7-7"
              />
            </svg>
          </div>
        </section>

        {/* Final Settled Composition: Floating Left-Side Cosmic Typography + Bottom Identity */}
        <section
          aria-label="Welcome To My Mind"
          aria-hidden={!showSettledComposition}
          className={`pointer-events-none fixed inset-0 transition-opacity duration-500 ${
            showSettledComposition ? "opacity-100 visible" : "opacity-0 invisible"
          }`}
        >
          {/* Floating Left-Side Introductory Typography (fades out on activation so pathways have clean space) */}
          <div
            className={`fixed left-5 right-5 top-14 max-w-[320px] text-left sm:right-auto sm:left-10 sm:top-[19%] sm:max-w-[340px] md:left-14 md:top-[21%] md:max-w-[370px] lg:left-20 lg:max-w-[400px] transition-opacity duration-500 ${
              showDormantText ? "opacity-100" : "opacity-0"
            }`}
            style={{
              background:
                "radial-gradient(ellipse at 35% 50%, rgba(4, 7, 20, 0.36) 0%, rgba(4, 7, 20, 0) 75%)",
            }}
          >
            <h1
              className={`text-2xl font-semibold tracking-[0.12em] text-[#F8FAFC] uppercase sm:text-3xl md:text-[36px] lg:text-[40px] leading-[1.08] drop-shadow-[0_2px_16px_rgba(4,7,20,0.85)] transition-all ease-out ${
                showDormantText
                  ? "opacity-100 translate-y-0 duration-700"
                  : "opacity-0 translate-y-2 duration-300"
              }`}
              style={{
                transitionDelay: showDormantText && !timelineState.isReducedMotion ? "350ms" : "0ms",
              }}
            >
              WELCOME TO MY MIND
            </h1>
            <p
              className={`mt-3 text-sm font-medium leading-snug tracking-[0.02em] text-[#F1F5F9] sm:text-base md:text-[18px] lg:text-[19px] drop-shadow-[0_1px_12px_rgba(4,7,20,0.85)] transition-all ease-out ${
                showDormantText
                  ? "opacity-100 translate-y-0 duration-700"
                  : "opacity-0 translate-y-2 duration-300"
              }`}
              style={{
                transitionDelay: showDormantText && !timelineState.isReducedMotion ? "520ms" : "0ms",
              }}
            >
              Explore how I think, learn and create.
            </p>
            <p
              className={`mt-2.5 max-w-[34ch] text-xs font-normal leading-relaxed tracking-[0.015em] text-[#E2E8F0]/90 sm:text-[13px] md:text-[15px] drop-shadow-[0_1px_10px_rgba(4,7,20,0.9)] transition-all ease-out ${
                showDormantText
                  ? "opacity-100 translate-y-0 duration-700"
                  : "opacity-0 translate-y-2 duration-300"
              }`}
              style={{
                transitionDelay: showDormantText && !timelineState.isReducedMotion ? "680ms" : "0ms",
              }}
            >
              Discover the experiences, ideas and work behind my journey in data engineering and analytics.
            </p>
          </div>

          {/* Identity Presentation & Initial Interaction Prompt Beneath the Cosmic Brain */}
          <div className="fixed inset-x-0 bottom-6 mx-auto flex max-w-3xl flex-col items-center px-6 text-center sm:bottom-8 md:bottom-10">
            <div
              className={`flex flex-col items-center transition-all ease-out ${
                showDormantText
                  ? "opacity-100 translate-y-0 duration-700"
                  : "opacity-0 translate-y-2 duration-500"
              }`}
              style={{
                transitionDelay: showDormantText && !timelineState.isReducedMotion ? "500ms" : "0ms",
              }}
            >
              <p className="text-lg font-medium tracking-[0.26em] text-[#F8FAFC] uppercase sm:text-xl md:text-[24px] drop-shadow-[0_2px_12px_rgba(4,7,20,0.8)]">
                {PORTFOLIO_DATA.identity.name}
              </p>

              <div className="mt-2 flex items-center gap-4">
                <span aria-hidden="true" className="hidden h-px w-10 bg-white/35 sm:block" />
                <p className="text-[11px] font-normal tracking-[0.32em] text-[#D4D4D8] uppercase sm:text-xs md:text-[13px]">
                  {PORTFOLIO_DATA.identity.role}
                </p>
                <span aria-hidden="true" className="hidden h-px w-10 bg-white/35 sm:block" />
              </div>
            </div>

            {webglAvailable && (
              <div
                className={`mt-4 flex flex-col items-center gap-1 transition-all ease-out ${
                  showDormantText
                    ? "opacity-100 translate-y-0 duration-700"
                    : "opacity-0 translate-y-2 duration-300"
                }`}
                style={{
                  transitionDelay:
                    showDormantText && !timelineState.isReducedMotion ? "880ms" : "0ms",
                }}
              >
                <span
                  className="px-4 py-0.5 font-mono text-[10px] font-semibold tracking-[0.28em] text-[#FDE68A] uppercase sm:text-[11px]"
                  style={{
                    background:
                      "radial-gradient(ellipse at center, rgba(4, 7, 20, 0.58) 0%, rgba(4, 7, 20, 0) 74%)",
                    textShadow:
                      "0 1px 6px rgba(4, 7, 20, 0.98), 0 2px 16px rgba(4, 7, 20, 0.95)",
                  }}
                >
                  THE MIND AWAITS
                </span>
                <span
                  className="px-5 py-0.5 font-mono text-[10px] font-medium tracking-[0.2em] text-white/90 uppercase sm:text-[11px]"
                  style={{
                    textShadow:
                      "0 1px 6px rgba(4, 7, 20, 0.98), 0 2px 16px rgba(4, 7, 20, 0.95)",
                  }}
                >
                  Click the brain to reveal three pathways.
                </span>
              </div>
            )}

            {webglAvailable && showDormantText && (
              <button
                type="button"
                aria-label="The mind awaits. Click to reveal three pathways."
                onClick={() => brainControlsRef.current?.activateBrain()}
                className="pointer-events-auto sr-only focus:not-sr-only focus:fixed focus:bottom-4 focus:left-1/2 focus:-translate-x-1/2 focus:z-30 focus:rounded focus:bg-[#040714]/90 focus:px-4 focus:py-2 focus:font-mono focus:text-xs focus:tracking-[0.2em] focus:text-white focus:uppercase focus:outline-none focus:ring-1 focus:ring-white/60"
              >
                THE MIND AWAITS — REVEAL THREE PATHWAYS
              </button>
            )}

            {webglAvailable && (
              <p
                className={`mt-2.5 font-mono text-[9px] tracking-[0.14em] text-white/40 transition-opacity ease-out ${
                  showDormantText ? "opacity-100 duration-700" : "opacity-0 duration-300"
                }`}
                style={{
                  transitionDelay: showDormantText && !timelineState.isReducedMotion ? "880ms" : "0ms",
                }}
              >
                Anatomy: Z-Anatomy / BodyParts3D (CC BY-SA 4.0)
              </p>
            )}
          </div>

          {/* Final Milestone 3A Refinement: Upper-Left Guidance beneath 03 // DESCENT INTO THE MIND */}
          <div
            aria-hidden={!showPathwayLabels}
            className={`pointer-events-none fixed left-6 top-12 z-20 flex max-w-[260px] flex-col items-start text-left transition-all duration-700 ease-out md:left-12 md:top-13 lg:max-w-[290px] ${
              showPathwayLabels
                ? "opacity-100 translate-y-0"
                : "opacity-0 -translate-y-1"
            }`}
            style={{
              background:
                "radial-gradient(ellipse at 25% 50%, rgba(4, 7, 20, 0.56) 0%, rgba(4, 7, 20, 0) 78%)",
            }}
          >
            <p className="text-xs font-semibold tracking-[0.22em] text-[#F8FAFC] uppercase sm:text-[13px] drop-shadow-[0_2px_12px_rgba(4,7,20,0.98)]">
              CHOOSE YOUR PATHWAY
            </p>
            <p className="mt-1 text-xs font-normal leading-snug tracking-[0.02em] text-[#E2E8F0] sm:text-[13px] drop-shadow-[0_1px_10px_rgba(4,7,20,0.98)]">
              Select any pathway to enter immediately.
            </p>
            <p className="mt-1.5 font-mono text-[9px] tracking-[0.16em] text-[#CBD5E1]/90 uppercase sm:text-[10px] drop-shadow-[0_1px_10px_rgba(4,7,20,0.98)]">
              <span className="text-[#E07A38]">COPPER: RAW FOUNDATION</span> ·{" "}
              <span className="text-[#7DD3FC]">CYAN: STRUCTURED THINKING</span> ·{" "}
              <span className="text-[#FBBF24]">GOLD: INTELLIGENCE &amp; OUTPUT</span>
            </p>
          </div>

          {/* Milestone 2 + 3A: Integrated Selectable Triangular Pathway Labels & Descriptions */}
          {showPathwayLabels && (
            <div className="fixed inset-x-4 bottom-3 flex flex-col gap-1.5 sm:contents">
              {pathwayEndpoints.map((ep) => {
                const meta = PATHWAY_META[ep.id];
                const isLower = ep.id === "intelligence-output";
                const isLeft = ep.id === "raw-foundation";
                const isRight = ep.id === "structured-thinking";
                const isSelected = selectedPathwayId === ep.id;
                const isHovered = hoveredPathwayId === ep.id;
                const isHighlighted = isSelected || isHovered;
                const hasAnyActive =
                  selectedPathwayId !== null || hoveredPathwayId !== null;
                const isReceded = hasAnyActive && !isHighlighted;

                const cssVars = isLower
                  ? ({
                      "--ep-left": `${ep.x}px`,
                      "--ep-top": `min(calc(100vh - 122px), ${ep.y + 12}px)`,
                      "--ep-tx": "-50%",
                    } as React.CSSProperties)
                  : isLeft
                    ? ({
                        "--ep-left": `max(20px, ${ep.x - 42}px)`,
                        "--ep-top": `max(150px, ${ep.y + 18}px)`,
                        "--ep-tx": "0%",
                      } as React.CSSProperties)
                    : ({
                        "--ep-left": `min(calc(100vw - 20px), ${ep.x + 42}px)`,
                        "--ep-top": `max(150px, ${ep.y + 18}px)`,
                        "--ep-tx": "-100%",
                      } as React.CSSProperties);

                return (
                  <button
                    key={ep.id}
                    type="button"
                    data-pathway-id={ep.id}
                    aria-label={`${meta.number} ${ep.label}. ${meta.category}. ${meta.description}`}
                    aria-pressed={isSelected}
                    onClick={() => {
                      brainControlsRef.current?.enterSelectedPathway(ep.id);
                    }}
                    onMouseEnter={() => brainControlsRef.current?.hoverPathway(ep.id)}
                    onMouseLeave={() => brainControlsRef.current?.hoverPathway(null)}
                    onFocus={() => brainControlsRef.current?.hoverPathway(ep.id)}
                    onBlur={() => brainControlsRef.current?.hoverPathway(null)}
                    className={`pointer-events-auto cursor-pointer rounded px-2.5 py-1.5 transition-all duration-300 ease-out focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white/80 sm:fixed sm:[left:var(--ep-left)] sm:[top:var(--ep-top)] sm:[transform:translateX(var(--ep-tx))] ${
                      isLower
                        ? "sm:max-w-[390px] sm:text-center"
                        : isRight
                          ? "sm:max-w-[195px] lg:max-w-[275px] sm:text-right"
                          : "sm:max-w-[195px] lg:max-w-[275px] sm:text-left"
                    } text-left ${isReceded ? "opacity-45" : "opacity-100"}`}
                    style={{
                      ...cssVars,
                      background: isLower
                        ? isHighlighted
                          ? "radial-gradient(ellipse at center, rgba(4, 7, 20, 0.74) 0%, rgba(4, 7, 20, 0.42) 52%, rgba(4, 7, 20, 0) 80%)"
                          : "radial-gradient(ellipse at center, rgba(4, 7, 20, 0.66) 0%, rgba(4, 7, 20, 0.34) 52%, rgba(4, 7, 20, 0) 80%)"
                        : isHighlighted
                          ? "radial-gradient(ellipse at center, rgba(4, 7, 20, 0.58) 0%, rgba(4, 7, 20, 0) 78%)"
                          : "radial-gradient(ellipse at center, rgba(4, 7, 20, 0.38) 0%, rgba(4, 7, 20, 0) 78%)",
                    }}
                  >
                    <span
                      className={`flex flex-col gap-1 ${
                        isLower
                          ? "sm:items-center"
                          : isRight
                            ? "sm:items-end"
                            : "sm:items-start"
                      } items-start`}
                    >
                      <span className="flex items-center gap-2">
                        <span
                          className="rounded-full transition-all duration-300"
                          style={{
                            width: isHighlighted ? "7px" : "6px",
                            height: isHighlighted ? "7px" : "6px",
                            backgroundColor: ep.accentHex,
                            boxShadow: isHighlighted
                              ? `0 0 12px ${ep.accentHex}`
                              : `0 0 6px ${ep.accentHex}`,
                          }}
                        />
                        <span
                          className="font-mono text-[11px] font-semibold tracking-[0.2em] sm:text-xs"
                          style={{ color: ep.accentHex }}
                        >
                          {meta.number}
                        </span>
                        <span
                          className={`whitespace-nowrap font-mono text-xs tracking-[0.2em] uppercase sm:text-[13px] transition-all duration-300 ${
                            isHighlighted
                              ? "font-semibold text-white"
                              : "font-semibold text-[#F8FAFC]"
                          }`}
                          style={{
                            textShadow: isHighlighted
                              ? `0 0 14px ${ep.accentHex}88, 0 2px 12px rgba(4,7,20,0.98)`
                              : "0 2px 12px rgba(4,7,20,0.98)",
                          }}
                        >
                          {ep.label}
                        </span>
                      </span>

                      <span className="font-mono text-[9px] font-medium tracking-[0.18em] text-[#CBD5E1] uppercase sm:text-[10px] drop-shadow-[0_1px_10px_rgba(4,7,20,0.98)]">
                        {meta.category}
                      </span>

                      <span
                        className={`text-xs leading-[1.45] transition-colors duration-300 sm:text-[13.5px] lg:text-[14.5px] ${
                          isHighlighted ? "text-white" : "text-[#F1F5F9]"
                        }`}
                        style={{
                          textShadow:
                            "0 1px 10px rgba(4,7,20,0.98), 0 2px 18px rgba(4,7,20,0.95)",
                        }}
                      >
                        {meta.description}
                      </span>

                      <span
                        aria-hidden="true"
                        className="mt-0.5 h-px transition-all duration-300"
                        style={{
                          width: isSelected ? "100%" : isHovered ? "65%" : "0%",
                          backgroundColor: ep.accentHex,
                          opacity: isHighlighted ? 0.9 : 0,
                        }}
                      />

                      <span
                        className="mt-0.5 font-mono text-[9px] font-semibold tracking-[0.2em] uppercase transition-opacity duration-200 sm:text-[10px]"
                        style={{
                          color: ep.accentHex,
                          opacity: isHighlighted ? 1 : 0.72,
                        }}
                      >
                        ENTER PATHWAY →
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Milestone 3B + 3C + 4A + 4B + 4C: Destination Gateway Arrival (when not in a full chamber) */}
          {showGatewayArrival &&
            arrivedMeta &&
            !isRawFoundationActive &&
            !isStructuredThinkingActive &&
            !isIntelligenceOutputActive && (
            <div className="pointer-events-none fixed inset-x-0 bottom-8 mx-auto flex max-w-md flex-col items-center px-6 text-center transition-opacity duration-700 ease-out sm:bottom-10">
              <span
                className="font-mono text-[10px] font-semibold tracking-[0.26em] uppercase sm:text-[11px]"
                style={{ color: arrivedMeta.accentHex }}
              >
                {arrivedMeta.number} // {arrivedMeta.title}
              </span>
              <p className="mt-1.5 font-mono text-[11px] tracking-[0.24em] text-[#F8FAFC]/90 uppercase sm:text-xs drop-shadow-[0_2px_12px_rgba(4,7,20,0.98)]">
                DESTINATION GATEWAY REACHED
              </p>
              <button
                type="button"
                aria-label="Return to the central brain"
                onClick={() => brainControlsRef.current?.returnToBrain()}
                className="pointer-events-auto mt-5 cursor-pointer rounded px-4 py-2 font-mono text-[11px] font-medium tracking-[0.24em] text-[#F8FAFC] uppercase transition-all duration-300 hover:text-white focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white/80 sm:text-xs"
                style={{
                  background:
                    "radial-gradient(ellipse at center, rgba(4, 7, 20, 0.65) 0%, rgba(4, 7, 20, 0) 78%)",
                  textShadow: "0 2px 12px rgba(4,7,20,0.98)",
                }}
              >
                ← RETURN TO THE MIND
              </button>
            </div>
          )}

          {/* Milestone 4A: 01 — RAW FOUNDATION Immersive Destination UI */}
          {isRawFoundationActive && (
            <>
              {/* Chamber Location Header */}
              <div className="pointer-events-none fixed left-6 top-16 z-20 flex max-w-xs flex-col items-start text-left md:left-12 md:top-16">
                <span className="font-mono text-[10px] font-semibold tracking-[0.26em] text-[#E07A38] uppercase sm:text-[11px]">
                  01 // RAW FOUNDATION
                </span>
                {!selectedInstallationData && (
                  <p className="mt-1 font-mono text-[10px] tracking-[0.18em] text-[#CBD5E1]/85 uppercase sm:text-[11px] drop-shadow-[0_1px_10px_rgba(4,7,20,0.98)]">
                    SELECT AN INSTALLATION TO EXPLORE
                  </p>
                )}
              </div>

              {/* Four Interactive Installation Anchors (hidden while reading an installation interface) */}
              {!selectedInstallationData && (
                <div className="fixed inset-x-4 bottom-20 grid grid-cols-2 gap-2 sm:contents">
                  {installationAnchors.map((inst) => {
                    const isHovered = hoveredInstallationId === inst.id;
                    return (
                      <button
                        key={inst.id}
                        type="button"
                        data-installation-id={inst.id}
                        aria-label={`${inst.number} ${inst.title}. ${inst.shortDescription}`}
                        onClick={() =>
                          brainControlsRef.current?.selectInstallation(inst.id)
                        }
                        onMouseEnter={() =>
                          brainControlsRef.current?.hoverInstallation(inst.id)
                        }
                        onMouseLeave={() =>
                          brainControlsRef.current?.hoverInstallation(null)
                        }
                        onFocus={() =>
                          brainControlsRef.current?.hoverInstallation(inst.id)
                        }
                        onBlur={() =>
                          brainControlsRef.current?.hoverInstallation(null)
                        }
                        className="pointer-events-auto cursor-pointer rounded px-2.5 py-1.5 text-left transition-all duration-300 ease-out focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#FBBF24]/80 sm:fixed sm:max-w-[210px] sm:-translate-x-1/2 sm:-translate-y-full sm:text-center"
                        style={
                          {
                            "--inst-left": `${inst.x}px`,
                            "--inst-top": `${inst.y}px`,
                            left: "var(--inst-left)",
                            top: "var(--inst-top)",
                            background: isHovered
                              ? "radial-gradient(ellipse at center, rgba(18, 14, 11, 0.78) 0%, rgba(18, 14, 11, 0) 80%)"
                              : "radial-gradient(ellipse at center, rgba(18, 14, 11, 0.56) 0%, rgba(18, 14, 11, 0) 80%)",
                          } as React.CSSProperties
                        }
                      >
                        <span className="flex flex-col items-start gap-0.5 sm:items-center">
                          <span className="flex items-center gap-1.5">
                            <span
                              className="h-1.5 w-1.5 rounded-full transition-transform duration-300"
                              style={{
                                backgroundColor: "#E07A38",
                                boxShadow: isHovered
                                  ? "0 0 12px #FBBF24"
                                  : "0 0 6px #E07A38",
                                transform: isHovered ? "scale(1.3)" : "scale(1)",
                              }}
                            />
                            <span className="font-mono text-[10px] font-semibold tracking-[0.2em] text-[#E07A38]">
                              {inst.number}
                            </span>
                            <span className="font-mono text-[11px] font-semibold tracking-[0.18em] text-[#F8FAFC] uppercase">
                              {inst.title}
                            </span>
                          </span>
                          <span
                            className={`text-[11px] leading-snug text-[#E2E8F0] transition-opacity duration-300 hidden sm:block ${
                              isHovered ? "opacity-100" : "opacity-75"
                            }`}
                            style={{
                              textShadow: "0 1px 10px rgba(4,7,20,0.98)",
                            }}
                          >
                            {inst.shortDescription}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* 2D Semantic Information Interface for Selected Installation */}
              {selectedInstallationData && (
                <article
                  aria-label={`${selectedInstallationData.number} ${selectedInstallationData.title}`}
                  className="pointer-events-auto fixed inset-x-4 top-24 z-30 mx-auto max-w-lg rounded-lg border border-[#E07A38]/30 bg-[#120e0b]/90 p-6 text-left text-[#F8FAFC] shadow-2xl backdrop-blur-md transition-all duration-300 sm:inset-x-auto sm:right-10 sm:top-1/2 sm:w-[440px] sm:-translate-y-1/2 md:right-14 md:p-7"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="font-mono text-[10px] font-semibold tracking-[0.24em] text-[#E07A38] uppercase">
                        01 // RAW FOUNDATION · {selectedInstallationData.number}{" "}
                        {selectedInstallationData.subtitle}
                      </p>
                      <h2 className="mt-1.5 text-xl font-semibold tracking-[0.14em] text-white uppercase sm:text-2xl">
                        {selectedInstallationData.title}
                      </h2>
                    </div>
                    <button
                      type="button"
                      aria-label="Close installation details"
                      onClick={() => brainControlsRef.current?.closeInstallation()}
                      className="cursor-pointer rounded border border-white/15 px-2.5 py-1 font-mono text-[10px] tracking-[0.2em] text-[#E2E8F0] uppercase transition-colors hover:border-[#E07A38]/60 hover:text-white focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#FBBF24]"
                    >
                      CLOSE
                    </button>
                  </div>

                  <p className="mt-4 text-sm leading-relaxed text-[#E2E8F0]">
                    {selectedInstallationData.lead}
                  </p>

                  <dl className="mt-5 space-y-3 border-t border-white/10 pt-4">
                    {selectedInstallationData.highlights.map((item) => (
                      <div key={item.label} className="flex flex-col gap-0.5">
                        <dt className="font-mono text-[10px] tracking-[0.2em] text-[#FBBF24]/90 uppercase">
                          {item.label}
                        </dt>
                        <dd className="text-sm font-medium text-white">
                          {item.href ? (
                            <a
                              href={item.href}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 rounded-sm underline decoration-[#E07A38]/55 underline-offset-4 transition-colors duration-200 hover:text-[#FBBF24] hover:decoration-[#FBBF24] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#FBBF24]"
                            >
                              <span>{item.value}</span>
                              <span
                                aria-hidden="true"
                                className="font-mono text-[11px] text-[#E07A38]"
                              >
                                ↗
                              </span>
                            </a>
                          ) : (
                            item.value
                          )}
                        </dd>
                      </div>
                    ))}
                  </dl>

                  {selectedInstallationData.notes.length > 0 && (
                    <ul className="mt-4 space-y-2 border-t border-white/10 pt-4 text-xs leading-relaxed text-[#CBD5E1] sm:text-[13px]">
                      {selectedInstallationData.notes.map((note) => (
                        <li key={note} className="flex items-start gap-2">
                          <span
                            aria-hidden="true"
                            className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[#E07A38]"
                          />
                          <span>{note}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </article>
              )}

              {/* Preserved Milestone 3C Return Control (always accessible inside Raw Foundation) */}
              <div className="pointer-events-none fixed inset-x-0 bottom-5 z-30 flex justify-center px-6 sm:bottom-7">
                <button
                  type="button"
                  aria-label="Return to the central brain"
                  onClick={() => brainControlsRef.current?.returnToBrain()}
                  className="pointer-events-auto cursor-pointer rounded px-4 py-2 font-mono text-[11px] font-medium tracking-[0.24em] text-[#F8FAFC] uppercase transition-all duration-300 hover:text-white focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white/80 sm:text-xs"
                  style={{
                    background:
                      "radial-gradient(ellipse at center, rgba(18, 14, 11, 0.78) 0%, rgba(18, 14, 11, 0) 78%)",
                    textShadow: "0 2px 12px rgba(4,7,20,0.98)",
                  }}
                >
                  ← RETURN TO THE MIND
                </button>
              </div>
            </>
          )}

          {/* Milestone 4B: 02 — STRUCTURED THINKING Crystalline Data Environment UI */}
          {isStructuredThinkingActive && (
            <>
              {/* Chamber Location Header */}
              <div className="pointer-events-none fixed left-6 top-16 z-20 flex max-w-xs flex-col items-start text-left md:left-12 md:top-16">
                <span className="font-mono text-[10px] font-semibold tracking-[0.26em] text-[#7DD3FC] uppercase sm:text-[11px]">
                  02 // STRUCTURED THINKING
                </span>
                {!selectedStructuredData && (
                  <p className="mt-1 font-mono text-[10px] tracking-[0.18em] text-[#CBD5E1]/85 uppercase sm:text-[11px] drop-shadow-[0_1px_10px_rgba(4,7,20,0.98)]">
                    EXPLORE CENTRAL STRUCTURE OR INSTALLATIONS
                  </p>
                )}
              </div>

              {/* Central Structure + 4 Installation Anchors */}
              {!selectedStructuredData && (
                <div className="fixed inset-x-4 bottom-16 grid grid-cols-2 gap-1.5 sm:contents">
                  {structuredAnchors.map((target) => {
                    const isHovered = hoveredStructuredId === target.id;
                    return (
                      <button
                        key={target.id}
                        type="button"
                        data-structured-id={target.id}
                        aria-label={`${target.number} ${target.title}. ${target.shortDescription}`}
                        onClick={() =>
                          brainControlsRef.current?.selectStructuredTarget(
                            target.id
                          )
                        }
                        onMouseEnter={() =>
                          brainControlsRef.current?.hoverStructuredTarget(
                            target.id
                          )
                        }
                        onMouseLeave={() =>
                          brainControlsRef.current?.hoverStructuredTarget(null)
                        }
                        onFocus={() =>
                          brainControlsRef.current?.hoverStructuredTarget(
                            target.id
                          )
                        }
                        onBlur={() =>
                          brainControlsRef.current?.hoverStructuredTarget(null)
                        }
                        className={`pointer-events-auto cursor-pointer rounded px-2.5 py-1.5 text-left transition-all duration-300 ease-out focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#7DD3FC]/80 sm:fixed sm:max-w-[215px] sm:-translate-x-1/2 sm:-translate-y-full sm:text-center ${
                          target.isCentral ? "col-span-2" : ""
                        }`}
                        style={
                          {
                            "--st-left": `${target.x}px`,
                            "--st-top": `${target.y}px`,
                            left: "var(--st-left)",
                            top: "var(--st-top)",
                            background: isHovered
                              ? "radial-gradient(ellipse at center, rgba(11, 16, 23, 0.82) 0%, rgba(11, 16, 23, 0) 80%)"
                              : "radial-gradient(ellipse at center, rgba(11, 16, 23, 0.58) 0%, rgba(11, 16, 23, 0) 80%)",
                          } as React.CSSProperties
                        }
                      >
                        <span className="flex flex-col items-start gap-0.5 sm:items-center">
                          <span className="flex items-center gap-1.5">
                            <span
                              className="h-1.5 w-1.5 rounded-full transition-transform duration-300"
                              style={{
                                backgroundColor: target.isCentral
                                  ? "#E0F2FE"
                                  : "#7DD3FC",
                                boxShadow: isHovered
                                  ? "0 0 12px #38BDF8"
                                  : "0 0 6px #7DD3FC",
                                transform: isHovered
                                  ? "scale(1.3)"
                                  : "scale(1)",
                              }}
                            />
                            <span className="font-mono text-[10px] font-semibold tracking-[0.2em] text-[#7DD3FC]">
                              {target.number}
                            </span>
                            <span className="font-mono text-[11px] font-semibold tracking-[0.16em] text-[#F8FAFC] uppercase">
                              {target.title}
                            </span>
                          </span>
                          <span
                            className={`hidden text-[11px] leading-snug text-[#E2E8F0] transition-opacity duration-300 sm:block ${
                              isHovered ? "opacity-100" : "opacity-75"
                            }`}
                            style={{
                              textShadow: "0 1px 10px rgba(4,7,20,0.98)",
                            }}
                          >
                            {target.shortDescription}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* 2D Semantic Information Interface for Selected Structured Thinking Target */}
              {selectedStructuredData && (
                <article
                  aria-label={`${selectedStructuredData.number} ${selectedStructuredData.title}`}
                  className="pointer-events-auto fixed inset-x-4 top-20 z-30 mx-auto max-h-[68vh] max-w-lg overflow-y-auto rounded-lg border border-[#7DD3FC]/30 bg-[#0b1017]/92 p-5 text-left text-[#F8FAFC] shadow-2xl backdrop-blur-md transition-all duration-300 sm:inset-x-auto sm:right-10 sm:top-1/2 sm:max-h-[76vh] sm:w-[460px] sm:-translate-y-1/2 md:right-14 md:p-6"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="font-mono text-[10px] font-semibold tracking-[0.24em] text-[#7DD3FC] uppercase">
                        02 // STRUCTURED THINKING ·{" "}
                        {selectedStructuredData.number}{" "}
                        {selectedStructuredData.subtitle}
                      </p>
                      <h2 className="mt-1.5 text-xl font-semibold tracking-[0.14em] text-white uppercase sm:text-2xl">
                        {selectedStructuredData.title}
                      </h2>
                    </div>
                    <button
                      type="button"
                      aria-label="Close structured thinking details"
                      onClick={() =>
                        brainControlsRef.current?.closeStructuredTarget()
                      }
                      className="cursor-pointer rounded border border-white/15 px-2.5 py-1 font-mono text-[10px] tracking-[0.2em] text-[#E2E8F0] uppercase transition-colors hover:border-[#7DD3FC]/60 hover:text-white focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#7DD3FC]"
                    >
                      CLOSE
                    </button>
                  </div>

                  <p className="mt-3 text-sm leading-relaxed text-[#E2E8F0]">
                    {selectedStructuredData.lead}
                  </p>

                  {/* 01 Technical Toolkit Categories */}
                  {selectedStructuredData.toolkitCategories && (
                    <div className="mt-4 space-y-4 border-t border-white/10 pt-4">
                      {selectedStructuredData.toolkitCategories.map((cat) => (
                        <div key={cat.category}>
                          <h3 className="font-mono text-[10px] font-semibold tracking-[0.2em] text-[#7DD3FC] uppercase">
                            {cat.category}
                          </h3>
                          <ul className="mt-2 space-y-2">
                            {cat.items.map((tech) => (
                              <li
                                key={tech.name}
                                className="rounded border border-white/5 bg-white/[0.03] px-3 py-2"
                              >
                                <p className="text-xs font-semibold tracking-[0.06em] text-white sm:text-[13px]">
                                  {tech.name}
                                </p>
                                <p className="mt-0.5 text-xs text-[#CBD5E1]">
                                  {tech.usage}
                                </p>
                                <p className="mt-0.5 font-mono text-[10px] text-[#94A3B8]">
                                  {tech.context}
                                </p>
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* 02 Data Engineering — Interactive 5-Stage Pipeline */}
                  {selectedStructuredData.pipelineStages && (
                    <div className="mt-4 border-t border-white/10 pt-4">
                      <p className="font-mono text-[10px] tracking-[0.2em] text-[#94A3B8] uppercase">
                        SELECT A PIPELINE STAGE TO INSPECT
                      </p>
                      <div className="mt-2.5 flex flex-col gap-2">
                        {selectedStructuredData.pipelineStages.map(
                          (stage, idx) => {
                            const isStageOpen = activePipelineStageIdx === idx;
                            return (
                              <div
                                key={stage.id}
                                className={`rounded border transition-colors ${
                                  isStageOpen
                                    ? "border-[#7DD3FC]/60 bg-[#38bdf8]/10"
                                    : "border-white/10 bg-white/[0.02]"
                                }`}
                              >
                                <button
                                  type="button"
                                  data-pipeline-stage={stage.id}
                                  aria-expanded={isStageOpen}
                                  onClick={() => {
                                    const nextIdx = isStageOpen ? null : idx;
                                    setActivePipelineStageIdx(nextIdx);
                                    brainControlsRef.current?.setActivePipelineStage(
                                      nextIdx
                                    );
                                  }}
                                  className="flex w-full cursor-pointer items-center justify-between px-3 py-2 text-left focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#7DD3FC]"
                                >
                                  <span className="flex items-center gap-2.5">
                                    <span className="font-mono text-[10px] font-semibold text-[#7DD3FC]">
                                      {stage.step}
                                    </span>
                                    <span className="font-mono text-xs font-semibold tracking-[0.14em] text-white uppercase">
                                      {stage.title}
                                    </span>
                                  </span>
                                  <span className="font-mono text-[10px] text-[#7DD3FC]">
                                    {isStageOpen ? "−" : "+"}
                                  </span>
                                </button>
                                {isStageOpen && (
                                  <div className="border-t border-white/10 px-3 py-2.5 text-xs leading-relaxed text-[#E2E8F0]">
                                    <p className="font-medium text-white">
                                      {stage.summary}
                                    </p>
                                    <p className="mt-1 text-[#CBD5E1]">
                                      {stage.details}
                                    </p>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setActivePipelineStageIdx(null);
                                        brainControlsRef.current?.setActivePipelineStage(
                                          null
                                        );
                                      }}
                                      className="mt-2 cursor-pointer font-mono text-[10px] tracking-[0.18em] text-[#7DD3FC] uppercase hover:text-white focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#7DD3FC]"
                                    >
                                      ← BACK TO PIPELINE
                                    </button>
                                  </div>
                                )}
                              </div>
                            );
                          }
                        )}
                      </div>
                    </div>
                  )}

                  {/* 04 Engineering Approach — 5-Step Sequence */}
                  {selectedStructuredData.approachSteps && (
                    <ol className="mt-4 space-y-2.5 border-t border-white/10 pt-4">
                      {selectedStructuredData.approachSteps.map((st) => (
                        <li
                          key={st.step}
                          className="rounded border border-white/10 bg-white/[0.02] px-3 py-2.5"
                        >
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-[10px] font-semibold text-[#7DD3FC]">
                              {st.step}
                            </span>
                            <span className="font-mono text-xs font-semibold tracking-[0.12em] text-white uppercase">
                              {st.title}
                            </span>
                          </div>
                          <p className="mt-1 text-xs leading-relaxed text-[#CBD5E1]">
                            {st.detail}
                          </p>
                        </li>
                      ))}
                    </ol>
                  )}

                  {/* Central Structure & 03 Analytics Bullets */}
                  {selectedStructuredData.bullets && (
                    <dl className="mt-4 space-y-3 border-t border-white/10 pt-4">
                      {selectedStructuredData.bullets.map((b) => (
                        <div key={b.label} className="flex flex-col gap-0.5">
                          <dt className="font-mono text-[10px] font-semibold tracking-[0.18em] text-[#7DD3FC] uppercase">
                            {b.label}
                          </dt>
                          <dd className="text-xs leading-relaxed text-[#E2E8F0] sm:text-[13px]">
                            {b.text}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  )}
                </article>
              )}

              {/* Preserved Milestone 3C Return Control (always accessible inside Structured Thinking) */}
              <div className="pointer-events-none fixed inset-x-0 bottom-5 z-30 flex justify-center px-6 sm:bottom-7">
                <button
                  type="button"
                  aria-label="Return to the central brain"
                  onClick={() => brainControlsRef.current?.returnToBrain()}
                  className="pointer-events-auto cursor-pointer rounded px-4 py-2 font-mono text-[11px] font-medium tracking-[0.24em] text-[#F8FAFC] uppercase transition-all duration-300 hover:text-white focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white/80 sm:text-xs"
                  style={{
                    background:
                      "radial-gradient(ellipse at center, rgba(11, 16, 23, 0.8) 0%, rgba(11, 16, 23, 0) 78%)",
                    textShadow: "0 2px 12px rgba(4,7,20,0.98)",
                  }}
                >
                  ← RETURN TO THE MIND
                </button>
              </div>
            </>
          )}

          {/* Milestone 4C.2-A: 03 — INTELLIGENCE & OUTPUT Light Editorial Portfolio */}
          {isIntelligenceOutputActive && (
            <IntelligencePortfolioShell
              onReturnToGateway={onReturnToGateway}
              onReturnToBrain={() => brainControlsRef.current?.returnToBrain()}
            />
          )}
        </section>
      </main>
    </div>
  );
}
