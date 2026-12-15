import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, ExternalLink, Copy, Check, ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';

const RECIPIENT_EMAIL = 'unisole.ai.labs@gmail.com';
const EMAIL_SUBJECT = 'Application for 6-Week NEP-2020 Internship at UNISOLE';
const EMAIL_BODY = [
  'Respected Team UNISOLE,',
  '',
  'I hope you are doing well.',
  '',
  'My name is [Your Full Name], and I am currently pursuing a [Your Degree / Branch] at [Your College Name]. I am a [Your Year / Semester] student with a keen interest in gaining practical knowledge and professional exposure.',
  '',
  'I am writing to express my interest in undertaking a six-week internship at UNISOLE Skill AI Labs, commencing in the upcoming batch. I see this as a valuable opportunity to learn, develop new skills, and gain practical experience in a professional working environment.',
  '',
  'Thank you for your time and consideration. I look forward to your positive response.',
  '',
  'Yours sincerely,',
  '[Your Full Name]',
  'WhatsApp: [Your WhatsApp Number]',
].join('\n');

const MAILTO_URL = `mailto:${RECIPIENT_EMAIL}?subject=${encodeURIComponent(
  EMAIL_SUBJECT
)}&body=${encodeURIComponent(EMAIL_BODY)}`;

const GMAIL_WEB_URL = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(
  RECIPIENT_EMAIL
)}&su=${encodeURIComponent(EMAIL_SUBJECT)}&body=${encodeURIComponent(EMAIL_BODY)}`;

export default function ApplyInternshipPage() {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    document.title = 'Apply for 6-Week NEP-2020 Internship | Unisole';
    const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
    const timer = window.setTimeout(() => {
      window.location.href = isMobile ? MAILTO_URL : GMAIL_WEB_URL;
    }, 150);
    return () => window.clearTimeout(timer);
  }, []);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(
        `To: ${RECIPIENT_EMAIL}\nSubject: ${EMAIL_SUBJECT}\n\n${EMAIL_BODY}`
      );
      setCopied(true);
      toast.success('Email draft copied to clipboard.');
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      toast.error('Could not copy automatically. Please copy the text below.');
    }
  };

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 flex flex-col">
      <header className="border-b border-zinc-200/80 dark:border-zinc-800/80 bg-white dark:bg-zinc-950">
        <div className="max-w-2xl mx-auto px-4 h-14 flex items-center justify-between">
          <Link to="/" className="font-semibold text-base tracking-tight">
            Unisole
          </Link>
          <Link
            to="/internship"
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Internship Registration</span>
          </Link>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-xl rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 sm:p-8 shadow-sm space-y-6">
          <div className="space-y-2">
            <div className="w-11 h-11 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
              <Mail className="w-5 h-5" />
            </div>
            <h1 className="text-xl sm:text-2xl font-semibold tracking-tight">
              Opening your email app…
            </h1>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              Your internship application email to{' '}
              <span className="font-medium text-zinc-900 dark:text-zinc-100">
                {RECIPIENT_EMAIL}
              </span>{' '}
              is ready. Fill in the <code className="text-xs px-1 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800">[bracketed]</code>{' '}
              fields with your details and hit Send.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <a
              href={MAILTO_URL}
              className="flex-1 inline-flex items-center justify-center gap-2 min-h-[46px] px-4 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 text-sm font-semibold hover:opacity-90 transition-opacity"
            >
              <Mail className="w-4 h-4" />
              <span>Open Email / Gmail App</span>
            </a>

            <a
              href={GMAIL_WEB_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 inline-flex items-center justify-center gap-2 min-h-[46px] px-4 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-sm font-semibold hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors"
            >
              <ExternalLink className="w-4 h-4" />
              <span>Open in Gmail Web</span>
            </a>
          </div>

          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                Email Preview
              </span>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied' : 'Copy Email Text'}</span>
              </button>
            </div>
            <div className="text-xs text-zinc-700 dark:text-zinc-300 space-y-1.5">
              <p>
                <strong>To:</strong> {RECIPIENT_EMAIL}
              </p>
              <p>
                <strong>Subject:</strong> {EMAIL_SUBJECT}
              </p>
              <pre className="whitespace-pre-wrap font-sans pt-2 border-t border-zinc-200/80 dark:border-zinc-800 leading-relaxed">
                {EMAIL_BODY}
              </pre>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
