import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  CheckCircle2,
  FileUp,
  HelpCircle,
  Info,
  Lock,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { apiRequest } from '../api';
import { EMBLEM_SRC } from '../components/AppShell';
import { ResilientImage } from '../components/ResilientImage';
import type {
  AssessmentImportJob,
  SchoolRecord,
  UserAccount,
} from '../types';

interface UnifiedOnboardingScreenProps {
  user: UserAccount;
  onUserUpdated: (user: UserAccount) => void;
  onCompleted: () => void;
  onSwitchAccount: () => void;
}

const LEARNER_STAGE_ORDER = [
  'S03_CONTACT_VERIFY',
  'S04_CORE_IDENTITY',
  'S05_ROLE_SELECT',
  'S08_SCHOOL',
  'S09_UPI_LINK',
  'S10_ASSESSMENT',
  'S11_TEACHER_LINK',
  'S12_GUARDIAN_LINK',
  'S13_CONSENT_PRIVACY',
  'S14_PROFILE_REVIEW',
] as const;

const TEACHER_STAGE_ORDER = [
  'S03_CONTACT_VERIFY',
  'S04_CORE_IDENTITY',
  'S05_ROLE_SELECT',
  'S08_SCHOOL',
  'S10T_TEACHER_ID',
  'S13_CONSENT_PRIVACY',
  'S14_PROFILE_REVIEW',
] as const;

export function UnifiedOnboardingScreen({
  user,
  onUserUpdated,
  onCompleted,
  onSwitchAccount,
}: UnifiedOnboardingScreenProps) {
  const [stage, setStage] = useState<string>(user.currentStage || 'S03_CONTACT_VERIFY');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Stage states
  const [otpDigits, setOtpDigits] = useState<string[]>(['4', '8', '2', '9', '1', '0']);
  const [resendSeconds, setResendSeconds] = useState<number>(30);
  const [resendNotice, setResendNotice] = useState<string | null>(null);
  const otpRefs = useRef<Array<HTMLInputElement | null>>([]);

  const [firstName, setFirstName] = useState(user.firstName || 'Wanjiku');
  const [middleName, setMiddleName] = useState(user.middleName || '');
  const [surname, setSurname] = useState(user.surname || 'Njoroge');
  const [dateOfBirth, setDateOfBirth] = useState(user.dateOfBirth || '2010-08-19');
  const [learningStage, setLearningStage] = useState(user.learningStage || 'Grade 10');

  const [schools, setSchools] = useState<SchoolRecord[]>([]);
  const [schoolQuery, setSchoolQuery] = useState('');
  const [countyFilter, setCountyFilter] = useState('all');
  const [schoolInviteCode, setSchoolInviteCode] = useState('GHS-2026-KE');
  const [schoolRequestSent, setSchoolRequestSent] = useState(false);
  const [selectedSchoolId, setSelectedSchoolId] = useState(
    user.schoolId || '11111111-1111-4111-8111-111111111111'
  );
  const [schoolVerifyMethod, setSchoolVerifyMethod] = useState<
    'instant_code' | 'admin_approval'
  >('instant_code');

  const [upiInput, setUpiInput] = useState('FF-UPI-2026-8841');
  const [upiMatchPreview, setUpiMatchPreview] = useState<{
    maskedName: string;
    learningStage: string;
    authoritySource: string;
  } | null>(null);
  const [showUpiSecurityInfo, setShowUpiSecurityInfo] = useState(false);
  const [showManualLookup, setShowManualLookup] = useState(false);
  const [manualAdmissionNo, setManualAdmissionNo] = useState('ADM-2026-0412');

  const [importJob, setImportJob] = useState<AssessmentImportJob | null>(null);
  const [selectedUploadFile, setSelectedUploadFile] = useState<{
    name: string;
    mimeType: string;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [teacherInvite, setTeacherInvite] = useState('FF-INV-9K4P');
  const [guardianName, setGuardianName] = useState('Grace Njoroge');
  const [guardianRelation, setGuardianRelation] = useState<'parent' | 'legal_guardian'>('parent');

  // Teacher S10T verification state
  const [teacherDesignation, setTeacherDesignation] = useState('STEM & Career Mentor');
  const [teacherSubjectsText, setTeacherSubjectsText] = useState(
    'Computer Studies, Mathematics'
  );
  const [teacherGradesText, setTeacherGradesText] = useState('Grade 10B, Grade 11A');
  const [teacherGoalsText, setTeacherGoalsText] = useState(
    'Differentiated STEM Guidance, Early Career Readiness'
  );

  const [showCoreExplainer, setShowCoreExplainer] = useState(false);
  const [consents, setConsents] = useState({
    psychometric_assessment: true,
    teacher_insight_sharing: true,
    guardian_visibility: true,
    buddy_ai_guidance: true,
  });

  useEffect(() => {
    setStage(user.currentStage);
  }, [user.currentStage]);

  useEffect(() => {
    if (stage !== 'S03_CONTACT_VERIFY' || resendSeconds <= 0) return;
    const id = window.setTimeout(() => setResendSeconds((s) => Math.max(0, s - 1)), 1000);
    return () => window.clearTimeout(id);
  }, [stage, resendSeconds]);

  useEffect(() => {
    if (stage === 'S08_SCHOOL') {
      apiRequest<{ schools: SchoolRecord[] }>(
        `/api/schools/search?q=${encodeURIComponent(schoolQuery)}&county=${encodeURIComponent(countyFilter)}`
      )
        .then((res) => setSchools(res.schools))
        .catch(() => {});
    }
  }, [stage, schoolQuery, countyFilter]);

  const otpCode = otpDigits.join('');

  function handleOtpChange(idx: number, raw: string) {
    const clean = raw.replace(/\D/g, '');
    if (!clean) {
      setOtpDigits((prev) => prev.map((d, i) => (i === idx ? '' : d)));
      return;
    }
    if (clean.length > 1) {
      const chars = clean.slice(0, 6).split('');
      setOtpDigits((prev) => prev.map((d, i) => chars[i] ?? d));
      const focusIdx = Math.min(5, chars.length - 1);
      otpRefs.current[focusIdx]?.focus();
      return;
    }
    setOtpDigits((prev) => prev.map((d, i) => (i === idx ? clean : d)));
    if (idx < 5) {
      otpRefs.current[idx + 1]?.focus();
    }
  }

  function handleOtpKeyDown(idx: number, e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Backspace' && !otpDigits[idx] && idx > 0) {
      otpRefs.current[idx - 1]?.focus();
    }
  }

  const activeStageOrder: readonly string[] =
    user.role === 'teacher' ? TEACHER_STAGE_ORDER : LEARNER_STAGE_ORDER;
  const stageIndex = Math.max(1, activeStageOrder.indexOf(stage) + 1);

  async function runStep(fn: () => Promise<void>) {
    setLoading(true);
    setError(null);
    try {
      await fn();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save step');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen aurora-canvas text-white px-4 py-6 sm:px-6 lg:px-8 flex flex-col">
      {/* Compact Header */}
      <header className="w-full max-w-3xl mx-auto flex items-center justify-between gap-4 pb-6">
        <div className="flex items-center gap-3">
          <ResilientImage
            src={EMBLEM_SRC}
            alt="Future Fit"
            className="w-9 h-9 rounded-xl object-cover border border-sky-400/30"
          />
          <span className="font-display text-base font-semibold text-white whitespace-nowrap">
            Unified Onboarding
          </span>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-xs font-mono tabular-nums text-sky-300">
            Step {stageIndex} / {activeStageOrder.length}
          </span>
          <button
            type="button"
            onClick={onSwitchAccount}
            className="min-h-[40px] px-3 rounded-xl text-xs font-medium text-slate-300 hover:text-white bg-white/5 border border-indigo-400/20 whitespace-nowrap"
          >
            Exit
          </button>
        </div>
      </header>

      {/* Progress Track */}
      <div className="w-full max-w-3xl mx-auto mb-6">
        <div className="h-1.5 w-full rounded-full bg-indigo-950/90 overflow-hidden">
          <div
            className="h-full cta-gradient transition-all duration-300"
            style={{ width: `${Math.round((stageIndex / activeStageOrder.length) * 100)}%` }}
          />
        </div>
      </div>

      {/* Main Stage Card */}
      <main className="w-full max-w-3xl mx-auto flex-1">
        <div className="glass-panel rounded-[24px] p-6 sm:p-8 space-y-6">
          {error && (
            <div
              role="alert"
              className="p-3.5 rounded-xl bg-rose-500/15 border border-rose-400/30 text-sm text-rose-200"
            >
              {error}
            </div>
          )}

          {/* S03: Segmented 6-Digit OTP Verification */}
          {stage === 'S03_CONTACT_VERIFY' && (
            <div className="space-y-5">
              <div>
                <h1 className="font-display text-2xl font-semibold text-white">
                  Verify Your Contact
                </h1>
                <p className="mt-1 text-sm text-slate-300">
                  Enter the 6-digit verification code sent to{' '}
                  <span className="font-mono text-sky-200">
                    {user.email || user.phoneE164}
                  </span>
                  .
                </p>
              </div>

              <div
                className="grid grid-cols-6 gap-2 sm:gap-3 max-w-md mx-auto"
                role="group"
                aria-label="6-digit verification code"
              >
                {otpDigits.map((digit, idx) => (
                  <input
                    key={idx}
                    ref={(el) => {
                      otpRefs.current[idx] = el;
                    }}
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={digit}
                    onChange={(e) => handleOtpChange(idx, e.target.value)}
                    onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                    aria-label={`Digit ${idx + 1} of 6`}
                    className="min-h-[54px] rounded-xl bg-[#090E23]/85 border border-indigo-400/35 font-mono text-xl font-bold text-center text-white focus:outline-none focus:border-sky-400 focus:ring-2 focus:ring-sky-400/25"
                  />
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setOtpDigits(['4', '8', '2', '9', '1', '0']);
                    setResendNotice(null);
                  }}
                  className="text-sky-300 hover:text-sky-200 font-medium"
                >
                  Auto-fill Demo Code (482910)
                </button>
                {resendSeconds > 0 ? (
                  <span className="font-mono tabular-nums text-slate-400">
                    Resend code in 0:{String(resendSeconds).padStart(2, '0')}
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setResendSeconds(30);
                      setResendNotice('Fresh verification code dispatched (Demo: 482910).');
                    }}
                    className="text-emerald-300 hover:text-emerald-200 font-medium inline-flex items-center gap-1"
                  >
                    <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Resend Code</span>
                  </button>
                )}
              </div>

              {resendNotice && (
                <p role="status" className="text-xs text-emerald-300">
                  {resendNotice}
                </p>
              )}

              <button
                type="button"
                disabled={loading || otpCode.length < 6}
                onClick={() =>
                  runStep(async () => {
                    const res = await apiRequest<{ user: UserAccount }>(
                      '/api/auth/verify-otp',
                      { method: 'POST', body: JSON.stringify({ otpCode }) }
                    );
                    onUserUpdated(res.user);
                  })
                }
                className="w-full min-h-[48px] rounded-xl cta-gradient text-sm font-semibold text-white flex items-center justify-center gap-2 disabled:opacity-45"
              >
                <span>Verify &amp; Continue</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          )}

          {/* S04: Core Identity (Captured Once) */}
          {stage === 'S04_CORE_IDENTITY' && (
            <div className="space-y-5">
              <div>
                <h1 className="font-display text-2xl font-semibold text-white">
                  Tell Us About Yourself
                </h1>
                <p className="mt-1 text-sm text-slate-300">
                  Captured once across all Future Fit workspaces—never re-asked after role selection.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    First Name
                  </label>
                  <input
                    type="text"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    className="w-full min-h-[46px] px-4 rounded-xl bg-[#090E23]/80 border border-indigo-400/25 text-sm text-white focus:outline-none focus:border-sky-400"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Middle Name (Optional)
                  </label>
                  <input
                    type="text"
                    value={middleName}
                    onChange={(e) => setMiddleName(e.target.value)}
                    className="w-full min-h-[46px] px-4 rounded-xl bg-[#090E23]/80 border border-indigo-400/25 text-sm text-white focus:outline-none focus:border-sky-400"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Surname
                  </label>
                  <input
                    type="text"
                    value={surname}
                    onChange={(e) => setSurname(e.target.value)}
                    className="w-full min-h-[46px] px-4 rounded-xl bg-[#090E23]/80 border border-indigo-400/25 text-sm text-white focus:outline-none focus:border-sky-400"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Date of Birth
                  </label>
                  <input
                    type="date"
                    value={dateOfBirth}
                    onChange={(e) => setDateOfBirth(e.target.value)}
                    className="w-full min-h-[46px] px-4 rounded-xl bg-[#090E23]/80 border border-indigo-400/25 text-sm text-white focus:outline-none focus:border-sky-400"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Current Learning Stage
                </label>
                <select
                  value={learningStage}
                  onChange={(e) => setLearningStage(e.target.value)}
                  className="w-full min-h-[46px] px-4 rounded-xl bg-[#090E23]/80 border border-indigo-400/25 text-sm text-white focus:outline-none focus:border-sky-400"
                >
                  <option value="Grade 8">Grade 8 (Junior Secondary)</option>
                  <option value="Grade 9">Grade 9 (Junior Secondary)</option>
                  <option value="Grade 10">Grade 10 (Senior Secondary)</option>
                  <option value="Grade 11">Grade 11 (Senior Secondary)</option>
                  <option value="Grade 12">Grade 12 (Senior Secondary)</option>
                </select>
              </div>
              <p className="text-xs text-slate-400 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
                <span>
                  Date of birth automatically activates Kenya DPA 2019 minor guardian protections for learners under 18.
                </span>
              </p>
              <button
                type="button"
                disabled={loading}
                onClick={() =>
                  runStep(async () => {
                    const res = await apiRequest<{ user: UserAccount }>(
                      '/api/onboarding/identity',
                      {
                        method: 'POST',
                        body: JSON.stringify({
                          firstName,
                          middleName,
                          surname,
                          dateOfBirth,
                          learningStage,
                        }),
                      }
                    );
                    onUserUpdated(res.user);
                  })
                }
                className="w-full min-h-[48px] rounded-xl cta-gradient text-sm font-semibold text-white flex items-center justify-center gap-2"
              >
                <span>Save Identity & Continue</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          )}

          {/* S05: Role Selection */}
          {stage === 'S05_ROLE_SELECT' && (
            <div className="space-y-5">
              <div>
                <h1 className="font-display text-2xl font-semibold text-white">
                  I am joining Future Fit as a...
                </h1>
                <p className="mt-1 text-sm text-slate-300">
                  Select your workspace role. Your identity stays unified across School Nexus.
                </p>
              </div>
              <div className="space-y-3">
                {[
                  {
                    role: 'learner' as const,
                    title: 'Learner',
                    desc: 'Connect your UPI, import psychometric assessments, and plan your roadmap with Buddy AI.',
                  },
                  {
                    role: 'teacher' as const,
                    title: 'Teacher / Educator',
                    desc: 'Verify school employment, receive your Teacher ID, and share scoped learner invitations.',
                  },
                  {
                    role: 'parent' as const,
                    title: 'Parent / Legal Guardian',
                    desc: 'Follow your child’s verified learning progress with school-checked consent.',
                  },
                ].map((opt) => (
                  <button
                    key={opt.role}
                    type="button"
                    disabled={loading}
                    onClick={() =>
                      runStep(async () => {
                        const res = await apiRequest<{ user: UserAccount }>(
                          '/api/onboarding/role',
                          {
                            method: 'POST',
                            body: JSON.stringify({ role: opt.role }),
                          }
                        );
                        onUserUpdated(res.user);
                      })
                    }
                    className="w-full text-left p-4 rounded-2xl glass-panel-soft hover:border-sky-400/50 transition-colors flex items-center justify-between gap-4 min-h-[68px]"
                  >
                    <div>
                      <p className="font-display text-base font-semibold text-white">
                        {opt.title}
                      </p>
                      <p className="text-xs text-slate-300 mt-0.5">{opt.desc}</p>
                    </div>
                    <ArrowRight className="w-4 h-4 text-sky-300 shrink-0" aria-hidden="true" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* S08: School Discovery with County Filter & Empty State */}
          {stage === 'S08_SCHOOL' && (
            <div className="space-y-5">
              <div>
                <h1 className="font-display text-2xl font-semibold text-white">
                  Find Your School
                </h1>
                <p className="mt-1 text-sm text-slate-300">
                  Search registered Kenyan institutions by name, code, or county in School Nexus.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                <div className="relative sm:col-span-8">
                  <Search
                    className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    value={schoolQuery}
                    onChange={(e) => {
                      setSchoolQuery(e.target.value);
                      setSchoolRequestSent(false);
                    }}
                    placeholder="Search school name or code..."
                    className="w-full min-h-[46px] pl-10 pr-4 rounded-xl bg-[#090E23]/80 border border-indigo-400/25 text-sm text-white focus:outline-none focus:border-sky-400"
                  />
                </div>
                <select
                  aria-label="Filter by Kenyan county"
                  value={countyFilter}
                  onChange={(e) => {
                    setCountyFilter(e.target.value);
                    setSchoolRequestSent(false);
                  }}
                  className="sm:col-span-4 min-h-[46px] px-3.5 rounded-xl bg-[#090E23]/80 border border-indigo-400/25 text-sm text-white focus:outline-none focus:border-sky-400"
                >
                  <option value="all">All Counties</option>
                  <option value="Nairobi">Nairobi County</option>
                  <option value="Kiambu">Kiambu County</option>
                  <option value="Nakuru">Nakuru County</option>
                  <option value="Mombasa">Mombasa County</option>
                </select>
              </div>

              {schools.length === 0 ? (
                <div className="p-6 rounded-2xl glass-panel-soft border border-indigo-400/20 text-center space-y-3">
                  <Building2
                    className="w-8 h-8 text-slate-400 mx-auto"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="text-sm font-semibold text-white">
                      No registered schools matched your filters
                    </p>
                    <p className="text-xs text-slate-400 mt-1">
                      Try clearing your county filter or submit a School Nexus onboarding request.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setSchoolQuery('');
                        setCountyFilter('all');
                      }}
                      className="min-h-[40px] px-4 rounded-xl cta-gradient text-xs font-semibold text-white"
                    >
                      Reset Filters
                    </button>
                    <button
                      type="button"
                      onClick={() => setSchoolRequestSent(true)}
                      className="min-h-[40px] px-4 rounded-xl glass-panel-soft text-xs font-medium text-sky-200"
                    >
                      {schoolRequestSent
                        ? 'School Addition Request Logged'
                        : 'Request to Add School'}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {schools.map((school) => {
                    const selected = selectedSchoolId === school.id;
                    return (
                      <button
                        key={school.id}
                        type="button"
                        onClick={() => setSelectedSchoolId(school.id)}
                        className={`w-full text-left p-4 rounded-2xl border transition-colors flex items-center justify-between gap-4 min-h-[60px] ${
                          selected
                            ? 'bg-sky-500/15 border-sky-400/60'
                            : 'glass-panel-soft border-indigo-400/20 hover:border-indigo-400/40'
                        }`}
                      >
                        <div>
                          <p className="text-sm font-semibold text-white">{school.name}</p>
                          <p className="text-xs text-slate-300">
                            {school.county} · {school.schoolType} · {school.schoolCode}
                          </p>
                        </div>
                        {selected && (
                          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" aria-hidden="true" />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="space-y-3">
                <div className="flex items-center gap-2 p-1 rounded-xl bg-[#090E23]/70 border border-indigo-400/15">
                  <button
                    type="button"
                    onClick={() => setSchoolVerifyMethod('instant_code')}
                    className={`flex-1 min-h-[40px] px-3 rounded-lg text-xs font-medium whitespace-nowrap ${
                      schoolVerifyMethod === 'instant_code'
                        ? 'bg-indigo-600 text-white'
                        : 'text-slate-300'
                    }`}
                  >
                    School Invitation Code
                  </button>
                  <button
                    type="button"
                    onClick={() => setSchoolVerifyMethod('admin_approval')}
                    className={`flex-1 min-h-[40px] px-3 rounded-lg text-xs font-medium whitespace-nowrap ${
                      schoolVerifyMethod === 'admin_approval'
                        ? 'bg-indigo-600 text-white'
                        : 'text-slate-300'
                    }`}
                  >
                    Admin Roster Approval
                  </button>
                </div>

                {schoolVerifyMethod === 'instant_code' && (
                  <div>
                    <label
                      htmlFor="school-code-input"
                      className="block text-xs font-medium text-slate-300 mb-1.5"
                    >
                      School Invitation Code
                    </label>
                    <input
                      id="school-code-input"
                      type="text"
                      value={schoolInviteCode}
                      onChange={(e) => setSchoolInviteCode(e.target.value)}
                      placeholder="GHS-2026-KE"
                      className="w-full min-h-[44px] px-4 rounded-xl bg-[#090E23]/80 border border-indigo-400/25 font-mono text-xs text-white focus:outline-none focus:border-sky-400"
                    />
                  </div>
                )}
              </div>

              <button
                type="button"
                disabled={loading || schools.length === 0}
                onClick={() =>
                  runStep(async () => {
                    const res = await apiRequest<{ user: UserAccount }>(
                      '/api/schools/connect',
                      {
                        method: 'POST',
                        body: JSON.stringify({
                          schoolId: selectedSchoolId,
                          verificationMethod: schoolVerifyMethod,
                        }),
                      }
                    );
                    onUserUpdated(res.user);
                  })
                }
                className="w-full min-h-[48px] rounded-xl cta-gradient text-sm font-semibold text-white flex items-center justify-center gap-2 disabled:opacity-45"
              >
                <span>Connect School</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          )}

          {/* S09: Learner UPI Linking with Security Info & School-Assisted Manual Lookup */}
          {stage === 'S09_UPI_LINK' && (
            <div className="space-y-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h1 className="font-display text-2xl font-semibold text-white">
                    Your Learner UPI
                  </h1>
                  <p className="mt-1 text-sm text-slate-300">
                    Link your identifier before retrieving reports. Try{' '}
                    <span className="font-mono text-emerald-300">FF-UPI-2026-8841</span> for instant roster match or use school-assisted lookup.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowUpiSecurityInfo((v) => !v)}
                  className="min-h-[40px] px-3 rounded-xl glass-panel-soft text-xs font-medium text-sky-200 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <Info className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Data Consent</span>
                </button>
              </div>

              {showUpiSecurityInfo && (
                <div className="p-4 rounded-2xl bg-sky-500/10 border border-sky-400/30 text-xs text-slate-200 space-y-1.5">
                  <p className="font-semibold text-white">
                    Verification Security &amp; Kenya DPA 2019 Safeguards
                  </p>
                  <p className="leading-relaxed">
                    Your Learner UPI is matched strictly inside your selected School Nexus boundary. Full psychometric records are never returned to unauthenticated lookups.
                  </p>
                </div>
              )}

              <input
                type="text"
                value={upiInput}
                onChange={(e) => {
                  setUpiInput(e.target.value);
                  setUpiMatchPreview(null);
                }}
                placeholder="FF-UPI-2026-8841"
                className="w-full min-h-[48px] px-4 rounded-xl bg-[#090E23]/80 border border-indigo-400/30 font-mono text-sm text-white focus:outline-none focus:border-sky-400"
              />

              {upiMatchPreview && (
                <div className="p-4 rounded-2xl bg-emerald-500/12 border border-emerald-400/35 space-y-3">
                  <p className="text-sm font-semibold text-emerald-300">
                    Record Matched — Confirm Your Identity
                  </p>
                  <p className="text-xs text-slate-200">
                    Matched Record: {upiMatchPreview.maskedName} · {upiMatchPreview.learningStage} · Source: {upiMatchPreview.authoritySource}
                  </p>
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() =>
                      runStep(async () => {
                        const res = await apiRequest<{ user: UserAccount }>(
                          '/api/identity/learner/verify-upi',
                          {
                            method: 'POST',
                            body: JSON.stringify({
                              learnerUpi: upiInput,
                              confirmIdentity: true,
                            }),
                          }
                        );
                        onUserUpdated(res.user);
                      })
                    }
                    className="w-full min-h-[44px] rounded-xl bg-emerald-600 hover:bg-emerald-500 text-sm font-semibold text-white"
                  >
                    Yes, This Is Me — Link UPI
                  </button>
                </div>
              )}

              {!upiMatchPreview && (
                <div className="space-y-3">
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() =>
                      runStep(async () => {
                        const res = await apiRequest<{
                          requiresConfirmation: boolean;
                          match?: {
                            maskedName: string;
                            learningStage: string;
                            authoritySource: string;
                          };
                          user?: UserAccount;
                        }>('/api/identity/learner/verify-upi', {
                          method: 'POST',
                          body: JSON.stringify({
                            learnerUpi: upiInput,
                            confirmIdentity: false,
                          }),
                        });
                        if (res.requiresConfirmation && res.match) {
                          setUpiMatchPreview(res.match);
                        } else if (res.user) {
                          onUserUpdated(res.user);
                        }
                      })
                    }
                    className="w-full min-h-[48px] rounded-xl cta-gradient text-sm font-semibold text-white"
                  >
                    Verify Learner UPI
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowManualLookup(true)}
                    className="w-full min-h-[44px] rounded-xl glass-panel-soft text-xs font-medium text-sky-200 inline-flex items-center justify-center gap-2"
                  >
                    <HelpCircle className="w-4 h-4" aria-hidden="true" />
                    <span>Don&apos;t have your UPI? Use School-Assisted Manual Lookup</span>
                  </button>
                </div>
              )}

              {/* School-Assisted Manual Lookup Modal */}
              {showManualLookup && (
                <div
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="manual-upi-title"
                  className="fixed inset-0 z-50 bg-[#050816]/80 backdrop-blur-md flex items-center justify-center p-4"
                >
                  <div className="w-full max-w-md glass-panel rounded-[24px] p-6 border border-sky-400/30 space-y-4">
                    <div className="flex items-center justify-between gap-3">
                      <h2
                        id="manual-upi-title"
                        className="font-display text-lg font-semibold text-white"
                      >
                        School-Assisted Manual Lookup
                      </h2>
                      <button
                        type="button"
                        onClick={() => setShowManualLookup(false)}
                        aria-label="Close manual lookup"
                        className="min-h-[38px] min-w-[38px] rounded-xl glass-panel-soft flex items-center justify-center text-slate-300"
                      >
                        <X className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                    <p className="text-xs text-slate-300">
                      Submit your school admission number so {user.schoolName || 'your school administrator'} can certify your Learner UPI in School Nexus.
                    </p>
                    <div className="space-y-3 text-xs">
                      <div>
                        <label className="block text-slate-300 mb-1">
                          School Admission Number
                        </label>
                        <input
                          type="text"
                          value={manualAdmissionNo}
                          onChange={(e) => setManualAdmissionNo(e.target.value)}
                          className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#090E23]/80 border border-indigo-400/25 font-mono text-white"
                        />
                      </div>
                      <p className="text-slate-400">
                        Learner: {user.firstName} {user.surname} · {user.learningStage}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={loading || !manualAdmissionNo.trim()}
                      onClick={() =>
                        runStep(async () => {
                          const res = await apiRequest<{ user?: UserAccount }>(
                            '/api/identity/learner/verify-upi',
                            {
                              method: 'POST',
                              body: JSON.stringify({
                                learnerUpi: `ASSIST-${manualAdmissionNo.trim().toUpperCase()}`,
                                confirmIdentity: true,
                              }),
                            }
                          );
                          setShowManualLookup(false);
                          if (res.user) onUserUpdated(res.user);
                        })
                      }
                      className="w-full min-h-[46px] rounded-xl cta-gradient text-xs font-semibold text-white"
                    >
                      Submit for School Nexus Roster Lookup
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* S10: Assessment Integration (Retrieve via UPI OR Real File Upload Dropzone) */}
          {stage === 'S10_ASSESSMENT' && (
            <div className="space-y-5">
              <div>
                <h1 className="font-display text-2xl font-semibold text-white">
                  Bring Your Assessment to Life
                </h1>
                <p className="mt-1 text-sm text-slate-300">
                  Retrieve your existing Future Fit report automatically via verified UPI, or upload a PDF/JPG/PNG report for human-verified certification.
                </p>
              </div>

              {!importJob ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() =>
                      runStep(async () => {
                        const res = await apiRequest<{ job: AssessmentImportJob }>(
                          '/api/assessments/import',
                          { method: 'POST', body: JSON.stringify({}) }
                        );
                        setImportJob(res.job);
                      })
                    }
                    className="p-5 rounded-2xl bg-sky-500/12 border border-sky-400/40 hover:bg-sky-500/20 text-left space-y-2 min-h-[144px]"
                  >
                    <Sparkles className="w-5 h-5 text-sky-300" aria-hidden="true" />
                    <p className="font-display text-base font-semibold text-white">
                      Retrieve Existing Report
                    </p>
                    <p className="text-xs text-slate-300">
                      Recommended · Direct connector via {user.learnerUpi}
                    </p>
                  </button>

                  <div className="p-5 rounded-2xl glass-panel-soft border border-dashed border-indigo-400/35 space-y-3 flex flex-col justify-between min-h-[144px]">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/jpeg,image/png"
                      className="sr-only"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const mime =
                          file.type ||
                          (file.name.endsWith('.png')
                            ? 'image/png'
                            : file.name.endsWith('.jpg') || file.name.endsWith('.jpeg')
                            ? 'image/jpeg'
                            : 'application/pdf');
                        setSelectedUploadFile({ name: file.name, mimeType: mime });
                      }}
                    />
                    <div className="space-y-1.5">
                      <FileUp className="w-5 h-5 text-indigo-300" aria-hidden="true" />
                      <p className="font-display text-base font-semibold text-white">
                        Upload PDF / JPG / PNG
                      </p>
                      <p className="text-xs text-slate-300">
                        {selectedUploadFile
                          ? `Selected: ${selectedUploadFile.name}`
                          : 'Encrypted upload · Queued for School Nexus certification'}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="min-h-[38px] px-3 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-medium text-white"
                      >
                        Choose File
                      </button>
                      <button
                        type="button"
                        disabled={loading}
                        onClick={() =>
                          runStep(async () => {
                            const uploadPayload = selectedUploadFile ?? {
                              name: 'futurefit_report_scan.pdf',
                              mimeType: 'application/pdf',
                            };
                            const res = await apiRequest<{ job: AssessmentImportJob }>(
                              '/api/assessments/upload',
                              {
                                method: 'POST',
                                body: JSON.stringify({
                                  fileName: uploadPayload.name,
                                  mimeType: uploadPayload.mimeType,
                                }),
                              }
                            );
                            setImportJob(res.job);
                          })
                        }
                        className="min-h-[38px] px-3.5 rounded-lg cta-gradient text-xs font-semibold text-white"
                      >
                        Extract Preview
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="p-5 rounded-2xl glass-panel-soft space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-display text-base font-semibold text-white">
                      Extracted Insights Preview
                    </p>
                    <span className="text-xs font-medium text-emerald-300">
                      {importJob.reviewRequired ? 'Human Review Required' : 'Connector Verified'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300">{importJob.reviewReason}</p>
                  <div className="space-y-2">
                    {importJob.extractedSummary.dimensions.map((d) => (
                      <div
                        key={d.id}
                        className="flex items-center justify-between py-2 border-b border-indigo-400/15 last:border-0 text-sm"
                      >
                        <span className="text-slate-200">{d.displayLabel}</span>
                        <span className="font-mono tabular-nums text-sky-300">
                          {d.scoreNumeric} · {d.scoreBand}
                        </span>
                      </div>
                    ))}
                  </div>
                  <p className="text-[11px] font-mono text-slate-400">
                    OCR Confidence: {Math.round(importJob.extractedSummary.ocrConfidence * 100)}% · Concordance Checked
                  </p>
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() =>
                      runStep(async () => {
                        const res = await apiRequest<{ user: UserAccount }>(
                          `/api/assessments/${importJob.id}/confirm`,
                          { method: 'POST', body: JSON.stringify({}) }
                        );
                        onUserUpdated(res.user);
                      })
                    }
                    className="w-full min-h-[48px] rounded-xl cta-gradient text-sm font-semibold text-white"
                  >
                    Confirm &amp; Save Immutable Assessment
                  </button>
                </div>
              )}
            </div>
          )}

          {/* S11: Teacher Linking */}
          {stage === 'S11_TEACHER_LINK' && (
            <div className="space-y-5">
              <div>
                <h1 className="font-display text-2xl font-semibold text-white">
                  Connect Your Teacher
                </h1>
                <p className="mt-1 text-sm text-slate-300">
                  Enter a scoped teacher invitation code (e.g.{' '}
                  <span className="font-mono text-emerald-300">FF-INV-9K4P</span>) or skip to connect later.
                </p>
              </div>
              <input
                type="text"
                value={teacherInvite}
                onChange={(e) => setTeacherInvite(e.target.value)}
                placeholder="FF-INV-9K4P"
                className="w-full min-h-[48px] px-4 rounded-xl bg-[#090E23]/80 border border-indigo-400/30 font-mono text-sm text-white focus:outline-none focus:border-sky-400"
              />
              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  type="button"
                  disabled={loading}
                  onClick={() =>
                    runStep(async () => {
                      const res = await apiRequest<{ user: UserAccount }>(
                        '/api/learners/teacher-link',
                        {
                          method: 'POST',
                          body: JSON.stringify({ inviteCode: teacherInvite }),
                        }
                      );
                      onUserUpdated(res.user);
                    })
                  }
                  className="flex-1 min-h-[48px] rounded-xl cta-gradient text-sm font-semibold text-white"
                >
                  Link Teacher Invitation
                </button>
                <button
                  type="button"
                  disabled={loading}
                  onClick={() =>
                    runStep(async () => {
                      const res = await apiRequest<{ user: UserAccount }>(
                        '/api/learners/teacher-link',
                        { method: 'POST', body: JSON.stringify({ skip: true }) }
                      );
                      onUserUpdated(res.user);
                    })
                  }
                  className="min-h-[48px] px-5 rounded-xl glass-panel-soft text-sm font-medium text-slate-200"
                >
                  Skip for Now
                </button>
              </div>
            </div>
          )}

          {/* S12: Minor Guardian Gate */}
          {stage === 'S12_GUARDIAN_LINK' && (
            <div className="space-y-5">
              <div>
                <h1 className="font-display text-2xl font-semibold text-white">
                  Parent or Guardian Connection
                </h1>
                <p className="mt-1 text-sm text-slate-300">
                  Required for learners under 18 under the Kenya Data Protection Act 2019.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Parent / Guardian Full Name
                  </label>
                  <input
                    type="text"
                    value={guardianName}
                    onChange={(e) => setGuardianName(e.target.value)}
                    className="w-full min-h-[46px] px-4 rounded-xl bg-[#090E23]/80 border border-indigo-400/25 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Relationship
                  </label>
                  <select
                    value={guardianRelation}
                    onChange={(e) =>
                      setGuardianRelation(e.target.value as 'parent' | 'legal_guardian')
                    }
                    className="w-full min-h-[46px] px-4 rounded-xl bg-[#090E23]/80 border border-indigo-400/25 text-sm text-white"
                  >
                    <option value="parent">Parent</option>
                    <option value="legal_guardian">Legal Guardian</option>
                  </select>
                </div>
              </div>
              <button
                type="button"
                disabled={loading}
                onClick={() =>
                  runStep(async () => {
                    const res = await apiRequest<{ user: UserAccount }>(
                      '/api/guardians/link-request',
                      {
                        method: 'POST',
                        body: JSON.stringify({
                          guardianName,
                          relationshipType: guardianRelation,
                        }),
                      }
                    );
                    onUserUpdated(res.user);
                  })
                }
                className="w-full min-h-[48px] rounded-xl cta-gradient text-sm font-semibold text-white"
              >
                Submit Guardian Verification Request
              </button>
            </div>
          )}

          {/* S10T: Teacher Verification & Permanent Teacher ID (ADR-003) */}
          {stage === 'S10T_TEACHER_ID' && (
            <div className="space-y-5">
              <div>
                <h1 className="font-display text-2xl font-semibold text-white">
                  Educator Verification &amp; Teacher ID
                </h1>
                <p className="mt-1 text-sm text-slate-300">
                  Confirm your teaching subjects and classes at {user.schoolName}. Future Fit issues a permanent Teacher ID (<span className="font-mono text-sky-300">TCH-XXXXXX</span>) for scoped learner invitations.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Role / Designation
                  </label>
                  <input
                    type="text"
                    value={teacherDesignation}
                    onChange={(e) => setTeacherDesignation(e.target.value)}
                    className="w-full min-h-[46px] px-4 rounded-xl bg-[#090E23]/80 border border-indigo-400/25 text-sm text-white focus:outline-none focus:border-sky-400"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Classes / Grades (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={teacherGradesText}
                    onChange={(e) => setTeacherGradesText(e.target.value)}
                    className="w-full min-h-[46px] px-4 rounded-xl bg-[#090E23]/80 border border-indigo-400/25 text-sm text-white focus:outline-none focus:border-sky-400"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Teaching Subjects (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={teacherSubjectsText}
                    onChange={(e) => setTeacherSubjectsText(e.target.value)}
                    className="w-full min-h-[46px] px-4 rounded-xl bg-[#090E23]/80 border border-indigo-400/25 text-sm text-white focus:outline-none focus:border-sky-400"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Development Priorities (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={teacherGoalsText}
                    onChange={(e) => setTeacherGoalsText(e.target.value)}
                    className="w-full min-h-[46px] px-4 rounded-xl bg-[#090E23]/80 border border-indigo-400/25 text-sm text-white focus:outline-none focus:border-sky-400"
                  />
                </div>
              </div>
              <button
                type="button"
                disabled={loading}
                onClick={() =>
                  runStep(async () => {
                    const splitList = (val: string) =>
                      val
                        .split(',')
                        .map((s) => s.trim())
                        .filter(Boolean);
                    const res = await apiRequest<{ user: UserAccount; teacherCode: string }>(
                      '/api/teachers/verify-code',
                      {
                        method: 'POST',
                        body: JSON.stringify({
                          designation: teacherDesignation,
                          subjects: splitList(teacherSubjectsText),
                          grades: splitList(teacherGradesText),
                          developmentGoals: splitList(teacherGoalsText),
                        }),
                      }
                    );
                    onUserUpdated(res.user);
                  })
                }
                className="w-full min-h-[48px] rounded-xl cta-gradient text-sm font-semibold text-white flex items-center justify-center gap-2"
              >
                <span>Issue Teacher ID &amp; Continue</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          )}

          {/* S13 & S14: Kenya DPA Consent & Final Profile Review */}
          {(stage === 'S13_CONSENT_PRIVACY' || stage === 'S14_PROFILE_REVIEW') && (
            <div className="space-y-5">
              <div>
                <h1 className="font-display text-2xl font-semibold text-white">
                  Privacy Consent &amp; Final Review
                </h1>
                <p className="mt-1 text-sm text-slate-300">
                  Manage granular permissions under Kenya Data Protection Act 2019 before entering{' '}
                  {user.role === 'teacher' ? 'Teacher Catalyst' : 'Learner Compass'}.
                </p>
              </div>

              <div className="p-4 rounded-2xl glass-panel-soft space-y-2 text-sm">
                <div className="flex justify-between gap-4">
                  <span className="text-slate-400">
                    {user.role === 'teacher' ? 'Educator' : 'Learner'}
                  </span>
                  <span className="font-medium text-white">
                    {user.firstName} {user.surname}
                    {user.role === 'teacher'
                      ? ` · ${user.teacherDesignation || 'Educator'}`
                      : ` · ${user.learningStage}`}
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-slate-400">School</span>
                  <span className="font-medium text-white">
                    {user.schoolName} ({user.schoolStatus})
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-slate-400">
                    {user.role === 'teacher' ? 'Teacher ID' : 'Learner UPI'}
                  </span>
                  <span className="font-mono text-sky-300">
                    {user.role === 'teacher' ? user.teacherCode : user.learnerUpi}
                  </span>
                </div>
              </div>

              {user.isMinor && user.role !== 'teacher' && (
                <div className="p-4 rounded-2xl bg-sky-500/10 border border-sky-400/30 flex items-start gap-3 text-xs text-slate-200">
                  <ShieldCheck className="w-4 h-4 text-sky-300 mt-0.5 shrink-0" aria-hidden="true" />
                  <p className="leading-relaxed">
                    <span className="font-semibold text-white">Minor Protection Notice (ODPC Sec 32 · Kenya DPA 2019): </span>
                    Under-18 profiles enforce strict child-data safeguards and guardian visibility transparency.
                  </p>
                </div>
              )}

              <div className="space-y-2.5">
                <div className="p-3.5 rounded-xl bg-[#090E23]/60 border border-indigo-400/15 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <Lock className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
                      <span className="text-sm text-slate-200">
                        Essential Account Processing
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setShowCoreExplainer((v) => !v)}
                        className="text-xs text-sky-300 hover:text-sky-200 inline-flex items-center gap-1"
                      >
                        <Info className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Why?</span>
                      </button>
                      <span className="text-xs font-medium text-emerald-300">Required</span>
                    </div>
                  </div>
                  {showCoreExplainer && (
                    <p className="text-xs text-slate-300 pt-2 border-t border-indigo-400/15 leading-relaxed">
                      Required for secure login, Learner UPI binding, and immutable verification audit logs under Kenya DPA 2019.
                    </p>
                  )}
                </div>

                {(user.role === 'teacher'
                  ? [
                      {
                        key: 'buddy_ai_guidance' as const,
                        label: 'Teacher Copilot Curriculum & Cohort Suggestions',
                        impactOff:
                          'Teacher Copilot AI lesson proposals will be paused; your cohort roster and invitations still work normally.',
                      },
                    ]
                  : [
                      {
                        key: 'buddy_ai_guidance' as const,
                        label: 'Buddy AI Personalized Guidance',
                        impactOff:
                          'Buddy AI chat explanations and roadmap milestone proposals will be paused until enabled.',
                      },
                      {
                        key: 'teacher_insight_sharing' as const,
                        label: 'Share Insights with Linked Teacher',
                        impactOff:
                          'Your linked teacher will not see your psychometric dimensions or roadmap progress in Teacher Catalyst.',
                      },
                      {
                        key: 'guardian_visibility' as const,
                        label: 'Parent / Guardian Progress Visibility',
                        impactOff:
                          'Your parent or guardian portal will mask your psychometric insights and upcoming roadmap milestones.',
                      },
                    ]
                ).map((item) => {
                  const isChecked = consents[item.key];
                  return (
                    <div key={item.key} className="space-y-2">
                      <label className="flex items-center justify-between p-3.5 rounded-xl bg-[#090E23]/60 border border-indigo-400/15 cursor-pointer min-h-[48px]">
                        <span className="text-sm text-slate-200">{item.label}</span>
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={(e) =>
                            setConsents((prev) => ({
                              ...prev,
                              [item.key]: e.target.checked,
                            }))
                          }
                          className="w-5 h-5 accent-sky-400"
                        />
                      </label>
                      {!isChecked && (
                        <div
                          role="status"
                          className="px-3.5 py-2.5 rounded-xl bg-amber-500/10 border border-amber-400/30 flex items-start gap-2 text-xs text-amber-100"
                        >
                          <AlertTriangle
                            className="w-4 h-4 text-amber-300 mt-0.5 shrink-0"
                            aria-hidden="true"
                          />
                          <span>
                            <strong className="font-semibold">Privacy Impact: </strong>
                            {item.impactOff}
                          </span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <button
                type="button"
                disabled={loading}
                onClick={() =>
                  runStep(async () => {
                    const res = await apiRequest<{ user: UserAccount }>(
                      '/api/onboarding/complete',
                      {
                        method: 'POST',
                        body: JSON.stringify({ consents }),
                      }
                    );
                    onUserUpdated(res.user);
                    onCompleted();
                  })
                }
                className="w-full min-h-[48px] rounded-xl cta-gradient text-sm font-semibold text-white flex items-center justify-center gap-2"
              >
                <span>
                  {user.role === 'teacher'
                    ? 'Complete Setup & Enter Teacher Catalyst'
                    : 'Complete Setup & Enter Compass'}
                </span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
