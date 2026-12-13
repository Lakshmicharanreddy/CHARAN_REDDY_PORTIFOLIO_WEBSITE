import type { SupportingProjectItem } from "../../data/portfolioData";

interface SupportingProjectsGridProps {
  projects: readonly SupportingProjectItem[];
}

export function SupportingProjectsGrid({ projects }: SupportingProjectsGridProps) {
  return (
    <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
      {projects.map((project) => (
        <article
          key={project.id}
          className="flex flex-col justify-between border border-[#E6E1D6] bg-white p-5 transition hover:border-[#B45309]"
        >
          <div>
            <div className="flex items-center justify-between gap-3">
              <span className="font-mono text-[11px] tracking-[0.16em] text-[#92400E] uppercase">
                {project.category}
              </span>
              <span className="font-mono text-xs text-[#71717A]">
                {project.number}
              </span>
            </div>

            <h3 className="mt-2 text-base font-semibold tracking-tight text-[#141416] sm:text-lg">
              {project.title}
            </h3>

            <p className="mt-1.5 text-sm leading-relaxed text-[#52525B]">
              {project.description}
            </p>
          </div>

          <div className="mt-5 border-t border-[#E6E1D6] pt-3.5">
            <a
              href={project.repositoryUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`View ${project.title} repository on GitHub`}
              className="inline-flex min-h-[36px] items-center gap-1.5 font-mono text-xs font-medium text-[#141416] transition hover:text-[#B45309] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B45309]"
            >
              <span>View Repository on GitHub</span>
              <span aria-hidden="true">↗</span>
            </a>
          </div>
        </article>
      ))}
    </div>
  );
}
