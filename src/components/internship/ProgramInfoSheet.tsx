import React, { useRef, useState } from 'react';
import { Check, X } from 'lucide-react';
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from '../ui/sheet';

interface ProgramInfoSheetProps {
  durationLabel: string;
  baseDisplay: string;
  gstDisplay: string;
  totalDisplay: string;
  onRegisterClick: () => void;
}

const COVERED_ITEMS = [
  'Live interactive mentorship',
  'Real-world applied projects',
  'Weekly logbook tracking',
  'Report writing',
  'Viva preparation',
];

const STREAMS = [
  {
    degree: 'BA (Arts & Humanities)',
    focus: 'Field research & community resilience',
  },
  {
    degree: 'B.Com & BBA',
    focus: 'Entrepreneurship, MSME growth & business development',
  },
  {
    degree: 'BCA / CS',
    focus: 'Machine learning engineering & applied AI projects',
  },
  {
    degree: 'B.Sc. (Physics, Maths, Chemistry)',
    focus: 'Scientific ML & computational science',
  },
  {
    degree: 'B.Sc. Medical & Biotechnology',
    focus: 'Applied life-science projects',
  },
];

const FEE_INCLUDES = [
  'Live classes',
  'Project guidance',
  'Logbook & report review',
  'Viva preparation',
  'Learning materials',
  'Verifiable completion certificate',
];

export default function ProgramInfoSheet({
  durationLabel,
  baseDisplay,
  gstDisplay,
  totalDisplay,
  onRegisterClick,
}: ProgramInfoSheetProps) {
  const [open, setOpen] = useState(false);
  const titleRef = useRef<HTMLHeadingElement | null>(null);

  const handleRegister = () => {
    setOpen(false);
    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    window.setTimeout(() => {
      onRegisterClick();
    }, reducedMotion ? 0 : 220);
  };

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <button
          type="button"
          className="text-xs sm:text-sm font-medium text-[var(--int-muted)] hover:text-[var(--int-primary)] transition-colors min-h-[44px] inline-flex items-center cursor-pointer"
        >
          Program Info
        </button>
      </SheetTrigger>

      <SheetContent
        side="right"
        hideDefaultClose
        overlayClassName="bg-black/40 backdrop-blur-sm duration-200 motion-reduce:animate-none"
        onOpenAutoFocus={(e) => {
          e.preventDefault();
          titleRef.current?.focus();
        }}
        style={{ fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Display", "Inter", sans-serif' }}
        className="internship-brand-scope flex flex-col p-0 gap-0 bg-white dark:bg-zinc-950 text-[var(--int-text)] border-zinc-200/80 dark:border-zinc-800/80 max-sm:inset-x-0 max-sm:bottom-0 max-sm:top-auto max-sm:h-auto max-sm:max-h-[88dvh] max-sm:w-full max-sm:rounded-t-3xl max-sm:border-l-0 max-sm:border-t sm:inset-y-0 sm:right-0 sm:h-full sm:w-full sm:max-w-[440px] sm:rounded-l-3xl data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 max-sm:data-[state=closed]:slide-out-to-bottom max-sm:data-[state=open]:slide-in-from-bottom sm:data-[state=closed]:slide-out-to-right sm:data-[state=open]:slide-in-from-right duration-200 motion-reduce:animate-none motion-reduce:transition-none"
      >
        {/* Mobile drag handle */}
        <div className="sm:hidden flex justify-center pt-2.5 pb-1 shrink-0" aria-hidden="true">
          <span className="w-10 h-1 rounded-full bg-zinc-300 dark:bg-zinc-700" />
        </div>

        {/* Sticky Header */}
        <div className="px-5 sm:px-6 pt-3 sm:pt-5 pb-4 border-b border-zinc-200/70 dark:border-zinc-800/80 shrink-0">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[var(--int-primary)]">
                Program info
              </p>
              <SheetTitle
                ref={titleRef}
                tabIndex={-1}
                className="mt-1 text-[20px] sm:text-[22px] font-semibold tracking-[-0.02em] leading-snug text-[var(--int-text)] outline-none"
              >
                Industrial Training cum Internship
              </SheetTitle>
            </div>

            <SheetClose asChild>
              <button
                type="button"
                aria-label="Close program info"
                className="w-9 h-9 rounded-full bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-[var(--int-text)] flex items-center justify-center transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--int-primary)] focus-visible:ring-offset-2 shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </SheetClose>
          </div>

          <SheetDescription className="mt-1.5 text-sm text-[var(--int-muted)] leading-relaxed">
            120-hour structured programme aligned with NEP-2020 and university internship guidelines.
          </SheetDescription>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-5 space-y-6">
          {/* 1. At a glance */}
          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-xl bg-[var(--int-tint)] p-3.5">
              <p className="text-base font-semibold text-[var(--int-text)] tabular-nums">
                120 hrs
              </p>
              <p className="text-xs text-[var(--int-muted)] mt-0.5">Total training</p>
            </div>
            <div className="rounded-xl bg-[var(--int-tint)] p-3.5">
              <p className="text-base font-semibold text-[var(--int-text)] tabular-nums">
                {durationLabel}
              </p>
              <p className="text-xs text-[var(--int-muted)] mt-0.5">Duration</p>
            </div>
            <div className="rounded-xl bg-[var(--int-tint)] p-3.5">
              <p className="text-base font-semibold text-[var(--int-text)]">Live</p>
              <p className="text-xs text-[var(--int-muted)] mt-0.5">Mentor-led classes</p>
            </div>
            <div className="rounded-xl bg-[var(--int-tint)] p-3.5">
              <p className="text-base font-semibold text-[var(--int-text)]">Certified</p>
              <p className="text-xs text-[var(--int-muted)] mt-0.5">Verified</p>
            </div>
          </div>

          {/* 2. What's covered */}
          <div className="pt-5 border-t border-zinc-200/70 dark:border-zinc-800/80 space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--int-muted)]">
              What&apos;s covered
            </h3>
            <ul className="space-y-2.5">
              {COVERED_ITEMS.map((item) => (
                <li key={item} className="flex items-start gap-2.5 text-sm text-[var(--int-text)]">
                  <span className="w-5 h-5 rounded-full bg-[var(--int-icon-bg)] text-[var(--int-primary)] flex items-center justify-center shrink-0 mt-0.5">
                    <Check className="w-3 h-3" />
                  </span>
                  <span className="leading-snug">{item}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* 3. Available streams */}
          <div className="pt-5 border-t border-zinc-200/70 dark:border-zinc-800/80 space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--int-muted)]">
              Available streams
            </h3>
            <div className="divide-y divide-zinc-200/70 dark:divide-zinc-800/80 border-y border-zinc-200/70 dark:border-zinc-800/80">
              {STREAMS.map((stream) => (
                <div key={stream.degree} className="py-3 space-y-0.5">
                  <p className="text-sm font-semibold text-[var(--int-text)]">
                    {stream.degree}
                  </p>
                  <p className="text-xs text-[var(--int-muted)] leading-relaxed">
                    {stream.focus}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* 4. Programme fee */}
          <div className="pt-5 border-t border-zinc-200/70 dark:border-zinc-800/80">
            <div className="rounded-2xl bg-[var(--int-tint)] p-4 sm:p-5 space-y-3">
              <div>
                <p className="text-xs font-semibold text-[var(--int-primary)]">
                  Programme fee
                </p>
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="text-2xl font-semibold tracking-tight text-[var(--int-text)] tabular-nums">
                    {totalDisplay}
                  </span>
                  <span className="text-xs text-[var(--int-muted)]">
                    per student, incl. 18% GST
                  </span>
                </div>
                <p className="mt-1 text-xs text-[var(--int-muted)] tabular-nums">
                  {baseDisplay} base + {gstDisplay} GST (18%)
                </p>
              </div>

              <div className="pt-3 border-t border-zinc-200/70 dark:border-zinc-800/80">
                <p className="text-xs font-medium text-[var(--int-muted)] mb-2">
                  Includes
                </p>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {FEE_INCLUDES.map((inc) => (
                    <li
                      key={inc}
                      className="flex items-start gap-2 text-xs text-[var(--int-text)]"
                    >
                      <Check className="w-3.5 h-3.5 text-[var(--int-primary)] shrink-0 mt-0.5" />
                      <span className="leading-snug">{inc}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>

        {/* Sticky Footer */}
        <div className="px-5 sm:px-6 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] border-t border-zinc-200/70 dark:border-zinc-800/80 bg-white dark:bg-zinc-950 shrink-0">
          <button
            type="button"
            onClick={handleRegister}
            className="w-full inline-flex items-center justify-center min-h-[48px] px-5 rounded-xl bg-[var(--int-primary)] hover:bg-[var(--int-primary-hover)] text-[var(--int-primary-fg)] text-sm font-semibold transition-all duration-150 active:scale-[0.98] motion-reduce:transition-none cursor-pointer"
          >
            Register now
          </button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
