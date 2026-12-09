import React from 'react';
import {
  Award,
  BookOpen,
  Briefcase,
  ClipboardCheck,
  FileText,
  Mic,
} from 'lucide-react';
import RevealSection from './RevealSection';

const FEATURES = [
  {
    icon: BookOpen,
    title: 'Live classes',
    desc: 'Interactive sessions led by mentors across 120 structured hours.',
  },
  {
    icon: Briefcase,
    title: 'Real-world project',
    desc: 'Hands-on applied work tailored to your undergraduate stream.',
  },
  {
    icon: ClipboardCheck,
    title: 'Logbook maintained for you',
    desc: 'Standardised weekly activity logs formatted for college review.',
  },
  {
    icon: FileText,
    title: 'Internship report prepared',
    desc: 'Structured project documentation ready for academic submission.',
  },
  {
    icon: Mic,
    title: 'Viva and presentation prep',
    desc: 'Guided presentation decks and mock viva practice before evaluation.',
  },
  {
    icon: Award,
    title: 'Verified completion certificate',
    desc: 'Issued with a unique verification code for institutional validation.',
  },
];

export default function WhatYouGetSection() {
  return (
    <section className="bg-[#f5f5f7] dark:bg-zinc-900/50 py-14 sm:py-20 lg:py-24 px-4">
      <RevealSection className="max-w-[1040px] mx-auto">
        <div className="max-w-xl mb-10 sm:mb-14">
          <h2 className="text-[32px] sm:text-[40px] font-semibold tracking-[-0.025em] leading-[1.12] text-zinc-900 dark:text-zinc-50">
            What you&apos;ll get
          </h2>
          <p className="mt-3 text-[17px] sm:text-[19px] text-muted-foreground leading-relaxed">
            Everything required to complete your university internship with confidence.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {FEATURES.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200/60 dark:border-zinc-800/80 p-6 space-y-3"
              >
                <div className="w-10 h-10 rounded-full bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center text-zinc-900 dark:text-zinc-100">
                  <Icon className="w-4 h-4" />
                </div>
                <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
                  {item.title}
                </h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {item.desc}
                </p>
              </div>
            );
          })}
        </div>
      </RevealSection>
    </section>
  );
}
