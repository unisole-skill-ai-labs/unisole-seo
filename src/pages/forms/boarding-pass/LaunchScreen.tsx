import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';

interface LaunchScreenProps {
  passengerName: string;
  fromCode: string;
  toCode: string;
  hasRouteFields: boolean;
  successMessage: string;
  redirectUrl: string | null;
  onContinue: () => void;
  onRestart: () => void;
}

export const LaunchScreen: React.FC<LaunchScreenProps> = ({
  passengerName,
  fromCode,
  toCode,
  hasRouteFields,
  successMessage,
  redirectUrl,
  onContinue,
  onRestart,
}) => {
  const prefersReducedMotion = useReducedMotion();

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-0 z-50 overflow-hidden bg-[#1746D1] text-white flex flex-col items-center justify-center p-6 sm:p-8 text-center"
      style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
    >
      {/* Parallax drifting clouds */}
      {!prefersReducedMotion && (
        <>
          <motion.div
            aria-hidden="true"
            initial={{ x: '110vw', opacity: 0.18 }}
            animate={{ x: '-35vw', opacity: 0.12 }}
            transition={{ duration: 4.5, ease: 'linear' }}
            className="pointer-events-none absolute top-[18%] w-64 h-20 rounded-full bg-white blur-xl"
          />
          <motion.div
            aria-hidden="true"
            initial={{ x: '120vw', opacity: 0.14 }}
            animate={{ x: '-40vw', opacity: 0.08 }}
            transition={{ duration: 3.4, delay: 0.3, ease: 'linear' }}
            className="pointer-events-none absolute top-[62%] w-80 h-24 rounded-full bg-white blur-2xl"
          />
        </>
      )}

      {/* Tearing stub + CONFIRMED stamp */}
      <motion.div
        initial={prefersReducedMotion ? undefined : { y: -16, opacity: 1, rotate: 0 }}
        animate={prefersReducedMotion ? { opacity: 0 } : { y: 42, opacity: 0, rotate: 6 }}
        transition={prefersReducedMotion ? { duration: 0 } : { duration: 0.7, delay: 0.25 }}
        className="pointer-events-none absolute top-10 px-5 py-2.5 rounded-xl bg-white/15 border border-dashed border-white/40 text-xs font-semibold tracking-wider uppercase"
      >
        Stub detached
      </motion.div>

      <motion.div
        initial={prefersReducedMotion ? { scale: 1, opacity: 1, rotate: -6 } : { scale: 2.2, opacity: 0, rotate: -14 }}
        animate={{ scale: 1, opacity: 1, rotate: -6 }}
        transition={prefersReducedMotion ? { duration: 0 } : { type: 'spring', stiffness: 320, damping: 20, delay: 0.15 }}
        className="mb-4 px-4 py-1.5 rounded-lg border-2 border-[#FF6B3D] bg-[#FF6B3D]/20 text-white text-xs font-bold tracking-[0.2em] uppercase"
      >
        CONFIRMED
      </motion.div>

      {/* Curved plane takeoff with contrail */}
      <div aria-hidden="true" className="relative w-full max-w-xl h-28 flex items-center justify-center">
        {!prefersReducedMotion && (
          <motion.div
            initial={{ scaleX: 0, opacity: 0.7 }}
            animate={{ scaleX: 1, opacity: 0 }}
            transition={{ duration: 2.2, delay: 0.2, ease: 'easeOut' }}
            className="absolute left-6 right-1/3 h-1 origin-left rounded-full bg-gradient-to-r from-transparent via-white/70 to-white -rotate-12"
          />
        )}
        <motion.svg
          width="136"
          height="136"
          viewBox="0 0 24 24"
          fill="#FFFFFF"
          initial={
            prefersReducedMotion
              ? { x: 0, y: 0, rotate: -10, scale: 0.85 }
              : { x: '-45vw', y: 180, rotate: 10, scale: 0.85 }
          }
          animate={
            prefersReducedMotion
              ? { x: 0, y: 0, rotate: -10, scale: 0.85 }
              : { x: ['-45vw', '-4vw', '55vw'], y: [180, 0, -280], rotate: [10, -8, -26], scale: [0.85, 1.05, 0.9] }
          }
          transition={prefersReducedMotion ? { duration: 0 } : { duration: 2.5, ease: [0.22, 1, 0.36, 1] }}
        >
          <path d="M22 12l-2-1.5h-5L10 3H8l2.5 7.5H6L4 8H2.5L4 12l-1.5 4H4l2-2.5h4.5L8 21h2l5-7.5h5z" />
        </motion.svg>
      </div>

      {/* Rising success content */}
      <motion.div
        initial={prefersReducedMotion ? undefined : { opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={prefersReducedMotion ? { duration: 0 } : { duration: 0.55, delay: 1.75 }}
        className="max-w-lg flex flex-col items-center gap-4"
      >
        <h1
          style={{ fontFamily: "'Unbounded', sans-serif" }}
          className="text-2xl sm:text-4xl font-semibold leading-tight"
        >
          Your trip has taken off
        </h1>
        <p className="text-base text-white/90 break-words [overflow-wrap:anywhere]">
          {passengerName}
          {hasRouteFields ? `, ${fromCode} to ${toCode}` : ''}. {successMessage}
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          {redirectUrl ? (
            <button
              type="button"
              onClick={onContinue}
              className="h-[52px] px-7 rounded-full bg-white text-[#0D1B3D] font-semibold hover:bg-white/90 focus:outline-none focus-visible:ring-4 focus-visible:ring-white/40 transition-colors"
            >
              Continue
            </button>
          ) : (
            <button
              type="button"
              onClick={onRestart}
              className="h-[52px] px-7 rounded-full bg-white text-[#0D1B3D] font-semibold hover:bg-white/90 focus:outline-none focus-visible:ring-4 focus-visible:ring-white/40 transition-colors"
            >
              Submit another
            </button>
          )}
        </div>
      </motion.div>
    </div>
  );
};
