import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Award,
  Briefcase,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  ChevronsUpDown,
  ClipboardCheck,
  Code2,
  Edit3,
  HelpCircle,
  Loader2,
  Phone,
  RefreshCw,
  Rocket,
  Sparkles,
  Users,
} from 'lucide-react';
import MobileOtpAuth from '../components/MobileOtpAuth';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/Card';
import Input from '../components/ui/Input';
import { Alert, AlertDescription, AlertTitle } from '../components/ui/alert';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '../components/ui/accordion';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '../components/ui/command';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '../components/ui/form';
import { Popover, PopoverContent, PopoverTrigger } from '../components/ui/popover';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select';
import { Separator } from '../components/ui/separator';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '../components/ui/sheet';
import { Skeleton } from '../components/ui/skeleton';
import {
  useGetInternshipOptionsQuery,
  useGetMyInternshipRegistrationQuery,
  useRegisterInternshipMutation,
} from '../store/apiSlice';
import { isAuthenticated } from '../utils/auth';
import { cn } from '../lib/utils';

const internshipFormSchema = z
  .object({
    studentName: z
      .string()
      .trim()
      .min(2, 'Please enter your full name (at least 2 characters).')
      .max(150, 'Name must be 150 characters or fewer.'),
    collegeId: z.string().min(1, 'Please select your college or choose Other.'),
    customCollegeName: z.string().trim().max(150, 'College name must be 150 characters or fewer.').optional(),
    programId: z.string().min(1, 'Please select your course.'),
    customProgramName: z.string().trim().max(150, 'Course name must be 150 characters or fewer.').optional(),
    streamId: z.string().optional(),
    customStreamName: z.string().trim().max(150, 'Branch name must be 150 characters or fewer.').optional(),
    yearOfStudy: z.string().min(1, 'Please select your year of study.'),
  })
  .superRefine((val, ctx) => {
    if (val.collegeId === 'other') {
      const len = (val.customCollegeName || '').trim().length;
      if (len < 2 || len > 150) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['customCollegeName'],
          message: 'Please enter your college name (2 to 150 characters).',
        });
      }
    }
    if (val.programId === 'prg_other' || val.programId === 'other') {
      const len = (val.customProgramName || '').trim().length;
      if (len < 2 || len > 150) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['customProgramName'],
          message: 'Please enter your course name (2 to 150 characters).',
        });
      }
    }
  });

type InternshipFormValues = z.infer<typeof internshipFormSchema>;

function setMetaTag(attr: 'name' | 'property', key: string, content: string) {
  let el = document.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

export default function InternshipPage() {
  const [authed, setAuthed] = useState<boolean>(() => isAuthenticated());
  const [sessionExpiredMsg, setSessionExpiredMsg] = useState<string>('');
  const [isEditing, setIsEditing] = useState<boolean>(false);
  const [collegeOpen, setCollegeOpen] = useState<boolean>(false);
  const [collegeSearch, setCollegeSearch] = useState<string>('');

  const [prefilledFlags, setPrefilledFlags] = useState<{
    name: boolean;
    college: boolean;
    program: boolean;
    stream: boolean;
    year: boolean;
  }>({ name: false, college: false, program: false, stream: false, year: false });

  const hasHydratedRef = useRef<boolean>(false);

  const form = useForm<InternshipFormValues>({
    resolver: zodResolver(internshipFormSchema),
    defaultValues: {
      studentName: '',
      collegeId: '',
      customCollegeName: '',
      programId: '',
      customProgramName: '',
      streamId: '',
      customStreamName: '',
      yearOfStudy: '',
    },
  });

  useEffect(() => {
    const title = 'Industrial Training cum Internship Registration | Unisole';
    const desc =
      'Register for Unisole’s mandatory 3-3.5 month industrial training cum internship program for BCA and BSc students.';
    document.title = title;
    setMetaTag('name', 'description', desc);
    setMetaTag('property', 'og:title', title);
    setMetaTag('property', 'og:description', desc);
    setMetaTag('property', 'og:type', 'website');
  }, []);

  useEffect(() => {
    const syncAuth = () => setAuthed(isAuthenticated());
    window.addEventListener('authChange', syncAuth);
    window.addEventListener('storage', syncAuth);
    return () => {
      window.removeEventListener('authChange', syncAuth);
      window.removeEventListener('storage', syncAuth);
    };
  }, []);

  const {
    data: optionsData,
    isLoading: optionsLoading,
    error: optionsError,
    refetch: refetchOptions,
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

  // Hydrate form once from registration or prefill without clobbering user edits across 401 re-auth
  useEffect(() => {
    if (!authed || !myRegData || hasHydratedRef.current) return;

    const reg = myRegData.registration;
    const pre = myRegData.prefill;

    const nextValues: InternshipFormValues = {
      studentName: pre?.name || '',
      collegeId: '',
      customCollegeName: '',
      programId: '',
      customProgramName: '',
      streamId: '',
      customStreamName: '',
      yearOfStudy: '',
    };

    const flags = {
      name: Boolean(pre?.name),
      college: false,
      program: false,
      stream: false,
      year: false,
    };

    if (reg) {
      if (reg.collegeId) {
        nextValues.collegeId = reg.collegeId;
      } else if (reg.collegeName) {
        nextValues.collegeId = 'other';
        nextValues.customCollegeName = reg.collegeName;
      }
      if (reg.programId) {
        nextValues.programId = reg.programId;
      } else if (reg.programName) {
        nextValues.programId = 'prg_other';
        nextValues.customProgramName = reg.programName;
      }
      if (reg.streamId) {
        nextValues.streamId = reg.streamId;
      } else if (reg.streamName) {
        nextValues.streamId = 'other_stream';
        nextValues.customStreamName = reg.streamName;
      }
      nextValues.yearOfStudy = String(reg.yearOfStudy);
    } else if (pre) {
      if (pre.collegeId) {
        nextValues.collegeId = pre.collegeId;
        flags.college = true;
      } else if (pre.collegeName) {
        nextValues.collegeId = 'other';
        nextValues.customCollegeName = pre.collegeName;
        flags.college = true;
      }
      if (pre.programId) {
        nextValues.programId = pre.programId;
        flags.program = true;
      }
      if (pre.streamId) {
        nextValues.streamId = pre.streamId;
        flags.stream = true;
      }
      if (pre.yearOfStudy !== null && pre.yearOfStudy !== undefined) {
        nextValues.yearOfStudy = String(pre.yearOfStudy);
        flags.year = true;
      }
    }

    form.reset(nextValues);
    setPrefilledFlags(flags);
    hasHydratedRef.current = true;
  }, [authed, myRegData, form]);

  const watchedCollegeId = form.watch('collegeId');
  const watchedProgramId = form.watch('programId');
  const watchedStreamId = form.watch('streamId');

  const selectedCollege = useMemo(
    () => colleges.find((c) => c.id === watchedCollegeId) || null,
    [colleges, watchedCollegeId]
  );

  const selectedProgram = useMemo(
    () => programs.find((p) => p.id === watchedProgramId) || null,
    [programs, watchedProgramId]
  );

  const programStreams = selectedProgram?.streams ?? [];
  const isOtherCollege = watchedCollegeId === 'other';
  const isOtherProgram = selectedProgram?.code === 'OTHER' || watchedProgramId === 'prg_other';

  const existingReg = myRegData?.registration;
  const activeStep = !authed ? 1 : existingReg && !isEditing ? 3 : 2;

  const scrollToRegister = () => {
    document.getElementById('register')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleAuthSuccess = () => {
    setAuthed(true);
    setSessionExpiredMsg('');
    toast.success('Phone verified! Complete your registration below.');
    if (authed) {
      refetchMyReg();
    }
  };

  const onSubmit = async (values: InternshipFormValues) => {
    try {
      const otherProg =
        programs.find((p) => p.id === values.programId)?.code === 'OTHER' ||
        values.programId === 'prg_other';

      await registerInternship({
        studentName: values.studentName.trim(),
        collegeId: values.collegeId === 'other' ? null : values.collegeId,
        collegeName: values.collegeId === 'other' ? (values.customCollegeName || '').trim() : null,
        programId: otherProg ? null : values.programId,
        programName: otherProg ? (values.customProgramName || '').trim() : null,
        streamId:
          values.streamId && values.streamId !== 'other_stream' ? values.streamId : null,
        streamName:
          values.streamId === 'other_stream' ? (values.customStreamName || '').trim() || null : null,
        yearOfStudy: Number(values.yearOfStudy),
      }).unwrap();

      hasHydratedRef.current = false;
      await refetchMyReg();
      setIsEditing(false);
      toast.success('Registration saved successfully!');
    } catch (err: any) {
      if (err?.status === 401) {
        setAuthed(false);
        const msg =
          'Your session expired. Sign in again below to save — your selections are preserved.';
        setSessionExpiredMsg(msg);
        toast.warning('Session expired. Please verify your phone again to save.');
        return;
      }
      const errMsg =
        err?.data?.error || err?.data?.message || 'Could not save your registration. Please try again.';
      toast.error(errMsg);
    }
  };

  const yearLabel = (yr: number) => (yr === 0 ? 'Passed out' : `Year ${yr}`);

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      {/* 1. Slim Sticky Header */}
      <header className="sticky top-0 z-40 h-14 border-b border-border bg-background/90 backdrop-blur-md">
        <div className="max-w-5xl mx-auto h-full px-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              to="/"
              className="inline-flex items-center gap-2 text-sm font-semibold text-foreground hover:text-primary transition-colors min-h-[44px]"
            >
              <img
                src="/unisole-brand-logo.png"
                alt="Unisole"
                className="h-7 w-auto object-contain"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).style.display = 'none';
                }}
              />
              <span className="font-bold tracking-tight">Unisole</span>
            </Link>
          </div>

          <div className="flex items-center gap-2">
            <Sheet>
              <SheetTrigger asChild>
                <button
                  type="button"
                  className="inline-flex items-center gap-1.5 px-3 min-h-[44px] rounded-lg text-xs sm:text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
                >
                  <HelpCircle className="w-4 h-4" />
                  <span className="hidden sm:inline">Program Info</span>
                </button>
              </SheetTrigger>
              <SheetContent side="right">
                <SheetHeader>
                  <SheetTitle>Industrial Training cum Internship</SheetTitle>
                  <SheetDescription>
                    Mandatory 3–3.5 month industrial training cum internship program for BCA and BSc students.
                  </SheetDescription>
                </SheetHeader>
                <div className="mt-6 space-y-4 text-sm">
                  <div className="p-3.5 rounded-lg bg-secondary/60 border border-border space-y-1">
                    <p className="font-semibold text-foreground">Duration & Eligibility</p>
                    <p className="text-muted-foreground">
                      3–3.5 months mandatory industrial training cum internship for BCA & BSc students.
                    </p>
                  </div>
                  <div className="p-3.5 rounded-lg bg-secondary/60 border border-border space-y-1">
                    <p className="font-semibold text-foreground">Batch & Schedule</p>
                    <p className="text-muted-foreground">
                      TODO_CONFIRM: cohort start date, timings, and mode
                    </p>
                  </div>
                  <div className="p-3.5 rounded-lg bg-secondary/60 border border-border space-y-1">
                    <p className="font-semibold text-foreground">Need Help?</p>
                    <p className="text-muted-foreground">
                      TODO_CONFIRM: support email and phone number
                    </p>
                  </div>
                </div>
              </SheetContent>
            </Sheet>

            <Link
              to="/"
              className="inline-flex items-center gap-1.5 px-3 min-h-[44px] rounded-lg text-xs sm:text-sm font-semibold text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to home</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* 2. Hero */}
        <section className="relative overflow-hidden border-b border-border bg-gradient-to-b from-primary-50/60 via-background to-background dark:from-primary-950/30 dark:via-background dark:to-background">
          <div className="max-w-5xl mx-auto px-4 py-12 sm:py-16">
            <div className="max-w-2xl space-y-5">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="violet" size="lg">3–3.5 months</Badge>
                <Badge variant="default" size="lg">For BCA & BSc students</Badge>
                <Badge variant="emerald" size="lg">Industrial training cum internship</Badge>
              </div>

              <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-foreground leading-[1.12]">
                Unisole Mandatory Industrial Training &amp; Internship
              </h1>

              <p className="text-base sm:text-lg text-muted-foreground leading-relaxed">
                Complete your 3–3.5 month industrial training cum internship registration in under two minutes with your phone number and college details.
              </p>

              <div className="pt-2 flex flex-wrap items-center gap-3">
                <Button
                  type="button"
                  variant="brand"
                  size="lg"
                  onClick={scrollToRegister}
                  className="min-h-[48px] px-6 text-sm sm:text-base font-bold"
                >
                  <span>{existingReg ? 'View my registration' : 'Register now'}</span>
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </div>
        </section>

        {/* 3. How it works */}
        <section className="max-w-5xl mx-auto px-4 py-12 sm:py-14">
          <div className="space-y-2 mb-8">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              How it works
            </h2>
            <p className="text-sm sm:text-base text-muted-foreground">
              Four simple steps from phone verification to starting your training.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {[
              {
                step: '01',
                title: 'Login with phone',
                desc: 'Verify your 10-digit mobile number with a quick 4-digit OTP.',
                icon: Phone,
              },
              {
                step: '02',
                title: 'Fill your details',
                desc: 'Confirm your name, college, course, branch, and year of study.',
                icon: ClipboardCheck,
              },
              {
                step: '03',
                title: 'Get confirmed',
                desc: 'See your registration summary immediately and edit anytime.',
                icon: CheckCircle2,
              },
              {
                step: '04',
                title: 'Start training',
                desc: 'Begin your 3–3.5 month industrial training cum internship.',
                icon: Rocket,
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <Card key={item.step} variant="bordered" className="bg-card">
                  <CardContent className="p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="w-10 h-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                        <Icon className="w-5 h-5" />
                      </div>
                      <span className="text-xs font-mono font-bold text-muted-foreground">
                        STEP {item.step}
                      </span>
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-foreground">{item.title}</h3>
                      <p className="mt-1 text-sm text-muted-foreground leading-relaxed">
                        {item.desc}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </section>

        <Separator className="max-w-5xl mx-auto" />

        {/* 4. What you'll get */}
        <section className="max-w-5xl mx-auto px-4 py-12 sm:py-14">
          <div className="space-y-2 mb-8">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              What you&apos;ll get
            </h2>
            <p className="text-sm sm:text-base text-muted-foreground">
              Structured 3–3.5 month industrial training cum internship built for BCA and BSc students.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                title: '3–3.5 Month Training',
                desc: 'Fulfill your mandatory industrial training cum internship requirement.',
                icon: Calendar,
              },
              {
                title: 'Hands-on Projects',
                desc: 'TODO_CONFIRM: tech stack and real-world project details.',
                icon: Code2,
              },
              {
                title: 'Guided Mentorship',
                desc: 'TODO_CONFIRM: mentor guidance and review cadence.',
                icon: Users,
              },
              {
                title: 'Completion & Stipend',
                desc: 'TODO_CONFIRM: certificate criteria and stipend details.',
                icon: Award,
              },
            ].map((b) => {
              const Icon = b.icon;
              return (
                <Card key={b.title} variant="bordered" className="bg-card">
                  <CardContent className="p-5 space-y-3">
                    <div className="w-10 h-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                      <Icon className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-foreground">{b.title}</h3>
                      <p className="mt-1 text-sm text-muted-foreground leading-relaxed">
                        {b.desc}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </section>

        {/* 5. REGISTRATION CARD */}
        <section
          id="register"
          className="scroll-mt-20 bg-secondary/40 dark:bg-zinc-900/40 border-y border-border py-12 sm:py-16 px-4"
        >
          <div className="max-w-2xl mx-auto space-y-6">
            {/* Step Indicator */}
            <nav aria-label="Registration progress" className="grid grid-cols-3 gap-2">
              {[
                { num: 1, label: 'Login' },
                { num: 2, label: 'Details' },
                { num: 3, label: 'Done' },
              ].map((s) => {
                const isDone = activeStep > s.num;
                const isCurrent = activeStep === s.num;
                return (
                  <div
                    key={s.num}
                    className={cn(
                      'flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border text-xs sm:text-sm font-semibold transition-colors',
                      isCurrent
                        ? 'bg-primary text-primary-foreground border-primary shadow-sm'
                        : isDone
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800'
                        : 'bg-card text-muted-foreground border-border'
                    )}
                  >
                    <span className="font-mono font-bold">
                      {isDone ? '✓' : s.num}
                    </span>
                    <span>{s.label}</span>
                  </div>
                );
              })}
            </nav>

            {/* Card Body */}
            {!authed ? (
              <Card variant="bordered" className="bg-card shadow-sm">
                <CardHeader className="flex-col items-start gap-1 border-b border-border p-6">
                  <CardTitle className="text-xl font-bold">
                    Step 1: Sign in with your mobile number
                  </CardTitle>
                  <CardDescription>
                    Verify via 4-digit OTP. New students will be asked for their name.
                  </CardDescription>
                </CardHeader>
                <CardContent className="p-6 space-y-4">
                  {sessionExpiredMsg && (
                    <Alert variant="destructive">
                      <AlertCircle className="h-4 w-4" />
                      <AlertTitle>Session expired</AlertTitle>
                      <AlertDescription>{sessionExpiredMsg}</AlertDescription>
                    </Alert>
                  )}
                  <MobileOtpAuth source="INTERNSHIP" onSuccess={handleAuthSuccess} />
                </CardContent>
              </Card>
            ) : optionsLoading || myRegLoading ? (
              <Card variant="bordered" className="bg-card shadow-sm">
                <CardHeader className="flex-col items-start gap-2 border-b border-border p-6">
                  <Skeleton className="h-6 w-56" />
                  <Skeleton className="h-4 w-72" />
                </CardHeader>
                <CardContent className="p-6 space-y-5">
                  <div className="space-y-2">
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="h-11 w-full" />
                  </div>
                  <div className="space-y-2">
                    <Skeleton className="h-4 w-36" />
                    <Skeleton className="h-11 w-full" />
                  </div>
                  <div className="space-y-2">
                    <Skeleton className="h-4 w-28" />
                    <Skeleton className="h-11 w-full" />
                  </div>
                  <div className="space-y-2">
                    <Skeleton className="h-4 w-28" />
                    <Skeleton className="h-11 w-full" />
                  </div>
                  <Skeleton className="h-12 w-full" />
                </CardContent>
              </Card>
            ) : optionsError ? (
              <Card variant="bordered" className="bg-card shadow-sm">
                <CardContent className="p-6 space-y-4">
                  <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4" />
                    <AlertTitle>Could not load registration options</AlertTitle>
                    <AlertDescription>
                      We had trouble fetching the college and course lists. Please try again.
                    </AlertDescription>
                  </Alert>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => refetchOptions()}
                    className="min-h-[44px]"
                  >
                    <RefreshCw className="w-4 h-4" />
                    <span>Retry</span>
                  </Button>
                </CardContent>
              </Card>
            ) : existingReg && !isEditing ? (
              <Card
                variant="bordered"
                data-testid="internship-confirmation"
                className="bg-card border-emerald-200 dark:border-emerald-900/60 shadow-sm"
              >
                <CardHeader className="p-6 border-b border-border flex-row items-start justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <div className="w-11 h-11 rounded-xl bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
                      <CheckCircle2 className="w-6 h-6" />
                    </div>
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <CardTitle className="text-xl font-bold">
                          Registration Confirmed
                        </CardTitle>
                        <Badge variant="emerald" size="md">Registered</Badge>
                      </div>
                      <CardDescription>
                        Your details for the 3–3.5 month industrial training cum internship are saved.
                      </CardDescription>
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    data-testid="edit-registration-btn"
                    onClick={() => setIsEditing(true)}
                    className="min-h-[44px] shrink-0"
                  >
                    <Edit3 className="w-4 h-4" />
                    <span>Edit</span>
                  </Button>
                </CardHeader>

                <CardContent className="p-6 space-y-5">
                  <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                    {myRegData?.prefill?.name && (
                      <div className="min-w-0">
                        <dt className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                          Student Name
                        </dt>
                        <dd className="mt-1 font-semibold text-foreground break-words">
                          {myRegData.prefill.name}
                        </dd>
                      </div>
                    )}
                    <div className="min-w-0">
                      <dt className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        College / Institute
                      </dt>
                      <dd className="mt-1 font-semibold text-foreground break-words">
                        {existingReg.collegeName}
                      </dd>
                    </div>
                    <div className="min-w-0">
                      <dt className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        Course &amp; Branch
                      </dt>
                      <dd className="mt-1 font-semibold text-foreground break-words">
                        {existingReg.programName}
                        {existingReg.streamName ? ` — ${existingReg.streamName}` : ''}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        Year of Study
                      </dt>
                      <dd className="mt-1 font-semibold text-foreground">
                        {yearLabel(existingReg.yearOfStudy)}
                      </dd>
                    </div>
                  </dl>

                  <Separator />

                  <Alert>
                    <Sparkles className="h-4 w-4 text-primary" />
                    <AlertTitle>What happens next</AlertTitle>
                    <AlertDescription>
                      TODO_CONFIRM: orientation schedule, batch assignment, and reporting instructions will be shared on your registered phone number.
                    </AlertDescription>
                  </Alert>
                </CardContent>
              </Card>
            ) : (
              <Card variant="bordered" className="bg-card shadow-sm">
                <CardHeader className="p-6 border-b border-border flex-row items-center justify-between gap-3">
                  <div className="space-y-1">
                    <CardTitle className="text-xl font-bold">
                      {existingReg ? 'Update Your Registration' : 'Step 2: Academic Details'}
                    </CardTitle>
                    <CardDescription>
                      Confirm your name, college, course, branch, and year of study.
                    </CardDescription>
                  </div>
                  {existingReg && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setIsEditing(false)}
                      className="min-h-[44px]"
                    >
                      Cancel
                    </Button>
                  )}
                </CardHeader>

                <CardContent className="p-6 pb-24 sm:pb-6">
                  <Form {...form}>
                    <form
                      onSubmit={form.handleSubmit(onSubmit)}
                      data-testid="internship-form"
                      className="space-y-5"
                      noValidate
                    >
                      {/* 1. Name */}
                      <FormField
                        control={form.control}
                        name="studentName"
                        render={({ field, fieldState }) => (
                          <FormItem>
                            <div className="flex items-center justify-between gap-2">
                              <FormLabel>
                                Full Name <span className="text-destructive">*</span>
                              </FormLabel>
                              {prefilledFlags.name && (
                                <Badge variant="default" size="sm">Prefilled</Badge>
                              )}
                            </div>
                            <FormControl>
                              <Input
                                id="student-name"
                                placeholder="Enter your full name"
                                className="min-h-[44px]"
                                error={fieldState.error?.message}
                                {...field}
                              />
                            </FormControl>
                          </FormItem>
                        )}
                      />

                      {/* 2. Searchable College Combobox */}
                      <FormField
                        control={form.control}
                        name="collegeId"
                        render={({ field }) => (
                          <FormItem className="flex flex-col">
                            <div className="flex items-center justify-between gap-2">
                              <FormLabel>
                                College / Institute <span className="text-destructive">*</span>
                              </FormLabel>
                              {prefilledFlags.college && (
                                <Badge variant="default" size="sm">Prefilled</Badge>
                              )}
                            </div>
                            <Popover open={collegeOpen} onOpenChange={setCollegeOpen}>
                              <PopoverTrigger asChild>
                                <FormControl>
                                  <button
                                    type="button"
                                    role="combobox"
                                    aria-expanded={collegeOpen}
                                    data-testid="college-search-input"
                                    className={cn(
                                      'flex min-h-[44px] w-full items-center justify-between rounded-lg border border-input bg-background px-3 py-2 text-sm text-left ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2',
                                      !field.value && 'text-muted-foreground'
                                    )}
                                  >
                                    <span className="truncate flex items-center gap-2">
                                      <Building2 className="w-4 h-4 shrink-0 opacity-60" />
                                      <span className="truncate">
                                        {field.value === 'other'
                                          ? 'Other (my college is not listed)'
                                          : selectedCollege
                                          ? selectedCollege.name
                                          : 'Search and select your college...'}
                                      </span>
                                    </span>
                                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                                  </button>
                                </FormControl>
                              </PopoverTrigger>
                              <PopoverContent className="p-0" align="start">
                                <Command>
                                  <CommandInput
                                    placeholder="Type college name..."
                                    value={collegeSearch}
                                    onValueChange={setCollegeSearch}
                                  />
                                  <CommandList>
                                    <CommandEmpty>
                                      <div className="space-y-2 py-2">
                                        <p className="text-xs text-muted-foreground">
                                          No matching college found.
                                        </p>
                                        <button
                                          type="button"
                                          onClick={() => {
                                            field.onChange('other');
                                            setCollegeOpen(false);
                                          }}
                                          className="inline-flex items-center justify-center px-3 min-h-[36px] rounded-md bg-primary/10 text-primary text-xs font-semibold hover:bg-primary/20"
                                        >
                                          Can&apos;t find it? Choose Other
                                        </button>
                                      </div>
                                    </CommandEmpty>
                                    <CommandGroup>
                                      {colleges.map((c) => (
                                        <CommandItem
                                          key={c.id}
                                          value={`${c.name} ${c.shortName || ''}`}
                                          onSelect={() => {
                                            field.onChange(c.id);
                                            form.setValue('customCollegeName', '');
                                            setCollegeOpen(false);
                                          }}
                                        >
                                          <Check
                                            className={cn(
                                              'mr-2 h-4 w-4 shrink-0',
                                              field.value === c.id ? 'opacity-100' : 'opacity-0'
                                            )}
                                          />
                                          <span className="truncate">{c.name}</span>
                                        </CommandItem>
                                      ))}
                                      <CommandItem
                                        value="other my college is not listed"
                                        onSelect={() => {
                                          field.onChange('other');
                                          setCollegeOpen(false);
                                        }}
                                      >
                                        <Check
                                          className={cn(
                                            'mr-2 h-4 w-4 shrink-0',
                                            field.value === 'other' ? 'opacity-100' : 'opacity-0'
                                          )}
                                        />
                                        <span className="font-semibold text-primary">
                                          Other (my college is not listed)
                                        </span>
                                      </CommandItem>
                                    </CommandGroup>
                                  </CommandList>
                                </Command>
                              </PopoverContent>
                            </Popover>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      {isOtherCollege && (
                        <FormField
                          control={form.control}
                          name="customCollegeName"
                          render={({ field, fieldState }) => (
                            <FormItem>
                              <FormLabel>
                                Enter College Name <span className="text-destructive">*</span>
                              </FormLabel>
                              <FormControl>
                                <Input
                                  data-testid="custom-college-input"
                                  placeholder="Type your full college / institute name"
                                  className="min-h-[44px]"
                                  error={fieldState.error?.message}
                                  {...field}
                                />
                              </FormControl>
                            </FormItem>
                          )}
                        />
                      )}

                      {/* 3. Course */}
                      <FormField
                        control={form.control}
                        name="programId"
                        render={({ field }) => (
                          <FormItem>
                            <div className="flex items-center justify-between gap-2">
                              <FormLabel>
                                Course / Degree <span className="text-destructive">*</span>
                              </FormLabel>
                              {prefilledFlags.program && (
                                <Badge variant="default" size="sm">Prefilled</Badge>
                              )}
                            </div>
                            <Select
                              value={field.value}
                              onValueChange={(val) => {
                                field.onChange(val);
                                form.setValue('streamId', '');
                                form.setValue('customStreamName', '');
                                if (val !== 'prg_other') {
                                  form.setValue('customProgramName', '');
                                }
                              }}
                            >
                              <FormControl>
                                <SelectTrigger data-testid="program-select">
                                  <SelectValue placeholder="Select your course" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                {programs.map((p) => (
                                  <SelectItem key={p.id} value={p.id}>
                                    {p.name}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      {isOtherProgram && (
                        <FormField
                          control={form.control}
                          name="customProgramName"
                          render={({ field, fieldState }) => (
                            <FormItem>
                              <FormLabel>
                                Enter Course Name <span className="text-destructive">*</span>
                              </FormLabel>
                              <FormControl>
                                <Input
                                  data-testid="custom-program-input"
                                  placeholder="e.g., B.Sc IT"
                                  className="min-h-[44px]"
                                  error={fieldState.error?.message}
                                  {...field}
                                />
                              </FormControl>
                            </FormItem>
                          )}
                        />
                      )}

                      {/* 4. Branch (only when course has streams) */}
                      {programStreams.length > 0 && (
                        <FormField
                          control={form.control}
                          name="streamId"
                          render={({ field }) => (
                            <FormItem>
                              <div className="flex items-center justify-between gap-2">
                                <FormLabel>Branch / Specialization</FormLabel>
                                {prefilledFlags.stream && (
                                  <Badge variant="default" size="sm">Prefilled</Badge>
                                )}
                              </div>
                              <Select
                                value={field.value || ''}
                                onValueChange={field.onChange}
                              >
                                <FormControl>
                                  <SelectTrigger data-testid="stream-select">
                                    <SelectValue placeholder="Select branch (optional)" />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  {programStreams.map((s) => (
                                    <SelectItem key={s.id} value={s.id}>
                                      {s.name}
                                    </SelectItem>
                                  ))}
                                  <SelectItem value="other_stream">
                                    Other specialization
                                  </SelectItem>
                                </SelectContent>
                              </Select>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      )}

                      {watchedStreamId === 'other_stream' && (
                        <FormField
                          control={form.control}
                          name="customStreamName"
                          render={({ field, fieldState }) => (
                            <FormItem>
                              <FormLabel>Enter Branch / Specialization</FormLabel>
                              <FormControl>
                                <Input
                                  placeholder="Type your branch or specialization"
                                  className="min-h-[44px]"
                                  error={fieldState.error?.message}
                                  {...field}
                                />
                              </FormControl>
                            </FormItem>
                          )}
                        />
                      )}

                      {/* 5. Year of study */}
                      <FormField
                        control={form.control}
                        name="yearOfStudy"
                        render={({ field }) => (
                          <FormItem>
                            <div className="flex items-center justify-between gap-2">
                              <FormLabel>
                                Year of Study <span className="text-destructive">*</span>
                              </FormLabel>
                              {prefilledFlags.year && (
                                <Badge variant="default" size="sm">Prefilled</Badge>
                              )}
                            </div>
                            <Select value={field.value} onValueChange={field.onChange}>
                              <FormControl>
                                <SelectTrigger data-testid="year-select">
                                  <SelectValue placeholder="Select year of study" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                {yearOptions.map((y) => (
                                  <SelectItem key={y.value} value={String(y.value)}>
                                    {y.label}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      {/* Desktop submit + Mobile sticky full-width submit bar */}
                      <div className="fixed bottom-0 left-0 right-0 z-30 p-3 bg-background/95 backdrop-blur-md border-t border-border sm:static sm:p-0 sm:bg-transparent sm:border-0">
                        <Button
                          type="submit"
                          variant="brand"
                          size="lg"
                          disabled={isSaving}
                          data-testid="submit-internship-btn"
                          className="w-full min-h-[48px] font-bold text-sm sm:text-base"
                        >
                          {isSaving ? (
                            <>
                              <Loader2 className="w-4 h-4 animate-spin" />
                              <span>Saving registration...</span>
                            </>
                          ) : existingReg ? (
                            'Update Registration'
                          ) : (
                            'Complete Registration'
                          )}
                        </Button>
                      </div>
                    </form>
                  </Form>
                </CardContent>
              </Card>
            )}
          </div>
        </section>

        {/* 6. FAQ */}
        <section className="max-w-3xl mx-auto px-4 py-12 sm:py-16">
          <div className="space-y-2 mb-6">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              Frequently asked questions
            </h2>
            <p className="text-sm sm:text-base text-muted-foreground">
              Quick answers about the mandatory industrial training cum internship.
            </p>
          </div>

          <Accordion type="single" collapsible className="w-full">
            <AccordionItem value="eligible">
              <AccordionTrigger>Who is eligible for this program?</AccordionTrigger>
              <AccordionContent className="text-muted-foreground">
                This program is designed for BCA and BSc students completing their mandatory industrial training cum internship.
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="duration">
              <AccordionTrigger>What is the duration of the internship?</AccordionTrigger>
              <AccordionContent className="text-muted-foreground">
                The industrial training cum internship runs for 3 to 3.5 months. TODO_CONFIRM: exact cohort start and end dates.
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="mandatory">
              <AccordionTrigger>Is this training mandatory?</AccordionTrigger>
              <AccordionContent className="text-muted-foreground">
                Yes, this is Unisole&apos;s mandatory 3–3.5 month industrial training cum internship program for eligible BCA and BSc students.
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="edit">
              <AccordionTrigger>Can I edit my details after submitting?</AccordionTrigger>
              <AccordionContent className="text-muted-foreground">
                Yes. Return to this page, sign in with your registered mobile number, and click the Edit button on your confirmation card.
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="other">
              <AccordionTrigger>What if my college or branch isn&apos;t listed?</AccordionTrigger>
              <AccordionContent className="text-muted-foreground">
                Select &ldquo;Other (my college is not listed)&rdquo; in the college picker or &ldquo;Other&rdquo; in the course/branch selector and type your details manually.
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="contact">
              <AccordionTrigger>Who should I contact if I need help?</AccordionTrigger>
              <AccordionContent className="text-muted-foreground">
                TODO_CONFIRM: support email address, phone/WhatsApp number, and office hours.
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </section>

        {/* 7. Footer CTA */}
        <section className="border-t border-border bg-secondary/30 dark:bg-zinc-900/30 py-12 px-4 mb-16 sm:mb-0">
          <div className="max-w-3xl mx-auto text-center space-y-4">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary">
              <Briefcase className="w-4 h-4" />
              <span>3–3.5 Months Industrial Training cum Internship</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              Ready to confirm your seat?
            </h2>
            <p className="text-sm sm:text-base text-muted-foreground">
              Verify your mobile number and submit your academic details in less than two minutes.
            </p>
            <div className="pt-2">
              <Button
                type="button"
                variant="brand"
                size="lg"
                onClick={scrollToRegister}
                className="min-h-[48px] px-6 font-bold"
              >
                <span>{existingReg ? 'View my registration' : 'Register now'}</span>
                <ArrowRight className="w-4 h-4" />
              </Button>
            </div>
            <p className="text-xs text-muted-foreground pt-2">
              Questions? Contact us at TODO_CONFIRM: support email and phone number
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}
