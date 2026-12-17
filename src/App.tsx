import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import ScrollToTop from './components/ScrollToTop';
import AuthGuard from './components/AuthGuard';
import { AuthModalProvider } from './context/AuthModalContext';
import AuthModal from './components/AuthModal';
import { Toaster } from './components/ui/sonner';
import './App.css';

// Core Website Pages Eagerly Loaded for Instant Zero-Stutter Navigation
import Home from './pages/Home';
import ProgramsPage from './pages/ProgramsPage';
import EventsPage from './pages/EventsPage';
import BlogsPage from './pages/BlogsPage';

// Other Sub-portals & Specialized Modules Code-Split
const PaymentSuccess = lazy(() => import('./pages/PaymentSuccess'));
const ProfilePage = lazy(() => import('./pages/ProfilePage'));
const Login = lazy(() => import('./pages/Login'));
const Register = lazy(() => import('./pages/Register'));
const IaptLoginPage = lazy(() => import('./pages/IaptLoginPage'));
const IaptPage = lazy(() => import('./pages/IaptPage'));
const IaptNainPage = lazy(() => import('./pages/iapt/IaptNainPage'));
const InternshipPage = lazy(() => import('./pages/InternshipPage'));
const ApplyInternshipPage = lazy(() => import('./pages/ApplyInternshipPage'));
const IaptWorkshopPage = lazy(() => import('./pages/iapt/IaptWorkshopPage'));
const LiveAudiencePage = lazy(() => import('./pages/live/LiveAudiencePage'));
const JoinSessionPage = lazy(() => import('./pages/live/JoinSessionPage'));
const LiveSessionAttendancePage = lazy(() => import('./pages/live/LiveSessionAttendancePage'));

// AI Workshop & Campaign Pages
const WorkshopLandingPage = lazy(() => import('./pages/workshop/WorkshopLandingPage'));
const WorkshopLoginPage = lazy(() => import('./pages/workshop/WorkshopLoginPage'));
const WorkshopSuccessPage = lazy(() => import('./pages/workshop/WorkshopSuccessPage'));
const WorkshopJevPage = lazy(() => import('./pages/workshop/WorkshopJevPage'));
const StudentSurveyPage = lazy(() => import('./pages/survey/StudentSurveyPage'));
const DynamicFormPage = lazy(() => import('./pages/forms/DynamicFormPage'));
const VerifyCertificatePage = lazy(() => import('./pages/VerifyCertificatePage'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));

function PageLoader() {
  return (
    <div style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{
        width: '32px',
        height: '32px',
        border: '3px solid rgba(0, 0, 0, 0.08)',
        borderTopColor: '#18181b',
        borderRadius: '50%',
        animation: 'pageSpin 0.7s linear infinite'
      }} />
      <style>{`
        @keyframes pageSpin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}

export default function App() {
  return (
    <AuthModalProvider>
      <ScrollToTop />
      <AuthModal />
      <Toaster richColors position="top-center" />
      <main>
        <Suspense fallback={<PageLoader />}>
          <Routes>
            {/* In-House Dynamic Forms & Legacy Survey Redirects */}
            <Route path="/forms/:slug" element={<DynamicFormPage />} />
            <Route path="/f/:slug" element={<DynamicFormPage />} />
            <Route path="/survey" element={<StudentSurveyPage />} />
            <Route path="/survey/:slug" element={<DynamicFormPage />} />
            <Route path="/skills-survey" element={<Navigate to="/survey" replace />} />
            <Route path="/student-skills-survey" element={<Navigate to="/survey" replace />} />

            {/* AI Masterclass & Campaign Routes */}
            <Route path="/workshop" element={<NotFoundPage />} />
            <Route path="/ai-workshop" element={<WorkshopLandingPage />} />
            <Route path="/masterclass" element={<WorkshopLandingPage />} />
            <Route path="/ai-masterclass" element={<WorkshopLandingPage />} />
            <Route path="/workshop/login" element={<WorkshopLoginPage />} />
            <Route path="/ai-workshop/login" element={<WorkshopLoginPage />} />
            <Route path="/workshop/register" element={<WorkshopLoginPage />} />
            <Route path="/workshop/success" element={<WorkshopSuccessPage />} />
            <Route path="/workshop-jev" element={<WorkshopJevPage />} />
            <Route path="/workshop-jew" element={<Navigate to="/workshop-jev" replace />} />

            <Route path="/iapt" element={<IaptPage />} />
            <Route path="/iapt/nain" element={<IaptNainPage />} />
            <Route path="/iapt/naina" element={<Navigate to="/iapt/nain" replace />} />
            <Route path="/iapt/workshop" element={<IaptWorkshopPage />} />
            <Route path="/iapt/7-day-workshop" element={<Navigate to="/iapt/workshop" replace />} />
            <Route path="/iapt/curriculum" element={<Navigate to="/iapt/workshop" replace />} />
            <Route path="/iapt/login" element={<IaptLoginPage />} />
            <Route path="/iapt-login" element={<IaptLoginPage />} />
            <Route path="/login/iapt" element={<IaptLoginPage />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/live/:sessionCode" element={<LiveAudiencePage />} />
            <Route path="/join" element={<JoinSessionPage />} />
            <Route path="/live-session" element={<LiveSessionAttendancePage />} />
            <Route path="/attendance" element={<Navigate to="/live-session" replace />} />
            <Route path="/verify" element={<VerifyCertificatePage />} />
            <Route path="/verify/:certificateNumber" element={<VerifyCertificatePage />} />
            <Route path="/" element={<Home />} />
            <Route path="/programs" element={<ProgramsPage />} />
            <Route path="/internship" element={<InternshipPage />} />
            <Route path="/intership" element={<Navigate to="/internship" replace />} />
            <Route path="/apply-internship" element={<ApplyInternshipPage />} />
            <Route path="/internship/apply" element={<Navigate to="/apply-internship" replace />} />
            <Route path="/pathways" element={<ProgramsPage />} />
            <Route path="/events" element={<EventsPage />} />
            <Route path="/blogs" element={
              <AuthGuard>
                <BlogsPage />
              </AuthGuard>
            } />
            <Route path="/playground" element={<Navigate to="/programs" replace />} />
            <Route path="/query" element={<Navigate to="/programs" replace />} />
            <Route path="/payment-success" element={<PaymentSuccess />} />
            <Route path="/payment/success" element={<PaymentSuccess />} />
            <Route path="/thank-you" element={<PaymentSuccess />} />
            <Route path="/order-success" element={<PaymentSuccess />} />
            <Route path="/profile" element={
              <AuthGuard>
                <ProfilePage />
              </AuthGuard>
            } />
            <Route path="/courses" element={<Navigate to="/programs" replace />} />
            <Route path="/courses/*" element={<Navigate to="/programs" replace />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </Suspense>
      </main>
    </AuthModalProvider>
  );
}