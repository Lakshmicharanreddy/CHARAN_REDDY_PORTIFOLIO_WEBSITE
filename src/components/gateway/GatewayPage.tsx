import { lazy, Suspense, useEffect, useState } from "react";

const GatewayPortalCanvas = lazy(() =>
  import("./GatewayPortalCanvas").then((mod) => ({
    default: mod.GatewayPortalCanvas,
  }))
);

interface GatewayPageProps {
  onNavigate: (path: "/experience" | "/intelligence-output") => void;
}

/**
 * THE THRESHOLD — Cinematic Desert & Sculptural Monolith Gateway at `/`.
 * Independent of ExperienceCanvas / BrainExperienceEngine.
 */
export function GatewayPage({ onNavigate }: GatewayPageProps) {
  const [portalFocused, setPortalFocused] = useState(false);
  const [entered, setEntered] = useState(false);
  const [pointerNdc, setPointerNdc] = useState({ x: 0, y: 0 });
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== "undefined"
      ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
      : false
  );

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    if (reducedMotion) {
      setEntered(true);
      return;
    }
    const raf = requestAnimationFrame(() => setEntered(true));
    return () => cancelAnimationFrame(raf);
  }, [reducedMotion]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reducedMotion || e.pointerType === "touch") return;
    const w = Math.max(window.innerWidth, 1);
    const h = Math.max(window.innerHeight, 1);
    setPointerNdc({
      x: (e.clientX / w) * 2 - 1,
      y: -((e.clientY / h) * 2 - 1),
    });
  };

  const revealClass = () =>
    reducedMotion
      ? "opacity-100 translate-y-0"
      : entered
      ? "opacity-100 translate-y-0 transition-all duration-400 ease-out"
      : "opacity-0 translate-y-1.5 transition-all duration-400 ease-out";

  return (
    <div
      data-gateway-page="active"
      data-gateway-reduced-motion={reducedMotion ? "true" : "false"}
      data-gateway-portal-focused={portalFocused ? "true" : "false"}
      onPointerMove={handlePointerMove}
      className="relative min-h-screen w-full overflow-x-hidden bg-[#172133] text-[#FAF8F4] selection:bg-[#FDE68A] selection:text-[#141416]"
    >
      {/* Full-Screen 3D Desert & Sculptural Gateway (dynamically code-split) */}
      <Suspense fallback={null}>
        <GatewayPortalCanvas
          portalFocused={portalFocused}
          reducedMotion={reducedMotion}
          pointerNdc={pointerNdc}
        />
      </Suspense>

      {/* Subtle Film Grain Overlay */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-10 opacity-[0.035]"
        style={{
          backgroundImage:
            "radial-gradient(rgba(255,255,255,0.8) 0.5px, transparent 0.5px)",
          backgroundSize: "3px 3px",
        }}
      />

      {/* Directional Readability Scrim (left on desktop, bottom on portrait/mobile) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-10 bg-gradient-to-t from-[#0E131D]/92 via-[#0E131D]/48 via-40% to-transparent lg:bg-gradient-to-r lg:from-[#0E131D]/82 lg:via-[#0E131D]/38 lg:via-45% lg:to-transparent"
      />

      {/* Foreground Left-Editorial Composition */}
      <div className="relative z-20 mx-auto flex min-h-screen max-w-7xl flex-col justify-between px-6 py-6 sm:px-10 sm:py-9 lg:px-14">
        {/* Minimal Upper Identity Mark */}
        <header className="flex items-center justify-between gap-4">
          <div className="font-mono text-[11px] font-semibold tracking-[0.26em] text-[#FDE68A]/95 uppercase">
            INSIDE THE MIND
          </div>
        </header>

        {/* Left Editorial Column (Desktop) / Compact Lower Composition (Tablet & Mobile) */}
        <main className="mt-auto pb-1 sm:pb-3 lg:my-auto lg:max-w-[440px] lg:pb-0">
          <div
            className={revealClass()}
            style={reducedMotion ? undefined : { transitionDelay: "0ms" }}
          >
            <span className="font-mono text-[11px] font-semibold tracking-[0.24em] text-[#E5D3B3] uppercase">
              INSIDE THE MIND
            </span>
          </div>

          <h1
            className={`mt-2 text-[1.7rem] leading-[1.08] font-semibold tracking-tight text-[#FFFDF9] sm:text-5xl lg:text-[2.95rem] lg:leading-[1.06] ${revealClass()}`}
            style={{
              textShadow: "0 2px 24px rgba(10, 12, 18, 0.78)",
              ...(reducedMotion ? {} : { transitionDelay: "60ms" }),
            }}
          >
            N. LAKSHMI
            <br />
            CHARAN REDDY
          </h1>

          <p
            className={`mt-2.5 font-mono text-xs font-medium tracking-[0.22em] text-[#FDE68A] uppercase sm:text-sm ${revealClass()}`}
            style={{
              textShadow: "0 2px 14px rgba(10, 12, 18, 0.8)",
              ...(reducedMotion ? {} : { transitionDelay: "120ms" }),
            }}
          >
            DATA ENGINEERING &amp; ANALYTICS
          </p>

          <p
            className={`mt-2.5 max-w-md text-sm italic leading-relaxed text-[#E2E8F0] sm:text-base ${revealClass()}`}
            style={{
              textShadow: "0 1px 12px rgba(10, 12, 18, 0.85)",
              ...(reducedMotion ? {} : { transitionDelay: "180ms" }),
            }}
          >
            Turning raw data into meaningful intelligence.
          </p>

          {/* Two Primary Portfolio Entry Choices */}
          <div
            className={`mt-5 flex flex-col items-stretch gap-3.5 sm:mt-6 sm:flex-row sm:items-start sm:gap-4 ${revealClass()}`}
            style={reducedMotion ? undefined : { transitionDelay: "220ms" }}
          >
            <div className="flex flex-col">
              <button
                type="button"
                onClick={() => onNavigate("/experience")}
                onMouseEnter={() => setPortalFocused(true)}
                onMouseLeave={() => setPortalFocused(false)}
                onFocus={() => setPortalFocused(true)}
                onBlur={() => setPortalFocused(false)}
                className="group inline-flex min-h-[46px] cursor-pointer items-center justify-center gap-2 whitespace-nowrap bg-[#F7F3EA] px-4 py-2.5 font-mono text-[11px] font-semibold tracking-[0.09em] text-[#141416] uppercase shadow-lg transition-colors duration-200 hover:bg-[#FDE68A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FDE68A] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0c1324]"
              >
                <span>EXPERIENCE THE PORTFOLIO</span>
                <span
                  aria-hidden="true"
                  className="transition-transform duration-200 group-hover:translate-x-1"
                >
                  →
                </span>
              </button>
              <span className="mt-1.5 text-[11px] text-[#CBD5E1]/85">
                Enter the immersive journey.
              </span>
            </div>

            <div className="flex flex-col">
              <button
                type="button"
                onClick={() => onNavigate("/intelligence-output")}
                className="group inline-flex min-h-[46px] cursor-pointer items-center justify-center gap-2 whitespace-nowrap border border-white/35 bg-[#0E131D]/65 px-4 py-2.5 font-mono text-[11px] font-medium tracking-[0.09em] text-[#FAF8F4] uppercase backdrop-blur-sm transition-colors duration-200 hover:border-[#FDE68A]/85 hover:bg-[#0E131D]/85 hover:text-[#FDE68A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FDE68A] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0c1324]"
              >
                <span>VIEW PORTFOLIO DIRECTLY</span>
                <span
                  aria-hidden="true"
                  className="transition-transform duration-200 group-hover:translate-x-1"
                >
                  →
                </span>
              </button>
              <span className="mt-1.5 text-[11px] text-[#CBD5E1]/85">
                Explore projects, skills and professional work.
              </span>
            </div>
          </div>
        </main>

        {/* Restrained Bottom Scroll Guidance */}
        <footer className="mt-4 flex items-center justify-start lg:mt-0">
          <div className="inline-flex items-center gap-2.5 text-[#CBD5E1]/75">
            <span
              aria-hidden="true"
              className="flex h-5 w-3.5 items-start justify-center rounded-full border border-[#CBD5E1]/45 p-0.5"
            >
              <span
                className={`h-1 w-0.5 rounded-full bg-[#FDE68A]/85 ${
                  reducedMotion ? "" : "animate-bounce"
                }`}
              />
            </span>
            <span className="font-mono text-[10px] tracking-[0.2em] uppercase">
              SCROLL TO BEGIN YOUR JOURNEY
            </span>
          </div>
        </footer>
      </div>
    </div>
  );
}
