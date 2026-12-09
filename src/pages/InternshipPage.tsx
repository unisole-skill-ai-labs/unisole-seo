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
  BookOpen,
  Briefcase,
  Building2,
  Check,
  CheckCircle2,
  ChevronsUpDown,
  ClipboardCheck,
  Clock,
  Code2,
  CreditCard,
  ExternalLink,
  FileText,
  HelpCircle,
  Loader2,
  Mic,
  Pencil,
  Phone,
  RefreshCw,
  Rocket,
  Video,
} from 'lucide-react';
import MobileOtpAuth from '../components/MobileOtpAuth';
import { initiatePathwayPayment } from '../utils/pathwayPayment';
import { getLmsUrl, openLmsWithSso } from '../utils/sso';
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
    yearOfStudy: z.string().min(1, 'Please select your study year.'),
    selectedPathwayId: z.string().min(1, 'Please select an internship project/course to pursue.'),
    customProjectTitle: z.string().trim().max(200, 'Project topic must be 200 characters or fewer.').optional(),
  })
  .superRefine((val, ctx) => {
    if (val.selectedPathwayId === 'other_project') {
      const len = (val.customProjectTitle || '').trim().length;
      if (len < 2 || len > 200) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['customProjectTitle'],
          message: 'Please enter your preferred project topic (2 to 200 characters).',
        });
      }
    }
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
  const [collegeOpen, setCollegeOpen] = useState<boolean>(false);
  const [collegeSearch, setCollegeSearch] = useState<string>('');
  const [isEditing, setIsEditing] = useState<boolean>(false);
  const [isPaying, setIsPaying] = useState<boolean>(false);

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
      selectedPathwayId: '',
      customProjectTitle: '',
    },
  });

  useEffect(() => {
    const title = 'Industrial Training cum Internship Registration | Unisole';
    const desc =
      "Register for Unisole's mandatory 120-hour industrial training cum internship program for college students.";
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

  const INTERNSHIP_COURSE_OPTIONS = useMemo(
    () => [
      { key: 'opt_ba', label: 'BA – Arts & Humanities', programId: 'prg_ba', fixedStreamId: null as string | null },
      { key: 'opt_bcom_bba', label: 'B.Com / BBA – Commerce & Management', programId: 'prg_bcom', fixedStreamId: null as string | null },
      { key: 'opt_bca', label: 'BCA – Computer Applications & Computer Science', programId: 'prg_bca', fixedStreamId: null as string | null },
      { key: 'opt_bsc_pcm', label: 'B.Sc. – Physics / Mathematics / Chemistry', programId: 'prg_bsc', fixedStreamId: null as string | null },
      { key: 'opt_bsc_med', label: 'B.Sc. Medical – Botany / Zoology', programId: 'prg_bsc', fixedStreamId: 'str_bsc_med' as string | null },
      { key: 'opt_biotech', label: 'Biotechnology', programId: 'prg_bsc', fixedStreamId: 'str_bsc_biotech' as string | null },
    ],
    []
  );
  const ALLOWED_BSC_PCM_STREAM_IDS = ['str_bsc_phy', 'str_bsc_math', 'str_bsc_chem'];

  const colleges = optionsData?.colleges ?? [];
  const programs = optionsData?.programs ?? [];
  const internshipCourses = optionsData?.internshipCourses ?? [];
  const yearOptions = (
    optionsData?.yearOptions ?? [
      { value: 1, label: '1st Year' },
      { value: 2, label: '2nd Year' },
      { value: 3, label: '3rd Year' },
      { value: 4, label: '4th Year' },
      { value: 0, label: 'Other' },
    ]
  )
    .filter((y) => y.value >= 0 && y.value <= 4)
    .map((y) => (y.value === 0 ? { value: 0, label: 'Other' } : y));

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
      selectedPathwayId: '',
      customProjectTitle: '',
    };

    if (reg) {
      if (reg.collegeId) {
        nextValues.collegeId = reg.collegeId;
      } else if (reg.collegeName) {
        nextValues.collegeId = 'other';
        nextValues.customCollegeName = reg.collegeName;
      }
      const mapToUiCourseKey = (progId?: string | null, strId?: string | null): string => {
        if (progId === 'prg_ba') return 'opt_ba';
        if (progId === 'prg_bcom' || progId === 'prg_bba') return 'opt_bcom_bba';
        if (progId === 'prg_bca') return 'opt_bca';
        if (progId === 'prg_bsc') {
          if (strId === 'str_bsc_med') return 'opt_bsc_med';
          if (strId === 'str_bsc_biotech') return 'opt_biotech';
          return 'opt_bsc_pcm';
        }
        return '';
      };

      nextValues.programId = mapToUiCourseKey(reg.programId, reg.streamId);
      if (nextValues.programId === 'opt_bsc_pcm' && reg.streamId && ALLOWED_BSC_PCM_STREAM_IDS.includes(reg.streamId)) {
        nextValues.streamId = reg.streamId;
      }
      nextValues.yearOfStudy = String(reg.yearOfStudy);
      if (reg.selectedPathwayId === 'pwy_int_custom_project') {
        nextValues.selectedPathwayId = 'other_project';
        nextValues.customProjectTitle = reg.selectedPathwayTitle || '';
      } else {
        nextValues.selectedPathwayId = reg.selectedPathwayId || '';
      }
    } else if (pre) {
      if (pre.collegeId) {
        nextValues.collegeId = pre.collegeId;
      } else if (pre.collegeName) {
        nextValues.collegeId = 'other';
        nextValues.customCollegeName = pre.collegeName;
      }
      if (pre.programId === 'prg_ba') nextValues.programId = 'opt_ba';
      else if (pre.programId === 'prg_bcom' || pre.programId === 'prg_bba') nextValues.programId = 'opt_bcom_bba';
      else if (pre.programId === 'prg_bca') nextValues.programId = 'opt_bca';
      else if (pre.programId === 'prg_bsc') {
        if (pre.streamId === 'str_bsc_med') nextValues.programId = 'opt_bsc_med';
        else if (pre.streamId === 'str_bsc_biotech') nextValues.programId = 'opt_biotech';
        else nextValues.programId = 'opt_bsc_pcm';
      }
      if (nextValues.programId === 'opt_bsc_pcm' && pre.streamId && ALLOWED_BSC_PCM_STREAM_IDS.includes(pre.streamId)) {
        nextValues.streamId = pre.streamId;
      }
      if (pre.yearOfStudy !== null && pre.yearOfStudy !== undefined && pre.yearOfStudy <= 4) {
        nextValues.yearOfStudy = String(pre.yearOfStudy);
      }
    }

    form.reset(nextValues);
    hasHydratedRef.current = true;
  }, [authed, myRegData, form]);

  const watchedStudentName = form.watch('studentName');
  const watchedCollegeId = form.watch('collegeId');
  const watchedCustomCollegeName = form.watch('customCollegeName');
  const watchedProgramId = form.watch('programId');
  const watchedCustomProgramName = form.watch('customProgramName');
  const watchedStreamId = form.watch('streamId');
  const watchedCustomStreamName = form.watch('customStreamName');
  const watchedYearOfStudy = form.watch('yearOfStudy');
  const watchedPathwayId = form.watch('selectedPathwayId');

  const selectedCollege = useMemo(
    () => colleges.find((c) => c.id === watchedCollegeId) || null,
    [colleges, watchedCollegeId]
  );

  const selectedProgram = useMemo(() => {
    const opt = INTERNSHIP_COURSE_OPTIONS.find((o) => o.key === watchedProgramId);
    if (!opt) return null;
    return programs.find((p) => p.id === opt.programId) || null;
  }, [programs, watchedProgramId, INTERNSHIP_COURSE_OPTIONS]);

  const programStreams = useMemo(() => {
    if (watchedProgramId !== 'opt_bsc_pcm') return [];
    const raw = selectedProgram?.streams ?? [];
    const filtered = raw.filter((s) => ALLOWED_BSC_PCM_STREAM_IDS.includes(s.id));
    return filtered.length > 0
      ? filtered
      : [
          { id: 'str_bsc_phy', name: 'Physics', sortOrder: 6 },
          { id: 'str_bsc_math', name: 'Mathematics', sortOrder: 7 },
          { id: 'str_bsc_chem', name: 'Chemistry', sortOrder: 8 },
        ];
  }, [selectedProgram, watchedProgramId]);
  const isOtherCollege = watchedCollegeId === 'other';
  const isOtherProgram = false;

  const isAcademicDetailsComplete = useMemo(() => {
    if ((watchedStudentName || '').trim().length < 2) return false;
    if (!watchedCollegeId) return false;
    if (isOtherCollege && (watchedCustomCollegeName || '').trim().length < 2) return false;
    if (!watchedProgramId) return false;
    if (isOtherProgram && (watchedCustomProgramName || '').trim().length < 2) return false;
    if (programStreams.length > 0) {
      if (!watchedStreamId) return false;
      if (watchedStreamId === 'other_stream' && (watchedCustomStreamName || '').trim().length < 2) {
        return false;
      }
    }
    if (!watchedYearOfStudy) return false;
    return true;
  }, [
    watchedStudentName,
    watchedCollegeId,
    isOtherCollege,
    watchedCustomCollegeName,
    watchedProgramId,
    isOtherProgram,
    watchedCustomProgramName,
    programStreams.length,
    watchedStreamId,
    watchedCustomStreamName,
    watchedYearOfStudy,
  ]);

  const eligibleInternshipCourses = useMemo(() => {
    if (!internshipCourses.length || !watchedProgramId) return [];
    if (watchedProgramId === 'opt_ba') {
      return internshipCourses.filter((c) => c.streamGroup === 'ARTS');
    }
    if (watchedProgramId === 'opt_bcom_bba') {
      return internshipCourses.filter((c) => c.streamGroup === 'COMMERCE');
    }
    if (watchedProgramId === 'opt_bca') {
      return internshipCourses.filter((c) => c.streamGroup === 'CS_IT');
    }
    if (watchedProgramId === 'opt_bsc_med') {
      return internshipCourses.filter((c) => c.streamGroup === 'SCIENCE_MED');
    }
    if (watchedProgramId === 'opt_biotech') {
      return internshipCourses.filter((c) => c.streamGroup === 'BIOTECH');
    }
    if (watchedProgramId === 'opt_bsc_pcm') {
      if (!watchedStreamId) return [];
      const subjectName =
        watchedStreamId === 'str_bsc_phy'
          ? 'Physics'
          : watchedStreamId === 'str_bsc_math'
          ? 'Mathematics'
          : watchedStreamId === 'str_bsc_chem'
          ? 'Chemistry'
          : '';
      return internshipCourses.filter((c) => {
        if (c.streamGroup !== 'SCIENCE_PCM' && c.streamGroup !== 'SCIENCE') return false;
        if (c.eligibleStreamIds.includes(watchedStreamId)) return true;
        if (subjectName && c.subject === subjectName) return true;
        if (
          subjectName &&
          c.title.toLowerCase().includes(subjectName.toLowerCase())
        ) {
          return true;
        }
        return false;
      });
    }
    return internshipCourses;
  }, [internshipCourses, watchedProgramId, watchedStreamId]);

  const allowsCustomProject = useMemo(() => {
    return (
      watchedProgramId === 'opt_bcom_bba' ||
      watchedProgramId === 'opt_bca' ||
      (watchedProgramId === 'opt_bsc_pcm' && !!watchedStreamId)
    );
  }, [watchedProgramId, watchedStreamId]);

  useEffect(() => {
    if (!eligibleInternshipCourses.length) return;
    if (watchedPathwayId === 'other_project' && allowsCustomProject) return;
    const stillValid = eligibleInternshipCourses.some((c) => c.pathwayId === watchedPathwayId);
    if (!stillValid) {
      if (eligibleInternshipCourses.length === 1) {
        form.setValue('selectedPathwayId', eligibleInternshipCourses[0].pathwayId, {
          shouldValidate: false,
        });
      } else if (watchedPathwayId) {
        form.setValue('selectedPathwayId', '', { shouldValidate: false });
      }
    }
  }, [eligibleInternshipCourses, watchedPathwayId, allowsCustomProject, form]);

  const existingReg = myRegData?.registration;
  const existingEnrollment = myRegData?.enrollment;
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
      const selectedOpt = INTERNSHIP_COURSE_OPTIONS.find((o) => o.key === values.programId);
      const resolvedProgramId = selectedOpt ? selectedOpt.programId : values.programId;
      const resolvedStreamId = selectedOpt?.fixedStreamId
        ? selectedOpt.fixedStreamId
        : values.streamId && values.streamId !== 'other_stream'
        ? values.streamId
        : null;

      await registerInternship({
        studentName: values.studentName.trim(),
        collegeId: values.collegeId === 'other' ? null : values.collegeId,
        collegeName: values.collegeId === 'other' ? (values.customCollegeName || '').trim() : null,
        programId: resolvedProgramId,
        programName: null,
        streamId: resolvedStreamId,
        streamName: null,
        yearOfStudy: Number(values.yearOfStudy),
        selectedPathwayId: values.selectedPathwayId,
        customProjectTitle:
          values.selectedPathwayId === 'other_project'
            ? (values.customProjectTitle || '').trim()
            : null,
      }).unwrap();

      setIsEditing(false);
      hasHydratedRef.current = false;
      await refetchMyReg();
      toast.success('Details saved! Review your selection and complete the ₹988 program fee.');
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

  const handlePayProgramFee = async () => {
    if (!existingReg?.selectedPathwayId) {
      setIsEditing(true);
      toast.error('Please select an internship course first.');
      return;
    }

    const course =
      internshipCourses.find((c) => c.pathwayId === existingReg.selectedPathwayId) || null;
    const pathwayTitle =
      existingReg.selectedPathwayTitle || course?.title || '120-Hour Internship Program';

    setIsPaying(true);
    await initiatePathwayPayment({
      pathway: {
        id: existingReg.selectedPathwayId,
        title: pathwayTitle,
        price: Math.round((course?.pricePaise || 98800) / 100),
        duration: course?.duration || '120 Hours (8–10 Weeks)',
      },
      student: {
        name: myRegData?.prefill?.name || 'Student',
        phone: myRegData?.prefill?.phone || '',
        collegeName: existingReg.collegeName,
        branch: existingReg.streamName || existingReg.programName,
        yearOfStudy: yearLabel(existingReg.yearOfStudy),
      },
      onSuccess: async () => {
        setIsPaying(false);
        toast.success('Program fee paid & enrollment confirmed!');
        await refetchMyReg();
      },
      onError: (errMsg) => {
        setIsPaying(false);
        toast.error(errMsg || 'Payment failed. Please try again.');
      },
      onDismiss: () => {
        setIsPaying(false);
      },
    });
  };

  const yearLabel = (yr: number) => {
    if (yr === 0) return 'Other';
    if (yr === 1) return '1st Year';
    if (yr === 2) return '2nd Year';
    if (yr === 3) return '3rd Year';
    if (yr === 4) return '4th Year';
    return `Year ${yr}`;
  };

  const PROGRAM_DISPLAY_LABELS: Record<string, string> = {
    prg_ba: 'BA \u2013 Arts & Humanities',
    prg_bcom: 'B.Com / BBA \u2013 Commerce & Management',
    prg_bba: 'BBA \u2013 Commerce & Management',
    prg_bca: 'BCA \u2013 Computer Applications & Computer Science',
    prg_bsc: 'B.Sc. \u2013 Physics / Mathematics / Chemistry',
    prg_btech: 'B.Tech \u2013 Engineering & Technology',
    prg_pgdca: 'PGDCA \u2013 Computer Applications',
    prg_ma: 'MA \u2013 Arts & Humanities',
    prg_mcom: 'M.Com \u2013 Commerce',
    prg_other: 'Other',
  };

  const formatProgramName = (
    programId?: string | null,
    fallbackName?: string | null,
    streamId?: string | null
  ) => {
    if (programId === 'prg_bsc') {
      if (streamId === 'str_bsc_med') return 'B.Sc. Medical \u2013 Botany / Zoology';
      if (streamId === 'str_bsc_biotech') return 'Biotechnology';
    }
    if (programId && PROGRAM_DISPLAY_LABELS[programId]) {
      return PROGRAM_DISPLAY_LABELS[programId];
    }
    return fallbackName || '';
  };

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
                    Mandatory 120-hour industrial training cum internship program for college students.
                  </SheetDescription>
                </SheetHeader>
                <div className="mt-6 space-y-4 text-sm">
                  <div className="p-3.5 rounded-lg bg-secondary/60 border border-border space-y-1">
                    <p className="font-semibold text-foreground">Duration &amp; Format</p>
                    <p className="text-muted-foreground">
                      120-hour structured industrial training cum internship with live classes, real-world projects, logbook maintenance, internship report preparation, viva prep, and certification.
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
                <Badge variant="violet" size="lg">120-Hour Program</Badge>
                <Badge variant="default" size="lg">Live Classes &amp; Projects</Badge>
                <Badge variant="emerald" size="lg">Industrial training cum internship</Badge>
              </div>

              <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-foreground leading-[1.12]">
                Unisole Mandatory Industrial Training &amp; Internship
              </h1>

              <p className="text-base sm:text-lg text-muted-foreground leading-relaxed">
                Complete your 120-hour industrial training cum internship registration in under two minutes with your phone number and college details.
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
                desc: 'Confirm your name, college, course, branch, and study year.',
                icon: ClipboardCheck,
              },
              {
                step: '03',
                title: 'Get confirmed',
                desc: 'See your registration summary immediately after submitting.',
                icon: CheckCircle2,
              },
              {
                step: '04',
                title: 'Start training',
                desc: 'Begin your 120-hour industrial training cum internship.',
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

        {/* 4. What we will provide */}
        <section className="max-w-5xl mx-auto px-4 py-12 sm:py-14">
          <div className="space-y-2 mb-8">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              What we will provide
            </h2>
            <p className="text-sm sm:text-base text-muted-foreground">
              Complete 120-hour industrial training cum internship support from classes to final certification.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[
              {
                title: 'Live Classes',
                desc: 'Interactive live classes led by mentors to build strong practical foundations.',
                icon: Video,
              },
              {
                title: 'Real-World Projects',
                desc: 'Work on real-world projects that build practical skills and portfolio proof.',
                icon: Code2,
              },
              {
                title: 'We Maintain Your Logbook',
                desc: 'We will maintain your internship logbook cleanly throughout the 120-hour program.',
                icon: BookOpen,
              },
              {
                title: 'Internship Report Preparation',
                desc: 'We will prepare your complete internship report ready for college submission.',
                icon: FileText,
              },
              {
                title: 'Viva & Presentation Prep',
                desc: 'We will prepare you thoroughly for your college viva and final presentation.',
                icon: Mic,
              },
              {
                title: 'Final Internship Certification',
                desc: 'Receive your official verified internship completion certificate upon finishing.',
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
                { num: 2, label: 'Details & Course' },
                { num: 3, label: 'Review & Pay' },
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
                className={cn(
                  'bg-card shadow-sm',
                  existingEnrollment
                    ? 'border-emerald-200 dark:border-emerald-900/60'
                    : 'border-primary/30'
                )}
              >
                <CardHeader className="p-6 border-b border-border">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div
                        className={cn(
                          'w-11 h-11 rounded-xl flex items-center justify-center shrink-0',
                          existingEnrollment
                            ? 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300'
                            : 'bg-primary/10 text-primary'
                        )}
                      >
                        {existingEnrollment ? (
                          <CheckCircle2 className="w-6 h-6" />
                        ) : (
                          <ClipboardCheck className="w-6 h-6" />
                        )}
                      </div>
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <CardTitle className="text-xl font-bold">
                            {existingEnrollment
                              ? 'Registration & Enrollment Confirmed'
                              : 'Review Details & Pay Program Fee'}
                          </CardTitle>
                          <Badge variant={existingEnrollment ? 'emerald' : 'amber'} size="md">
                            {existingEnrollment ? 'Paid & Enrolled' : 'Payment Pending'}
                          </Badge>
                        </div>
                        <CardDescription>
                          {existingEnrollment
                            ? 'Your 120-hour internship seat is confirmed. You can access your curriculum in the LMS.'
                            : 'Verify your details and selected internship course below, edit if needed, or pay the ₹988 program fee.'}
                        </CardDescription>
                      </div>
                    </div>

                    {!existingEnrollment && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        data-testid="edit-registration-btn"
                        onClick={() => {
                          hasHydratedRef.current = false;
                          setIsEditing(true);
                        }}
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>Edit Details</span>
                      </Button>
                    )}
                  </div>
                </CardHeader>

                <CardContent className="p-6 space-y-6">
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
                        {formatProgramName(existingReg.programId, existingReg.programName, existingReg.streamId)}
                        {existingReg.streamId !== 'str_bsc_med' &&
                        existingReg.streamId !== 'str_bsc_biotech' &&
                        existingReg.streamName
                          ? ` — ${existingReg.streamName}`
                          : ''}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        Study Year
                      </dt>
                      <dd className="mt-1 font-semibold text-foreground">
                        {yearLabel(existingReg.yearOfStudy)}
                      </dd>
                    </div>
                    <div className="sm:col-span-2 min-w-0 p-3.5 rounded-xl bg-secondary/50 border border-border">
                      <dt className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        Selected Internship Course (120 Hours · 8–10 Weeks)
                      </dt>
                      <dd className="mt-1 font-bold text-foreground break-words">
                        {existingReg.selectedPathwayTitle || 'Not selected yet — click Edit Details'}
                      </dd>
                    </div>
                  </dl>

                  {/* Program Fee Breakdown */}
                  <div className="rounded-xl border border-border bg-muted/30 p-4 space-y-2 text-sm">
                    <div className="flex items-center justify-between text-muted-foreground">
                      <span>Base Program Fee</span>
                      <span className="font-mono">₹837.29</span>
                    </div>
                    <div className="flex items-center justify-between text-muted-foreground">
                      <span>GST (18%)</span>
                      <span className="font-mono">₹150.71</span>
                    </div>
                    <Separator />
                    <div className="flex items-center justify-between font-bold text-base text-foreground">
                      <span>Total Program Fee</span>
                      <span className="font-mono text-primary">₹988.00</span>
                    </div>
                  </div>

                  {existingEnrollment ? (
                    <div className="space-y-3">
                      {existingEnrollment.orderNumber && (
                        <p className="text-xs text-muted-foreground font-mono">
                          Order: {existingEnrollment.orderNumber}
                          {existingEnrollment.paymentId ? ` · Payment: ${existingEnrollment.paymentId}` : ''}
                        </p>
                      )}
                      <Button
                        type="button"
                        variant="brand"
                        size="lg"
                        onClick={() => openLmsWithSso('/dashboard')}
                        className="w-full sm:w-auto min-h-[48px] font-bold"
                      >
                        <span>Open Learning Portal (LMS)</span>
                        <ExternalLink className="w-4 h-4" />
                      </Button>
                      <p className="text-[11px] text-muted-foreground">
                        Portal:{' '}
                        <a
                          href={getLmsUrl()}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="underline hover:text-foreground"
                        >
                          {getLmsUrl()}
                        </a>
                      </p>
                    </div>
                  ) : (
                    <div className="flex flex-col sm:flex-row gap-3">
                      <Button
                        type="button"
                        variant="outline"
                        size="lg"
                        onClick={() => {
                          hasHydratedRef.current = false;
                          setIsEditing(true);
                        }}
                        className="sm:w-auto min-h-[48px]"
                      >
                        <Pencil className="w-4 h-4" />
                        <span>Edit Details</span>
                      </Button>
                      <Button
                        type="button"
                        variant="brand"
                        size="lg"
                        disabled={isPaying || !existingReg.selectedPathwayId}
                        data-testid="pay-program-fee-btn"
                        onClick={handlePayProgramFee}
                        className="flex-1 min-h-[48px] font-bold text-sm sm:text-base"
                      >
                        {isPaying ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            <span>Opening Razorpay...</span>
                          </>
                        ) : (
                          <>
                            <CreditCard className="w-4 h-4" />
                            <span>Confirm &amp; Pay ₹988 Program Fee</span>
                          </>
                        )}
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            ) : (
              <Card variant="bordered" className="bg-card shadow-sm">
                <CardHeader className="p-6 border-b border-border">
                  <div className="space-y-1">
                    <CardTitle className="text-xl font-bold">
                      Step 2: Academic Details
                    </CardTitle>
                    <CardDescription>
                      Confirm your name, college, course, branch, and study year.
                    </CardDescription>
                  </div>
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
                            <FormLabel>
                              Full Name <span className="text-destructive">*</span>
                            </FormLabel>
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
                            <FormLabel>
                              College / Institute <span className="text-destructive">*</span>
                            </FormLabel>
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
                            <FormLabel>
                              Course / Degree <span className="text-destructive">*</span>
                            </FormLabel>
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
                                {INTERNSHIP_COURSE_OPTIONS.map((opt) => (
                                  <SelectItem key={opt.key} value={opt.key}>
                                    {opt.label}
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

                      {/* 4. Branch / Specialization (Physics / Mathematics / Chemistry for B.Sc. PCM) */}
                      {programStreams.length > 0 && (
                        <FormField
                          control={form.control}
                          name="streamId"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>
                                Branch / Specialization <span className="text-destructive">*</span>
                              </FormLabel>
                              <Select
                                value={field.value || ''}
                                onValueChange={(val) => {
                                  field.onChange(val);
                                  form.setValue('selectedPathwayId', '', { shouldValidate: false });
                                }}
                              >
                                <FormControl>
                                  <SelectTrigger data-testid="stream-select">
                                    <SelectValue placeholder="Select Physics, Mathematics or Chemistry" />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  {programStreams.map((s) => (
                                    <SelectItem key={s.id} value={s.id}>
                                      {s.name}
                                    </SelectItem>
                                  ))}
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

                      {/* 5. Study Year */}
                      <FormField
                        control={form.control}
                        name="yearOfStudy"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>
                              Study Year <span className="text-destructive">*</span>
                            </FormLabel>
                            <Select value={field.value} onValueChange={field.onChange}>
                              <FormControl>
                                <SelectTrigger data-testid="year-select">
                                  <SelectValue placeholder="Select study year" />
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

                      {/* 6. Internship Course / Track Selection (Shown only after all academic details are filled) */}
                      {!isAcademicDetailsComplete ? (
                        <div className="rounded-xl border border-dashed border-border bg-muted/30 p-4 text-xs sm:text-sm text-muted-foreground">
                          Complete your name, college, course{programStreams.length > 0 ? ', branch/specialization' : ''}, and study year above to see your eligible internship projects &amp; tracks.
                        </div>
                      ) : (
                      <FormField
                        control={form.control}
                        name="selectedPathwayId"
                        render={({ field }) => (
                          <FormItem className="space-y-3 pt-2">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <FormLabel>
                                Select Internship Course / Track <span className="text-destructive">*</span>
                              </FormLabel>
                              <Badge variant="brand" size="sm">
                                Program Fee: ₹988 (Incl. GST)
                              </Badge>
                            </div>
                            <div className="grid grid-cols-1 gap-3" data-testid="internship-course-list">
                              {eligibleInternshipCourses.map((course) => {
                                const isSelected = field.value === course.pathwayId;
                                return (
                                  <button
                                    key={course.pathwayId}
                                    type="button"
                                    data-testid={`course-option-${course.pathwayId}`}
                                    onClick={() => field.onChange(course.pathwayId)}
                                    className={cn(
                                      'w-full text-left rounded-xl border p-4 transition-all',
                                      isSelected
                                        ? 'border-primary bg-primary/5 ring-2 ring-primary/20'
                                        : 'border-border bg-background hover:border-primary/40'
                                    )}
                                  >
                                    <div className="flex items-start justify-between gap-3">
                                      <div className="space-y-1">
                                        {course.streamLabel && (
                                          <p className="text-[11px] font-semibold uppercase tracking-wider text-primary">
                                            {course.streamLabel}
                                          </p>
                                        )}
                                        <p className="font-bold text-sm sm:text-base text-foreground leading-snug">
                                          {course.title}
                                        </p>
                                      </div>
                                      <div className="flex items-center gap-2 shrink-0">
                                        <span className="text-xs font-bold font-mono text-foreground bg-secondary px-2 py-1 rounded-md">
                                          ₹{Math.round(course.pricePaise / 100)}
                                        </span>
                                        <div
                                          className={cn(
                                            'w-5 h-5 rounded-full border flex items-center justify-center',
                                            isSelected
                                              ? 'border-primary bg-primary text-primary-foreground'
                                              : 'border-muted-foreground/40'
                                          )}
                                        >
                                          {isSelected && <Check className="w-3 h-3" />}
                                        </div>
                                      </div>
                                    </div>
                                    <p className="mt-2 text-xs text-muted-foreground leading-relaxed">
                                      {course.description}
                                    </p>
                                    <div className="mt-2.5 flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground">
                                      <span className="inline-flex items-center gap-1 font-medium text-foreground">
                                        <Clock className="w-3.5 h-3.5 text-primary" />
                                        {course.duration}
                                      </span>
                                      <span>· Live Mentorship + Logbook + Verified Certificate</span>
                                    </div>
                                  </button>
                                );
                              })}

                              {allowsCustomProject && (
                                <button
                                  type="button"
                                  data-testid="course-option-other_project"
                                  onClick={() => field.onChange('other_project')}
                                  className={cn(
                                    'w-full text-left rounded-xl border p-4 transition-all',
                                    field.value === 'other_project'
                                      ? 'border-primary bg-primary/5 ring-2 ring-primary/20'
                                      : 'border-border bg-background hover:border-primary/40'
                                  )}
                                >
                                  <div className="flex items-center justify-between gap-3">
                                    <div>
                                      <p className="font-bold text-sm sm:text-base text-foreground">
                                        Other (Specify your preferred project topic)
                                      </p>
                                      <p className="text-xs text-muted-foreground mt-0.5">
                                        Propose a custom 120-hour project area in your domain
                                      </p>
                                    </div>
                                    <div className="flex items-center gap-2 shrink-0">
                                      <span className="text-xs font-bold font-mono text-foreground bg-secondary px-2 py-1 rounded-md">
                                        ₹988
                                      </span>
                                      <div
                                        className={cn(
                                          'w-5 h-5 rounded-full border flex items-center justify-center',
                                          field.value === 'other_project'
                                            ? 'border-primary bg-primary text-primary-foreground'
                                            : 'border-muted-foreground/40'
                                        )}
                                      >
                                        {field.value === 'other_project' && <Check className="w-3 h-3" />}
                                      </div>
                                    </div>
                                  </div>
                                </button>
                              )}
                            </div>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      )}

                      {isAcademicDetailsComplete && watchedPathwayId === 'other_project' && (
                        <FormField
                          control={form.control}
                          name="customProjectTitle"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>
                                Preferred Project Topic <span className="text-destructive">*</span>
                              </FormLabel>
                              <FormControl>
                                <Input
                                  placeholder="Enter your preferred project topic"
                                  data-testid="custom-project-input"
                                  {...field}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      )}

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
                          ) : (
                            <span>Review Selection &amp; Proceed to Payment</span>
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
                This program is designed for college students completing their mandatory industrial training cum internship.
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="duration">
              <AccordionTrigger>What is the duration of the internship?</AccordionTrigger>
              <AccordionContent className="text-muted-foreground">
                The industrial training cum internship runs for 120 hours.
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="mandatory">
              <AccordionTrigger>Is this training mandatory?</AccordionTrigger>
              <AccordionContent className="text-muted-foreground">
                Yes, this is Unisole&apos;s mandatory 120-hour industrial training cum internship program for eligible college students.
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="other">
              <AccordionTrigger>What if my college or branch isn&apos;t listed?</AccordionTrigger>
              <AccordionContent className="text-muted-foreground">
                Select &ldquo;Other (my college is not listed)&rdquo; in the college picker or &ldquo;Other&rdquo; in the course/branch selector and type your details manually.
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </section>

        {/* 7. Footer CTA */}
        <section className="border-t border-border bg-secondary/30 dark:bg-zinc-900/30 py-12 px-4 mb-16 sm:mb-0">
          <div className="max-w-3xl mx-auto text-center space-y-4">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary">
              <Briefcase className="w-4 h-4" />
              <span>120-Hour Industrial Training cum Internship</span>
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
          </div>
        </section>
      </main>
    </div>
  );
}
