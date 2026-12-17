import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { formatAnswerDisplay, getQuestionLabel } from './useFormFlow';
import type { FormAnswers, FormQuestion } from './types';

interface ReviewListProps {
  questions: FormQuestion[];
  answers: FormAnswers;
  submitError: string;
  isSubmitting: boolean;
  onEdit: (index: number) => void;
  onBack: () => void;
  onSubmit: () => void;
}

export const ReviewList: React.FC<ReviewListProps> = ({
  questions,
  answers,
  submitError,
  isSubmitting,
  onEdit,
  onBack,
  onSubmit,
}) => {
  const prefersReducedMotion = useReducedMotion();

  return (
    <div className="flex flex-col gap-3 w-full">
      <div className="flex flex-col gap-1.5">
        {questions.map((q, idx) => {
          const label = getQuestionLabel(q);
          const display = formatAnswerDisplay(answers[q.id]).trim() || 'Not provided';
          return (
            <button
              key={q.id}
              type="button"
              onClick={() => onEdit(idx)}
              className="min-h-[44px] w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-[12px] bg-white text-[#0D1B3D] text-left hover:bg-white/90 focus:outline-none focus-visible:ring-4 focus-visible:ring-[#1746D1]/25 transition-colors"
            >
              <span className="text-sm sm:text-base break-words [overflow-wrap:anywhere]">
                <span className="text-[#55658C]">{label}: </span>
                <span className="font-medium">{display}</span>
              </span>
              <strong className="text-sm font-semibold text-[#1746D1] shrink-0">Edit</strong>
            </button>
          );
        })}
      </div>

      {submitError && (
        <div
          role="alert"
          className="p-3 rounded-[12px] bg-[#B42318]/10 border border-[#B42318]/30 text-sm font-medium text-[#B42318]"
        >
          {submitError}
        </div>
      )}

      <div className="flex items-center gap-3 pt-1">
        <button
          type="button"
          onClick={onBack}
          disabled={isSubmitting}
          className="h-[56px] px-5 rounded-[14px] bg-white text-[#0D1B3D] border-2 border-[#0D1B3D]/15 font-semibold hover:bg-white/80 disabled:opacity-50 focus:outline-none focus-visible:ring-4 focus-visible:ring-[#1746D1]/25 transition-colors"
        >
          Back
        </button>

        <button
          type="button"
          onClick={onSubmit}
          disabled={isSubmitting}
          className="relative flex-1 h-[56px] px-5 rounded-[14px] bg-[#0D1B3D] text-white font-semibold overflow-hidden disabled:opacity-80 hover:bg-[#0D1B3D]/95 focus:outline-none focus-visible:ring-4 focus-visible:ring-[#1746D1]/35 transition-colors"
        >
          {isSubmitting ? (
            <span className="inline-flex items-center justify-center gap-2.5">
              <motion.svg
                aria-hidden="true"
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="#FF6B3D"
                animate={prefersReducedMotion ? undefined : { x: [-6, 8, -6] }}
                transition={{ duration: 0.9, repeat: Infinity, ease: 'easeInOut' }}
              >
                <path d="M22 12l-2-1.5h-5L10 3H8l2.5 7.5H6L4 8H2.5L4 12l-1.5 4H4l2-2.5h4.5L8 21h2l5-7.5h5z" />
              </motion.svg>
              <span>Taxiing for takeoff...</span>
            </span>
          ) : submitError ? (
            'Retry booking'
          ) : (
            'Submit booking'
          )}
        </button>
      </div>
    </div>
  );
};
