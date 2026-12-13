import { useEffect, useRef, useState } from "react";
import { PORTFOLIO_DATA } from "../../data/portfolioData";
import { ContactSection } from "./ContactSection";
import { FeaturedRetailFlowCard } from "./FeaturedRetailFlowCard";
import { RetailFlowCaseStudyPage } from "./RetailFlowCaseStudyPage";
import { SupportingProjectsGrid } from "./SupportingProjectsGrid";
import { VisualizationGallery } from "./VisualizationGallery";
import { GatewayReturnControl } from "../gateway/GatewayReturnControl";

interface IntelligencePortfolioShellProps {
  onReturnToGateway: () => void;
  onReturnToBrain: () => void;
}

const NAV_LINKS = [
  { id: "io-intro", label: "Work" },
  { id: "io-featured", label: "Featured" },
  { id: "io-visualizations", label: "Visualizations" },
  { id: "io-explorations", label: "Explorations" },
  { id: "io-connect", label: "Connect" },
] as const;

export function IntelligencePortfolioShell({
  onReturnToGateway,
  onReturnToBrain,
}: IntelligencePortfolioShellProps) {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const originPathRef = useRef<string>(
    window.location.pathname === "/case-study/retailflow"
      ? "/intelligence-output"
      : window.location.pathname || "/intelligence-output"
  );
  const [activeView, setActiveView] = useState<"landing" | "retailflow">(() =>
    window.location.pathname === "/case-study/retailflow" ? "retailflow" : "landing"
  );
  const {
    landingIntro,
    featuredRetailFlow,
    tableauShowcase,
    powerBiProject,
    supportingProjects,
  } = PORTFOLIO_DATA.intelligenceOutput;
  const { github, linkedin, email } = PORTFOLIO_DATA.connectEndpoint;

  useEffect(() => {
    const onPopState = () => {
      setActiveView(
        window.location.pathname === "/case-study/retailflow"
          ? "retailflow"
          : "landing"
      );
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const openRetailFlowCaseStudy = () => {
    if (window.location.pathname !== "/case-study/retailflow") {
      window.history.pushState(
        { intelligenceView: "retailflow" },
        "",
        "/case-study/retailflow"
      );
    }
    setActiveView("retailflow");
  };

  const backToLanding = () => {
    if (window.location.pathname === "/case-study/retailflow") {
      window.history.pushState(
        { intelligenceView: "landing" },
        "",
        originPathRef.current
      );
    }
    setActiveView("landing");
    scrollContainerRef.current?.scrollTo({ top: 0, behavior: "auto" });
  };

  const handleReturnToBrain = () => {
    if (window.location.pathname === "/case-study/retailflow") {
      window.history.replaceState({}, "", originPathRef.current);
    }
    onReturnToBrain();
  };

  if (activeView === "retailflow") {
    return (
      <RetailFlowCaseStudyPage
        onReturnToGateway={onReturnToGateway}
        onBackToPortfolio={backToLanding}
        onReturnToBrain={handleReturnToBrain}
      />
    );
  }

  const scrollToSection = (sectionId: string) => {
    const container = scrollContainerRef.current;
    const target = document.getElementById(sectionId);
    if (!container || !target) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    target.scrollIntoView({
      behavior: prefersReducedMotion ? "auto" : "smooth",
      block: "start",
    });
  };

  return (
    <div
      ref={scrollContainerRef}
      data-intelligence-portfolio="active"
      className="pointer-events-auto fixed inset-0 z-30 overflow-y-auto overflow-x-hidden bg-[#FAF8F4] text-[#141416] selection:bg-[#141416] selection:text-[#FAF8F4]"
    >
      {/* Minimal Sticky Top Navigation */}
      <header className="sticky top-0 z-20 border-b border-[#E6E1D6] bg-[#FAF8F4]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-3.5 sm:px-8 lg:px-12">
          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
            <GatewayReturnControl onReturnToGateway={onReturnToGateway} />
            <button
              type="button"
              onClick={onReturnToBrain}
              aria-label="Return to the central brain"
              className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 border border-[#E6E1D6] bg-white px-3 py-1.5 font-mono text-[11px] font-medium tracking-[0.12em] text-[#141416] uppercase transition hover:border-[#B45309] hover:text-[#92400E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B45309]"
            >
              ← RETURN TO THE MIND
            </button>
            <span className="hidden font-mono text-[11px] tracking-[0.18em] text-[#92400E] uppercase md:inline">
              {landingIntro.eyebrow}
            </span>
          </div>

          <nav
            aria-label="Portfolio sections"
            className="flex flex-wrap items-center gap-1 sm:gap-2"
          >
            {NAV_LINKS.map((link) => (
              <button
                key={link.id}
                type="button"
                onClick={() => scrollToSection(link.id)}
                className="min-h-[36px] cursor-pointer px-2.5 py-1 font-mono text-[11px] tracking-[0.08em] text-[#52525B] transition hover:text-[#141416] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B45309]"
              >
                {link.label}
              </button>
            ))}
          </nav>
        </div>
      </header>

      {/* Main Editorial Content */}
      <main className="mx-auto max-w-6xl space-y-20 px-5 pt-12 pb-10 sm:px-8 sm:pt-16 lg:space-y-24 lg:px-12 lg:pt-20">
        {/* SECTION 01 — INTRODUCTION */}
        <section id="io-intro" className="scroll-mt-24 border-b border-[#E6E1D6] pb-14">
          <div className="font-mono text-[11px] font-semibold tracking-[0.2em] text-[#B45309] uppercase">
            {landingIntro.identity}
          </div>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight text-[#141416] sm:text-5xl lg:text-6xl">
            {landingIntro.heading}
          </h1>
          <p className="mt-4 max-w-3xl text-xl font-medium leading-snug text-[#27272A] sm:text-2xl">
            {landingIntro.headline}
          </p>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#52525B]">
            {landingIntro.description}
          </p>

          {/* Quick Section Jump Controls */}
          <div className="mt-8 flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => scrollToSection("io-featured")}
              className="min-h-[42px] cursor-pointer bg-[#141416] px-4 py-2 font-mono text-xs tracking-[0.1em] text-[#FAF8F4] uppercase transition hover:bg-[#92400E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B45309]"
            >
              Featured: RetailFlow ↓
            </button>
            <button
              type="button"
              onClick={() => scrollToSection("io-visualizations")}
              className="min-h-[42px] cursor-pointer border border-[#E6E1D6] bg-white px-4 py-2 font-mono text-xs tracking-[0.1em] text-[#141416] uppercase transition hover:border-[#B45309] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B45309]"
            >
              Visualizing Data
            </button>
            <button
              type="button"
              onClick={() => scrollToSection("io-explorations")}
              className="min-h-[42px] cursor-pointer border border-[#E6E1D6] bg-white px-4 py-2 font-mono text-xs tracking-[0.1em] text-[#141416] uppercase transition hover:border-[#B45309] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B45309]"
            >
              More Explorations
            </button>
            <button
              type="button"
              onClick={() => scrollToSection("io-connect")}
              className="min-h-[42px] cursor-pointer border border-[#E6E1D6] bg-white px-4 py-2 font-mono text-xs tracking-[0.1em] text-[#141416] uppercase transition hover:border-[#B45309] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B45309]"
            >
              Connect
            </button>
          </div>
        </section>

        {/* SECTION 02 — FEATURED PROJECTS */}
        <section id="io-featured" className="scroll-mt-24 space-y-6">
          <div>
            <div className="font-mono text-[11px] font-semibold tracking-[0.2em] text-[#B45309] uppercase">
              SECTION 02 · FEATURED PROJECT
            </div>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-[#141416] sm:text-3xl">
              ENGINEERING IN PRACTICE.
            </h2>
          </div>

          <FeaturedRetailFlowCard
            project={featuredRetailFlow}
            onExploreCaseStudy={openRetailFlowCaseStudy}
          />
        </section>

        {/* SECTION 03 — DATA VISUALIZATION GALLERY */}
        <section id="io-visualizations" className="scroll-mt-24 space-y-6">
          <div>
            <div className="font-mono text-[11px] font-semibold tracking-[0.2em] text-[#B45309] uppercase">
              SECTION 03 · TABLEAU &amp; POWER BI
            </div>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-[#141416] sm:text-3xl">
              VISUALIZING DATA.
            </h2>
          </div>

          <VisualizationGallery
            tableau={tableauShowcase}
            powerBi={powerBiProject}
          />
        </section>

        {/* SECTION 04 — SUPPORTING PROJECTS */}
        <section id="io-explorations" className="scroll-mt-24 space-y-6">
          <div>
            <div className="font-mono text-[11px] font-semibold tracking-[0.2em] text-[#B45309] uppercase">
              SECTION 04 · SUPPORTING PROJECTS
            </div>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-[#141416] sm:text-3xl">
              MORE EXPLORATIONS.
            </h2>
          </div>

          <SupportingProjectsGrid projects={supportingProjects} />
        </section>

        {/* SECTION 05 — CONTACT */}
        <section id="io-connect" className="scroll-mt-24">
          <ContactSection
            githubUrl={github}
            linkedinUrl={linkedin}
            email={email}
            onReturnToBrain={onReturnToBrain}
          />
        </section>
      </main>
    </div>
  );
}
