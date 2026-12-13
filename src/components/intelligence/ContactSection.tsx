import { useEffect, useState } from "react";
import {
  fetchPublishedResume,
  type PublishedResumeMetadata,
} from "../../lib/resumeService";

interface ContactSectionProps {
  githubUrl: string;
  linkedinUrl: string;
  email: string;
  onReturnToBrain: () => void;
}

export function ContactSection({
  githubUrl,
  linkedinUrl,
  email,
  onReturnToBrain,
}: ContactSectionProps) {
  const [publishedResume, setPublishedResume] =
    useState<PublishedResumeMetadata | null>(null);

  useEffect(() => {
    let active = true;
    void fetchPublishedResume().then((res) => {
      if (active) setPublishedResume(res);
    });
    return () => {
      active = false;
    };
  }, []);
  return (
    <div className="border-t border-[#E6E1D6] pt-12 pb-16">
      <div className="grid grid-cols-1 gap-8 md:grid-cols-12 md:items-end">
        <div className="md:col-span-7">
          <div className="font-mono text-[11px] font-semibold tracking-[0.2em] text-[#B45309] uppercase">
            SECTION 05 · CONTACT
          </div>
          <h2 className="mt-2 text-3xl font-semibold tracking-tight text-[#141416] sm:text-4xl">
            LET&apos;S CONNECT.
          </h2>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#52525B] sm:text-base">
            Open to Data Engineering and Analytics opportunities. Inspect the
            repositories directly or reach out via LinkedIn or email.
          </p>
        </div>

        <div className="flex flex-wrap gap-3 md:col-span-5 md:justify-end">
          <a
            href={githubUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] items-center gap-2 border border-[#141416] bg-[#141416] px-4 py-2.5 font-mono text-xs font-medium tracking-[0.08em] text-[#FAF8F4] transition hover:border-[#92400E] hover:bg-[#92400E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B45309]"
          >
            <span>GITHUB</span>
            <span aria-hidden="true">↗</span>
          </a>

          <a
            href={linkedinUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] items-center gap-2 border border-[#E6E1D6] bg-white px-4 py-2.5 font-mono text-xs font-medium tracking-[0.08em] text-[#141416] transition hover:border-[#B45309] hover:text-[#92400E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B45309]"
          >
            <span>LINKEDIN</span>
            <span aria-hidden="true">↗</span>
          </a>

          <a
            href={`mailto:${email}`}
            className="inline-flex min-h-[44px] items-center gap-2 border border-[#E6E1D6] bg-white px-4 py-2.5 font-mono text-xs font-medium tracking-[0.08em] text-[#141416] transition hover:border-[#B45309] hover:text-[#92400E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B45309]"
          >
            <span>EMAIL</span>
          </a>

          {publishedResume && (
            <a
              href={publishedResume.publicUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Open Resume PDF in a new tab (${publishedResume.fileName})`}
              className="inline-flex min-h-[44px] items-center gap-2 border border-[#B45309] bg-white px-4 py-2.5 font-mono text-xs font-medium tracking-[0.08em] text-[#92400E] transition hover:bg-[#B45309] hover:text-[#FAF8F4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B45309]"
            >
              <span>RESUME (PDF)</span>
              <span aria-hidden="true">↗</span>
            </a>
          )}
        </div>
      </div>

      <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-[#E6E1D6] pt-6">
        <span className="font-mono text-xs text-[#71717A]">
          {email}
        </span>

        <button
          type="button"
          onClick={onReturnToBrain}
          className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 font-mono text-xs font-medium tracking-[0.16em] text-[#52525B] uppercase transition hover:text-[#141416] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B45309]"
        >
          ← RETURN TO THE MIND
        </button>
      </div>
    </div>
  );
}
