import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import { logout, setCredentials } from './authSlice';

const API_BASE_URL = (
  import.meta.env.VITE_API_URL ||
  (typeof window !== 'undefined'
    ? window.location.hostname.includes('stg')
      ? 'https://stg.engine.unisole.org'
      : window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1'
      ? 'https://api.unisole.org'
      : 'http://localhost:3000'
    : 'http://localhost:3000')
).replace(/\/+$/, '');

const rawBaseQuery = fetchBaseQuery({
  baseUrl: API_BASE_URL,
  prepareHeaders: (headers, { getState }) => {
    const token =
      (getState() as any)?.auth?.token ||
      localStorage.getItem('unisole-seo:token') ||
      localStorage.getItem('token');
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }
    return headers;
  },
});

const baseQueryWithReauth = async (args: any, api: any, extraOptions: any) => {
  let result = await rawBaseQuery(args, api, extraOptions);

  if (result.error && result.error.status === 401) {
    api.dispatch(logout());
  }

  return result;
};

export const apiSlice = createApi({
  reducerPath: 'api',
  baseQuery: baseQueryWithReauth,
  tagTypes: ['User', 'Order', 'College', 'Branch', 'IaptRegistration', 'WorkshopRegistration', 'InternshipRegistration'],
  endpoints: (builder) => ({
    checkUser: builder.mutation({
      query: (body) => ({
        url: '/api/auth/check-user',
        method: 'POST',
        body,
      }),
    }),
    login: builder.mutation({
      query: (body) => ({
        url: '/api/auth/login',
        method: 'POST',
        body,
      }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          dispatch(setCredentials({ token: data.token || data.accessToken, user: data.user }));
        } catch {
          // handled by the caller
        }
      },
      invalidatesTags: ['User', 'InternshipRegistration', 'IaptRegistration', 'WorkshopRegistration'],
    }),
    sendOtp: builder.mutation({
      query: (body) => ({
        url: '/api/auth/send-otp',
        method: 'POST',
        body,
      }),
    }),
    verifyOtp: builder.mutation({
      query: (body) => ({
        url: '/api/auth/verify-otp',
        method: 'POST',
        body,
      }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          dispatch(setCredentials({ token: data.token || data.accessToken, user: data.user }));
        } catch {
          // handled by the caller
        }
      },
      invalidatesTags: ['User', 'InternshipRegistration', 'IaptRegistration', 'WorkshopRegistration'],
    }),
    getMe: builder.query({
      query: () => '/api/auth/me',
      providesTags: ['User'],
    }),
    getAuthMethods: builder.query<{ otpEnabled: boolean; passwordLoginEnabled: boolean }, void>({
      query: () => '/api/auth/methods',
    }),
    passwordLogin: builder.mutation({
      query: (body: { phone: string; password: string }) => ({
        url: '/api/auth/password-login',
        method: 'POST',
        body,
      }),
    }),
    changePassword: builder.mutation({
      query: ({ token, ...body }: { currentPassword?: string; newPassword: string; token?: string }) => ({
        url: '/api/auth/change-password',
        method: 'POST',
        body,
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      }),
    }),
    getOrders: builder.query({
      query: () => '/api/orders',
      providesTags: ['Order'],
    }),
    getPublicColleges: builder.query<any[], void>({
      query: () => '/api/public/colleges',
      providesTags: ['College'],
    }),
    getPublicBranches: builder.query<any[], string | void>({
      query: (collegeId) =>
        collegeId ? `/api/public/branches?collegeId=${collegeId}` : '/api/public/branches',
      providesTags: ['Branch'],
    }),
    getPublicCourses: builder.query<any[], void>({
      query: () => '/api/public/courses',
    }),
    getPublicPricing: builder.query<{ success: boolean; items: any[] }, void>({
      query: () => '/api/public/pricing',
    }),
    getPublicCourseBySlug: builder.query<any, string>({
      query: (slug) => `/api/public/courses/${slug}`,
    }),
    registerNain: builder.mutation({
      query: (body: { category: string; institution: string; cityState: string }) => ({
        url: '/api/iapt/nain/register',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['IaptRegistration'],
    }),
    getMyNainRegistration: builder.query<any, void>({
      query: () => '/api/iapt/nain/my-registration',
      providesTags: ['IaptRegistration'],
    }),
    // Workshop & AI Masterclass Campaign Endpoints
    registerWorkshop: builder.mutation({
      query: (body: {
        name: string;
        phone: string;
        email?: string;
        collegeName?: string;
        branch?: string;
        occupation?: string;
        yearOfStudy?: string;
        workshopSlug?: string;
        workshopName?: string;
        slot?: string;
        slotId?: string;
        sessionDate?: string;
      }) => ({
        url: '/api/workshop/register',
        method: 'POST',
        body,
      }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          if (data.token || data.accessToken) {
            dispatch(setCredentials({ token: data.token || data.accessToken, user: data.user }));
          }
        } catch {
          // handled by caller
        }
      },
      invalidatesTags: ['User', 'WorkshopRegistration'],
    }),
    submitWorkshopSurvey: builder.mutation({
      query: (body: {
        userId?: string;
        phone?: string;
        primaryGoal?: string;
        aiToolsUsed?: string[];
        priorityTopic?: string;
        additionalNotes?: string;
      }) => ({
        url: '/api/workshop/survey',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['User', 'WorkshopRegistration'],
    }),
    getWorkshopStatus: builder.query<any, { phone?: string } | void>({
      query: (params) => ({
        url: '/api/workshop/status',
        params: params && typeof params === 'object' && 'phone' in params && params.phone ? { phone: params.phone } : undefined,
      }),
      providesTags: ['WorkshopRegistration'],
    }),
    createWorkshopOrder: builder.mutation({
      query: (body?: { phone?: string }) => ({
        url: '/api/workshop/payment/create-order',
        method: 'POST',
        body: body || {},
      }),
    }),
    verifyWorkshopPayment: builder.mutation({
      query: (body: {
        providerOrderId: string;
        providerPaymentId: string;
        providerSignature?: string;
        phone?: string;
      }) => ({
        url: '/api/workshop/payment/verify',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['WorkshopRegistration', 'User'],
    }),
    getWorkshopQr: builder.query<{ success: boolean; qrDataUrl: string; targetUrl: string }, string | void>({
      query: (url) => ({
        url: url ? `/api/public/workshop/qr?url=${encodeURIComponent(url)}` : '/api/public/workshop/qr',
      }),
    }),
    validateCoupon: builder.mutation({
      query: (body: {
        code: string;
        items?: Array<{ itemType: string; itemId: string; pricePaise: number }>;
        totalAmountPaise?: number;
      }) => ({
        url: '/api/public/coupons/validate',
        method: 'POST',
        body,
      }),
    }),
    getPublicPrograms: builder.query<{ success: boolean; groups: any[] }, void>({
      query: () => '/api/public/programs',
    }),
    getPublicPathways: builder.query<any[], void>({
      query: () => '/api/public/pathways',
    }),
    getInternshipOptions: builder.query<{
      colleges: Array<{ id: string; name: string; shortName?: string | null }>;
      programs: Array<{
        id: string;
        code: string;
        name: string;
        sortOrder: number;
        streams: Array<{ id: string; name: string; sortOrder: number }>;
      }>;
      yearOptions: Array<{ value: number; label: string }>;
      collegePricingOverrides?: Array<{
        id: string;
        collegeId: string;
        itemId: string | null;
        pricePaise: number;
        basePaise: number;
        gstPaise: number;
        gstRate: number;
        label: string | null;
      }>;
      internshipCourses: Array<{
        pathwayId: string;
        slug: string;
        title: string;
        description: string;
        pricePaise: number;
        mrpPaise: number;
        basePaise: number;
        gstPaise: number;
        gstRate: number;
        duration: string;
        streamGroup: string;
        streamLabel: string;
        subject?: string | null;
        eligibleProgramIds: string[];
        eligibleStreamIds: string[];
        excludeStreamIds: string[];
        highlights: string[];
      }>;
    }, void>({
      query: () => '/api/internship/options',
    }),
    getMyInternshipRegistration: builder.query<{
      registration: {
        id: string;
        userId: string;
        collegeId: string | null;
        collegeName: string;
        programId: string | null;
        programName: string;
        streamId: string | null;
        streamName: string | null;
        yearOfStudy: number;
        universityRollNumber?: string | null;
        selectedPathwayId: string | null;
        selectedPathwayTitle: string | null;
        createdAt: string;
        updatedAt: string;
      } | null;
      enrollment: {
        enrollmentId: string;
        pathwayId: string;
        source?: string;
        orderId: string | null;
        paymentId: string | null;
        enrolledAt: string | null;
        orderNumber: string | null;
        totalPaise: number | null;
        orderStatus?: string | null;
        isPayLater?: boolean;
        dueDate?: string | null;
      } | null;
      prefill: {
        name: string;
        phone: string;
        collegeId: string | null;
        collegeName: string;
        programId: string | null;
        streamId: string | null;
        yearOfStudy: number | null;
        legacyBranch: string;
        universityRollNumber?: string | null;
        selectedPathwayId?: string | null;
        customProjectTitle?: string | null;
      };
    }, string | void>({
      query: () => '/api/internship/my-registration',
      providesTags: ['InternshipRegistration'],
    }),
    registerInternship: builder.mutation<{ registration: any }, {
      studentName?: string;
      collegeId?: string | null;
      collegeName?: string | null;
      collegeAccessCode?: string | null;
      programId?: string | null;
      programName?: string | null;
      streamId?: string | null;
      streamName?: string | null;
      yearOfStudy: number;
      universityRollNumber?: string | null;
      selectedPathwayId?: string | null;
      customProjectTitle?: string | null;
    }>({
      query: (body) => ({
        url: '/api/internship/register',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['InternshipRegistration', 'User'],
    }),
    getMyDues: builder.query<
      {
        dues: Array<{
          orderId: string;
          orderNumber: string | null;
          totalPaise: number;
          currency: string;
          dueDate: string | null;
          createdAt: string;
          itemType: string | null;
          itemId: string | null;
          itemTitle: string | null;
        }>;
      },
      void
    >({
      query: () => '/api/orders/dues',
      providesTags: ['Order', 'InternshipRegistration'],
    }),
  }),
});

export const {
  useCheckUserMutation,
  useLoginMutation,
  useSendOtpMutation,
  useVerifyOtpMutation,
  useGetMeQuery,
  useGetOrdersQuery,
  useGetPublicCollegesQuery,
  useGetPublicBranchesQuery,
  useGetPublicCoursesQuery,
  useGetPublicPricingQuery,
  useGetPublicCourseBySlugQuery,
  useGetPublicProgramsQuery,
  useGetPublicPathwaysQuery,
  useGetInternshipOptionsQuery,
  useGetMyInternshipRegistrationQuery,
  useRegisterInternshipMutation,
  useGetMyDuesQuery,
  useRegisterNainMutation,
  useGetMyNainRegistrationQuery,
  useRegisterWorkshopMutation,
  useSubmitWorkshopSurveyMutation,
  useGetWorkshopStatusQuery,
  useCreateWorkshopOrderMutation,
  useVerifyWorkshopPaymentMutation,
  useGetWorkshopQrQuery,
  useValidateCouponMutation,
  useGetAuthMethodsQuery,
  usePasswordLoginMutation,
  useChangePasswordMutation,
} = apiSlice;
