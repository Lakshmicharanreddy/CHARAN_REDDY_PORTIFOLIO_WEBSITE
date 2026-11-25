import { useEffect, useRef, useState } from "react";
import { BrainExperienceEngine } from "../engine/BrainExperienceEngine";
import type { TimelineController } from "../engine/TimelineController";

interface ExperienceCanvasProps {
  timeline: TimelineController;
  onWebGLUnavailable?: () => void;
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
}: ExperienceCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);

  useEffect(() => {
    if (!isWebGLSupported()) {
      setWebglFailed(true);
      onWebGLUnavailable?.();
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;

    let engine: BrainExperienceEngine | null = null;
    try {
      engine = new BrainExperienceEngine(canvas, timeline, {
        onContextLost: () => {
          setWebglFailed(true);
          onWebGLUnavailable?.();
        },
      });
      engine.start();
    } catch {
      setWebglFailed(true);
      onWebGLUnavailable?.();
    }

    return () => {
      engine?.dispose();
    };
  }, [timeline, onWebGLUnavailable]);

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
