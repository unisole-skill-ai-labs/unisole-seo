import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Building2,
  CheckCircle2,
  ChevronDown,
  Edit3,
  GraduationCap,
  Loader2,
  Search,
  Sparkles,
  User,
} from 'lucide-react';
import MobileOtpAuth from '../components/MobileOtpAuth';
import {
  useGetInternshipOptionsQuery,
  useGetMyInternshipRegistrationQuery,
  useRegisterInternshipMutation,
} from '../store/apiSlice';
import { isAuthenticated } from '../utils/auth';

export default function InternshipPage() {
  const [authed, setAuthed] = useState<boolean>(() => isAuthenticated());
  const [sessionExpiredMsg, setSessionExpiredMsg] = useState<string>('');
  const [isEditing, setIsEditing] = useState<boolean>(false);
  const [saveSuccessMsg, setSaveSuccessMsg] = useState<string>('');
  const [formError, setFormError] = useState<string>('');

  const [studentName, setStudentName] = useState<string>('');
  const [collegeId, setCollegeId] = useState<string>('');
  const [customCollegeName, setCustomCollegeName] = useState<string>('');
  const [collegeQuery, setCollegeQuery] = useState<string>('');
  const [collegeDropdownOpen, setCollegeDropdownOpen] = useState<boolean>(false);

  const [programId, setProgramId] = useState<string>('');
  const [customProgramName, setCustomProgramName] = useState<string>('');
  const [streamId, setStreamId] = useState<string>('');
  const [customStreamName, setCustomStreamName] = useState<string>('');
  const [yearOfStudy, setYearOfStudy] = useState<string>('');

  const hasHydratedRef = useRef<boolean>(false);
  const collegeBoxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    document.title = 'Internship Registration | Unisole';
  }, []);

  useEffect(() => {
    const syncAuth = () => {
      setAuthed(isAuthenticated());
    };
    window.addEventListener('authChange', syncAuth);
    window.addEventListener('storage', syncAuth);
    return () => {
      window.removeEventListener('authChange', syncAuth);
      window.removeEventListener('storage', syncAuth);
    };
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (collegeBoxRef.current && !collegeBoxRef.current.contains(e.target as Node)) {
        setCollegeDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const {
    data: optionsData,
    isLoading: optionsLoading,
    error: optionsError,
  } = useGetInternshipOptionsQuery();

  const {
    data: myRegData,
    isLoading: myRegLoading,
    refetch: refetchMyReg,
  } = useGetMyInternshipRegistrationQuery(undefined, {
    skip: !authed,
  });

  const [registerInternship, { isLoading: isSaving }] = useRegisterInternshipMutation();

  const colleges = optionsData?.colleges ?? [];
  const programs = optionsData?.programs ?? [];
  const yearOptions = optionsData?.yearOptions ?? [
    { value: 1, label: '1st Year' },
    { value: 2, label: '2nd Year' },
    { value: 3, label: '3rd Year' },
    { value: 4, label: '4th Year' },
    { value: 5, label: '5th Year' },
    { value: 6, label: '6th Year' },
    { value: 0, label: 'Passed out' },
  ];

  useEffect(() => {
    if (!authed || !myRegData || hasHydratedRef.current) return;

    const reg = myRegData.registration;
    const pre = myRegData.prefill;

    if (pre?.name) setStudentName(pre.name);

    if (reg) {
      if (reg.collegeId) {
        setCollegeId(reg.collegeId);
        setCollegeQuery(reg.collegeName || '');
      } else if (reg.collegeName) {
        setCollegeId('other');
        setCustomCollegeName(reg.collegeName);
        setCollegeQuery('Other (not listed)');
      }

      if (reg.programId) {
        setProgramId(reg.programId);
      } else if (reg.programName) {
        setProgramId('prg_other');
        setCustomProgramName(reg.programName);
      }

      if (reg.streamId) {
        setStreamId(reg.streamId);
      } else if (reg.streamName) {
        setStreamId('other_stream');
        setCustomStreamName(reg.streamName);
      }

      setYearOfStudy(String(reg.yearOfStudy));
    } else if (pre) {
      if (pre.collegeId) {
        setCollegeId(pre.collegeId);
        setCollegeQuery(pre.collegeName || '');
      } else if (pre.collegeName) {
        setCollegeId('other');
        setCustomCollegeName(pre.collegeName);
        setCollegeQuery('Other (not listed)');
      }

      if (pre.programId) setProgramId(pre.programId);
      if (pre.streamId) setStreamId(pre.streamId);
      if (pre.yearOfStudy !== null && pre.yearOfStudy !== undefined) {
        setYearOfStudy(String(pre.yearOfStudy));
      }
    }

    hasHydratedRef.current = true;
  }, [authed, myRegData]);

  const filteredColleges = useMemo(() => {
    const q = collegeQuery.trim().toLowerCase();
    if (!q || q === 'other (not listed)') return colleges;
    return colleges.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        (c.shortName && c.shortName.toLowerCase().includes(q))
    );
  }, [colleges, collegeQuery]);

  const selectedProgram = useMemo(
    () => programs.find((p) => p.id === programId) || null,
    [programs, programId]
  );

  const isOtherCollege = collegeId === 'other';
  const isOtherProgram = selectedProgram?.code === 'OTHER' || programId === 'prg_other';
  const programStreams = selectedProgram?.streams ?? [];

  const handleAuthSuccess = () => {
    setAuthed(true);
    setSessionExpiredMsg('');
    if (authed) {
      refetchMyReg();
    }
  };

  const handleSelectCollege = (id: string, name: string) => {
    setCollegeId(id);
    setCollegeQuery(name);
    if (id !== 'other') {
      setCustomCollegeName('');
    }
    setCollegeDropdownOpen(false);
    setFormError('');
  };

  const handleProgramChange = (newProgId: string) => {
    setProgramId(newProgId);
    setStreamId('');
    setCustomStreamName('');
    if (newProgId !== 'prg_other') {
      setCustomProgramName('');
    }
    setFormError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setSaveSuccessMsg('');

    if (!collegeId) {
      setFormError('Please select your college or choose "Other (not listed)".');
      return;
    }
    if (isOtherCollege && (customCollegeName.trim().length < 2 || customCollegeName.trim().length > 150)) {
      setFormError('Please enter your college name (2 to 150 characters).');
      return;
    }
    if (!programId) {
      setFormError('Please select your course / degree.');
      return;
    }
    if (isOtherProgram && (customProgramName.trim().length < 2 || customProgramName.trim().length > 150)) {
      setFormError('Please enter your course name (2 to 150 characters).');
      return;
    }
    if (yearOfStudy === '') {
      setFormError('Please select your year of study.');
      return;
    }

    try {
      await registerInternship({
        studentName: studentName.trim() || undefined,
        collegeId: isOtherCollege ? null : collegeId,
        collegeName: isOtherCollege ? customCollegeName.trim() : null,
        programId: isOtherProgram ? null : programId,
        programName: isOtherProgram ? customProgramName.trim() : null,
        streamId: streamId && streamId !== 'other_stream' ? streamId : null,
        streamName: streamId === 'other_stream' ? customStreamName.trim() || null : null,
        yearOfStudy: Number(yearOfStudy),
      }).unwrap();

      hasHydratedRef.current = false;
      await refetchMyReg();
      setIsEditing(false);
      setSaveSuccessMsg('Your internship registration has been saved.');
    } catch (err: any) {
      if (err?.status === 401) {
        setAuthed(false);
        setSessionExpiredMsg(
          'Your session expired. Sign in again below to save — your selections are preserved.'
        );
        return;
      }
      setFormError(err?.data?.error || err?.data?.message || 'Failed to save registration. Please try again.');
    }
  };

  const existingReg = myRegData?.registration;
  const yearLabel = (yr: number) => (yr === 0 ? 'Passed out' : `Year ${yr}`);

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-slate-50 dark:bg-zinc-950 py-8 sm:py-12 px-4">
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="rounded-3xl bg-gradient-to-br from-indigo-600 via-indigo-700 to-violet-700 p-6 sm:p-8 text-white shadow-lg">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 text-xs font-semibold tracking-wide uppercase mb-3">
            <Sparkles className="w-3.5 h-3.5" />
            Unisole Internship Program
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Internship Registration
          </h1>
          <p className="mt-2 text-sm sm:text-base text-indigo-100 leading-relaxed">
            Verify your phone number and confirm your college, course, branch, and year of study.
          </p>
        </div>

        {!authed ? (
          <div className="rounded-3xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 p-5 sm:p-7 shadow-sm space-y-4">
            {sessionExpiredMsg ? (
              <div
                role="alert"
                className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200 text-sm font-medium"
              >
                {sessionExpiredMsg}
              </div>
            ) : (
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-zinc-100">
                  Step 1: Verify your phone with OTP
                </h2>
                <p className="text-sm text-slate-600 dark:text-zinc-400 mt-1">
                  Enter your mobile number to sign in or create your student account.
                </p>
              </div>
            )}
            <MobileOtpAuth source="INTERNSHIP" onSuccess={handleAuthSuccess} />
          </div>
        ) : optionsLoading || myRegLoading ? (
          <div className="rounded-3xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 p-10 flex flex-col items-center justify-center gap-3 text-slate-600 dark:text-zinc-400">
            <Loader2 className="w-7 h-7 animate-spin text-indigo-600" />
            <p className="text-sm font-medium">Loading your registration details...</p>
          </div>
        ) : existingReg && !isEditing ? (
          <div
            data-testid="internship-confirmation"
            className="rounded-3xl bg-white dark:bg-zinc-900 border border-emerald-200 dark:border-emerald-900/60 p-6 sm:p-8 shadow-sm space-y-5"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-slate-900 dark:text-zinc-100">
                    Registration Confirmed
                  </h2>
                  <p className="text-sm text-slate-600 dark:text-zinc-400">
                    {saveSuccessMsg || 'Your internship details are saved.'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                data-testid="edit-registration-btn"
                onClick={() => {
                  setIsEditing(true);
                  setSaveSuccessMsg('');
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-zinc-700 text-sm font-semibold text-slate-700 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-zinc-800 transition shrink-0"
              >
                <Edit3 className="w-4 h-4" />
                Edit
              </button>
            </div>

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100 dark:border-zinc-800 text-sm">
              <div className="min-w-0">
                <dt className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                  College
                </dt>
                <dd className="mt-1 font-semibold text-slate-900 dark:text-zinc-100 break-words">
                  {existingReg.collegeName}
                </dd>
              </div>
              <div className="min-w-0">
                <dt className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                  Course / Degree
                </dt>
                <dd className="mt-1 font-semibold text-slate-900 dark:text-zinc-100 break-words">
                  {existingReg.programName}
                  {existingReg.streamName ? ` — ${existingReg.streamName}` : ''}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                  Year of Study
                </dt>
                <dd className="mt-1 font-semibold text-slate-900 dark:text-zinc-100">
                  {yearLabel(existingReg.yearOfStudy)}
                </dd>
              </div>
              {myRegData?.prefill?.name && (
                <div className="min-w-0">
                  <dt className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                    Student Name
                  </dt>
                  <dd className="mt-1 font-semibold text-slate-900 dark:text-zinc-100 break-words">
                    {myRegData.prefill.name}
                  </dd>
                </div>
              )}
            </dl>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            data-testid="internship-form"
            className="rounded-3xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 p-5 sm:p-7 shadow-sm space-y-5"
          >
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-zinc-100">
                  {existingReg ? 'Update Internship Details' : 'Complete Your Academic Details'}
                </h2>
                <p className="text-sm text-slate-600 dark:text-zinc-400 mt-0.5">
                  Select your college, course, branch, and current year of study.
                </p>
              </div>
              {existingReg && (
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="text-xs font-semibold text-slate-500 hover:text-slate-800 dark:text-zinc-400 dark:hover:text-zinc-200"
                >
                  Cancel
                </button>
              )}
            </div>

            {optionsError && (
              <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-sm text-red-700 dark:text-red-300">
                Could not load college and course lists. Please refresh and try again.
              </div>
            )}

            {formError && (
              <div
                role="alert"
                className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-sm text-red-700 dark:text-red-300"
              >
                {formError}
              </div>
            )}

            <div>
              <label
                htmlFor="student-name"
                className="block text-sm font-semibold text-slate-700 dark:text-zinc-200 mb-1.5"
              >
                Full Name
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="student-name"
                  type="text"
                  value={studentName}
                  onChange={(e) => setStudentName(e.target.value)}
                  placeholder="Enter your full name"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-slate-900 dark:text-zinc-100 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            <div ref={collegeBoxRef} className="relative">
              <label
                htmlFor="college-search"
                className="block text-sm font-semibold text-slate-700 dark:text-zinc-200 mb-1.5"
              >
                College / Institution <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="college-search"
                  data-testid="college-search-input"
                  type="text"
                  role="combobox"
                  aria-expanded={collegeDropdownOpen}
                  aria-controls="college-options-list"
                  value={collegeQuery}
                  onFocus={() => setCollegeDropdownOpen(true)}
                  onChange={(e) => {
                    setCollegeQuery(e.target.value);
                    setCollegeId('');
                    setCollegeDropdownOpen(true);
                  }}
                  placeholder="Search your college..."
                  className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-slate-900 dark:text-zinc-100 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>

              {collegeDropdownOpen && (
                <ul
                  id="college-options-list"
                  role="listbox"
                  className="absolute z-20 mt-1.5 w-full max-h-60 overflow-y-auto rounded-2xl border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 shadow-lg divide-y divide-slate-100 dark:divide-zinc-800"
                >
                  {filteredColleges.map((c) => (
                    <li key={c.id}>
                      <button
                        type="button"
                        role="option"
                        aria-selected={collegeId === c.id}
                        onClick={() => handleSelectCollege(c.id, c.name)}
                        className={`w-full text-left px-4 py-2.5 text-sm hover:bg-indigo-50 dark:hover:bg-indigo-950/50 transition ${
                          collegeId === c.id
                            ? 'bg-indigo-50 dark:bg-indigo-950/60 font-semibold text-indigo-700 dark:text-indigo-300'
                            : 'text-slate-800 dark:text-zinc-200'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <Building2 className="w-4 h-4 text-slate-400 shrink-0" />
                          <span className="truncate">{c.name}</span>
                        </div>
                      </button>
                    </li>
                  ))}
                  <li>
                    <button
                      type="button"
                      role="option"
                      aria-selected={collegeId === 'other'}
                      onClick={() => handleSelectCollege('other', 'Other (not listed)')}
                      className="w-full text-left px-4 py-2.5 text-sm font-semibold text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/50"
                    >
                      Other (my college is not listed)
                    </button>
                  </li>
                </ul>
              )}
            </div>

            {isOtherCollege && (
              <div>
                <label
                  htmlFor="custom-college-name"
                  className="block text-sm font-semibold text-slate-700 dark:text-zinc-200 mb-1.5"
                >
                  Enter College Name <span className="text-red-500">*</span>
                </label>
                <input
                  id="custom-college-name"
                  data-testid="custom-college-input"
                  type="text"
                  value={customCollegeName}
                  onChange={(e) => setCustomCollegeName(e.target.value)}
                  placeholder="Type your full college name"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-slate-900 dark:text-zinc-100 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            )}

            <div>
              <label
                htmlFor="program-select"
                className="block text-sm font-semibold text-slate-700 dark:text-zinc-200 mb-1.5"
              >
                Course / Degree <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <GraduationCap className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <select
                  id="program-select"
                  data-testid="program-select"
                  value={programId}
                  onChange={(e) => handleProgramChange(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-slate-900 dark:text-zinc-100 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="">Select your course</option>
                  {programs.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {isOtherProgram && (
              <div>
                <label
                  htmlFor="custom-program-name"
                  className="block text-sm font-semibold text-slate-700 dark:text-zinc-200 mb-1.5"
                >
                  Enter Course / Degree Name <span className="text-red-500">*</span>
                </label>
                <input
                  id="custom-program-name"
                  data-testid="custom-program-input"
                  type="text"
                  value={customProgramName}
                  onChange={(e) => setCustomProgramName(e.target.value)}
                  placeholder="e.g., M.Sc Computer Science"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-slate-900 dark:text-zinc-100 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            )}

            {programStreams.length > 0 && (
              <div>
                <label
                  htmlFor="stream-select"
                  className="block text-sm font-semibold text-slate-700 dark:text-zinc-200 mb-1.5"
                >
                  Branch / Specialization
                </label>
                <div className="relative">
                  <BookOpen className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <select
                    id="stream-select"
                    data-testid="stream-select"
                    value={streamId}
                    onChange={(e) => setStreamId(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-slate-900 dark:text-zinc-100 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="">Select branch / specialization (optional)</option>
                    {programStreams.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                    <option value="other_stream">Other specialization</option>
                  </select>
                </div>
              </div>
            )}

            {streamId === 'other_stream' && (
              <div>
                <label
                  htmlFor="custom-stream-name"
                  className="block text-sm font-semibold text-slate-700 dark:text-zinc-200 mb-1.5"
                >
                  Specialization Name
                </label>
                <input
                  id="custom-stream-name"
                  type="text"
                  value={customStreamName}
                  onChange={(e) => setCustomStreamName(e.target.value)}
                  placeholder="Enter your branch or specialization"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-slate-900 dark:text-zinc-100 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            )}

            <div>
              <label
                htmlFor="year-select"
                className="block text-sm font-semibold text-slate-700 dark:text-zinc-200 mb-1.5"
              >
                Year of Study <span className="text-red-500">*</span>
              </label>
              <select
                id="year-select"
                data-testid="year-select"
                value={yearOfStudy}
                onChange={(e) => setYearOfStudy(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-slate-900 dark:text-zinc-100 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="">Select year of study</option>
                {yearOptions.map((y) => (
                  <option key={y.value} value={String(y.value)}>
                    {y.label}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              data-testid="submit-internship-btn"
              disabled={isSaving}
              className="w-full py-3 px-5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white font-bold text-sm sm:text-base shadow-sm transition flex items-center justify-center gap-2"
            >
              {isSaving ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Saving...
                </>
              ) : existingReg ? (
                'Update Registration'
              ) : (
                'Save Internship Registration'
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
