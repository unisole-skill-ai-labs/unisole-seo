import React from 'react';
import { CheckCircle2 } from 'lucide-react';
import RevealSection from './RevealSection';

interface CertificateTrustSectionProps {
  collegeCount: number;
}

export default function CertificateTrustSection({ collegeCount }: CertificateTrustSectionProps) {
  const collegeRangeLabel =
    collegeCount >= 10
      ? `Open to students from ${Math.floor(collegeCount / 10) * 10}+ colleges`
      : collegeCount > 0
      ? `Open to students from ${collegeCount} colleges`
      : null;

  return (
    <section className="bg-[#f5f5f7] dark:bg-zinc-900/50 py-14 sm:py-20 lg:py-24 px-4">
      <RevealSection className="max-w-[1040px] mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-10 lg:gap-16 items-center">
          <div className="space-y-4">
            <h2 className="text-[32px] sm:text-[40px] font-semibold tracking-[-0.025em] leading-[1.12] text-zinc-900 dark:text-zinc-50">
              A certificate that counts
            </h2>
            <p className="text-[17px] sm:text-[18px] text-muted-foreground leading-relaxed">
              Every student who completes the 120-hour programme receives a verified completion certificate along with a structured logbook and project report ready for college submission.
            </p>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Each certificate carries a unique verification code so your department coordinator or internship cell can validate it anytime.
            </p>
          </div>

          {/* Illustrative CSS Certificate Card */}
          <div className="relative">
            <div className="rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 p-6 sm:p-8 shadow-[0_1px_4px_rgba(0,0,0,0.04)]">
              <div className="flex items-center justify-between gap-3 pb-5 border-b border-zinc-100 dark:border-zinc-800">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
                    Unisole Skill AI Labs
                  </span>
                  <span className="text-[11px] font-medium text-muted-foreground border border-zinc-200 dark:border-zinc-700 rounded-full px-2 py-0.5">
                    Sample
                  </span>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Verified</span>
                </span>
              </div>

              <div className="py-6 space-y-2">
                <p className="text-xs text-muted-foreground">Certificate of Completion</p>
                <p className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
                  Student Name
                </p>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Has successfully completed the 120-hour Industrial Training cum Internship Programme and applied project evaluation.
                </p>
              </div>

              <div className="pt-4 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between text-xs text-muted-foreground tabular-nums">
                <span>120 Hours · 8–10 Weeks</span>
                <span>Verification ID: UNI-XXXX</span>
              </div>
            </div>
          </div>
        </div>

        {collegeRangeLabel && (
          <p className="mt-10 sm:mt-12 text-center text-sm text-muted-foreground">
            {collegeRangeLabel}
          </p>
        )}
      </RevealSection>
    </section>
  );
}
