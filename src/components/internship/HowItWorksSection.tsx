import React from 'react';
import RevealSection from './RevealSection';

const STEPS = [
  {
    num: '01',
    title: 'Verify your mobile',
    desc: 'Sign in with a quick 4-digit WhatsApp code.',
  },
  {
    num: '02',
    title: 'Add your details',
    desc: 'Select your college, degree, and project topic.',
  },
  {
    num: '03',
    title: 'Confirm your seat',
    desc: 'Review your choices and complete the ₹988 fee.',
  },
  {
    num: '04',
    title: 'Start training',
    desc: 'Access the learning portal and live mentorship.',
  },
];

export default function HowItWorksSection() {
  return (
    <section className="bg-white dark:bg-zinc-950 py-14 sm:py-20 lg:py-24 px-4">
      <RevealSection className="max-w-[1040px] mx-auto">
        <div className="max-w-xl mb-10 sm:mb-14">
          <h2 className="text-[32px] sm:text-[40px] font-semibold tracking-[-0.025em] leading-[1.12] text-zinc-900 dark:text-zinc-50">
            How it works
          </h2>
          <p className="mt-3 text-[17px] sm:text-[19px] text-muted-foreground leading-relaxed">
            Four simple steps from registration to your learning portal.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-10">
          {STEPS.map((step) => (
            <div key={step.num} className="space-y-2.5">
              <span className="block text-[32px] font-semibold tracking-tight text-zinc-200 dark:text-zinc-800 tabular-nums select-none">
                {step.num}
              </span>
              <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
                {step.title}
              </h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                {step.desc}
              </p>
            </div>
          ))}
        </div>
      </RevealSection>
    </section>
  );
}
