import React, { useEffect } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { BoardingPass } from './BoardingPass';
import { LaunchScreen } from './LaunchScreen';
import { QuestionInput } from './QuestionInput';
import { ReviewList } from './ReviewList';
import { getQuestionLabel, useFormFlow } from './useFormFlow';
import type { FormRecord } from './types';

interface BoardingPassFormProps {
  form: FormRecord;
}

const FONT_LINK_ID = 'unisole-boarding-pass-fonts';
const FONT_HREF =
  'https://fonts.googleapis.com/css2?family=Unbounded:wght@600&family=Plus+Jakarta+Sans:wght@400;600&display=swap';

export const BoardingPassForm: React.FC<BoardingPassFormProps> = ({ form }) => {
  const prefersReducedMotion = useReducedMotion();
  const flow = useFormFlow(form);

  // Load Unbounded & Plus Jakarta Sans only while BoardingPassForm is mounted
  useEffect(() => {
    document.title = `${form.title} | Unisole`;
    let link = document.getElementById(FONT_LINK_ID) as HTMLLinkElement | null;
    if (!link) {
      link = document.createElement('link');
      link.id = FONT_LINK_ID;
      link.rel = 'stylesheet';
      link.href = FONT_HREF;
      document.head.appendChild(link);
    }
  }, [form.title]);

  const hasRouteFields = Boolean(flow.passMapping.from || flow.passMapping.to);
  const hasDateField = Boolean(flow.passMapping.date);
  const headingId = 'bp-step-heading';
  const errorId = 'bp-step-error';

  const stepText = flow.isReview
    ? 'Check your details'
    : `Question ${flow.step + 1} of ${flow.questions.length}`;

  const heading = flow.isReview
    ? 'Ready to fly?'
    : flow.currentQuestion
    ? getQuestionLabel(flow.currentQuestion)
    : form.title;

  const nextLabel = flow.editingFromReview ? 'Save change' : 'Next';

  return (
    <div
      className="min-h-screen w-full bg-[#EAF2FF] text-[#0D1B3D] flex flex-col justify-center"
      style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: '16px' }}
    >
      {flow.isDone && (
        <LaunchScreen
          passengerName={flow.passengerName}
          fromCode={flow.fromCode}
          toCode={flow.toCode}
          hasRouteFields={hasRouteFields}
          successMessage={flow.successMessage}
          redirectUrl={flow.redirectUrl}
          onContinue={flow.continueRedirect}
          onRestart={flow.resetForm}
        />
      )}

      {!flow.isDone && (
        <div className="w-full max-w-[1280px] mx-auto px-5 py-6 lg:px-20 lg:py-14 flex flex-col lg:flex-row lg:items-center gap-5 lg:gap-[72px]">
          {/* Mobile compact route strip (hidden on desktop and hidden on review) */}
          {!flow.isReview && (
            <div className="lg:hidden px-4 py-3.5 rounded-[16px] bg-[#1746D1] text-white flex items-center justify-between gap-3">
              <strong className="font-semibold text-sm">
                {hasRouteFields ? `${flow.fromCode} to ${flow.toCode}` : form.title}
              </strong>
              <span className="text-sm text-white/95 truncate max-w-[50%]">
                {flow.passengerName}
              </span>
            </div>
          )}

          {/* Left Column: Question or Review */}
          <div className="flex-1 min-w-0 flex flex-col justify-center gap-3.5 order-2 lg:order-1">
            {form.description && flow.step === 0 && !flow.isReview && (
              <p className="text-sm text-[#55658C]">{form.description}</p>
            )}

            <span className="text-sm font-medium text-[#44557F]">{stepText}</span>

            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={flow.isReview ? 'review' : flow.currentQuestion?.id || flow.step}
                initial={prefersReducedMotion ? undefined : { opacity: 0, x: 18 }}
                animate={{ opacity: 1, x: 0 }}
                exit={prefersReducedMotion ? undefined : { opacity: 0, x: -18 }}
                transition={{ duration: prefersReducedMotion ? 0 : 0.22, ease: 'easeOut' }}
                className="flex flex-col gap-3.5"
              >
                <h1
                  id={headingId}
                  style={{ fontFamily: "'Unbounded', sans-serif" }}
                  className="text-[24px] lg:text-[36px] font-semibold leading-[1.3] text-[#0D1B3D] break-words"
                >
                  {heading}
                  {!flow.isReview && flow.currentQuestion?.required && (
                    <span className="text-[#FF6B3D] ml-1.5" aria-hidden="true">
                      *
                    </span>
                  )}
                </h1>

                {!flow.isReview && flow.currentQuestion && (
                  <>
                    <QuestionInput
                      question={flow.currentQuestion}
                      headingId={headingId}
                      errorId={errorId}
                      hasError={Boolean(flow.error)}
                      shakeKey={flow.shakeKey}
                      value={flow.answers[flow.currentQuestion.id]}
                      onChange={(val) => flow.setAnswer(flow.currentQuestion!.id, val)}
                      onToggleMulti={(opt) =>
                        flow.toggleMultiAnswer(flow.currentQuestion!.id, opt)
                      }
                      onEnterAdvance={flow.goNext}
                    />

                    <span
                      id={errorId}
                      role="alert"
                      aria-live="assertive"
                      className="min-h-[20px] text-sm font-medium text-[#B42318]"
                    >
                      {flow.error}
                    </span>

                    <div className="flex items-center gap-3">
                      {(flow.step > 0 || flow.editingFromReview) && (
                        <button
                          type="button"
                          onClick={flow.goBack}
                          className="h-[56px] px-5 rounded-[14px] bg-white text-[#0D1B3D] border-2 border-[#0D1B3D]/15 font-semibold hover:bg-white/80 focus:outline-none focus-visible:ring-4 focus-visible:ring-[#1746D1]/25 transition-colors"
                        >
                          Back
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={flow.goNext}
                        className="flex-1 h-[56px] px-6 rounded-[14px] bg-[#0D1B3D] text-white font-semibold hover:bg-[#0D1B3D]/95 focus:outline-none focus-visible:ring-4 focus-visible:ring-[#1746D1]/35 transition-colors"
                      >
                        {nextLabel}
                      </button>
                    </div>
                  </>
                )}

                {flow.isReview && (
                  <ReviewList
                    questions={flow.questions}
                    answers={flow.answers}
                    submitError={flow.submitError}
                    isSubmitting={flow.isSubmitting}
                    onEdit={flow.editQuestion}
                    onBack={flow.goBack}
                    onSubmit={flow.submitBooking}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Right Column (Desktop always, Mobile on Review) */}
          <div className={`${flow.isReview ? 'block' : 'hidden lg:block'} order-1 lg:order-2 flex-none`}>
            <BoardingPass
              fromCode={flow.fromCode}
              toCode={flow.toCode}
              fromCity={flow.fromCity}
              toCity={flow.toCity}
              passengerName={flow.passengerName}
              travelDate={flow.travelDate}
              travelClass={flow.travelClass}
              hasDateField={hasDateField}
              hasRouteFields={hasRouteFields}
              extraDetails={flow.extraDetails}
              progressRatio={flow.progressRatio}
              isReview={flow.isReview}
            />
          </div>
        </div>
      )}
    </div>
  );
};
