import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Star } from 'lucide-react';
import type { FormAnswerValue, FormQuestion } from './types';

interface QuestionInputProps {
  question: FormQuestion;
  headingId: string;
  errorId: string;
  hasError: boolean;
  shakeKey: number;
  value: FormAnswerValue | undefined;
  onChange: (value: FormAnswerValue) => void;
  onToggleMulti: (option: string) => void;
  onEnterAdvance: () => void;
}

export const QuestionInput: React.FC<QuestionInputProps> = ({
  question,
  headingId,
  errorId,
  hasError,
  shakeKey,
  value,
  onChange,
  onToggleMulti,
  onEnterAdvance,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const qType = question.type || 'short_text';
  const stringVal = typeof value === 'string' || typeof value === 'number' ? String(value) : '';
  const arrayVal = Array.isArray(value) ? value : [];

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement | HTMLSelectElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      onEnterAdvance();
    }
  };

  const commonInputClass =
    'w-full min-h-[56px] px-4 rounded-[14px] border-2 border-[#1746D1] bg-white text-[#0D1B3D] text-base placeholder:text-[#55658C]/70 focus:outline-none focus-visible:ring-4 focus-visible:ring-[#1746D1]/25 transition-shadow';

  const shakeAnimate =
    hasError && shakeKey > 0 && !prefersReducedMotion
      ? { x: [0, -8, 8, -6, 6, -2, 2, 0] }
      : { x: 0 };

  return (
    <motion.div
      key={`shake-${question.id}-${shakeKey}`}
      animate={shakeAnimate}
      transition={{ duration: 0.36 }}
      className="w-full"
    >
      {(qType === 'short_text' || qType === 'text') && (
        <input
          id={`bp-input-${question.id}`}
          type="text"
          aria-labelledby={headingId}
          aria-describedby={hasError ? errorId : undefined}
          aria-invalid={hasError}
          required={Boolean(question.required)}
          placeholder={question.placeholder || 'Type your answer...'}
          value={stringVal}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          autoFocus
          className={commonInputClass}
        />
      )}

      {(qType === 'long_text' || qType === 'textarea') && (
        <textarea
          id={`bp-input-${question.id}`}
          rows={4}
          aria-labelledby={headingId}
          aria-describedby={hasError ? errorId : undefined}
          aria-invalid={hasError}
          required={Boolean(question.required)}
          placeholder={question.placeholder || 'Write your response...'}
          value={stringVal}
          onChange={(e) => onChange(e.target.value)}
          autoFocus
          className="w-full p-4 rounded-[14px] border-2 border-[#1746D1] bg-white text-[#0D1B3D] text-base placeholder:text-[#55658C]/70 focus:outline-none focus-visible:ring-4 focus-visible:ring-[#1746D1]/25 resize-y"
        />
      )}

      {qType === 'phone' && (
        <input
          id={`bp-input-${question.id}`}
          type="tel"
          inputMode="tel"
          aria-labelledby={headingId}
          aria-describedby={hasError ? errorId : undefined}
          aria-invalid={hasError}
          required={Boolean(question.required)}
          placeholder={question.placeholder || 'WhatsApp / mobile number'}
          value={stringVal}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          autoFocus
          className={commonInputClass}
        />
      )}

      {qType === 'email' && (
        <input
          id={`bp-input-${question.id}`}
          type="email"
          inputMode="email"
          aria-labelledby={headingId}
          aria-describedby={hasError ? errorId : undefined}
          aria-invalid={hasError}
          required={Boolean(question.required)}
          placeholder={question.placeholder || 'name@example.com'}
          value={stringVal}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          autoFocus
          className={commonInputClass}
        />
      )}

      {qType === 'number' && (
        <input
          id={`bp-input-${question.id}`}
          type="number"
          inputMode="numeric"
          aria-labelledby={headingId}
          aria-describedby={hasError ? errorId : undefined}
          aria-invalid={hasError}
          required={Boolean(question.required)}
          placeholder={question.placeholder || 'Enter a number'}
          value={stringVal}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          autoFocus
          className={commonInputClass}
        />
      )}

      {qType === 'date' && (
        <input
          id={`bp-input-${question.id}`}
          type="date"
          aria-labelledby={headingId}
          aria-describedby={hasError ? errorId : undefined}
          aria-invalid={hasError}
          required={Boolean(question.required)}
          value={stringVal}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          autoFocus
          className={commonInputClass}
        />
      )}

      {qType === 'dropdown' && (
        <select
          id={`bp-input-${question.id}`}
          aria-labelledby={headingId}
          aria-describedby={hasError ? errorId : undefined}
          aria-invalid={hasError}
          required={Boolean(question.required)}
          value={stringVal}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          autoFocus
          className={commonInputClass}
        >
          <option value="">Choose an option...</option>
          {(question.options || []).map((opt) => (
            <option key={opt} value={opt}>
              {opt}
            </option>
          ))}
        </select>
      )}

      {qType === 'single-select' && (
        <div
          role="radiogroup"
          aria-labelledby={headingId}
          aria-describedby={hasError ? errorId : undefined}
          className="grid grid-cols-1 sm:grid-cols-2 gap-3"
        >
          {(question.options || []).map((opt) => {
            const selected = stringVal === opt;
            return (
              <motion.button
                key={opt}
                type="button"
                role="radio"
                aria-checked={selected}
                whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}
                animate={
                  prefersReducedMotion
                    ? undefined
                    : { scale: selected ? 1.015 : 1 }
                }
                transition={{ type: 'spring', stiffness: 450, damping: 28 }}
                onClick={() => onChange(opt)}
                className={`min-h-[56px] px-4 py-3 rounded-[14px] border-2 border-[#1746D1] font-semibold text-left sm:text-center transition-colors focus:outline-none focus-visible:ring-4 focus-visible:ring-[#1746D1]/30 break-words ${
                  selected
                    ? 'bg-[#1746D1] text-white'
                    : 'bg-white text-[#0D1B3D] hover:bg-[#1746D1]/5'
                }`}
              >
                {opt}
              </motion.button>
            );
          })}
        </div>
      )}

      {qType === 'multi-select' && (
        <div
          role="group"
          aria-labelledby={headingId}
          aria-describedby={hasError ? errorId : undefined}
          className="grid grid-cols-1 sm:grid-cols-2 gap-3"
        >
          {(question.options || []).map((opt) => {
            const selected = arrayVal.includes(opt);
            return (
              <motion.button
                key={opt}
                type="button"
                role="checkbox"
                aria-checked={selected}
                whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}
                animate={
                  prefersReducedMotion
                    ? undefined
                    : { scale: selected ? 1.015 : 1 }
                }
                transition={{ type: 'spring', stiffness: 450, damping: 28 }}
                onClick={() => onToggleMulti(opt)}
                className={`min-h-[56px] px-4 py-3 rounded-[14px] border-2 border-[#1746D1] font-semibold text-left sm:text-center transition-colors focus:outline-none focus-visible:ring-4 focus-visible:ring-[#1746D1]/30 break-words ${
                  selected
                    ? 'bg-[#1746D1] text-white'
                    : 'bg-white text-[#0D1B3D] hover:bg-[#1746D1]/5'
                }`}
              >
                {opt}
              </motion.button>
            );
          })}
        </div>
      )}

      {qType === 'rating' && (
        <div
          role="radiogroup"
          aria-labelledby={headingId}
          aria-describedby={hasError ? errorId : undefined}
          className="flex flex-wrap items-center gap-2 sm:gap-3"
        >
          {[1, 2, 3, 4, 5].map((star) => {
            const numericVal = typeof value === 'number' ? value : Number(stringVal || 0);
            const filled = numericVal >= star;
            return (
              <motion.button
                key={star}
                type="button"
                role="radio"
                aria-checked={numericVal === star}
                aria-label={`${star} out of 5 stars`}
                whileTap={prefersReducedMotion ? undefined : { scale: 0.9 }}
                onClick={() => onChange(star)}
                className={`w-12 h-12 rounded-[14px] border-2 flex items-center justify-center transition-colors focus:outline-none focus-visible:ring-4 focus-visible:ring-[#1746D1]/30 ${
                  filled
                    ? 'border-[#1746D1] bg-[#1746D1]/10'
                    : 'border-[#1746D1]/40 bg-white hover:border-[#1746D1]'
                }`}
              >
                <Star
                  className={`w-6 h-6 ${
                    filled ? 'fill-[#FF6B3D] text-[#FF6B3D]' : 'text-[#55658C]'
                  }`}
                />
              </motion.button>
            );
          })}
        </div>
      )}
    </motion.div>
  );
};
