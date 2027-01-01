import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { identifyUser, trackEvent } from '../lib/analytics';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ChevronsUpDown,
  ExternalLink,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import MobileOtpAuth from '../components/MobileOtpAuth';
import { initiatePathwayPayment, reconcilePendingPayment } from '../utils/pathwayPayment';
import { getLmsUrl, getLmsV2Url, openLmsWithSso, resolveLmsTarget } from '../utils/sso';
import { Alert, AlertDescription, AlertTitle } from '../components/ui/alert';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '../components/ui/accordion';
import RevealSection from '../components/internship/RevealSection';
import WhatYouGetSection from '../components/internship/WhatYouGetSection';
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
import { Skeleton } from '../components/ui/skeleton';
import ProgramInfoSheet from '../components/internship/ProgramInfoSheet';
import {
  apiSlice,
  useGetInternshipOptionsQuery,
  useGetMyInternshipRegistrationQuery,
  useRegisterInternshipMutation,
} from '../store/apiSlice';
import { logout as logoutAction } from '../store/authSlice';
import { getToken, getUser, getUserPhone, isAuthenticated, logout } from '../utils/auth';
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
    collegeAccessCode: z.string().trim().max(64).optional(),
    programId: z.string().min(1, 'Please select your course.'),
    customProgramName: z.string().trim().max(150, 'Course name must be 150 characters or fewer.').optional(),
    streamId: z.string().optional(),
    customStreamName: z.string().trim().max(150, 'Branch name must be 150 characters or fewer.').optional(),
    yearOfStudy: z.string().min(1, 'Please select your study year.'),
    universityRollNumber: z
      .string()
      .trim()
      .min(2, 'Please enter your university roll number (at least 2 characters).')
      .max(64, 'University roll number must be 64 characters or fewer.'),
    selectedPathwayId: z.string().min(1, 'Please select an internship topic.'),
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

function formatRupees(paise: number, decimals = 2): string {
  const rupees = paise / 100;
  return `₹${rupees.toLocaleString('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`;
}

export default function InternshipPage() {
  const dispatch = useDispatch();
  const [authed, setAuthed] = useState<boolean>(() => isAuthenticated());
  const [sessionExpiredMsg, setSessionExpiredMsg] = useState<string>('');
  const [collegeOpen, setCollegeOpen] = useState<boolean>(false);
  const [collegeSearch, setCollegeSearch] = useState<string>('');
  const [topicOpen, setTopicOpen] = useState<boolean>(false);
  const [topicSearch, setTopicSearch] = useState<string>('');
  const [isEditing, setIsEditing] = useState<boolean>(false);
  const [isPaying, setIsPaying] = useState<boolean>(false);
  const [isRedirectingLms, setIsRedirectingLms] = useState<boolean>(false);
  const [awaitingPostAuthSync, setAwaitingPostAuthSync] = useState<boolean>(false);

  const hasHydratedRef = useRef<boolean>(false);
  const lastAuthSnapshotRef = useRef<{ authed: boolean; phone: string; token: string | null }>({
    authed: isAuthenticated(),
    phone: (getUserPhone() || '').replace(/\D/g, '').slice(-10),
    token: getToken(),
  });

  const form = useForm<InternshipFormValues>({
    resolver: zodResolver(internshipFormSchema),
    mode: 'onBlur',
    defaultValues: {
      studentName: '',
      collegeId: '',
      customCollegeName: '',
      collegeAccessCode: '',
      programId: '',
      customProgramName: '',
      streamId: '',
      customStreamName: '',
      yearOfStudy: '',
      universityRollNumber: '',
      selectedPathwayId: '',
      customProjectTitle: '',
    },
  });

  useEffect(() => {
    const title = 'Internship Program Registration | Unisole';
    const desc =
      "Register for Unisole's mandatory 120-hour internship program for college students.";
    document.title = title;
    setMetaTag('name', 'description', desc);
    setMetaTag('property', 'og:title', title);
    setMetaTag('property', 'og:description', desc);
    setMetaTag('property', 'og:type', 'website');
  }, []);

  useEffect(() => {
    const AUTH_STORAGE_KEYS = new Set([
      'unisole-seo:token',
      'token',
      'unisole-seo:user',
      'user',
      'userPhone',
    ]);
    const syncAuth = (ev?: Event) => {
      if (ev && 'key' in ev) {
        const key = (ev as StorageEvent).key;
        if (key !== null && !AUTH_STORAGE_KEYS.has(key)) {
          return;
        }
      }
      const nextAuthed = isAuthenticated();
      const nextPhone = (getUserPhone() || '').replace(/\D/g, '').slice(-10);
      const nextToken = getToken();
      const prev = lastAuthSnapshotRef.current;
      if (
        nextAuthed === prev.authed &&
        nextPhone === prev.phone &&
        nextToken === prev.token
      ) {
        return;
      }
      lastAuthSnapshotRef.current = { authed: nextAuthed, phone: nextPhone, token: nextToken };
      dispatch(apiSlice.util.resetApiState());
      hasHydratedRef.current = false;
      setIsEditing(false);
      setAwaitingPostAuthSync(nextAuthed);
      setAuthed(nextAuthed);
      if (!nextAuthed) {
        setCollegeSearch('');
        setTopicSearch('');
        form.reset({
          studentName: '',
          collegeId: '',
          customCollegeName: '',
          programId: '',
          customProgramName: '',
          streamId: '',
          customStreamName: '',
          yearOfStudy: '',
          universityRollNumber: '',
          selectedPathwayId: '',
          customProjectTitle: '',
        });
      }
    };
    window.addEventListener('authChange', syncAuth);
    window.addEventListener('storage', syncAuth);
    return () => {
      window.removeEventListener('authChange', syncAuth);
      window.removeEventListener('storage', syncAuth);
    };
  }, [dispatch, form]);

  const currentSessionPhone = (getUserPhone() || '').replace(/\D/g, '').slice(-10);

  const {
    data: optionsData,
    isLoading: optionsLoading,
    error: optionsError,
    refetch: refetchOptions,
  } = useGetInternshipOptionsQuery();

  const {
    data: myRegData,
    isLoading: myRegLoading,
    isFetching: myRegFetching,
    refetch: refetchMyReg,
  } = useGetMyInternshipRegistrationQuery(currentSessionPhone || undefined, {
    skip: !authed,
  });

  const cachedRegPhone = (myRegData?.prefill?.phone || '').replace(/\D/g, '').slice(-10);
  const isStaleUserCache = Boolean(
    authed &&
      myRegData &&
      currentSessionPhone &&
      cachedRegPhone &&
      currentSessionPhone !== cachedRegPhone
  );

  useEffect(() => {
    if (!authed) {
      setAwaitingPostAuthSync(false);
    } else if (myRegData && !myRegFetching && !isStaleUserCache) {
      setAwaitingPostAuthSync(false);
    }
  }, [authed, myRegData, myRegFetching, isStaleUserCache]);

  const [registerInternship, { isLoading: isSaving }] = useRegisterInternshipMutation();

  const INTERNSHIP_COURSE_OPTIONS = useMemo(
    () => [
      { key: 'opt_ba', label: 'BA – Arts & Humanities', programId: 'prg_ba', fixedStreamId: null as string | null },
      { key: 'opt_bcom_bba', label: 'B.Com / BBA – Commerce & Management', programId: 'prg_bcom', fixedStreamId: null as string | null },
      { key: 'opt_bca', label: 'BCA – Computer Applications & Computer Science', programId: 'prg_bca', fixedStreamId: null as string | null },
      { key: 'opt_bsc_cs', label: 'B.Sc. Computer Science', programId: 'prg_bsc', fixedStreamId: 'str_bsc_cs' as string | null },
      { key: 'opt_bsc_pcm', label: 'B.Sc. – Physics / Mathematics / Chemistry', programId: 'prg_bsc', fixedStreamId: null as string | null },
      { key: 'opt_bsc_med', label: 'B.Sc. Medical – Botany / Zoology', programId: 'prg_bsc', fixedStreamId: 'str_bsc_med' as string | null },
      { key: 'opt_biotech', label: 'Biotechnology', programId: 'prg_bsc', fixedStreamId: 'str_bsc_biotech' as string | null },
    ],
    []
  );
  const ALLOWED_BSC_PCM_STREAM_IDS = useMemo(() => ['str_bsc_phy', 'str_bsc_math', 'str_bsc_chem'], []);

  const colleges = optionsData?.colleges ?? [];
  const programs = optionsData?.programs ?? [];
  const rawInternshipCourses = optionsData?.internshipCourses ?? [];
  const collegePricingOverrides = optionsData?.collegePricingOverrides ?? [];
  const watchedCollegeIdForPricing = form.watch('collegeId');
  const effectiveCollegeIdForPricing =
    watchedCollegeIdForPricing || myRegData?.registration?.collegeId || '';
  const internshipCourses = useMemo(() => {
    if (!effectiveCollegeIdForPricing || !collegePricingOverrides.length) {
      return rawInternshipCourses;
    }
    const matchingRules = collegePricingOverrides.filter(
      (r) => r.collegeId === effectiveCollegeIdForPricing
    );
    if (!matchingRules.length) return rawInternshipCourses;
    const globalRule = matchingRules.find((r) => !r.itemId) || null;
    return rawInternshipCourses.map((course) => {
      const specificRule = matchingRules.find((r) => r.itemId === course.pathwayId) || null;
      const rule = specificRule || globalRule;
      if (!rule) return course;
      return {
        ...course,
        pricePaise: rule.pricePaise,
        basePaise: rule.basePaise,
        gstPaise: rule.gstPaise,
        gstRate: rule.gstRate,
        collegeOverrideLabel: rule.label || 'College Partner Rate',
        originalPricePaise: course.pricePaise,
      };
    });
  }, [rawInternshipCourses, collegePricingOverrides, effectiveCollegeIdForPricing]);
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
    if (!authed || !myRegData || isStaleUserCache || awaitingPostAuthSync || hasHydratedRef.current) return;

    const reg = myRegData.registration;
    const pre = myRegData.prefill;

    const rawPrefillName = (pre?.name || '').trim();
    const isPlaceholderName =
      /^Learner \d{4}$/i.test(rawPrefillName) || /^Student$/i.test(rawPrefillName);

    const nextValues: InternshipFormValues = {
      studentName: isPlaceholderName ? '' : rawPrefillName,
      collegeId: '',
      customCollegeName: '',
      collegeAccessCode: '',
      programId: '',
      customProgramName: '',
      streamId: '',
      customStreamName: '',
      yearOfStudy: '',
      universityRollNumber: '',
      selectedPathwayId: '',
      customProjectTitle: '',
    };

    const mapToUiCourseKey = (progId?: string | null, strId?: string | null): string => {
      if (progId === 'prg_ba') return 'opt_ba';
      if (progId === 'prg_bcom' || progId === 'prg_bba') return 'opt_bcom_bba';
      if (progId === 'prg_bca') return 'opt_bca';
      if (progId === 'prg_bsc') {
        if (strId === 'str_bsc_cs') return 'opt_bsc_cs';
        if (strId === 'str_bsc_med') return 'opt_bsc_med';
        if (strId === 'str_bsc_biotech') return 'opt_biotech';
        return 'opt_bsc_pcm';
      }
      return '';
    };

    if (reg) {
      if (reg.collegeId) {
        nextValues.collegeId = reg.collegeId;
      } else if (reg.collegeName) {
        nextValues.collegeId = 'other';
        nextValues.customCollegeName = reg.collegeName;
      }
      nextValues.programId = mapToUiCourseKey(reg.programId, reg.streamId);
      if (nextValues.programId === 'opt_bsc_pcm' && reg.streamId && ALLOWED_BSC_PCM_STREAM_IDS.includes(reg.streamId)) {
        nextValues.streamId = reg.streamId;
      }
      nextValues.yearOfStudy = String(reg.yearOfStudy);
      nextValues.universityRollNumber = reg.universityRollNumber || pre?.universityRollNumber || '';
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
      nextValues.programId = mapToUiCourseKey(pre.programId, pre.streamId);
      if (nextValues.programId === 'opt_bsc_pcm' && pre.streamId && ALLOWED_BSC_PCM_STREAM_IDS.includes(pre.streamId)) {
        nextValues.streamId = pre.streamId;
      }
      if (pre.yearOfStudy !== null && pre.yearOfStudy !== undefined && pre.yearOfStudy <= 4) {
        nextValues.yearOfStudy = String(pre.yearOfStudy);
      }
      if (pre.universityRollNumber) {
        nextValues.universityRollNumber = pre.universityRollNumber;
      }
      if (pre.selectedPathwayId === 'pwy_int_custom_project') {
        nextValues.selectedPathwayId = 'other_project';
        nextValues.customProjectTitle = pre.customProjectTitle || '';
      } else if (pre.selectedPathwayId) {
        nextValues.selectedPathwayId = pre.selectedPathwayId;
      }
    }

    form.reset(nextValues);
    hasHydratedRef.current = true;
  }, [authed, myRegData, form, ALLOWED_BSC_PCM_STREAM_IDS]);

  const watchedStudentName = form.watch('studentName');
  const watchedCollegeId = form.watch('collegeId');
  const watchedCustomCollegeName = form.watch('customCollegeName');
  const watchedProgramId = form.watch('programId');
  const watchedCustomProgramName = form.watch('customProgramName');
  const watchedStreamId = form.watch('streamId');
  const watchedCustomStreamName = form.watch('customStreamName');
  const watchedYearOfStudy = form.watch('yearOfStudy');
  const watchedRollNumber = form.watch('universityRollNumber');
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
    if (watchedProgramId === 'opt_ba') {
      const raw = selectedProgram?.streams ?? [];
      const allowedBa = ['str_ba_general', 'str_ba_phys_ed', 'str_ba_music'];
      const filtered = raw.filter((s) => allowedBa.includes(s.id));
      return filtered.length > 0
        ? filtered
        : [
            { id: 'str_ba_general', name: 'General / Arts & Humanities', sortOrder: 1 },
            { id: 'str_ba_phys_ed', name: 'Physical Education', sortOrder: 2 },
            { id: 'str_ba_music', name: 'Music', sortOrder: 3 },
          ];
    }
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
  }, [selectedProgram, watchedProgramId, ALLOWED_BSC_PCM_STREAM_IDS]);

  const isOtherCollege = watchedCollegeId === 'other';
  const isOtherProgram = false;

  const isAcademicDetailsComplete = useMemo(() => {
    if ((watchedStudentName || '').trim().length < 2) return false;
    if (!watchedCollegeId) return false;
    if (isOtherCollege && (watchedCustomCollegeName || '').trim().length < 2) return false;
    if ((watchedRollNumber || '').trim().length < 2) return false;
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
    watchedRollNumber,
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
      if (!watchedStreamId) return [];
      if (watchedStreamId === 'str_ba_phys_ed') {
        return internshipCourses.filter((c) => c.eligibleStreamIds.includes('str_ba_phys_ed'));
      }
      if (watchedStreamId === 'str_ba_music') {
        return internshipCourses.filter((c) => c.eligibleStreamIds.includes('str_ba_music'));
      }
      return internshipCourses.filter(
        (c) =>
          c.streamGroup === 'ARTS' &&
          !c.eligibleStreamIds.includes('str_ba_phys_ed') &&
          !c.eligibleStreamIds.includes('str_ba_music')
      );
    }
    if (watchedProgramId === 'opt_bcom_bba') {
      return internshipCourses.filter((c) => c.streamGroup === 'COMMERCE');
    }
    if (watchedProgramId === 'opt_bca' || watchedProgramId === 'opt_bsc_cs') {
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
        if (subjectName && c.title.toLowerCase().includes(subjectName.toLowerCase())) return true;
        return false;
      });
    }
    return internshipCourses;
  }, [internshipCourses, watchedProgramId, watchedStreamId]);

  const allowsCustomProject = useMemo(() => {
    return (
      watchedProgramId === 'opt_bcom_bba' ||
      watchedProgramId === 'opt_bca' ||
      watchedProgramId === 'opt_bsc_cs' ||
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

  useEffect(() => {
    trackEvent('internship_page_viewed');
  }, []);

  useEffect(() => {
    const authUser = getUser();
    const distinctId = authUser?.id || myRegData?.prefill?.phone;
    if (!distinctId) return;
    identifyUser(distinctId, {
      $name: myRegData?.prefill?.name || authUser?.name,
      $email: authUser?.email,
      $phone: myRegData?.prefill?.phone || authUser?.phone,
      college: existingReg?.collegeName,
      program: existingReg?.programName,
      stream: existingReg?.streamName,
    });
  }, [myRegData?.prefill?.phone, myRegData?.prefill?.name, existingReg?.collegeName, existingReg?.programName, existingReg?.streamName]);
  const activeStep = !authed ? 1 : existingReg && !isEditing ? 3 : 2;
  const rawSignedInPhone = myRegData?.prefill?.phone || getUserPhone() || '';
  const signedInPhone = rawSignedInPhone.replace(/^\+?91/, '');

  const selectedReviewCourse = useMemo(() => {
    if (!existingReg?.selectedPathwayId) return null;
    return internshipCourses.find((c) => c.pathwayId === existingReg.selectedPathwayId) || null;
  }, [internshipCourses, existingReg]);

  const activeCollegeId = existingReg?.collegeId || watchedCollegeId || '';
  const activeCollegeName = existingReg?.collegeName || selectedCollege?.name || '';
  const activeCollegeOverride = useMemo(() => {
    const overrides = (optionsData as any)?.collegePricingOverrides || [];
    if (!Array.isArray(overrides) || !activeCollegeId) return null;
    return (
      overrides.find(
        (ov: any) =>
          ov.collegeId === activeCollegeId &&
          (!ov.itemId || ov.itemId === existingReg?.selectedPathwayId)
      ) || null
    );
  }, [optionsData, activeCollegeId, existingReg?.selectedPathwayId]);

  const getPartnerCollegeType = (
    collegeId?: string | null,
    collegeName?: string | null
  ): 'kotshera' | 'dharampur_mandi' | null => {
    const id = String(collegeId || '').trim().toLowerCase();
    const name = String(collegeName || '').trim().toLowerCase();
    if (
      id === 'clg_1788090533427_4l5ig' ||
      name.includes('kotshera') ||
      name.includes('chaura maidan')
    ) {
      return 'kotshera';
    }
    if (
      name.includes('sarvepalli') ||
      name.includes('radhakrishnan') ||
      name.includes('175040') ||
      (name.includes('dharampur') && name.includes('mandi'))
    ) {
      return 'dharampur_mandi';
    }
    return null;
  };

  const isKotsheraCollege = useMemo(() => {
    return getPartnerCollegeType(activeCollegeId, activeCollegeName) !== null;
  }, [activeCollegeId, activeCollegeName]);

  const formPartnerCollege = getPartnerCollegeType(
    watchedCollegeId,
    watchedCollegeId === 'other' ? form.watch('customCollegeName') : selectedCollege?.name
  );

  const isStagingHost =
    typeof window !== 'undefined' && window.location.hostname.includes('stg');
  const isKotsheraStagingTest = isStagingHost && isKotsheraCollege;

  const standardTotalPaise =
    isKotsheraCollege || activeCollegeOverride
      ? Math.max(selectedReviewCourse?.pricePaise ?? 98800, 98800)
      : selectedReviewCourse?.pricePaise ?? 98800;
  const basePaise = isKotsheraStagingTest
    ? 932
    : activeCollegeOverride
    ? activeCollegeOverride.basePaise
    : isKotsheraCollege
    ? 67797
    : selectedReviewCourse?.basePaise ?? 83729;
  const gstPaise = isKotsheraStagingTest
    ? 168
    : activeCollegeOverride
    ? activeCollegeOverride.gstPaise
    : isKotsheraCollege
    ? 12203
    : selectedReviewCourse?.gstPaise ?? 15071;
  const totalPaise = isKotsheraStagingTest
    ? 1100
    : activeCollegeOverride
    ? activeCollegeOverride.pricePaise
    : isKotsheraCollege
    ? 80000
    : standardTotalPaise;
  const subsidyPaise = Math.max(0, standardTotalPaise - totalPaise);

  const handleSignOut = () => {
    logout();
    dispatch(logoutAction());
    dispatch(apiSlice.util.resetApiState());
    setAuthed(false);
    setSessionExpiredMsg('');
    setIsEditing(false);
    setIsPaying(false);
    setIsRedirectingLms(false);
    setCollegeSearch('');
    setTopicSearch('');
    hasHydratedRef.current = false;
    form.reset({
      studentName: '',
      collegeId: '',
      customCollegeName: '',
      collegeAccessCode: '',
      programId: '',
      customProgramName: '',
      streamId: '',
      customStreamName: '',
      yearOfStudy: '',
      universityRollNumber: '',
      selectedPathwayId: '',
      customProjectTitle: '',
    });
    toast.success('Signed out.');
  };

  const handleAuthSuccess = () => {
    dispatch(apiSlice.util.resetApiState());
    hasHydratedRef.current = false;
    setAwaitingPostAuthSync(true);
    setAuthed(true);
    setSessionExpiredMsg('');
    toast.success('Phone verified.');
  };

  useEffect(() => {
    if (!authed || existingEnrollment) return;
    let active = true;
    const tryReconcile = async () => {
      const res = await reconcilePendingPayment();
      if (active && res.settled) {
        toast.success('Payment confirmed! Your seat is unlocked.');
        refetchMyReg();
      }
    };
    void tryReconcile();
    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        void tryReconcile();
      }
    };
    const onFocus = () => {
      void tryReconcile();
    };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', onFocus);
    return () => {
      active = false;
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', onFocus);
    };
  }, [authed, existingEnrollment, refetchMyReg]);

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
        collegeAccessCode: (values.collegeAccessCode || '').trim().toUpperCase() || null,
        programId: resolvedProgramId,
        programName: null,
        streamId: resolvedStreamId,
        streamName: null,
        yearOfStudy: Number(values.yearOfStudy),
        universityRollNumber: (values.universityRollNumber || '').trim() || null,
        selectedPathwayId: values.selectedPathwayId,
        customProjectTitle:
          values.selectedPathwayId === 'other_project'
            ? (values.customProjectTitle || '').trim()
            : null,
      }).unwrap();

      setIsEditing(false);
      hasHydratedRef.current = false;
      await refetchMyReg();
      trackEvent('internship_registration_saved', {
        programId: resolvedProgramId,
        streamId: resolvedStreamId,
        collegeId: values.collegeId,
        yearOfStudy: Number(values.yearOfStudy),
        pathwayId: values.selectedPathwayId,
      });
      toast.success('Details saved. Review your selection to complete payment.');
    } catch (err: unknown) {
      const apiErr = err as { status?: number; data?: { error?: string; message?: string } };
      if (apiErr?.status === 401) {
        setAuthed(false);
        const msg = 'Your session expired. Sign in again below — your selections are preserved.';
        setSessionExpiredMsg(msg);
        toast.warning('Session expired. Please verify your phone again to save.');
        return;
      }
      const errMsg =
        apiErr?.data?.error || apiErr?.data?.message || 'Could not save your registration. Please try again.';
      toast.error(errMsg);
    }
  };

  const yearLabel = (yr: number) => {
    if (yr === 0) return 'Other';
    if (yr === 1) return '1st Year';
    if (yr === 2) return '2nd Year';
    if (yr === 3) return '3rd Year';
    if (yr === 4) return '4th Year';
    return `Year ${yr}`;
  };

  const handlePayProgramFee = async () => {
    if (!existingReg?.selectedPathwayId) {
      setIsEditing(true);
      toast.error('Please select an internship topic first.');
      return;
    }

    const course =
      internshipCourses.find((c) => c.pathwayId === existingReg.selectedPathwayId) || null;
    const pathwayTitle =
      existingReg.selectedPathwayTitle || course?.title || '120-Hour Internship Program';

    setIsPaying(true);
    const priceRupees = Math.round((course?.pricePaise || 98800) / 100);
    trackEvent('payment_initiated', {
      pathwayId: existingReg.selectedPathwayId,
      pathwayTitle,
      amountRupees: priceRupees,
      collegeName: existingReg.collegeName,
    });
    await initiatePathwayPayment({
      pathway: {
        id: existingReg.selectedPathwayId,
        title: pathwayTitle,
        price: Math.round(totalPaise / 100),
        duration: course?.duration || '120 Hours (8–10 Weeks)',
      },
      student: {
        name: myRegData?.prefill?.name || 'Student',
        phone: myRegData?.prefill?.phone || '',
        collegeId: existingReg.collegeId || undefined,
        collegeName: existingReg.collegeName,
        branch: existingReg.streamName || existingReg.programName,
        yearOfStudy: yearLabel(existingReg.yearOfStudy),
      },
      onSuccess: async () => {
        setIsPaying(false);
        trackEvent('payment_succeeded', {
          pathwayId: existingReg.selectedPathwayId,
          pathwayTitle,
          amountRupees: priceRupees,
          collegeName: existingReg.collegeName,
        });
        toast.success('Program fee paid & enrollment confirmed!');
        await refetchMyReg();
      },
      onError: (errMsg) => {
        setIsPaying(false);
        trackEvent('payment_failed', {
          pathwayId: existingReg.selectedPathwayId,
          pathwayTitle,
          reason: errMsg || 'unknown',
        });
        toast.error(errMsg || 'Payment failed. Please try again.');
      },
      onDismiss: () => {
        setIsPaying(false);
        trackEvent('payment_dismissed', {
          pathwayId: existingReg.selectedPathwayId,
          pathwayTitle,
        });
      },
    });
  };

  const handleOpenPortal = async () => {
    setIsRedirectingLms(true);
    const pathwayId = existingReg?.selectedPathwayId || null;
    const target = resolveLmsTarget(pathwayId);
    trackEvent('open_lms_portal_clicked', {
      pathwayId,
      lmsTarget: target,
    });
    try {
      const nextPath = target === 'v2' ? '/student' : '/dashboard';
      const res = await openLmsWithSso(nextPath, target);
      if (!res.success) {
        toast.error(res.error || 'Could not open Learning Portal automatically.');
        const base = target === 'v2' ? getLmsV2Url() : getLmsUrl();
        window.open(res.fallbackUrl || `${base}${nextPath}`, '_blank', 'noopener,noreferrer');
      }
    } finally {
      setIsRedirectingLms(false);
    }
  };

  const PROGRAM_DISPLAY_LABELS: Record<string, string> = {
    prg_ba: 'BA – Arts & Humanities',
    prg_bcom: 'B.Com / BBA – Commerce & Management',
    prg_bba: 'BBA – Commerce & Management',
    prg_bca: 'BCA – Computer Applications & Computer Science',
    prg_bsc: 'B.Sc. – Physics / Mathematics / Chemistry',
    prg_btech: 'B.Tech – Engineering & Technology',
    prg_pgdca: 'PGDCA – Computer Applications',
    prg_ma: 'MA – Arts & Humanities',
    prg_mcom: 'M.Com – Commerce',
    prg_other: 'Other',
  };

  const formatProgramName = (
    programId?: string | null,
    fallbackName?: string | null,
    streamId?: string | null
  ) => {
    if (programId === 'prg_bsc') {
      if (streamId === 'str_bsc_med') return 'B.Sc. Medical – Botany / Zoology';
      if (streamId === 'str_bsc_biotech') return 'Biotechnology';
    }
    if (programId && PROGRAM_DISPLAY_LABELS[programId]) {
      return PROGRAM_DISPLAY_LABELS[programId];
    }
    return fallbackName || '';
  };

  const selectedTopicCourse = useMemo(
    () => eligibleInternshipCourses.find((c) => c.pathwayId === watchedPathwayId) || null,
    [eligibleInternshipCourses, watchedPathwayId]
  );

  const stepLabel =
    activeStep === 1 ? 'Step 1 of 3 · Mobile verification' : activeStep === 2 ? 'Step 2 of 3 · Your details' : 'Step 3 of 3 · Review & pay';

  const heroDurationValue = useMemo(() => {
    const raw = internshipCourses[0]?.duration || '';
    const match = raw.match(/(\d+[–-]\d+)\s*Weeks?/i);
    return match ? `${match[1]} wks` : '8–10 wks';
  }, [internshipCourses]);

  const heroDurationLabel = useMemo(() => {
    const raw = internshipCourses[0]?.duration || '';
    const match = raw.match(/(\d+[–-]\d+\s*Weeks?)/i);
    return match ? match[1].toLowerCase() : '8–10 weeks';
  }, [internshipCourses]);

  const heroBasePaise = selectedReviewCourse?.basePaise ?? internshipCourses[0]?.basePaise ?? basePaise;
  const heroGstPaise = selectedReviewCourse?.gstPaise ?? internshipCourses[0]?.gstPaise ?? gstPaise;
  const heroPricePaise = selectedReviewCourse?.pricePaise ?? internshipCourses[0]?.pricePaise ?? totalPaise;
  const heroPriceDisplay = formatRupees(heroPricePaise, heroPricePaise % 100 === 0 ? 0 : 2);

  const scrollToRegister = () => {
    const cardEl = document.getElementById('register');
    if (!cardEl) return;
    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    cardEl.scrollIntoView({
      behavior: reducedMotion ? 'auto' : 'smooth',
      block: 'start',
    });
    if (activeStep === 1) {
      window.setTimeout(() => {
        const firstInput = cardEl.querySelector<HTMLInputElement>(
          'input:not([type="hidden"]):not([disabled])'
        );
        firstInput?.focus({ preventScroll: true });
      }, reducedMotion ? 0 : 250);
    }
  };

  const HOW_IT_WORKS_STEPS = [
    { num: '01', title: 'Verify mobile', desc: '4-digit WhatsApp code' },
    { num: '02', title: 'Add details', desc: 'College, degree & topic' },
    { num: '03', title: 'Confirm seat', desc: `Pay ${heroPriceDisplay} fee` },
    { num: '04', title: 'Start training', desc: 'Open learning portal' },
  ];

  return (
    <div
      className="internship-brand-scope min-h-screen bg-white dark:bg-zinc-950 text-[var(--int-text)] flex flex-col antialiased"
      style={{ fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Display", "Inter", sans-serif' }}
    >
      {/* 1. Minimal Header with Real Unisole Logo */}
      <header className="sticky top-0 z-40 h-14 border-b border-zinc-200/70 dark:border-zinc-800/70 bg-white/85 dark:bg-zinc-950/85 backdrop-blur-md">
        <div className="max-w-[1120px] mx-auto h-full px-4 flex items-center justify-between gap-4">
          <Link
            to="/"
            className="inline-flex items-center gap-2.5 text-[15px] font-semibold tracking-tight text-[var(--int-text)] hover:opacity-80 transition-opacity min-h-[44px]"
          >
            <span className="w-7 h-7 rounded-lg bg-black overflow-hidden flex items-center justify-center shrink-0">
              <img
                src="/images/unisole-logo.png"
                alt="Unisole"
                className="w-full h-full object-cover"
              />
            </span>
            <span>Unisole</span>
          </Link>

          <div className="flex items-center gap-4">
            <ProgramInfoSheet
              durationLabel={heroDurationLabel}
              baseDisplay={formatRupees(heroBasePaise)}
              gstDisplay={formatRupees(heroGstPaise)}
              totalDisplay={heroPriceDisplay}
              onRegisterClick={scrollToRegister}
            />

            <Link
              to="/"
              className="text-xs sm:text-sm font-medium text-[var(--int-muted)] hover:text-[var(--int-primary)] transition-colors min-h-[44px] inline-flex items-center"
            >
              Back to home
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* 1. Hero + Registration Card (soft brand tint + subtle radial glow) */}
        <section
          className="relative overflow-hidden bg-[var(--int-tint)] border-b border-zinc-200/70 dark:border-zinc-800/70"
          style={{
            backgroundImage:
              'radial-gradient(640px circle at 16% 18%, var(--int-glow), transparent 70%)',
          }}
        >
          <div className="max-w-[1120px] mx-auto px-4 pt-6 pb-10 sm:py-12 lg:py-14">
            <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_480px] gap-8 lg:gap-12 items-start">
              {/* Left Column: Headline, Facts Row & Slim 4-Step Strip */}
              <div className="space-y-5 lg:pt-4">
                <p className="text-xs sm:text-sm font-semibold text-[var(--int-primary)]">
                  120-Hour Internship Program
                </p>
                <h1 className="text-[clamp(2.2rem,4.4vw,3.75rem)] font-semibold tracking-[-0.03em] leading-[1.06] text-[var(--int-text)]">
                  Learn by building.{' '}
                  <span className="text-[var(--int-primary)]">Get certified.</span>
                </h1>
                <p className="text-[15px] sm:text-[18px] text-[var(--int-muted)] leading-relaxed max-w-lg">
                  120 hours of live mentorship, a real project, and a verified certificate.
                </p>

                {/* 4-item hairline-divided Facts Row (includes Price) */}
                <dl className="pt-3 sm:pt-4 grid grid-cols-2 sm:grid-cols-4 gap-y-4 border-t border-zinc-200/80 dark:border-zinc-800/80">
                  <div className="pr-4 sm:border-r sm:border-zinc-200/80 dark:sm:border-zinc-800">
                    <dt className="text-lg sm:text-xl font-semibold tracking-tight text-[var(--int-text)] tabular-nums">
                      120 hrs
                    </dt>
                    <dd className="text-xs text-[var(--int-muted)] mt-0.5">Live training</dd>
                  </div>
                  <div className="pl-4 sm:px-4 border-l border-zinc-200/80 dark:border-zinc-800 sm:border-l-0 sm:border-r">
                    <dt className="text-lg sm:text-xl font-semibold tracking-tight text-[var(--int-text)] tabular-nums">
                      {heroDurationValue}
                    </dt>
                    <dd className="text-xs text-[var(--int-muted)] mt-0.5">Flexible duration</dd>
                  </div>
                  <div className="pr-4 sm:px-4 sm:border-r sm:border-zinc-200/80 dark:sm:border-zinc-800">
                    <dt className="text-lg sm:text-xl font-semibold tracking-tight text-[var(--int-text)] tabular-nums">
                      {heroPriceDisplay}
                    </dt>
                    <dd className="text-xs text-[var(--int-muted)] mt-0.5">All-inclusive</dd>
                  </div>
                  <div className="pl-4 border-l border-zinc-200/80 dark:border-zinc-800 sm:border-l-0">
                    <dt className="text-lg sm:text-xl font-semibold tracking-tight text-[var(--int-text)]">
                      Certified
                    </dt>
                    <dd className="text-xs text-[var(--int-muted)] mt-0.5">Verified</dd>
                  </div>
                </dl>

                {/* Slim 4-step "How it works" Strip */}
                <div className="pt-4 border-t border-zinc-200/80 dark:border-zinc-800/80">
                  <p className="text-xs font-medium text-[var(--int-muted)] mb-3">
                    How it works
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 sm:gap-4">
                    {HOW_IT_WORKS_STEPS.map((s) => (
                      <div key={s.num} className="space-y-0.5">
                        <span className="text-xs font-semibold text-[var(--int-primary)] tabular-nums block">
                          {s.num}
                        </span>
                        <p className="text-sm font-semibold text-[var(--int-text)] leading-snug">
                          {s.title}
                        </p>
                        <p className="text-xs text-[var(--int-muted)] leading-snug">
                          {s.desc}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Right Column: Registration Card (sticky on lg+ with viewport max-height) */}
              <div
                id="register"
                className="w-full max-w-[540px] mx-auto lg:max-w-none lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto rounded-2xl border border-zinc-200/80 dark:border-zinc-800/80 bg-white dark:bg-zinc-900/95 shadow-[0_1px_3px_rgba(0,0,0,0.04)] p-5 sm:p-7 scroll-mt-20"
              >
                {/* Step Indicator inside Card */}
                {!existingEnrollment && !optionsError && (
                  <div className="mb-5 pb-4 border-b border-zinc-100 dark:border-zinc-800/80 space-y-2" aria-label="Registration progress">
                    <div className="flex items-center justify-between text-xs text-[var(--int-muted)]">
                      <span>{stepLabel}</span>
                      <div className="flex items-center gap-1.5" aria-hidden="true">
                        {[1, 2, 3].map((stepNum) => (
                          <span
                            key={stepNum}
                            className={cn(
                              'h-1.5 rounded-full transition-all duration-200 motion-reduce:transition-none',
                              activeStep === stepNum
                                ? 'w-4 bg-[var(--int-primary)]'
                                : activeStep > stepNum
                                ? 'w-1.5 bg-[var(--int-primary)]/50'
                                : 'w-1.5 bg-zinc-300 dark:bg-zinc-700'
                            )}
                          />
                        ))}
                      </div>
                    </div>
                    <div
                      role="progressbar"
                      aria-valuemin={1}
                      aria-valuemax={3}
                      aria-valuenow={activeStep}
                      aria-label={stepLabel}
                      className="h-1 w-full rounded-full bg-zinc-200/80 dark:bg-zinc-800 overflow-hidden"
                    >
                      <div
                        className="h-full bg-[var(--int-primary)] rounded-full transition-all duration-200 motion-reduce:transition-none"
                        style={{ width: `${(activeStep / 3) * 100}%` }}
                      />
                    </div>
                  </div>
                )}
          {optionsError ? (
            <div className="space-y-4">
              <Alert variant="destructive" className="rounded-xl">
                <AlertCircle className="w-4 h-4" />
                <AlertTitle>Unable to load registration options</AlertTitle>
                <AlertDescription>
                  Please check your connection and try again.
                </AlertDescription>
              </Alert>
              <button
                type="button"
                onClick={() => refetchOptions()}
                className="w-full inline-flex items-center justify-center gap-2 min-h-[48px] rounded-xl bg-[var(--int-primary)] hover:bg-[var(--int-primary-hover)] text-[var(--int-primary-fg)] text-sm font-semibold transition-all duration-150 active:scale-[0.98] motion-reduce:transition-none cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Retry</span>
              </button>
            </div>
          ) : optionsLoading || (authed && (myRegLoading || !myRegData || awaitingPostAuthSync || isStaleUserCache)) ? (
            <div className="space-y-5 py-1" aria-label="Loading registration">
              <div className="space-y-2">
                <Skeleton className="h-4 w-28" />
                <Skeleton className="h-12 w-full rounded-xl" />
              </div>
              <div className="space-y-2">
                <Skeleton className="h-4 w-36" />
                <Skeleton className="h-12 w-full rounded-xl" />
              </div>
              <div className="space-y-2">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-12 w-full rounded-xl" />
              </div>
              <Skeleton className="h-12 w-full rounded-xl" />
            </div>
          ) : !authed ? (
            /* STEP 1: Mobile Verification */
            <div className="space-y-4 animate-in fade-in duration-150 motion-reduce:animate-none">
              {sessionExpiredMsg && (
                <Alert className="rounded-xl">
                  <AlertCircle className="w-4 h-4" />
                  <AlertTitle>Session expired</AlertTitle>
                  <AlertDescription>{sessionExpiredMsg}</AlertDescription>
                </Alert>
              )}
              <MobileOtpAuth source="INTERNSHIP" onSuccess={handleAuthSuccess} />
              <p className="text-xs text-muted-foreground text-center">
                Already filled the registration form? Sign in with the same WhatsApp number to pre-fill your details.
              </p>
            </div>
          ) : existingEnrollment ? (
            /* STEP 4: Confirmed */
            <div
              className="space-y-6 animate-in fade-in duration-200 motion-reduce:animate-none"
              data-testid="enrollment-confirmed-card"
            >
              <div className="space-y-2">
                <div className="w-10 h-10 rounded-full bg-[var(--int-icon-bg)] text-[var(--int-primary)] flex items-center justify-center">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <h2 className="text-xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
                  {existingEnrollment.source === 'ADMIN_MANUAL'
                    ? "You're enrolled by Admin"
                    : "You're enrolled"}
                </h2>
                <p className="text-sm text-muted-foreground">
                  Your seat is confirmed for the 120-hour internship program.
                </p>
              </div>

              <dl className="divide-y divide-zinc-100 dark:divide-zinc-800/80 text-sm border-y border-zinc-100 dark:border-zinc-800/80">
                <div className="py-3 flex items-baseline justify-between gap-4">
                  <dt className="text-muted-foreground shrink-0">Course</dt>
                  <dd className="font-medium text-right text-zinc-900 dark:text-zinc-100">
                    {formatProgramName(
                      existingReg?.programId,
                      existingReg?.programName,
                      existingReg?.streamId
                    )}
                  </dd>
                </div>
                {existingReg?.selectedPathwayTitle && (
                  <div className="py-3 flex items-baseline justify-between gap-4">
                    <dt className="text-muted-foreground shrink-0">Topic</dt>
                    <dd className="font-medium text-right text-zinc-900 dark:text-zinc-100">
                      {existingReg.selectedPathwayTitle}
                    </dd>
                  </div>
                )}
                {existingReg?.collegeName && (
                  <div className="py-3 flex items-baseline justify-between gap-4">
                    <dt className="text-muted-foreground shrink-0">College</dt>
                    <dd className="font-medium text-right text-zinc-900 dark:text-zinc-100">
                      {existingReg.collegeName}
                    </dd>
                  </div>
                )}
                <div className="py-3 flex items-baseline justify-between gap-4">
                  <dt className="text-muted-foreground shrink-0">Program fee</dt>
                  <dd className="font-medium text-right text-zinc-900 dark:text-zinc-100 tabular-nums">
                    {formatRupees(totalPaise)}
                  </dd>
                </div>
              </dl>

              <div className="space-y-3">
                <button
                  type="button"
                  disabled={isRedirectingLms}
                  onClick={handleOpenPortal}
                  className="w-full inline-flex items-center justify-center gap-2 min-h-[50px] px-5 rounded-xl bg-[var(--int-primary)] hover:bg-[var(--int-primary-hover)] text-[var(--int-primary-fg)] text-sm font-semibold transition-all duration-150 active:scale-[0.98] motion-reduce:transition-none cursor-pointer disabled:opacity-50"
                >
                  {isRedirectingLms ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Opening Learning Portal...</span>
                    </>
                  ) : (
                    <>
                      <span>Open Learning Portal</span>
                      <ExternalLink className="w-4 h-4" />
                    </>
                  )}
                </button>

                <div className="flex flex-col gap-1 text-xs text-muted-foreground tabular-nums">
                  {existingEnrollment.orderId && (
                    <span>Order ID: {existingEnrollment.orderId}</span>
                  )}
                  {existingEnrollment.paymentId && (
                    <span>Payment ID: {existingEnrollment.paymentId}</span>
                  )}
                </div>
              </div>

              {signedInPhone && (
                <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800/80 flex items-center justify-between text-xs text-muted-foreground">
                  <span className="tabular-nums">Signed in as +91 {signedInPhone}</span>
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="font-medium text-[var(--int-primary)] hover:underline underline-offset-4 cursor-pointer"
                  >
                    Not you? Sign out
                  </button>
                </div>
              )}
            </div>
          ) : existingReg && !isEditing ? (
            /* STEP 3: Review & Pay */
            <div
              className="space-y-6 animate-in fade-in duration-150 motion-reduce:animate-none"
              data-testid="review-registration-card"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
                    Review &amp; Pay
                  </h2>
                  <p className="text-sm text-muted-foreground mt-0.5">
                    Confirm your details before paying the programme fee.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsEditing(true)}
                  className="text-xs sm:text-sm font-medium text-[var(--int-primary)] hover:underline underline-offset-4 cursor-pointer shrink-0 min-h-[36px]"
                >
                  Edit
                </button>
              </div>

              <dl className="divide-y divide-zinc-100 dark:divide-zinc-800/80 text-sm border-y border-zinc-100 dark:border-zinc-800/80">
                {myRegData?.prefill?.name && (
                  <div className="py-3 flex items-baseline justify-between gap-4">
                    <dt className="text-muted-foreground shrink-0">Name</dt>
                    <dd className="font-normal text-right text-zinc-900 dark:text-zinc-100">
                      {myRegData.prefill.name}
                    </dd>
                  </div>
                )}
                <div className="py-3 flex items-baseline justify-between gap-4">
                  <dt className="text-muted-foreground shrink-0">College</dt>
                  <dd className="font-normal text-right text-zinc-900 dark:text-zinc-100">
                    {existingReg.collegeName}
                  </dd>
                </div>
                {existingReg.universityRollNumber && (
                  <div className="py-3 flex items-baseline justify-between gap-4">
                    <dt className="text-muted-foreground shrink-0">University roll no.</dt>
                    <dd className="font-normal text-right text-zinc-900 dark:text-zinc-100 tabular-nums">
                      {existingReg.universityRollNumber}
                    </dd>
                  </div>
                )}
                <div className="py-3 flex items-baseline justify-between gap-4">
                  <dt className="text-muted-foreground shrink-0">Course</dt>
                  <dd className="font-normal text-right text-zinc-900 dark:text-zinc-100">
                    {formatProgramName(
                      existingReg.programId,
                      existingReg.programName,
                      existingReg.streamId
                    )}
                  </dd>
                </div>
                {existingReg.programId === 'prg_bsc' &&
                  existingReg.streamName &&
                  existingReg.streamId !== 'str_bsc_med' &&
                  existingReg.streamId !== 'str_bsc_biotech' && (
                    <div className="py-3 flex items-baseline justify-between gap-4">
                      <dt className="text-muted-foreground shrink-0">Branch</dt>
                      <dd className="font-normal text-right text-zinc-900 dark:text-zinc-100">
                        {existingReg.streamName}
                      </dd>
                    </div>
                  )}
                <div className="py-3 flex items-baseline justify-between gap-4">
                  <dt className="text-muted-foreground shrink-0">Study year</dt>
                  <dd className="font-normal text-right text-zinc-900 dark:text-zinc-100">
                    {yearLabel(existingReg.yearOfStudy)}
                  </dd>
                </div>
                {existingReg.selectedPathwayTitle && (
                  <div className="py-3 flex items-baseline justify-between gap-4">
                    <dt className="text-muted-foreground shrink-0">Topic</dt>
                    <dd className="font-normal text-right text-zinc-900 dark:text-zinc-100">
                      {existingReg.selectedPathwayTitle}
                    </dd>
                  </div>
                )}
              </dl>

              {/* Price Summary */}
              <div className="space-y-2 text-sm tabular-nums">
                {subsidyPaise > 0 && (
                  <div className="flex items-center justify-between text-muted-foreground">
                    <span>Standard program fee</span>
                    <span className="line-through">{formatRupees(standardTotalPaise, 0)}</span>
                  </div>
                )}
                <div className="flex items-center justify-between text-muted-foreground">
                  <span>Program fee (all-inclusive)</span>
                  <span>{formatRupees(totalPaise)}</span>
                </div>
                {subsidyPaise > 0 && (
                  <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/35 border border-emerald-200/80 dark:border-emerald-800/60 px-3 py-2 text-xs text-emerald-800 dark:text-emerald-300 space-y-0.5">
                    <div className="flex items-center justify-between font-semibold">
                      <span>College / Organization Support</span>
                      <span>−{formatRupees(subsidyPaise, 0)}</span>
                    </div>
                    <p className="text-[11px] text-emerald-700/90 dark:text-emerald-300/80">
                      {formatRupees(subsidyPaise, 0)} is borne by your college / organization.
                    </p>
                  </div>
                )}
                <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800/80 flex items-center justify-between font-semibold text-base text-zinc-900 dark:text-zinc-50">
                  <span>Total</span>
                  <span>{formatRupees(totalPaise, totalPaise % 100 === 0 ? 0 : 2)}</span>
                </div>
              </div>

              <div className="rounded-xl bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200/80 dark:border-zinc-800 px-3.5 py-2.5 text-xs text-zinc-700 dark:text-zinc-300 flex items-center justify-between gap-2">
                <span>Payee</span>
                <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                  You are paying to Unisole Skill AI Labs
                </span>
              </div>

              <button
                type="button"
                disabled={isPaying}
                onClick={handlePayProgramFee}
                data-testid="pay-internship-btn"
                className="w-full inline-flex items-center justify-center gap-2 min-h-[50px] px-5 rounded-xl bg-[var(--int-primary)] hover:bg-[var(--int-primary-hover)] text-[var(--int-primary-fg)] text-sm font-semibold transition-all duration-150 active:scale-[0.98] motion-reduce:transition-none cursor-pointer disabled:opacity-50"
              >
                {isPaying ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Opening payment...</span>
                  </>
                ) : (
                  <span>Pay {formatRupees(totalPaise, totalPaise % 100 === 0 ? 0 : 2)}</span>
                )}
              </button>

              {signedInPhone && (
                <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800/80 flex items-center justify-between text-xs text-muted-foreground">
                  <span className="tabular-nums">Signed in as +91 {signedInPhone}</span>
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="font-medium text-[var(--int-primary)] hover:underline underline-offset-4 cursor-pointer"
                  >
                    Not you? Sign out
                  </button>
                </div>
              )}
            </div>
          ) : (
            /* STEP 2: Academic Details & Topic Selection */
            <div className="space-y-6 animate-in fade-in duration-150 motion-reduce:animate-none">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
                    {isEditing ? 'Update your details' : 'Your details'}
                  </h2>
                  <p className="text-sm text-muted-foreground mt-0.5">
                    {signedInPhone ? (
                      <span className="tabular-nums">Signed in as +91 {signedInPhone}</span>
                    ) : (
                      'Enter your academic details to choose a topic.'
                    )}
                  </p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  {isEditing && (
                    <button
                      type="button"
                      onClick={() => setIsEditing(false)}
                      className="text-xs font-medium text-muted-foreground hover:text-zinc-900 dark:hover:text-zinc-100 underline underline-offset-4 cursor-pointer"
                    >
                      Cancel
                    </button>
                  )}
                  {signedInPhone && (
                    <button
                      type="button"
                      onClick={handleSignOut}
                      className="text-xs font-medium text-[var(--int-primary)] hover:underline underline-offset-4 cursor-pointer"
                    >
                      Not you? Sign out
                    </button>
                  )}
                </div>
              </div>

              {!existingReg &&
                Boolean(
                  myRegData?.prefill?.collegeId ||
                    myRegData?.prefill?.collegeName ||
                    myRegData?.prefill?.programId
                ) && (
                  <Alert className="rounded-xl border-[var(--int-primary)]/30 bg-[var(--int-tint)]">
                    <CheckCircle2 className="w-4 h-4 text-[var(--int-primary)]" />
                    <AlertTitle className="text-xs sm:text-sm">Details pre-filled</AlertTitle>
                    <AlertDescription className="text-xs">
                      Please verify your details below and choose your internship topic to proceed to payment.
                    </AlertDescription>
                  </Alert>
                )}

              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
                  {/* Group A: Full Name */}
                  <FormField
                    control={form.control}
                    name="studentName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                          Full Name
                        </FormLabel>
                        <FormControl>
                          <input
                            type="text"
                            placeholder="Enter your full name"
                            data-testid="student-name-input"
                            className="w-full min-h-[48px] h-12 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 px-3.5 py-2.5 text-sm text-[var(--int-text)] placeholder:text-muted-foreground transition-colors hover:border-zinc-300 dark:hover:border-zinc-700 focus:outline-none focus:ring-2 focus:ring-[var(--int-primary)]/20 focus:border-[var(--int-primary)]"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {/* Group B: College / Institute */}
                  <div className="space-y-3">
                    <FormField
                      control={form.control}
                      name="collegeId"
                      render={({ field }) => (
                        <FormItem className="flex flex-col">
                          <FormLabel className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                            College / Institute
                          </FormLabel>
                          <Popover open={collegeOpen} onOpenChange={setCollegeOpen}>
                            <PopoverTrigger asChild>
                              <FormControl>
                                <button
                                  type="button"
                                  role="combobox"
                                  aria-expanded={collegeOpen}
                                  data-testid="college-combobox-trigger"
                                  className={cn(
                                    'flex items-center justify-between w-full min-h-[48px] px-3.5 py-2.5 text-sm rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-left transition-colors hover:border-zinc-300 dark:hover:border-zinc-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400 cursor-pointer',
                                    !field.value && 'text-muted-foreground'
                                  )}
                                >
                                  <span className="truncate">
                                    {field.value === 'other'
                                      ? 'Other (my college is not listed)'
                                      : selectedCollege
                                      ? selectedCollege.name
                                      : 'Search and select your college'}
                                  </span>
                                  <ChevronsUpDown className="w-4 h-4 shrink-0 opacity-50 ml-2" />
                                </button>
                              </FormControl>
                            </PopoverTrigger>
                            <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0 rounded-xl" align="start">
                              <Command shouldFilter={false}>
                                <CommandInput
                                  placeholder="Type college name..."
                                  value={collegeSearch}
                                  onValueChange={setCollegeSearch}
                                />
                                <CommandList className="max-h-60">
                                  <CommandEmpty>No matching college found.</CommandEmpty>
                                  <CommandGroup>
                                    {colleges
                                      .filter((c) => {
                                        const q = collegeSearch.trim().toLowerCase();
                                        if (!q) return true;
                                        return (
                                          c.name.toLowerCase().includes(q) ||
                                          (c.shortName && c.shortName.toLowerCase().includes(q))
                                        );
                                      })
                                      .map((c) => (
                                        <CommandItem
                                          key={c.id}
                                          value={c.id}
                                          onSelect={() => {
                                            form.setValue('collegeId', c.id, { shouldValidate: true });
                                            form.setValue('customCollegeName', '', { shouldValidate: false });
                                            setCollegeOpen(false);
                                          }}
                                          className="cursor-pointer"
                                        >
                                          <Check
                                            className={cn(
                                              'mr-2 h-4 w-4 shrink-0',
                                              field.value === c.id ? 'opacity-100' : 'opacity-0'
                                            )}
                                          />
                                          <div className="min-w-0">
                                            <p className="text-sm truncate">{c.name}</p>
                                            {c.shortName && c.shortName !== c.name && (
                                              <p className="text-xs text-muted-foreground truncate">
                                                {c.shortName}
                                              </p>
                                            )}
                                          </div>
                                        </CommandItem>
                                      ))}
                                    <CommandItem
                                      value="other"
                                      onSelect={() => {
                                        form.setValue('collegeId', 'other', { shouldValidate: true });
                                        setCollegeOpen(false);
                                      }}
                                      className="cursor-pointer border-t border-border mt-1 pt-2 font-medium"
                                    >
                                      <Check
                                        className={cn(
                                          'mr-2 h-4 w-4 shrink-0',
                                          field.value === 'other' ? 'opacity-100' : 'opacity-0'
                                        )}
                                      />
                                      <span>Other (my college is not listed)</span>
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
                        render={({ field }) => (
                          <FormItem className="animate-in fade-in duration-150 motion-reduce:animate-none">
                            <FormLabel className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                              College Name
                            </FormLabel>
                            <FormControl>
                              <input
                                type="text"
                                placeholder="Enter your full college name"
                                data-testid="custom-college-input"
                                className="w-full min-h-[48px] h-12 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 px-3.5 py-2.5 text-sm text-[var(--int-text)] placeholder:text-muted-foreground transition-colors hover:border-zinc-300 dark:hover:border-zinc-700 focus:outline-none focus:ring-2 focus:ring-[var(--int-primary)]/20 focus:border-[var(--int-primary)]"
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    )}

                    {formPartnerCollege && (
                      <FormField
                        control={form.control}
                        name="collegeAccessCode"
                        render={({ field }) => (
                          <FormItem className="animate-in fade-in duration-150 motion-reduce:animate-none rounded-xl border border-emerald-200/80 dark:border-emerald-800/60 bg-emerald-50/50 dark:bg-emerald-950/25 p-3.5 space-y-1.5">
                            <FormLabel className="text-sm font-semibold text-emerald-900 dark:text-emerald-200">
                              {formPartnerCollege === 'kotshera'
                                ? 'Kotshera College Access Code *'
                                : 'College Access Code *'}
                            </FormLabel>
                            <FormControl>
                              <input
                                type="text"
                                placeholder="Enter access code from your college"
                                data-testid="kotshera-access-code-input"
                                className="w-full min-h-[44px] h-11 rounded-xl border border-emerald-300 dark:border-emerald-700 bg-white dark:bg-zinc-950 px-3.5 py-2 text-sm uppercase tracking-wider font-mono text-[var(--int-text)] placeholder:normal-case placeholder:font-sans placeholder:tracking-normal placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-emerald-500/25 focus:border-emerald-600"
                                {...field}
                              />
                            </FormControl>
                            <p className="text-[11px] text-emerald-700 dark:text-emerald-300/80">
                              Required to verify{' '}
                              {formPartnerCollege === 'kotshera'
                                ? 'Kotshera College'
                                : 'Dr. Sarvepalli Radhakrishnan GDC Dharampur (Mandi)'}{' '}
                              students for ₹188 college/organization support &amp; subsidized fee.
                            </p>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    )}
                  </div>

                  {/* University Roll Number */}
                  <FormField
                    control={form.control}
                    name="universityRollNumber"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                          University Roll Number
                        </FormLabel>
                        <FormControl>
                          <input
                            type="text"
                            placeholder="Enter your university roll number"
                            data-testid="university-roll-number-input"
                            className="w-full min-h-[48px] h-12 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 px-3.5 py-2.5 text-sm text-[var(--int-text)] placeholder:text-muted-foreground transition-colors hover:border-zinc-300 dark:hover:border-zinc-700 focus:outline-none focus:ring-2 focus:ring-[var(--int-primary)]/20 focus:border-[var(--int-primary)]"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {/* Group C: Course & Stream */}
                  <div className="space-y-4">
                    <FormField
                      control={form.control}
                      name="programId"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                            Course / Degree
                          </FormLabel>
                          <Select
                            value={field.value}
                            onValueChange={(val) => {
                              field.onChange(val);
                              form.setValue('streamId', '', { shouldValidate: false });
                              form.setValue('customStreamName', '', { shouldValidate: false });
                              form.setValue('customProgramName', '', { shouldValidate: false });
                              form.setValue('selectedPathwayId', '', { shouldValidate: false });
                              form.setValue('customProjectTitle', '', { shouldValidate: false });
                            }}
                          >
                            <FormControl>
                              <SelectTrigger
                                data-testid="program-select"
                                className="min-h-[48px] h-12 rounded-xl border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-sm px-3.5"
                              >
                                <SelectValue placeholder="Select your course" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent className="rounded-xl">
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

                    {programStreams.length > 0 && (
                      <FormField
                        control={form.control}
                        name="streamId"
                        render={({ field }) => (
                          <FormItem className="animate-in fade-in duration-150 motion-reduce:animate-none">
                            <FormLabel className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                              Branch / Specialization
                            </FormLabel>
                            <Select
                              value={field.value || ''}
                              onValueChange={(val) => {
                                field.onChange(val);
                                form.setValue('customStreamName', '', { shouldValidate: false });
                                form.setValue('selectedPathwayId', '', { shouldValidate: false });
                              }}
                            >
                              <FormControl>
                                <SelectTrigger
                                  data-testid="stream-select"
                                  className="min-h-[48px] h-12 rounded-xl border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-sm px-3.5"
                                >
                                  <SelectValue placeholder="Select your subject" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent className="rounded-xl">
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
                  </div>

                  {/* Group D: Study Year */}
                  <FormField
                    control={form.control}
                    name="yearOfStudy"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                          Study Year
                        </FormLabel>
                        <Select value={field.value} onValueChange={field.onChange}>
                          <FormControl>
                            <SelectTrigger
                              data-testid="year-select"
                              className="min-h-[48px] h-12 rounded-xl border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-sm px-3.5"
                            >
                              <SelectValue placeholder="Select your current year" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent className="rounded-xl">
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

                  {/* Group E: Internship Topic (searchable combobox, revealed smoothly once academic details are filled) */}
                  {isAcademicDetailsComplete && (
                    <div className="space-y-4 pt-1 animate-in fade-in slide-in-from-top-1 duration-200 motion-reduce:animate-none">
                      <FormField
                        control={form.control}
                        name="selectedPathwayId"
                        render={({ field }) => (
                          <FormItem className="flex flex-col">
                            <div className="flex items-center justify-between gap-2">
                              <FormLabel className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                                Internship Topic
                              </FormLabel>
                              <span className="text-xs text-muted-foreground tabular-nums">
                                {heroPriceDisplay} all-inclusive
                              </span>
                            </div>
                            <Popover open={topicOpen} onOpenChange={setTopicOpen}>
                              <PopoverTrigger asChild>
                                <FormControl>
                                  <button
                                    type="button"
                                    role="combobox"
                                    aria-expanded={topicOpen}
                                    data-testid="topic-combobox-trigger"
                                    className={cn(
                                      'flex items-center justify-between w-full min-h-[48px] px-3.5 py-2.5 text-sm rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-left transition-colors hover:border-zinc-300 dark:hover:border-zinc-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400 cursor-pointer',
                                      !field.value && 'text-muted-foreground'
                                    )}
                                  >
                                    <span className="truncate">
                                      {field.value === 'other_project'
                                        ? 'Other (Specify your preferred project topic)'
                                        : selectedTopicCourse
                                        ? selectedTopicCourse.title
                                        : 'Select an internship topic'}
                                    </span>
                                    <ChevronsUpDown className="w-4 h-4 shrink-0 opacity-50 ml-2" />
                                  </button>
                                </FormControl>
                              </PopoverTrigger>
                              <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0 rounded-xl" align="start">
                                <Command shouldFilter={false}>
                                  <CommandInput
                                    placeholder="Search topics..."
                                    value={topicSearch}
                                    onValueChange={setTopicSearch}
                                  />
                                  <CommandList className="max-h-64">
                                    <CommandEmpty>No matching topic found.</CommandEmpty>
                                    <CommandGroup>
                                      {eligibleInternshipCourses
                                        .filter((c) => {
                                          const q = topicSearch.trim().toLowerCase();
                                          if (!q) return true;
                                          return (
                                            c.title.toLowerCase().includes(q) ||
                                            (c.description && c.description.toLowerCase().includes(q))
                                          );
                                        })
                                        .map((course) => (
                                          <CommandItem
                                            key={course.pathwayId}
                                            value={course.pathwayId}
                                            onSelect={() => {
                                              form.setValue('selectedPathwayId', course.pathwayId, {
                                                shouldValidate: true,
                                              });
                                              form.setValue('customProjectTitle', '', {
                                                shouldValidate: false,
                                              });
                                              setTopicOpen(false);
                                            }}
                                            className="cursor-pointer py-2.5"
                                          >
                                            <Check
                                              className={cn(
                                                'mr-2 h-4 w-4 shrink-0 mt-0.5 self-start',
                                                field.value === course.pathwayId
                                                  ? 'opacity-100'
                                                  : 'opacity-0'
                                              )}
                                            />
                                            <div className="min-w-0 flex-1">
                                              <p className="text-sm font-medium leading-snug">
                                                {course.title}
                                              </p>
                                              {(course.duration || course.description) && (
                                                <p className="text-xs text-muted-foreground truncate mt-0.5">
                                                  {course.duration || course.description}
                                                </p>
                                              )}
                                            </div>
                                          </CommandItem>
                                        ))}

                                      {allowsCustomProject && (
                                        <CommandItem
                                          value="other_project"
                                          onSelect={() => {
                                            form.setValue('selectedPathwayId', 'other_project', {
                                              shouldValidate: true,
                                            });
                                            setTopicOpen(false);
                                          }}
                                          className="cursor-pointer border-t border-border mt-1 pt-2.5"
                                        >
                                          <Check
                                            className={cn(
                                              'mr-2 h-4 w-4 shrink-0 mt-0.5 self-start',
                                              field.value === 'other_project'
                                                ? 'opacity-100'
                                                : 'opacity-0'
                                            )}
                                          />
                                          <div className="min-w-0">
                                            <p className="text-sm font-medium">
                                              Other (Specify your preferred project topic)
                                            </p>
                                            <p className="text-xs text-muted-foreground mt-0.5">
                                              Propose a custom 120-hour topic in your domain
                                            </p>
                                          </div>
                                        </CommandItem>
                                      )}
                                    </CommandGroup>
                                  </CommandList>
                                </Command>
                              </PopoverContent>
                            </Popover>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      {watchedPathwayId === 'other_project' && (
                        <FormField
                          control={form.control}
                          name="customProjectTitle"
                          render={({ field }) => (
                            <FormItem className="animate-in fade-in duration-150 motion-reduce:animate-none">
                              <FormLabel className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                                Preferred Project Topic
                              </FormLabel>
                              <FormControl>
                                <input
                                  type="text"
                                  placeholder="Enter your preferred project topic"
                                  data-testid="custom-project-input"
                                  className="w-full min-h-[48px] h-12 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 px-3.5 py-2.5 text-sm text-[var(--int-text)] placeholder:text-muted-foreground transition-colors hover:border-zinc-300 dark:hover:border-zinc-700 focus:outline-none focus:ring-2 focus:ring-[var(--int-primary)]/20 focus:border-[var(--int-primary)]"
                                  {...field}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      )}
                    </div>
                  )}

                  {/* Primary Action inside Card */}
                  <div className="pt-2">
                    <button
                      type="submit"
                      disabled={isSaving}
                      data-testid="submit-internship-btn"
                      className="w-full inline-flex items-center justify-center gap-2 min-h-[50px] px-5 rounded-xl bg-[var(--int-primary)] hover:bg-[var(--int-primary-hover)] text-[var(--int-primary-fg)] text-sm font-semibold transition-all duration-150 active:scale-[0.98] motion-reduce:transition-none cursor-pointer disabled:opacity-50"
                    >
                      {isSaving ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Saving...</span>
                        </>
                      ) : (
                        <span>Continue</span>
                      )}
                    </button>
                  </div>
                </form>
              </Form>
            </div>
          )}
              </div>
            </div>
          </div>
        </section>

        {/* 2. What you'll get (white) */}
        <WhatYouGetSection />

        {/* 3. FAQ (soft brand tint) */}
        <section className="bg-[var(--int-tint)] py-12 lg:py-16 px-4">
          <RevealSection className="max-w-[720px] mx-auto">
            <h2 className="text-[28px] sm:text-[36px] font-semibold tracking-[-0.025em] leading-[1.12] text-[var(--int-text)] mb-6">
              Questions
            </h2>

            <Accordion type="single" collapsible className="w-full">
              <AccordionItem value="eligible">
                <AccordionTrigger className="text-base font-medium text-left hover:text-[var(--int-primary)]">
                  Who is eligible for this programme?
                </AccordionTrigger>
                <AccordionContent className="text-sm text-[var(--int-muted)] leading-relaxed">
                  Undergraduate students across BA, B.Com, BBA, BCA, B.Sc. (Physics, Mathematics, Chemistry, Medical), and Biotechnology completing their 120-hour internship program.
                </AccordionContent>
              </AccordionItem>
              <AccordionItem value="duration">
                <AccordionTrigger className="text-base font-medium text-left hover:text-[var(--int-primary)]">
                  What is the duration and format?
                </AccordionTrigger>
                <AccordionContent className="text-sm text-[var(--int-muted)] leading-relaxed">
                  120 hours across 8–10 weeks with live online mentorship, applied project work, weekly logbook support, report preparation, and viva guidance.
                </AccordionContent>
              </AccordionItem>
              <AccordionItem value="other">
                <AccordionTrigger className="text-base font-medium text-left hover:text-[var(--int-primary)]">
                  What if my college isn&apos;t listed?
                </AccordionTrigger>
                <AccordionContent className="text-sm text-[var(--int-muted)] leading-relaxed">
                  Select &ldquo;Other (my college is not listed)&rdquo; in the college picker and enter your full college name manually.
                </AccordionContent>
              </AccordionItem>
              <AccordionItem value="credits">
                <AccordionTrigger className="text-base font-medium text-left hover:text-[var(--int-primary)]">
                  How does college evaluation and credit mapping work?
                </AccordionTrigger>
                <AccordionContent className="text-sm text-[var(--int-muted)] leading-relaxed">
                  Your host college retains complete academic authority over evaluation, internal marks, and credit award under university norms, supported by your Unisole logbook, report, and verified certificate.
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          </RevealSection>
        </section>
      </main>

      {/* 4. Minimal Footer (white) */}
      <footer className="bg-white dark:bg-zinc-950 border-t border-zinc-200/70 dark:border-zinc-800/70 py-6 px-4">
        <div className="max-w-[1120px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[var(--int-muted)]">
          <span>Unisole Skill AI Labs</span>
          <span>120-Hour Internship Program · {heroPriceDisplay} all-inclusive</span>
        </div>
      </footer>
    </div>
  );
}
