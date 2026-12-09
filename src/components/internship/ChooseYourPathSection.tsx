import React from 'react';
import RevealSection from './RevealSection';

export interface CourseTrackDisplayItem {
  key: string;
  shortLabel: string;
  subtitle: string;
}

interface ChooseYourPathSectionProps {
  tracks: CourseTrackDisplayItem[];
}

export default function ChooseYourPathSection({ tracks }: ChooseYourPathSectionProps) {
  return (
    <section className="bg-white dark:bg-zinc-950 py-14 sm:py-20 lg:py-24 px-4">
      <RevealSection className="max-w-[900px] mx-auto text-center">
        <h2 className="text-[32px] sm:text-[40px] font-semibold tracking-[-0.025em] leading-[1.12] text-zinc-900 dark:text-zinc-50">
          Choose your path
        </h2>
        <p className="mt-3 text-[17px] sm:text-[19px] text-muted-foreground">
          Projects are matched to your degree.
        </p>

        <div className="mt-9 flex flex-wrap items-center justify-center gap-2.5 sm:gap-3">
          {tracks.map((track) => (
            <div
              key={track.key}
              className="inline-flex flex-col sm:flex-row sm:items-center gap-0.5 sm:gap-2 rounded-full border border-zinc-200 dark:border-zinc-800 bg-[#fbfbfd] dark:bg-zinc-900 px-4 py-2 text-sm"
            >
              <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                {track.shortLabel}
              </span>
              <span className="text-xs sm:text-sm text-muted-foreground">
                {track.subtitle}
              </span>
            </div>
          ))}
        </div>
      </RevealSection>
    </section>
  );
}
