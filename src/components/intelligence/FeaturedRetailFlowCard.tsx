import type { RetailFlowLandingData } from "../../data/portfolioData";

interface FeaturedRetailFlowCardProps {
  project: RetailFlowLandingData;
  onExploreCaseStudy: () => void;
}

export function FeaturedRetailFlowCard({
  project,
  onExploreCaseStudy,
}: FeaturedRetailFlowCardProps) {
  return (
    <article
      aria-labelledby="retailflow-title"
      className="border border-[#E6E1D6] bg-white p-6 sm:p-8 lg:p-10"
    >
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-10">
        {/* Left: Editorial Architecture Visual */}
        <div className="flex flex-col justify-between lg:col-span-6">
          <div className="border border-[#E6E1D6] bg-[#FAF8F4] p-5 sm:p-6">
            <div className="flex items-center justify-between border-b border-[#E6E1D6] pb-3">
              <span className="font-mono text-[11px] tracking-[0.16em] text-[#92400E] uppercase">
                LAKEHOUSE ARCHITECTURE OVERVIEW
              </span>
              <span className="font-mono text-[11px] text-[#52525B]">
                DATABRICKS · DELTA · DBT
              </span>
            </div>

            {/* Cross-cutting Databricks Jobs Orchestration */}
            <div className="mt-4 border border-[#D97706]/35 bg-[#FEF3C7]/45 px-3.5 py-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-[10px] font-semibold tracking-[0.16em] text-[#92400E] uppercase">
                  DATABRICKS JOBS · ORCHESTRATION LAYER
                </span>
                <span className="font-mono text-[10px] text-[#52525B]">
                  Weekly Schedule · Email Alerts
                </span>
              </div>
              <p className="mt-1 text-xs text-[#3F3F46]">
                Coordinates PySpark ingestion, Delta Lake updates, and dbt model runs.
              </p>
            </div>

            {/* Clean Medallion Flow Diagram */}
            <div className="mt-3 space-y-2.5">
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                <div className="border border-[#E6E1D6] bg-white p-3">
                  <div className="font-mono text-[10px] tracking-[0.14em] text-[#52525B]">
                    01 · INGESTION
                  </div>
                  <div className="mt-1 text-sm font-semibold text-[#141416]">
                    9 Retail CSVs
                  </div>
                  <div className="mt-0.5 text-xs text-[#52525B]">
                    PySpark + schema checks
                  </div>
                </div>

                <div className="border border-[#E6E1D6] bg-white p-3">
                  <div className="font-mono text-[10px] tracking-[0.14em] text-[#92400E]">
                    02 · MEDALLION
                  </div>
                  <div className="mt-1 text-sm font-semibold text-[#141416]">
                    Bronze · Silver · Gold
                  </div>
                  <div className="mt-0.5 text-xs text-[#52525B]">
                    Delta MERGE upserts
                  </div>
                </div>

                <div className="border border-[#E6E1D6] bg-white p-3">
                  <div className="font-mono text-[10px] tracking-[0.14em] text-[#52525B]">
                    03 · MODELING
                  </div>
                  <div className="mt-1 text-sm font-semibold text-[#141416]">
                    dbt &amp; Snapshots
                  </div>
                  <div className="mt-0.5 text-xs text-[#52525B]">
                    7 marts · 2 SCD2 snapshots
                  </div>
                </div>
              </div>
            </div>

            {/* Verified Results Strip */}
            <div className="mt-5 border-t border-[#E6E1D6] pt-4">
              <div className="font-mono text-[10px] tracking-[0.16em] text-[#52525B] uppercase">
                VERIFIED PIPELINE CHECKS
              </div>
              <div className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                {project.verifiedResults.map((result) => (
                  <div
                    key={result.ratio + result.detail}
                    className="border border-[#E6E1D6] bg-white p-3"
                  >
                    <div className="font-mono text-lg font-semibold text-[#141416]">
                      {result.ratio}
                    </div>
                    <p className="mt-1 text-xs leading-snug text-[#52525B]">
                      {result.detail}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Personal & AI-Guided Contribution */}
          <div className="mt-4 border-l-2 border-[#B45309] bg-[#FAF8F4] px-4 py-3">
            <div className="font-mono text-[10px] font-semibold tracking-[0.16em] text-[#92400E] uppercase">
              CONTRIBUTION &amp; OWNERSHIP
            </div>
            <p className="mt-1 text-xs leading-relaxed text-[#3F3F46]">
              {project.contribution}
            </p>
          </div>
        </div>

        {/* Right: Editorial Summary & Actions */}
        <div className="flex flex-col justify-between lg:col-span-6">
          <div>
            <div className="font-mono text-[11px] font-semibold tracking-[0.18em] text-[#B45309] uppercase">
              {project.eyebrow}
            </div>
            <h3
              id="retailflow-title"
              className="mt-2 text-2xl font-semibold tracking-tight text-[#141416] sm:text-3xl"
            >
              {project.title}
            </h3>
            <p className="mt-1 text-base font-medium text-[#3F3F46] sm:text-lg">
              {project.subtitle}
            </p>

            <p className="mt-4 text-sm leading-relaxed text-[#52525B] sm:text-[15px]">
              {project.description}
            </p>

            {/* Technology Stack */}
            <div className="mt-5 flex flex-wrap gap-2">
              {project.technologies.map((tech) => (
                <span
                  key={tech}
                  className="border border-[#E6E1D6] bg-[#FAF8F4] px-2.5 py-1 font-mono text-xs text-[#141416]"
                >
                  {tech}
                </span>
              ))}
            </div>

            {/* Key Highlights */}
            <div className="mt-6 border-t border-[#E6E1D6] pt-5">
              <div className="font-mono text-[11px] tracking-[0.16em] text-[#52525B] uppercase">
                KEY HIGHLIGHTS
              </div>
              <ul className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {project.highlights.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-2 text-sm leading-snug text-[#27272A]"
                  >
                    <span
                      aria-hidden="true"
                      className="mt-1.5 h-1.5 w-1.5 shrink-0 bg-[#B45309]"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Actions */}
          <div className="mt-7 flex flex-wrap items-center gap-3 border-t border-[#E6E1D6] pt-5">
            <button
              type="button"
              onClick={onExploreCaseStudy}
              className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 bg-[#141416] px-5 py-2.5 text-sm font-medium text-[#FAF8F4] transition hover:bg-[#92400E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B45309]"
            >
              <span>{project.caseStudyStatus}</span>
              <span aria-hidden="true">→</span>
            </button>

            <a
              href={project.repositoryUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center gap-2 border border-[#141416] bg-[#FAF8F4] px-5 py-2.5 text-sm font-medium text-[#141416] transition hover:bg-[#141416] hover:text-[#FAF8F4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B45309]"
            >
              <span>{project.repositoryLabel}</span>
              <span aria-hidden="true">↗</span>
            </a>
          </div>
        </div>
      </div>
    </article>
  );
}
