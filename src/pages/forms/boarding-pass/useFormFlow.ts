import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { API_ENDPOINTS } from '../../../config/api';
import { setAuthSession } from '../../../utils/auth';
import type {
  ExtraDetailItem,
  FormAnswers,
  FormAnswerValue,
  FormQuestion,
  FormRecord,
  PassMapping,
  SubmitFormResponse,
} from './types';

const CITY_CODE_OVERRIDES: Record<string, string> = {
  delhi: 'DEL',
  'new delhi': 'DEL',
  mumbai: 'BOM',
  bengaluru: 'BLR',
  bangalore: 'BLR',
  goa: 'GOI',
  shimla: 'SLV',
  chandigarh: 'IXC',
  hyderabad: 'HYD',
  chennai: 'MAA',
  kolkata: 'CCU',
  pune: 'PNQ',
  jaipur: 'JAI',
};

export function toCityCode(raw?: FormAnswerValue): string {
  if (typeof raw !== 'string') return '___';
  const trimmed = raw.trim();
  if (!trimmed) return '___';
  const known = CITY_CODE_OVERRIDES[trimmed.toLowerCase()];
  if (known) return known;
  const letters = trimmed.replace(/[^a-zA-Z]/g, '').toUpperCase();
  if (letters.length >= 3) return letters.slice(0, 3);
  if (letters.length > 0) return letters.padEnd(3, '_');
  return trimmed.slice(0, 3).toUpperCase();
}

export function formatAnswerDisplay(value: FormAnswerValue | undefined): string {
  if (value === undefined || value === null) return '';
  if (Array.isArray(value)) return value.join(', ');
  return String(value);
}

export function getQuestionLabel(q: FormQuestion): string {
  return (q.title || q.label || q.id).trim();
}

function validateQuestionValue(q: FormQuestion, value: FormAnswerValue | undefined): string {
  const str = formatAnswerDisplay(value).trim();
  const isEmpty =
    value === undefined ||
    value === null ||
    (Array.isArray(value) ? value.length === 0 : str.length === 0);

  if (q.required && isEmpty) {
    return 'Please answer this to continue';
  }
  if (isEmpty) return '';

  if (q.type === 'email') {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(str)) {
      return 'Please enter a valid email address';
    }
  }

  if (q.type === 'phone') {
    const digits = str.replace(/\D/g, '');
    if (!/^[+\d\s().-]+$/.test(str) || digits.length < 7) {
      return 'Please enter a valid phone number';
    }
  }

  return '';
}

export interface UseFormFlowResult {
  questions: FormQuestion[];
  step: number;
  isReview: boolean;
  isDone: boolean;
  currentQuestion: FormQuestion | null;
  editingFromReview: boolean;
  answers: FormAnswers;
  error: string;
  shakeKey: number;
  isSubmitting: boolean;
  submitError: string;
  successMessage: string;
  redirectUrl: string | null;
  progressRatio: number;
  passMapping: PassMapping;
  passengerName: string;
  fromCity: string;
  toCity: string;
  fromCode: string;
  toCode: string;
  travelDate: string;
  travelClass: string;
  extraDetails: ExtraDetailItem[];
  setAnswer: (questionId: string, value: FormAnswerValue) => void;
  toggleMultiAnswer: (questionId: string, option: string) => void;
  goNext: () => void;
  goBack: () => void;
  editQuestion: (index: number) => void;
  submitBooking: () => Promise<void>;
  resetForm: () => void;
  continueRedirect: () => void;
}

export function useFormFlow(form: FormRecord): UseFormFlowResult {
  const questions = useMemo<FormQuestion[]>(
    () => (Array.isArray(form.schema?.questions) ? form.schema.questions : []),
    [form.schema?.questions]
  );
  const passMapping = useMemo<PassMapping>(
    () => form.metadata?.passMapping || {},
    [form.metadata?.passMapping]
  );

  const [step, setStep] = useState(0);
  const [editingFromReview, setEditingFromReview] = useState(false);
  const [answers, setAnswers] = useState<FormAnswers>({});
  const [error, setError] = useState('');
  const [shakeKey, setShakeKey] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [isDone, setIsDone] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [redirectUrl, setRedirectUrl] = useState<string | null>(null);
  const submitLockRef = useRef(false);

  const isReview = !isDone && step >= questions.length;
  const currentQuestion = !isReview && !isDone ? questions[step] ?? null : null;

  const triggerError = useCallback((msg: string) => {
    setError(msg);
    setShakeKey((k) => k + 1);
  }, []);

  const setAnswer = useCallback((questionId: string, value: FormAnswerValue) => {
    setAnswers((prev) => ({ ...prev, [questionId]: value }));
    setError('');
    setSubmitError('');
  }, []);

  const toggleMultiAnswer = useCallback((questionId: string, option: string) => {
    setAnswers((prev) => {
      const existing = prev[questionId];
      const current = Array.isArray(existing) ? existing : [];
      const next = current.includes(option)
        ? current.filter((item) => item !== option)
        : [...current, option];
      return { ...prev, [questionId]: next };
    });
    setError('');
    setSubmitError('');
  }, []);

  const checkCitiesDiffer = useCallback(
    (candidateAnswers: FormAnswers): boolean => {
      if (!passMapping.from || !passMapping.to) return true;
      const fromVal = formatAnswerDisplay(candidateAnswers[passMapping.from]).trim().toLowerCase();
      const toVal = formatAnswerDisplay(candidateAnswers[passMapping.to]).trim().toLowerCase();
      if (!fromVal || !toVal) return true;
      return fromVal !== toVal;
    },
    [passMapping.from, passMapping.to]
  );

  const goNext = useCallback(() => {
    if (isReview || isDone || !currentQuestion) return;

    const validationMsg = validateQuestionValue(currentQuestion, answers[currentQuestion.id]);
    if (validationMsg) {
      triggerError(validationMsg);
      return;
    }

    if (
      (currentQuestion.id === passMapping.from || currentQuestion.id === passMapping.to) &&
      !checkCitiesDiffer(answers)
    ) {
      triggerError('Departure and destination cities must be different');
      return;
    }

    setError('');
    if (editingFromReview) {
      setEditingFromReview(false);
      setStep(questions.length);
    } else {
      setStep((s) => Math.min(s + 1, questions.length));
    }
  }, [
    isReview,
    isDone,
    currentQuestion,
    answers,
    passMapping.from,
    passMapping.to,
    checkCitiesDiffer,
    editingFromReview,
    questions.length,
    triggerError,
  ]);

  const goBack = useCallback(() => {
    if (isDone) return;
    setError('');
    if (editingFromReview) {
      setEditingFromReview(false);
      setStep(questions.length);
      return;
    }
    setStep((s) => Math.max(0, s - 1));
  }, [isDone, editingFromReview, questions.length]);

  const editQuestion = useCallback((index: number) => {
    setError('');
    setSubmitError('');
    setEditingFromReview(true);
    setStep(index);
  }, []);

  const submitBooking = useCallback(async () => {
    if (submitLockRef.current || isSubmitting || isDone) return;

    if (!checkCitiesDiffer(answers)) {
      const toIndex = questions.findIndex((q) => q.id === passMapping.to);
      if (toIndex >= 0) {
        setEditingFromReview(true);
        setStep(toIndex);
      }
      triggerError('Departure and destination cities must be different');
      return;
    }

    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      const msg = validateQuestionValue(q, answers[q.id]);
      if (msg) {
        setEditingFromReview(true);
        setStep(i);
        triggerError(msg);
        return;
      }
    }

    submitLockRef.current = true;
    setIsSubmitting(true);
    setSubmitError('');

    try {
      const nameVal = formatAnswerDisplay(answers.full_name || answers.name).trim() || undefined;
      const phoneVal =
        formatAnswerDisplay(answers.phone || answers.whatsapp || answers.mobile).trim() || undefined;
      const emailVal = formatAnswerDisplay(answers.email).trim() || undefined;
      const collegeVal =
        formatAnswerDisplay(answers.college || answers.collegeName).trim() || undefined;

      const res = await fetch(API_ENDPOINTS.forms.submit(form.slug), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: nameVal,
          phone: phoneVal,
          email: emailVal,
          collegeName: collegeVal,
          answers,
        }),
      });

      let data: SubmitFormResponse = {};
      try {
        data = (await res.json()) as SubmitFormResponse;
      } catch {
        // Non-JSON 2xx or error body handled below
      }

      if (!res.ok) {
        throw new Error(data.message || 'Could not submit your booking. Please try again.');
      }

      if (data.token && data.user) {
        setAuthSession({ token: data.token, user: data.user });
      }

      const resolvedSuccess =
        form.metadata?.successMessage ||
        data.message ||
        'Your boarding pass is confirmed!';
      const resolvedRedirect = data.redirectUrl || form.metadata?.redirectUrl || null;

      setSuccessMessage(resolvedSuccess);
      setRedirectUrl(resolvedRedirect);
      setIsDone(true);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Could not submit your booking. Please try again.';
      setSubmitError(message);
    } finally {
      submitLockRef.current = false;
      setIsSubmitting(false);
    }
  }, [
    isSubmitting,
    isDone,
    checkCitiesDiffer,
    answers,
    questions,
    passMapping.to,
    form.slug,
    form.metadata?.successMessage,
    form.metadata?.redirectUrl,
    triggerError,
  ]);

  const resetForm = useCallback(() => {
    setAnswers({});
    setStep(0);
    setEditingFromReview(false);
    setError('');
    setSubmitError('');
    setIsDone(false);
    setSuccessMessage('');
    setRedirectUrl(null);
  }, []);

  const continueRedirect = useCallback(() => {
    if (redirectUrl) {
      window.location.href = redirectUrl;
    }
  }, [redirectUrl]);

  // Automatic redirect after launch animation (~3.2s) if redirectUrl is configured
  useEffect(() => {
    if (!isDone || !redirectUrl) return;
    const timer = window.setTimeout(() => {
      window.location.href = redirectUrl;
    }, 3400);
    return () => window.clearTimeout(timer);
  }, [isDone, redirectUrl]);

  const mappedIds = useMemo(() => {
    return new Set(
      [
        passMapping.passenger,
        passMapping.from,
        passMapping.to,
        passMapping.date,
        passMapping.travelClass,
      ].filter((id): id is string => Boolean(id))
    );
  }, [passMapping]);

  const passengerRaw =
    (passMapping.passenger ? answers[passMapping.passenger] : undefined) ??
    answers.full_name ??
    answers.name;
  const passengerName = formatAnswerDisplay(passengerRaw).trim() || 'Your name';

  const fromCity = passMapping.from
    ? formatAnswerDisplay(answers[passMapping.from]).trim()
    : '';
  const toCity = passMapping.to
    ? formatAnswerDisplay(answers[passMapping.to]).trim()
    : '';

  const fromCode = toCityCode(fromCity);
  const toCode = toCityCode(toCity);

  const travelDate = passMapping.date
    ? formatAnswerDisplay(answers[passMapping.date]).trim() || 'Not chosen'
    : '';
  const travelClass = passMapping.travelClass
    ? formatAnswerDisplay(answers[passMapping.travelClass]).trim() || 'Class'
    : 'Economy';

  const extraDetails = useMemo<ExtraDetailItem[]>(() => {
    const items: ExtraDetailItem[] = [];
    for (const q of questions) {
      if (mappedIds.has(q.id)) continue;
      if (!passMapping.passenger && (q.id === 'full_name' || q.id === 'name')) continue;
      const formatted = formatAnswerDisplay(answers[q.id]).trim();
      if (!formatted) continue;
      items.push({
        id: q.id,
        label: getQuestionLabel(q),
        value: formatted,
      });
    }
    return items;
  }, [questions, mappedIds, passMapping.passenger, answers]);

  const progressRatio = useMemo(() => {
    if (questions.length === 0) return 1;
    if (isReview || isDone) return 1;
    return Math.min(1, Math.max(0, (step + 1) / (questions.length + 1)));
  }, [questions.length, isReview, isDone, step]);

  return {
    questions,
    step,
    isReview,
    isDone,
    currentQuestion,
    editingFromReview,
    answers,
    error,
    shakeKey,
    isSubmitting,
    submitError,
    successMessage,
    redirectUrl,
    progressRatio,
    passMapping,
    passengerName,
    fromCity,
    toCity,
    fromCode,
    toCode,
    travelDate,
    travelClass,
    extraDetails,
    setAnswer,
    toggleMultiAnswer,
    goNext,
    goBack,
    editQuestion,
    submitBooking,
    resetForm,
    continueRedirect,
  };
}
