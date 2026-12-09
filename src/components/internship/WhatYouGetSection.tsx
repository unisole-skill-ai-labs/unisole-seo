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
    desc: '120 hours of mentor-led interactive sessions.',
  },
  {
    icon: Briefcase,
    title: 'Real-world project',
    desc: 'Applied project matched to your degree stream.',
  },
  {
    icon: ClipboardCheck,
    title: 'Logbook maintained',
    desc: 'Weekly activity logs formatted for college review.',
  },
  {
    icon: FileText,
    title: 'Internship report',
    desc: 'Structured documentation ready for submission.',
  },
  {
    icon: Mic,
    title: 'Viva & presentation prep',
    desc: 'Guided slide decks and mock viva practice.',
  },
  {
    icon: Award,
    title: 'Verified certificate',
    desc: 'Issued with a unique code for college validation.',
  },
];

export default function WhatYouGetSection() {
  return (
    <section className="bg-white dark:bg-zinc-950 py-12 lg:py-16 px-4">
      <RevealSection className="max-w-[1120px] mx-auto">
        <div className="max-w-xl mb-8 sm:mb-10">
          <h2 className="text-[28px] sm:text-[36px] font-semibold tracking-[-0.025em] leading-[1.12] text-[var(--int-text)]">
            What you&apos;ll get
          </h2>
          <p className="mt-2 text-[16px] sm:text-[17px] text-[var(--int-muted)]">
            Everything required to complete your university internship.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {FEATURES.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-2xl bg-white dark:bg-zinc-900/90 border border-zinc-200/80 dark:border-zinc-800/80 p-5 space-y-2.5"
              >
                <div className="w-9 h-9 rounded-full bg-[var(--int-icon-bg)] flex items-center justify-center text-[var(--int-primary)]">
                  <Icon className="w-4 h-4" />
                </div>
                <h3 className="text-[15px] font-semibold text-[var(--int-text)]">
                  {item.title}
                </h3>
                <p className="text-sm text-[var(--int-muted)] leading-relaxed">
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
