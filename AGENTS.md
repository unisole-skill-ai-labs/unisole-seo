# AGENTS.md

Guidance for developers and AI coding agents working in **unisole-seo** — the public marketing, workshop registration, checkout, and SSO entry site for Unisole.

## Project Overview

- **Stack:** Vite 8, React, TypeScript, Redux Toolkit (RTK Query), React Router, Tailwind CSS, `lucide-react`.
- **Backend:** Connects to `unisole-engine` (`VITE_API_URL`, defaulting to `http://localhost:3000` on localhost).

## Commands

```bash
npm install          # install dependencies
npm run dev          # dev server
npm run build        # tsc --noEmit && vite build -> dist/
npm run preview      # serve built dist/
```

Verification = `npm run build` (includes `tsc --noEmit`) + browser check.

## Key Conventions

- **OTP-Only Auth & LMS Handoff:**
  - `src/components/MobileOtpAuth.tsx` (used by `/login`, `/register`, and `AuthModal`) is **OTP-only** (`send-otp` / `verify-otp`). Password login lives exclusively on `unisole-lms`.
  - On OTP delivery failure, the UI offers **Try again**, **Send code by SMS instead**, and a link to log in with a password on the Learning portal (`${getLmsUrl()}/login` via `src/utils/sso.ts`).
  - Authenticated users transition into `unisole-lms` via one-time SSO codes (`openLmsWithSso` in `src/utils/sso.ts`).
- **Environment Variables:** Copy `.env.example` to `.env.local` for local development (`VITE_API_URL`, `VITE_LMS_URL`, `VITE_RAZORPAY_KEY_ID`, `VITE_GOOGLE_CLIENT_ID`). Never commit `.env` or `.env.local`.
