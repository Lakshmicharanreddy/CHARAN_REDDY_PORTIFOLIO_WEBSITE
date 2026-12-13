import { useEffect, useRef } from "react";
import { PORTFOLIO_DATA } from "../../data/portfolioData";
import { GatewayReturnControl } from "../gateway/GatewayReturnControl";

interface RetailFlowCaseStudyPageProps {
  onReturnToGateway: () => void;
  onBackToPortfolio: () => void;
  onReturnToBrain: () => void;
}

const STUDY_NAV = [
  { id: "rf-overview", label: "Overview" },
  { id: "rf-architecture", label: "Architecture" },
  { id: "rf-implementation", label: "Implementation" },
  { id: "rf-validation", label: "Validation" },
  { id: "rf-contribution", label: "Contribution" },
  { id: "rf-explore", label: "Source" },
] as const;

export function RetailFlowCaseStudyPage({
  onReturnToGateway,
  onBackToPortfolio,
  onReturnToBrain,
}: RetailFlowCaseStudyPageProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const { featuredRetailFlow, retailFlowStudy } =
    PORTFOLIO_DATA.intelligenceOutput;

  useEffect(() => {
    containerRef.current?.scrollTo({ top: 0, behavior: "auto" });
  }, []);

  const scrollToSection = (sectionId: string) => {
    const target = document.getElementById(sectionId);
    if (!target) return;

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
      ref={containerRef}
      data-retailflow-case-study="active"
      className="pointer-events-auto fixed inset-0 z-30 overflow-y-auto overflow-x-hidden bg-[#FAF8F4] text-[#141416] selection:bg-[#141416] selection:text-[#FAF8F4]"
    >
      {/* Sticky Editorial Navigation Bar */}
      <header className="sticky top-0 z-20 border-b border-[#E6E1D6] bg-[#FAF8F4]">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-5 py-3.5 sm:px-8 lg:px-10">
          <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
            <GatewayReturnControl onReturnToGateway={onReturnToGateway} />

            <button
              type="button"
              onClick={onBackToPortfolio}
              className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 border border-[#141416] bg-[#141416] px-3 py-1.5 font-mono text-[11px] font-medium tracking-[0.1em] text-[#FAF8F4] uppercase transition hover:border-[#92400E] hover:bg-[#92400E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B45309]"
            >
              ← Back to Projects
            </button>

            <button
              type="button"
              onClick={onReturnToBrain}
              aria-label="Return to the central brain"
              className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 border border-[#E6E1D6] bg-white px-3 py-1.5 font-mono text-[11px] font-medium tracking-[0.1em] text-[#52525B] uppercase transition hover:border-[#B45309] hover:text-[#141416] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B45309]"
            >
              ← Return to the Mind
            </button>
          </div>

          <nav
            aria-label="Case study sections"
            className="hidden flex-wrap items-center gap-1 md:flex"
          >
            {STUDY_NAV.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => scrollToSection(item.id)}
                className="min-h-[34px] cursor-pointer px-2.5 py-1 font-mono text-[11px] tracking-[0.06em] text-[#52525B] transition hover:text-[#141416] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B45309]"
              >
                {item.label}
              </button>
            ))}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-16 px-5 pt-10 pb-20 sm:px-8 sm:pt-14 lg:px-10">
        {/* SECTION 01 — PROJECT OVERVIEW */}
        <section
          id="rf-overview"
          className="scroll-mt-24 border-b border-[#E6E1D6] pb-12"
        >
          <div className="font-mono text-[11px] font-semibold tracking-[0.2em] text-[#B45309] uppercase">
            SECTION 01 · PROJECT OVERVIEW
          </div>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight text-[#141416] sm:text-5xl">
            {featuredRetailFlow.title}
          </h1>
          <p className="mt-2 text-lg font-medium text-[#3F3F46] sm:text-xl">
            {featuredRetailFlow.subtitle}
          </p>

          <div className="mt-5 flex flex-wrap gap-2">
            {featuredRetailFlow.technologies.map((tech) => (
              <span
                key={tech}
                className="border border-[#E6E1D6] bg-white px-2.5 py-1 font-mono text-xs text-[#141416]"
              >
                {tech}
              </span>
            ))}
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className="border border-[#E6E1D6] bg-white p-5 sm:p-6">
              <div className="font-mono text-[10px] font-semibold tracking-[0.16em] text-[#92400E] uppercase">
                PIPELINE SUMMARY
              </div>
              <p className="mt-2 text-sm leading-relaxed text-[#27272A] sm:text-[15px]">
                {retailFlowStudy.overview.summary}
              </p>
            </div>

            <div className="border border-[#E6E1D6] bg-white p-5 sm:p-6">
              <div className="font-mono text-[10px] font-semibold tracking-[0.16em] text-[#92400E] uppercase">
                ENGINEERING OBJECTIVE
              </div>
              <p className="mt-2 text-sm leading-relaxed text-[#27272A] sm:text-[15px]">
                {retailFlowStudy.overview.objective}
              </p>
            </div>
          </div>
        </section>

        {/* SECTION 02 — ARCHITECTURE & DATA FLOW */}
        <section id="rf-architecture" className="scroll-mt-24 space-y-6">
          <div>
            <div className="font-mono text-[11px] font-semibold tracking-[0.2em] text-[#B45309] uppercase">
              SECTION 02 · ARCHITECTURE &amp; DATA FLOW
            </div>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-[#141416] sm:text-3xl">
              From Raw CSVs to Validated Analytical Marts
            </h2>
            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#52525B] sm:text-[15px]">
              {retailFlowStudy.architecture.summary}
            </p>
          </div>

          <div className="border border-[#E6E1D6] bg-white p-5 sm:p-7">
            {/* Cross-cutting Databricks Jobs Orchestration */}
            <div className="border border-[#D97706]/40 bg-[#FEF3C7]/45 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-[11px] font-semibold tracking-[0.16em] text-[#92400E] uppercase">
                  {retailFlowStudy.architecture.orchestration.title}
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {retailFlowStudy.architecture.orchestration.connects.map(
                    (target) => (
                      <span
                        key={target}
                        className="border border-[#D97706]/30 bg-white px-2 py-0.5 font-mono text-[10px] text-[#141416]"
                      >
                        {target}
                      </span>
                    )
                  )}
                </div>
              </div>
              <p className="mt-1.5 text-xs text-[#3F3F46] sm:text-sm">
                {retailFlowStudy.architecture.orchestration.detail}
              </p>
            </div>

            {/* 5-Stage Horizontal/Vertical Data Flow */}
            <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-5">
              {retailFlowStudy.architecture.stages.map((stage, idx) => (
                <div
                  key={stage.step}
                  className="relative flex flex-col justify-between border border-[#E6E1D6] bg-[#FAF8F4] p-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[10px] font-semibold tracking-[0.14em] text-[#92400E]">
                        {stage.step}
                      </span>
                      <span className="font-mono text-[10px] text-[#71717A]">
                        {stage.layerType}
                      </span>
                    </div>
                    <h3 className="mt-2 text-sm font-semibold leading-snug text-[#141416]">
                      {stage.title}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#52525B]">
                      {stage.detail}
                    </p>
                  </div>
                  {idx < retailFlowStudy.architecture.stages.length - 1 && (
                    <div
                      aria-hidden="true"
                      className="mt-3 font-mono text-xs text-[#B45309] md:hidden"
                    >
                      ↓
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Physical Storage vs Logical dbt Stages Clarification */}
            <p className="mt-5 border-t border-[#E6E1D6] pt-4 text-xs leading-relaxed text-[#52525B] sm:text-sm">
              <strong className="font-medium text-[#141416]">
                Layer Separation:
              </strong>{" "}
              {retailFlowStudy.architecture.distinctionNote}
            </p>
          </div>
        </section>

        {/* SECTION 03 — ENGINEERING IMPLEMENTATION */}
        <section id="rf-implementation" className="scroll-mt-24 space-y-6">
          <div>
            <div className="font-mono text-[11px] font-semibold tracking-[0.2em] text-[#B45309] uppercase">
              SECTION 03 · ENGINEERING IMPLEMENTATION
            </div>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-[#141416] sm:text-3xl">
              Core Pipeline Mechanics
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {retailFlowStudy.implementation.map((block) => (
              <article
                key={block.number}
                className="flex flex-col justify-between border border-[#E6E1D6] bg-white p-6"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-lg font-semibold text-[#141416]">
                      {block.title}
                    </h3>
                    <span className="font-mono text-xs text-[#92400E]">
                      {block.number}
                    </span>
                  </div>

                  <ul className="mt-4 space-y-2">
                    {block.points.map((point) => (
                      <li
                        key={point}
                        className="flex items-start gap-2.5 text-sm leading-relaxed text-[#3F3F46]"
                      >
                        <span
                          aria-hidden="true"
                          className="mt-2 h-1.5 w-1.5 shrink-0 bg-[#B45309]"
                        />
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {block.note && (
                  <p className="mt-4 border-t border-[#E6E1D6] pt-3 text-xs leading-relaxed text-[#71717A]">
                    {block.note}
                  </p>
                )}
              </article>
            ))}
          </div>
        </section>

        {/* SECTION 04 — DATA QUALITY & VALIDATION */}
        <section id="rf-validation" className="scroll-mt-24 space-y-6">
          <div>
            <div className="font-mono text-[11px] font-semibold tracking-[0.2em] text-[#B45309] uppercase">
              SECTION 04 · DATA QUALITY &amp; VALIDATION
            </div>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-[#141416] sm:text-3xl">
              Verified Pipeline Outcomes
            </h2>
            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#52525B] sm:text-[15px]">
              {retailFlowStudy.validation.summary}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {featuredRetailFlow.verifiedResults.map((result) => (
              <div
                key={result.ratio + result.detail}
                className="border border-[#E6E1D6] bg-white p-5"
              >
                <div className="font-mono text-3xl font-semibold text-[#141416]">
                  {result.ratio}
                </div>
                <p className="mt-2 text-sm leading-snug text-[#52525B]">
                  {result.detail}
                </p>
              </div>
            ))}
          </div>

          <div className="border-l-2 border-[#B45309] bg-white px-5 py-4">
            <p className="text-sm leading-relaxed text-[#3F3F46]">
              {retailFlowStudy.validation.caveat}
            </p>
          </div>
        </section>

        {/* SECTION 05 — MY CONTRIBUTION */}
        <section id="rf-contribution" className="scroll-mt-24 space-y-5">
          <div>
            <div className="font-mono text-[11px] font-semibold tracking-[0.2em] text-[#B45309] uppercase">
              SECTION 05 · MY CONTRIBUTION
            </div>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-[#141416] sm:text-3xl">
              Engineering Ownership &amp; Collaboration
            </h2>
          </div>

          <div className="border border-[#E6E1D6] bg-white p-6">
            <ul className="space-y-2.5">
              {retailFlowStudy.contributionPoints.map((point) => (
                <li
                  key={point}
                  className="flex items-start gap-2.5 text-sm leading-relaxed text-[#27272A] sm:text-[15px]"
                >
                  <span
                    aria-hidden="true"
                    className="mt-2 h-1.5 w-1.5 shrink-0 bg-[#141416]"
                  />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* SECTION 06 — EXPLORE THE PROJECT */}
        <section
          id="rf-explore"
          className="scroll-mt-24 border-t border-[#E6E1D6] pt-10"
        >
          <div className="font-mono text-[11px] font-semibold tracking-[0.2em] text-[#B45309] uppercase">
            SECTION 06 · EXPLORE THE PROJECT
          </div>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight text-[#141416] sm:text-3xl">
            Inspect the Source Repository
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#52525B]">
            {retailFlowStudy.scopeBoundaryNote}
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <a
              href={featuredRetailFlow.repositoryUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center gap-2 bg-[#141416] px-5 py-2.5 text-sm font-medium text-[#FAF8F4] transition hover:bg-[#92400E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B45309]"
            >
              <span>{retailFlowStudy.repositoryCtaLabel}</span>
              <span aria-hidden="true">↗</span>
            </a>

            <button
              type="button"
              onClick={onBackToPortfolio}
              className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 border border-[#E6E1D6] bg-white px-5 py-2.5 font-mono text-xs font-medium tracking-[0.08em] text-[#141416] uppercase transition hover:border-[#B45309] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B45309]"
            >
              ← Back to Projects
            </button>
          </div>
        </section>
      </main>
    </div>
  );
}
