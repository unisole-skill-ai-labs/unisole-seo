import React from 'react';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '../ui/accordion';
import RevealSection from './RevealSection';

interface PricingAndCtaSectionsProps {
  priceDisplay: string;
  ctaLabel: string;
  onRegisterClick: () => void;
}

export default function PricingAndCtaSections({
  priceDisplay,
  ctaLabel,
  onRegisterClick,
}: PricingAndCtaSectionsProps) {
  return (
    <>
      {/* 7. Pricing (white) */}
      <section className="bg-white dark:bg-zinc-950 py-14 sm:py-20 lg:py-24 px-4">
        <RevealSection className="max-w-[560px] mx-auto text-center space-y-4">
          <p className="text-sm font-medium text-muted-foreground">
            Programme Fee
          </p>
          <div className="flex items-baseline justify-center gap-2.5">
            <span className="text-[48px] sm:text-[56px] font-semibold tracking-[-0.03em] leading-none text-zinc-900 dark:text-zinc-50 tabular-nums">
              {priceDisplay}
            </span>
            <span className="text-base text-muted-foreground">incl. 18% GST</span>
          </div>
          <p className="text-[17px] text-muted-foreground">
            One-time program fee. Everything above included.
          </p>
          <div className="pt-3">
            <button
              type="button"
              onClick={onRegisterClick}
              className="inline-flex items-center justify-center min-h-[48px] px-7 rounded-full bg-zinc-900 hover:bg-zinc-800 dark:bg-zinc-100 dark:hover:bg-zinc-200 text-white dark:text-zinc-900 text-sm font-semibold transition-all duration-150 active:scale-[0.98] motion-reduce:transition-none cursor-pointer"
            >
              {ctaLabel}
            </button>
          </div>
        </RevealSection>
      </section>

      {/* 8a. FAQ (#f5f5f7) */}
      <section className="bg-[#f5f5f7] dark:bg-zinc-900/50 py-14 sm:py-20 lg:py-24 px-4">
        <RevealSection className="max-w-[720px] mx-auto">
          <h2 className="text-[32px] sm:text-[40px] font-semibold tracking-[-0.025em] leading-[1.12] text-zinc-900 dark:text-zinc-50 mb-8">
            Questions
          </h2>

          <Accordion type="single" collapsible className="w-full">
            <AccordionItem value="eligible">
              <AccordionTrigger className="text-base font-medium text-left">
                Who is eligible for this programme?
              </AccordionTrigger>
              <AccordionContent className="text-sm text-muted-foreground leading-relaxed">
                Undergraduate students across BA, B.Com, BBA, BCA, B.Sc. (Physics, Mathematics, Chemistry, Medical), and Biotechnology completing their 120-hour industrial training cum internship.
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="duration">
              <AccordionTrigger className="text-base font-medium text-left">
                What is the duration and format?
              </AccordionTrigger>
              <AccordionContent className="text-sm text-muted-foreground leading-relaxed">
                120 hours across 8–10 weeks with live online mentorship, applied project work, weekly logbook support, report preparation, and viva guidance.
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="other">
              <AccordionTrigger className="text-base font-medium text-left">
                What if my college isn&apos;t listed?
              </AccordionTrigger>
              <AccordionContent className="text-sm text-muted-foreground leading-relaxed">
                Select &ldquo;Other (my college is not listed)&rdquo; in the college picker and enter your full college name manually.
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="credits">
              <AccordionTrigger className="text-base font-medium text-left">
                How does college evaluation and credit mapping work?
              </AccordionTrigger>
              <AccordionContent className="text-sm text-muted-foreground leading-relaxed">
                Your host college retains complete academic authority over evaluation, internal marks, and credit award under university norms, supported by your Unisole logbook, report, and verified certificate.
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </RevealSection>
      </section>

      {/* 8b. Final CTA (white) */}
      <section className="bg-white dark:bg-zinc-950 border-t border-zinc-200/70 dark:border-zinc-800/70 py-14 sm:py-20 px-4">
        <RevealSection className="max-w-[560px] mx-auto text-center space-y-5">
          <h2 className="text-[32px] sm:text-[40px] font-semibold tracking-[-0.025em] leading-[1.12] text-zinc-900 dark:text-zinc-50">
            Ready to start?
          </h2>
          <p className="text-[17px] text-muted-foreground">
            Verify your mobile number and complete your registration in minutes.
          </p>
          <div>
            <button
              type="button"
              onClick={onRegisterClick}
              className="inline-flex items-center justify-center min-h-[48px] px-7 rounded-full bg-zinc-900 hover:bg-zinc-800 dark:bg-zinc-100 dark:hover:bg-zinc-200 text-white dark:text-zinc-900 text-sm font-semibold transition-all duration-150 active:scale-[0.98] motion-reduce:transition-none cursor-pointer"
            >
              {ctaLabel}
            </button>
          </div>
        </RevealSection>
      </section>

      {/* Minimal Footer */}
      <footer className="bg-white dark:bg-zinc-950 border-t border-zinc-200/70 dark:border-zinc-800/70 py-6 px-4">
        <div className="max-w-[1040px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-muted-foreground">
          <span>Unisole Skill AI Labs</span>
          <span>120-Hour Industrial Training cum Internship · {priceDisplay} incl. 18% GST</span>
        </div>
      </footer>
    </>
  );
}
