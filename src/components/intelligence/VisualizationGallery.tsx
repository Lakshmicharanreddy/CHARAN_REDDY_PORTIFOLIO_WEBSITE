import type {
  PowerBiProjectData,
  TableauDashboardItem,
} from "../../data/portfolioData";

interface VisualizationGalleryProps {
  tableau: {
    profileUrl: string;
    profileLabel: string;
    dashboards: readonly TableauDashboardItem[];
  };
  powerBi: PowerBiProjectData;
}

export function VisualizationGallery({
  tableau,
  powerBi,
}: VisualizationGalleryProps) {
  return (
    <div className="space-y-12">
      {/* Selected Tableau Dashboards (4 equal-sized cards) */}
      <div className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E6E1D6] pb-4">
          <div>
            <div className="font-mono text-[11px] font-semibold tracking-[0.16em] text-[#92400E] uppercase">
              TABLEAU PUBLIC · SELECTED DASHBOARDS
            </div>
            <p className="mt-1 text-sm text-[#52525B]">
              Four interactive Tableau dashboards exploring sales, retail, real estate, and media datasets.
            </p>
          </div>

          <a
            href={tableau.profileUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[40px] items-center gap-2 border border-[#141416] bg-[#141416] px-4 py-2 font-mono text-xs font-medium tracking-[0.06em] text-[#FAF8F4] transition hover:border-[#92400E] hover:bg-[#92400E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B45309]"
          >
            <span>{tableau.profileLabel}</span>
            <span aria-hidden="true">↗</span>
          </a>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {tableau.dashboards.map((item) => (
            <article
              key={item.id}
              className="flex h-full flex-col justify-between border border-[#E6E1D6] bg-white p-6 transition hover:border-[#B45309]"
            >
              <div>
                {item.thumbnailUrl && (
                  <div className="mb-5 aspect-[16/10] w-full overflow-hidden border border-[#E6E1D6] bg-[#F3EFE8]">
                    <img
                      src={item.thumbnailUrl}
                      alt={`${item.title} Tableau dashboard`}
                      className="h-full w-full object-cover"
                      loading="lazy"
                    />
                  </div>
                )}

                <div className="flex items-center justify-between gap-3">
                  <span className="font-mono text-[11px] tracking-[0.16em] text-[#92400E] uppercase">
                    Tableau Dashboard
                  </span>
                  <span className="font-mono text-xs text-[#71717A]">
                    {item.number}
                  </span>
                </div>

                <h3 className="mt-2.5 text-xl font-semibold tracking-tight text-[#141416]">
                  {item.title}
                </h3>

                <p className="mt-2 text-sm leading-relaxed text-[#52525B]">
                  {item.description}
                </p>
              </div>

              <div className="mt-6 border-t border-[#E6E1D6] pt-4">
                <a
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Open ${item.title} on Tableau Public`}
                  className="inline-flex min-h-[36px] items-center gap-2 font-mono text-xs font-medium text-[#141416] transition hover:text-[#B45309] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B45309]"
                >
                  <span>Open Dashboard on Tableau Public</span>
                  <span aria-hidden="true">↗</span>
                </a>
              </div>
            </article>
          ))}
        </div>
      </div>

      {/* Individual Power BI Project */}
      <div className="space-y-4">
        <div className="font-mono text-[11px] font-semibold tracking-[0.16em] text-[#92400E] uppercase">
          POWER BI · INDIVIDUAL BI PROJECT
        </div>

        <article className="border border-[#E6E1D6] bg-white p-6 sm:p-8">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
            <div className="max-w-2xl">
              <div className="flex flex-wrap items-center gap-3">
                <span className="border border-[#E6E1D6] bg-[#FAF8F4] px-2.5 py-0.5 font-mono text-[11px] tracking-[0.12em] text-[#92400E] uppercase">
                  {powerBi.technology}
                </span>
                <span className="font-mono text-[11px] tracking-[0.14em] text-[#71717A] uppercase">
                  {powerBi.eyebrow}
                </span>
              </div>

              <h3 className="mt-3 text-2xl font-semibold tracking-tight text-[#141416]">
                {powerBi.title}
              </h3>

              <p className="mt-2 text-sm leading-relaxed text-[#52525B] sm:text-[15px]">
                {powerBi.description}
              </p>
            </div>

            <div className="shrink-0">
              <a
                href={powerBi.repositoryUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Open ${powerBi.title} GitHub repository`}
                className="inline-flex min-h-[44px] items-center gap-2 border border-[#141416] bg-[#FAF8F4] px-5 py-2.5 font-mono text-xs font-medium tracking-[0.06em] text-[#141416] transition hover:bg-[#141416] hover:text-[#FAF8F4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B45309]"
              >
                <span>{powerBi.repositoryLabel}</span>
                <span aria-hidden="true">↗</span>
              </a>
            </div>
          </div>
        </article>
      </div>
    </div>
  );
}
