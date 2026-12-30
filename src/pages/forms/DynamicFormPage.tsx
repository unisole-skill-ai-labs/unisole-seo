import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { CheckCircle2, AlertCircle, Loader2, Star } from 'lucide-react';
import { API_ENDPOINTS } from '../../config/api';
import StudentSurveyPage from '../survey/StudentSurveyPage';
import { BoardingPassForm } from './boarding-pass/BoardingPassForm';

interface FormQuestion {
  id: string;
  title?: string;
  label?: string;
  description?: string;
  subtitle?: string;
  type?: string;
  required?: boolean;
  placeholder?: string;
  options?: string[];
  allowOther?: boolean;
}

export default function DynamicFormPage() {
  const { slug = 'student-skills-survey' } = useParams<{ slug?: string }>();
  const [form, setForm] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [answers, setAnswers] = useState<Record<string, any>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submittedMsg, setSubmittedMsg] = useState('');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError('');
    fetch(API_ENDPOINTS.forms.get(slug))
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok || !data?.data) {
          throw new Error(data?.message || 'This form is not available or is no longer accepting responses.');
        }
        if (!cancelled) {
          setForm(data.data);
          document.title = `${data.data.title} | Unisole`;
        }
      })
      .catch((err: any) => {
        if (!cancelled) setLoadError(err?.message || 'Unable to load form.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="min-h-screen bg-zinc-50 flex items-center justify-center p-4">
        <div className="flex items-center gap-2.5 text-sm font-medium text-zinc-600">
          <Loader2 className="w-5 h-5 animate-spin text-violet-600" />
          <span>Loading form...</span>
        </div>
      </div>
    );
  }

  if (loadError || !form) {
    return (
      <div className="min-h-screen bg-zinc-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white border border-zinc-200 rounded-2xl p-6 text-center space-y-3 shadow-xs">
          <AlertCircle className="w-10 h-10 text-zinc-400 mx-auto" />
          <h1 className="text-lg font-bold text-zinc-900">Form Unavailable</h1>
          <p className="text-sm text-zinc-600">
            {loadError || 'This form is no longer accepting responses.'}
          </p>
        </div>
      </div>
    );
  }

  // Keep the bespoke Himachal NEP Student Skills Survey experience intact
  if (slug === 'student-skills-survey' || form.metadata?.formType === 'LEGACY_SURVEY') {
    return <StudentSurveyPage />;
  }

  if (form.isActive === false) {
    return (
      <div className="min-h-screen bg-zinc-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white border border-zinc-200 rounded-2xl p-6 text-center space-y-3 shadow-xs">
          <AlertCircle className="w-10 h-10 text-zinc-400 mx-auto" />
          <h1 className="text-lg font-bold text-zinc-900">Form Unavailable</h1>
          <p className="text-sm text-zinc-600">
            This form is no longer accepting responses.
          </p>
        </div>
      </div>
    );
  }

  if (form.metadata?.displayStyle === 'BOARDING_PASS') {
    return <BoardingPassForm form={form} />;
  }

  const questions: FormQuestion[] = Array.isArray(form.schema?.questions)
    ? form.schema.questions
    : [];

  const updateAnswer = (qId: string, val: any) => {
    setAnswers((prev) => ({ ...prev, [qId]: val }));
  };

  const toggleMultiChoice = (qId: string, option: string) => {
    setAnswers((prev) => {
      const current = Array.isArray(prev[qId]) ? prev[qId] : [];
      const next = current.includes(option)
        ? current.filter((x: string) => x !== option)
        : [...current, option];
      return { ...prev, [qId]: next };
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError('');

    for (const q of questions) {
      if (q.type === 'section') continue;
      const val = answers[q.id];
      const empty =
        val === undefined ||
        val === null ||
        (typeof val === 'string' && !val.trim()) ||
        (Array.isArray(val) && val.length === 0);
      if (q.required && empty) {
        setSubmitError(`Please answer "${q.title || q.label || q.id}".`);
        return;
      }
      if (q.type === 'phone' && typeof val === 'string' && val.trim()) {
        const digits = val.replace(/\D/g, '');
        if (!/^\d{10}$/.test(digits)) {
          setSubmitError(`Please enter a valid 10-digit number for "${q.title || q.label || q.id}".`);
          return;
        }
      }
    }

    setSubmitting(true);
    try {
      const res = await fetch(API_ENDPOINTS.forms.submit(slug), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: answers.full_name || answers.name || undefined,
          phone: answers.phone || answers.whatsapp || answers.mobile || undefined,
          email: answers.email || undefined,
          collegeName: answers.college || answers.collegeName || undefined,
          answers,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || 'Failed to submit form response.');
      }
      if (data.redirectUrl) {
        window.location.href = data.redirectUrl;
        return;
      }
      setSubmittedMsg(data.message || 'Thank you! Your response has been recorded.');
    } catch (err: any) {
      setSubmitError(err?.message || 'Submission failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedMsg) {
    return (
      <div className="min-h-screen bg-[#f3f2fb] flex items-center justify-center p-4">
        <div className="max-w-lg w-full bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
          <div className="h-2.5 bg-[#5746e3]" />
          <div className="p-8 text-center space-y-4">
            <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto" />
            <h1 className="text-xl font-bold text-slate-900">{form.title}</h1>
            <p className="text-sm text-slate-600">{submittedMsg}</p>
            <button
              type="button"
              onClick={() => {
                setAnswers({});
                setSubmittedMsg('');
              }}
              className="text-xs font-semibold text-[#5746e3] hover:underline cursor-pointer"
            >
              Submit another response
            </button>
          </div>
        </div>
      </div>
    );
  }

  let runningNum = 0;
  const totalSections = questions.filter((q) => q.type === 'section').length;
  let runningSec = 0;

  return (
    <div className="min-h-screen bg-[#f3f2fb] py-8 sm:py-10 px-4">
      <div className="max-w-2xl mx-auto space-y-4">
        {/* Header Card matching Unisole Public Survey View */}
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
          <div className="h-2.5 bg-[#5746e3]" />
          <div className="p-6 sm:p-8 space-y-3">
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight leading-snug">
              {form.title}
            </h1>
            {form.description && (
              <div className="text-sm text-slate-600 leading-relaxed bg-slate-50 p-4 rounded-xl border border-slate-100 whitespace-pre-line">
                {form.description}
              </div>
            )}
            <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
              <span className="text-red-500 font-medium">* Indicates required question</span>
              <span className="text-slate-400 font-mono">
                {questions.filter((q) => q.type !== 'section').length} questions
              </span>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {questions.map((q) => {
            if (q.type === 'section') {
              runningSec += 1;
              return (
                <div key={q.id} className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm mt-6">
                  <div className="bg-[#5746e3] px-5 py-1.5 text-[11px] font-bold uppercase tracking-wider text-white">
                    Section {runningSec} of {totalSections}
                  </div>
                  <div className="p-5 sm:p-6 space-y-1">
                    <h2 className="text-lg font-bold text-slate-900">{q.title || q.label || 'Section'}</h2>
                    {(q.description || q.subtitle) && (
                      <p className="text-xs text-slate-500">{q.description || q.subtitle}</p>
                    )}
                  </div>
                </div>
              );
            }

            runningNum += 1;
            const qNum = runningNum;
            const label = q.title || q.label || q.id;
            const qDesc = q.description || q.subtitle;
            const qType = q.type || 'short_text';
            const value = answers[q.id];
            const otherVal = answers[`${q.id}_other`] || '';

            return (
              <div
                key={q.id}
                className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-3"
              >
                <div>
                  <label className="block text-base font-semibold text-slate-900 leading-snug">
                    {qNum}. {label}
                    {q.required && <span className="text-red-500 ml-1">*</span>}
                  </label>
                  {qDesc && <p className="text-xs text-slate-500 mt-0.5">{qDesc}</p>}
                </div>

                {(qType === 'short_text' || qType === 'text') && (
                  <input
                    type="text"
                    required={q.required}
                    placeholder={q.placeholder || 'Your answer'}
                    value={value || ''}
                    onChange={(e) => updateAnswer(q.id, e.target.value)}
                    className="w-full border-b border-slate-300 focus:border-[#5746e3] outline-none text-sm py-2 bg-transparent text-slate-900 transition-colors"
                  />
                )}

                {(qType === 'long_text' || qType === 'textarea') && (
                  <textarea
                    rows={3}
                    required={q.required}
                    placeholder={q.placeholder || 'Your answer'}
                    value={value || ''}
                    onChange={(e) => updateAnswer(q.id, e.target.value)}
                    className="w-full border-b border-slate-300 focus:border-[#5746e3] outline-none text-sm py-2 bg-transparent text-slate-900 resize-y transition-colors"
                  />
                )}

                {qType === 'phone' && (
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    pattern="[0-9]{10}"
                    required={q.required}
                    placeholder={q.placeholder || '10-digit WhatsApp / mobile number'}
                    value={value || ''}
                    onChange={(e) => {
                      const digits = e.target.value.replace(/\D/g, '').slice(0, 10);
                      updateAnswer(q.id, digits);
                    }}
                    className="w-full border-b border-slate-300 focus:border-[#5746e3] outline-none text-sm py-2 bg-transparent font-mono text-slate-900 transition-colors"
                  />
                )}

                {qType === 'email' && (
                  <input
                    type="email"
                    required={q.required}
                    placeholder={q.placeholder || 'name@example.com'}
                    value={value || ''}
                    onChange={(e) => updateAnswer(q.id, e.target.value)}
                    className="w-full border-b border-slate-300 focus:border-[#5746e3] outline-none text-sm py-2 bg-transparent text-slate-900 transition-colors"
                  />
                )}

                {qType === 'number' && (
                  <input
                    type="number"
                    required={q.required}
                    placeholder={q.placeholder || 'Enter number'}
                    value={value ?? ''}
                    onChange={(e) => updateAnswer(q.id, e.target.value)}
                    className="w-full sm:w-48 border-b border-slate-300 focus:border-[#5746e3] outline-none text-sm py-2 bg-transparent text-slate-900 transition-colors"
                  />
                )}

                {qType === 'date' && (
                  <input
                    type="date"
                    required={q.required}
                    value={value || ''}
                    onChange={(e) => updateAnswer(q.id, e.target.value)}
                    className="border-b border-slate-300 focus:border-[#5746e3] outline-none text-sm py-2 bg-transparent text-slate-900 transition-colors"
                  />
                )}

                {qType === 'dropdown' && (
                  <select
                    required={q.required}
                    value={value || ''}
                    onChange={(e) => updateAnswer(q.id, e.target.value)}
                    className="w-full sm:w-72 px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-[#5746e3]/30 focus:border-[#5746e3]"
                  >
                    <option value="">Choose...</option>
                    {(q.options || []).map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                )}

                {qType === 'single-select' && (
                  <div className="space-y-1.5">
                    {(q.options || []).map((opt) => (
                      <label
                        key={opt}
                        className="flex items-center gap-3 py-1.5 px-2 rounded-lg hover:bg-slate-50 text-sm text-slate-800 cursor-pointer transition"
                      >
                        <input
                          type="radio"
                          name={q.id}
                          checked={value === opt}
                          onChange={() => updateAnswer(q.id, opt)}
                          className="w-4 h-4 text-[#5746e3] border-slate-300 focus:ring-[#5746e3]"
                        />
                        <span>{opt}</span>
                      </label>
                    ))}
                    {q.allowOther && (
                      <div className="flex items-center gap-3 py-1.5 px-2">
                        <input
                          type="radio"
                          name={q.id}
                          checked={value === '__OTHER__'}
                          onChange={() => updateAnswer(q.id, '__OTHER__')}
                          className="w-4 h-4 text-[#5746e3] border-slate-300"
                        />
                        <span className="text-sm text-slate-700">Other:</span>
                        <input
                          type="text"
                          value={otherVal}
                          onFocus={() => updateAnswer(q.id, '__OTHER__')}
                          onChange={(e) => updateAnswer(`${q.id}_other`, e.target.value)}
                          placeholder="Please specify"
                          className="flex-1 border-b border-slate-300 focus:border-[#5746e3] outline-none text-sm py-0.5 bg-transparent"
                        />
                      </div>
                    )}
                  </div>
                )}

                {qType === 'multi-select' && (
                  <div className="space-y-1.5">
                    {(q.options || []).map((opt) => {
                      const checked = Array.isArray(value) && value.includes(opt);
                      return (
                        <label
                          key={opt}
                          className="flex items-center gap-3 py-1.5 px-2 rounded-lg hover:bg-slate-50 text-sm text-slate-800 cursor-pointer transition"
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleMultiChoice(q.id, opt)}
                            className="w-4 h-4 rounded text-[#5746e3] border-slate-300 focus:ring-[#5746e3]"
                          />
                          <span>{opt}</span>
                        </label>
                      );
                    })}
                    {q.allowOther && (
                      <div className="flex items-center gap-3 py-1.5 px-2">
                        <input
                          type="checkbox"
                          checked={Array.isArray(value) && value.includes('__OTHER__')}
                          onChange={() => toggleMultiChoice(q.id, '__OTHER__')}
                          className="w-4 h-4 rounded text-[#5746e3] border-slate-300"
                        />
                        <span className="text-sm text-slate-700">Other:</span>
                        <input
                          type="text"
                          value={otherVal}
                          onFocus={() => {
                            if (!Array.isArray(value) || !value.includes('__OTHER__')) {
                              toggleMultiChoice(q.id, '__OTHER__');
                            }
                          }}
                          onChange={(e) => updateAnswer(`${q.id}_other`, e.target.value)}
                          placeholder="Please specify"
                          className="flex-1 border-b border-slate-300 focus:border-[#5746e3] outline-none text-sm py-0.5 bg-transparent"
                        />
                      </div>
                    )}
                  </div>
                )}

                {qType === 'rating' && (
                  <div className="flex items-center gap-2">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => updateAnswer(q.id, star)}
                        className="p-1.5 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
                      >
                        <Star
                          className={`w-7 h-7 ${
                            Number(value) >= star
                              ? 'fill-amber-400 text-amber-400'
                              : 'text-slate-300'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}

          {submitError && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700 font-medium">
              {submitError}
            </div>
          )}

          <div className="flex items-center justify-between pt-2">
            <button
              type="submit"
              disabled={submitting}
              className="px-7 py-3 rounded-xl bg-[#5746e3] hover:bg-[#4636c7] disabled:opacity-60 text-white text-sm font-bold shadow-sm transition-colors cursor-pointer"
            >
              {submitting ? 'Submitting...' : 'Submit'}
            </button>
            <span className="text-xs text-slate-400">Powered by Unisole</span>
          </div>
        </form>
      </div>
    </div>
  );
}
