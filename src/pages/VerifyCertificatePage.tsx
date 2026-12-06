import React, { useEffect, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  AlertCircle,
  Award,
  CheckCircle2,
  Printer,
  Search,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import { API_BASE_URL } from "../config/api";

interface VerifiedCertificate {
  certificateNumber: string;
  recipientName: string;
  description: string;
  programName?: string | null;
  issuedAt?: string | null;
  status: "ACTIVE" | "REVOKED" | string;
  verifyUrl?: string;
}

interface VerifyResponse {
  verified: boolean;
  revoked?: boolean;
  issuer?: string;
  statement?: string;
  certificate?: VerifiedCertificate;
  error?: string;
}

export default function VerifyCertificatePage() {
  const { certificateNumber: pathCert } = useParams<{ certificateNumber?: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const initialCert = (pathCert || searchParams.get("cert") || "").trim();
  const [inputNumber, setInputNumber] = useState(initialCert);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<VerifyResponse | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const runVerify = async (certNo: string) => {
    const trimmed = certNo.trim();
    if (!trimmed) {
      setErrorMsg("Please enter a certificate number to verify.");
      setResult(null);
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch(
        `${API_BASE_URL}/api/public/verify/${encodeURIComponent(trimmed)}`
      );
      const data: VerifyResponse = await res.json().catch(() => ({ verified: false }));
      if (!res.ok) {
        setResult(null);
        setErrorMsg(
          data?.error ||
            `No certificate found for "${trimmed}". Please check the certificate number.`
        );
        return;
      }
      setResult(data);
    } catch {
      setResult(null);
      setErrorMsg("Unable to reach verification server. Please try again shortly.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    document.title = initialCert
      ? `Verify Certificate ${initialCert} | Unisole Skill AI Labs`
      : "Verify Certificate | Unisole Skill AI Labs";
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) {
      metaDesc.setAttribute(
        "content",
        "Official certificate verification portal of Unisole Skill AI Labs. Enter a certificate number to verify recipient credentials."
      );
    }
    if (initialCert) {
      setInputNumber(initialCert);
      runVerify(initialCert);
    }
  }, [initialCert]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = inputNumber.trim();
    if (!trimmed) {
      setErrorMsg("Please enter a certificate number.");
      return;
    }
    navigate(`/verify?cert=${encodeURIComponent(trimmed)}`);
  };

  const cert = result?.certificate;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Navbar />

      <div className="flex-1 pt-28 pb-16 px-4 sm:px-6">
        <div className="max-w-3xl mx-auto space-y-8">
          {/* Header */}
          <div className="text-center space-y-3">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-xs font-bold">
              <ShieldCheck className="w-4 h-4" />
              <span>Unisole Skill AI Labs · Official Credential Verification</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900">
              Verify a Certificate
            </h1>
            <p className="text-sm text-slate-600 max-w-xl mx-auto">
              Enter the unique certificate number printed on the credential or scan its QR
              code to verify authenticity with Unisole Skill AI Labs.
            </p>
          </div>

          {/* Search Form */}
          <form
            onSubmit={handleSubmit}
            className="bg-white rounded-2xl border border-slate-200 shadow-sm p-3 sm:p-4 flex flex-col sm:flex-row gap-3"
          >
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={inputNumber}
                onChange={(e) => setInputNumber(e.target.value)}
                placeholder="Enter Certificate Number (e.g. UNISOLE-2026-001)"
                className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 focus:border-blue-600 focus:outline-none text-sm font-mono text-slate-900"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-bold transition cursor-pointer shrink-0"
            >
              {loading ? "Verifying..." : "Verify Certificate"}
            </button>
          </form>

          {/* Error State */}
          {errorMsg && (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 p-5 flex items-start gap-3 text-rose-800">
              <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h2 className="text-sm font-bold">Verification Failed</h2>
                <p className="text-xs leading-relaxed">{errorMsg}</p>
              </div>
            </div>
          )}

          {/* Verified / Revoked Result Card */}
          {result && cert && (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-md overflow-hidden">
              {/* Banner */}
              <div
                className={`px-6 py-4 flex flex-wrap items-center justify-between gap-3 border-b ${
                  result.verified
                    ? "bg-emerald-50/80 border-emerald-200"
                    : "bg-rose-50/80 border-rose-200"
                }`}
              >
                <div className="flex items-center gap-2.5">
                  {result.verified ? (
                    <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0" />
                  ) : (
                    <ShieldAlert className="w-6 h-6 text-rose-600 shrink-0" />
                  )}
                  <div>
                    <div
                      className={`text-sm font-extrabold ${
                        result.verified ? "text-emerald-900" : "text-rose-900"
                      }`}
                    >
                      {result.verified
                        ? "Verified Authentic Credential"
                        : "Certificate Revoked"}
                    </div>
                    <div className="text-xs text-slate-600">
                      Issued by Unisole Skill AI Labs
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Print
                </button>
              </div>

              {/* Official Statement */}
              <div className="p-6 sm:p-8 space-y-6">
                <div className="p-4 rounded-xl bg-slate-50 border-l-4 border-blue-600 space-y-1.5">
                  <div className="text-xs font-bold uppercase tracking-wider text-blue-700">
                    To Whomsoever It May Concern
                  </div>
                  <p className="text-sm text-slate-700 leading-relaxed">
                    This is to formally certify that{" "}
                    <strong className="text-slate-900">Unisole Skill AI Labs</strong>{" "}
                    verifies the authenticity of Certificate No.{" "}
                    <span className="font-mono font-bold text-slate-900">
                      {cert.certificateNumber}
                    </span>
                    , duly awarded to{" "}
                    <strong className="text-slate-900">{cert.recipientName}</strong>.
                  </p>
                </div>

                {/* Details Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-4 rounded-xl border border-slate-200/80 space-y-1">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Recipient Name
                    </div>
                    <div className="text-base font-extrabold text-slate-900">
                      {cert.recipientName}
                    </div>
                  </div>

                  <div className="p-4 rounded-xl border border-slate-200/80 space-y-1">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Certificate Number
                    </div>
                    <div className="text-base font-mono font-bold text-blue-700">
                      {cert.certificateNumber}
                    </div>
                  </div>

                  {cert.programName && (
                    <div className="p-4 rounded-xl border border-slate-200/80 space-y-1">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        Program / Track
                      </div>
                      <div className="text-sm font-bold text-slate-900">
                        {cert.programName}
                      </div>
                    </div>
                  )}

                  {cert.issuedAt && (
                    <div className="p-4 rounded-xl border border-slate-200/80 space-y-1">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        Issue Date
                      </div>
                      <div className="text-sm font-bold text-slate-900">
                        {cert.issuedAt}
                      </div>
                    </div>
                  )}
                </div>

                {/* Description */}
                <div className="p-4 rounded-xl border border-slate-200/80 space-y-1.5">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                    <Award className="w-3.5 h-3.5 text-blue-600" />
                    <span>Certificate Description</span>
                  </div>
                  <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                    {cert.description}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <Footer />
    </div>
  );
}

