import { useEffect, useRef, useState } from "react";
import {
  BrainExperienceEngine,
  type BrainInteractionState,
  type PathwayNavigationState,
} from "../engine/BrainExperienceEngine";
import type {
  RawFoundationInstallationId,
  StructuredThinkingTargetId,
} from "../data/portfolioData";
import type { InstallationScreenAnchor } from "../engine/scenes/CopperChamber";
import type { StructuredTargetAnchor } from "../engine/scenes/CyanChamber";
import type {
  PathwayId,
  PathwayScreenEndpoint,
} from "../engine/scenes/ParticleHighways";
import type { TimelineController } from "../engine/TimelineController";

export interface BrainCanvasControls {
  activateBrain: () => boolean;
  hoverPathway: (id: PathwayId | null) => void;
  selectPathway: (id: PathwayId | null) => boolean;
  enterSelectedPathway: (id?: PathwayId) => boolean;
  returnToBrain: () => boolean;
  hoverInstallation: (id: RawFoundationInstallationId | null) => void;
  selectInstallation: (id: RawFoundationInstallationId) => boolean;
  closeInstallation: () => boolean;
  hoverStructuredTarget: (id: StructuredThinkingTargetId | null) => void;
  selectStructuredTarget: (id: StructuredThinkingTargetId) => boolean;
  closeStructuredTarget: () => boolean;
  setActivePipelineStage: (stageIndex: number | null) => void;
}

interface ExperienceCanvasProps {
  timeline: TimelineController;
  onWebGLUnavailable?: () => void;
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
  onEngineReady?: (controls: BrainCanvasControls | null) => void;
}

function isWebGLSupported(): boolean {
  try {
    const testCanvas = document.createElement("canvas");
    return Boolean(
      window.WebGLRenderingContext &&
        (testCanvas.getContext("webgl2") || testCanvas.getContext("webgl"))
    );
  } catch {
    return false;
  }
}

/**
 * Mounts the single fixed Three.js WebGL canvas and manages engine lifecycle.
 * Falls back gracefully if WebGL initialization fails or context is lost.
 */
export function ExperienceCanvas({
  timeline,
  onWebGLUnavailable,
  onBrainStateChange,
  onPathwayEndpoints,
  onPathwayHoverChange,
  onPathwaySelectChange,
  onPathwayNavigationChange,
  onInstallationAnchors,
  onInstallationHoverChange,
  onInstallationSelectChange,
  onStructuredAnchors,
  onStructuredHoverChange,
  onStructuredSelectChange,
  onEngineReady,
}: ExperienceCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const onWebGLUnavailableRef = useRef(onWebGLUnavailable);
  const onBrainStateChangeRef = useRef(onBrainStateChange);
  const onPathwayEndpointsRef = useRef(onPathwayEndpoints);
  const onPathwayHoverChangeRef = useRef(onPathwayHoverChange);
  const onPathwaySelectChangeRef = useRef(onPathwaySelectChange);
  const onPathwayNavigationChangeRef = useRef(onPathwayNavigationChange);
  const onInstallationAnchorsRef = useRef(onInstallationAnchors);
  const onInstallationHoverChangeRef = useRef(onInstallationHoverChange);
  const onInstallationSelectChangeRef = useRef(onInstallationSelectChange);
  const onStructuredAnchorsRef = useRef(onStructuredAnchors);
  const onStructuredHoverChangeRef = useRef(onStructuredHoverChange);
  const onStructuredSelectChangeRef = useRef(onStructuredSelectChange);
  const onEngineReadyRef = useRef(onEngineReady);
  const [webglFailed, setWebglFailed] = useState(false);

  useEffect(() => {
    onWebGLUnavailableRef.current = onWebGLUnavailable;
  }, [onWebGLUnavailable]);

  useEffect(() => {
    onBrainStateChangeRef.current = onBrainStateChange;
  }, [onBrainStateChange]);

  useEffect(() => {
    onPathwayEndpointsRef.current = onPathwayEndpoints;
  }, [onPathwayEndpoints]);

  useEffect(() => {
    onPathwayHoverChangeRef.current = onPathwayHoverChange;
  }, [onPathwayHoverChange]);

  useEffect(() => {
    onPathwaySelectChangeRef.current = onPathwaySelectChange;
  }, [onPathwaySelectChange]);

  useEffect(() => {
    onPathwayNavigationChangeRef.current = onPathwayNavigationChange;
  }, [onPathwayNavigationChange]);

  useEffect(() => {
    onInstallationAnchorsRef.current = onInstallationAnchors;
  }, [onInstallationAnchors]);

  useEffect(() => {
    onInstallationHoverChangeRef.current = onInstallationHoverChange;
  }, [onInstallationHoverChange]);

  useEffect(() => {
    onInstallationSelectChangeRef.current = onInstallationSelectChange;
  }, [onInstallationSelectChange]);

  useEffect(() => {
    onStructuredAnchorsRef.current = onStructuredAnchors;
  }, [onStructuredAnchors]);

  useEffect(() => {
    onStructuredHoverChangeRef.current = onStructuredHoverChange;
  }, [onStructuredHoverChange]);

  useEffect(() => {
    onStructuredSelectChangeRef.current = onStructuredSelectChange;
  }, [onStructuredSelectChange]);

  useEffect(() => {
    onEngineReadyRef.current = onEngineReady;
  }, [onEngineReady]);

  useEffect(() => {
    if (!isWebGLSupported()) {
      setWebglFailed(true);
      onWebGLUnavailableRef.current?.();
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;

    let engine: BrainExperienceEngine | null = null;
    try {
      engine = new BrainExperienceEngine(canvas, timeline, {
        onContextLost: () => {
          setWebglFailed(true);
          onWebGLUnavailableRef.current?.();
        },
        onBrainStateChange: (state) => {
          onBrainStateChangeRef.current?.(state);
        },
        onPathwayEndpoints: (endpoints) => {
          onPathwayEndpointsRef.current?.(endpoints);
        },
        onPathwayHoverChange: (id) => {
          onPathwayHoverChangeRef.current?.(id);
        },
        onPathwaySelectChange: (id) => {
          onPathwaySelectChangeRef.current?.(id);
        },
        onPathwayNavigationChange: (state) => {
          onPathwayNavigationChangeRef.current?.(state);
        },
        onInstallationAnchors: (anchors) => {
          onInstallationAnchorsRef.current?.(anchors);
        },
        onInstallationHoverChange: (id) => {
          onInstallationHoverChangeRef.current?.(id);
        },
        onInstallationSelectChange: (id) => {
          onInstallationSelectChangeRef.current?.(id);
        },
        onStructuredAnchors: (anchors) => {
          onStructuredAnchorsRef.current?.(anchors);
        },
        onStructuredHoverChange: (id) => {
          onStructuredHoverChangeRef.current?.(id);
        },
        onStructuredSelectChange: (id) => {
          onStructuredSelectChangeRef.current?.(id);
        },
      });
      engine.start();
      onEngineReadyRef.current?.({
        activateBrain: () => engine?.activateBrain() ?? false,
        hoverPathway: (id) => engine?.hoverPathway(id),
        selectPathway: (id) => engine?.selectPathway(id) ?? false,
        enterSelectedPathway: (id) => engine?.enterSelectedPathway(id) ?? false,
        returnToBrain: () => engine?.returnToBrain() ?? false,
        hoverInstallation: (id) => engine?.hoverInstallation(id),
        selectInstallation: (id) => engine?.selectInstallation(id) ?? false,
        closeInstallation: () => engine?.closeInstallation() ?? false,
        hoverStructuredTarget: (id) => engine?.hoverStructuredTarget(id),
        selectStructuredTarget: (id) =>
          engine?.selectStructuredTarget(id) ?? false,
        closeStructuredTarget: () => engine?.closeStructuredTarget() ?? false,
        setActivePipelineStage: (stageIndex) =>
          engine?.setActivePipelineStage(stageIndex),
      });
    } catch {
      setWebglFailed(true);
      onWebGLUnavailableRef.current?.();
    }

    return () => {
      onEngineReadyRef.current?.(null);
      engine?.dispose();
    };
  }, [timeline]);

  if (webglFailed) {
    return null;
  }

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 z-0 h-full w-full pointer-events-none"
    />
  );
}
