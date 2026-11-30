# Unisole SEO & Public Portal

Public website, program catalog, workshop registration, Razorpay checkout, and SSO entry point for the Unisole EdTech platform. Built with Vite, React, TypeScript, Redux Toolkit (RTK Query), and Tailwind CSS.

## Getting Started

```bash
npm install
cp .env.example .env.local   # configure VITE_API_URL, VITE_LMS_URL, VITE_RAZORPAY_KEY_ID
npm run dev                  # start local dev server
npm run build                # tsc --noEmit && vite build -> dist/
```

## Environment Variables

- `VITE_API_URL`: Base URL of `unisole-engine` (defaults to `http://localhost:3000` on localhost).
- `VITE_LMS_URL`: Learning portal URL used for SSO handoff and password login redirect (`src/utils/sso.ts`).
- `VITE_RAZORPAY_KEY_ID`: Public Razorpay key ID for checkout.
- `VITE_GOOGLE_CLIENT_ID`: Google OAuth client ID (if enabled).

## Auth & SSO Architecture

- Sign-in and registration (`/login`, `/register`, `AuthModal`) use mobile OTP (`src/components/MobileOtpAuth.tsx`).
- Password login is hosted on `unisole-lms` (`/login`); on OTP failure, users see a direct link to the Learning portal.
- `openLmsWithSso()` in `src/utils/sso.ts` exchanges a short-lived SSO code with `unisole-engine` so signed-in users land in `unisole-lms` without logging in again.
