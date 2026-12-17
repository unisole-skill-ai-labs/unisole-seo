import React, { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import type { ExtraDetailItem } from './types';

interface BoardingPassProps {
  fromCode: string;
  toCode: string;
  fromCity: string;
  toCity: string;
  passengerName: string;
  travelDate: string;
  travelClass: string;
  hasDateField: boolean;
  hasRouteFields: boolean;
  extraDetails: ExtraDetailItem[];
  progressRatio: number;
  isReview: boolean;
}

const SplitFlapText: React.FC<{
  value: string;
  className?: string;
  prefersReducedMotion: boolean | null;
}> = ({ value, className = '', prefersReducedMotion }) => {
  if (prefersReducedMotion) {
    return <span className={className}>{value}</span>;
  }

  return (
    <span className="inline-block relative overflow-hidden align-bottom" style={{ perspective: '400px' }}>
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={value}
          initial={{ rotateX: -75, opacity: 0, y: -4 }}
          animate={{ rotateX: 0, opacity: 1, y: 0 }}
          exit={{ rotateX: 75, opacity: 0, y: 4 }}
          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
          className={`inline-block origin-center ${className}`}
        >
          {value}
        </motion.span>
      </AnimatePresence>
    </span>
  );
};

export const BoardingPass: React.FC<BoardingPassProps> = ({
  fromCode,
  toCode,
  fromCity,
  toCity,
  passengerName,
  travelDate,
  travelClass,
  hasDateField,
  hasRouteFields,
  extraDetails,
  progressRatio,
  isReview,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const [tilt, setTilt] = useState<{ rx: number; ry: number }>({ rx: 0, ry: 0 });

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (prefersReducedMotion || e.pointerType === 'touch') return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -ny * 7, ry: nx * 9 });
  };

  const handlePointerLeave = () => {
    setTilt({ rx: 0, ry: 0 });
  };

  const clampedProgress = Math.max(0.08, Math.min(1, progressRatio));

  return (
    <motion.div
      initial={prefersReducedMotion ? undefined : { opacity: 0, y: 18, rotateX: 6, rotateY: -4 }}
      animate={
        prefersReducedMotion
          ? undefined
          : { opacity: 1, y: 0, rotateX: tilt.rx, rotateY: tilt.ry }
      }
      transition={{ type: 'spring', stiffness: 220, damping: 24 }}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      style={{ transformStyle: 'preserve-3d', perspective: 1000 }}
      className="relative w-full lg:w-[440px] flex-none self-center rounded-[24px] overflow-hidden bg-white text-[#0D1B3D] shadow-[0_20px_44px_rgba(13,27,61,0.18)]"
    >
      {/* Review light sweep */}
      {isReview && !prefersReducedMotion && (
        <motion.div
          aria-hidden="true"
          initial={{ x: '-120%' }}
          animate={{ x: '220%' }}
          transition={{ duration: 1.15, ease: 'easeInOut' }}
          className="pointer-events-none absolute inset-y-0 left-0 w-1/2 z-20 bg-gradient-to-r from-transparent via-white/45 to-transparent -skew-x-12"
        />
      )}

      {/* Header */}
      <div className="px-6 py-4 bg-[#1746D1] text-white flex items-center justify-between gap-3">
        <strong className="font-semibold tracking-tight">Boarding pass</strong>
        <SplitFlapText
          value={travelClass}
          prefersReducedMotion={prefersReducedMotion}
          className="text-sm font-medium text-white/95"
        />
      </div>

      {/* Body */}
      <div className="p-5 sm:p-7 flex flex-col gap-5 sm:gap-6">
        {hasRouteFields && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div
                  style={{ fontFamily: "'Unbounded', sans-serif" }}
                  className="text-[28px] lg:text-[44px] font-semibold leading-none tracking-tight text-[#0D1B3D]"
                >
                  <SplitFlapText value={fromCode} prefersReducedMotion={prefersReducedMotion} />
                </div>
                {fromCity && (
                  <p className="text-xs text-[#55658C] mt-1 truncate">{fromCity}</p>
                )}
              </div>

              {/* Dotted flight track + moving plane */}
              <div className="relative flex-1 h-8 flex items-center mx-1">
                <svg
                  aria-hidden="true"
                  className="w-full h-3 overflow-visible"
                  viewBox="0 0 120 12"
                  preserveAspectRatio="none"
                >
                  <line
                    x1="2"
                    y1="6"
                    x2="118"
                    y2="6"
                    stroke="#D4DFF5"
                    strokeWidth="2"
                    strokeDasharray="4 4"
                  />
                  <motion.line
                    x1="2"
                    y1="6"
                    x2="118"
                    y2="6"
                    stroke="#1746D1"
                    strokeWidth="2"
                    strokeDasharray="116"
                    animate={{ strokeDashoffset: 116 * (1 - clampedProgress) }}
                    transition={prefersReducedMotion ? { duration: 0 } : { duration: 0.4 }}
                  />
                </svg>
                <motion.div
                  aria-hidden="true"
                  animate={{ left: `${Math.round(clampedProgress * 82)}%` }}
                  transition={prefersReducedMotion ? { duration: 0 } : { type: 'spring', stiffness: 180, damping: 22 }}
                  className="absolute top-1/2 -translate-y-1/2"
                >
                  <svg width="28" height="28" viewBox="0 0 24 24" fill="#FF6B3D">
                    <path d="M22 12l-2-1.5h-5L10 3H8l2.5 7.5H6L4 8H2.5L4 12l-1.5 4H4l2-2.5h4.5L8 21h2l5-7.5h5z" />
                  </svg>
                </motion.div>
              </div>

              <div className="min-w-0 text-right">
                <div
                  style={{ fontFamily: "'Unbounded', sans-serif" }}
                  className="text-[28px] lg:text-[44px] font-semibold leading-none tracking-tight text-[#0D1B3D]"
                >
                  <SplitFlapText value={toCode} prefersReducedMotion={prefersReducedMotion} />
                </div>
                {toCity && (
                  <p className="text-xs text-[#55658C] mt-1 truncate">{toCity}</p>
                )}
              </div>
            </div>
          </div>
        )}

        <div>
          <span className="text-xs sm:text-sm text-[#55658C] block">Passenger</span>
          <strong className="text-[20px] sm:text-[22px] font-semibold leading-snug text-[#0D1B3D] break-words [overflow-wrap:anywhere]">
            <SplitFlapText value={passengerName} prefersReducedMotion={prefersReducedMotion} />
          </strong>
        </div>

        {hasDateField && (
          <div>
            <span className="text-xs sm:text-sm text-[#55658C] block">Travel date</span>
            <strong className="text-base font-semibold text-[#0D1B3D]">
              <SplitFlapText value={travelDate} prefersReducedMotion={prefersReducedMotion} />
            </strong>
          </div>
        )}

        {extraDetails.length > 0 && (
          <div className="pt-2 border-t border-[#EAF2FF] space-y-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#55658C] block">
              Extra details
            </span>
            <dl className="grid grid-cols-1 gap-2">
              {extraDetails.map((item) => (
                <div key={item.id} className="flex items-baseline justify-between gap-3 text-sm">
                  <dt className="text-[#55658C] shrink-0">{item.label}</dt>
                  <dd className="font-semibold text-[#0D1B3D] text-right break-words [overflow-wrap:anywhere]">
                    {item.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        )}

        {/* Dashed tear line & decorative barcode */}
        <div className="relative pt-3 border-t-2 border-dashed border-[#9AA8C9]">
          <svg
            aria-hidden="true"
            width="100%"
            height="36"
            className="block"
            preserveAspectRatio="none"
          >
            <line
              x1="0"
              y1="18"
              x2="100%"
              y2="18"
              stroke="#0D1B3D"
              strokeWidth="36"
              strokeDasharray="3 4 6 3 2 5 4 2"
            />
          </svg>
        </div>
      </div>
    </motion.div>
  );
};
