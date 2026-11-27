import React, { useState } from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Code2,
  Cpu,
  GraduationCap,
  Home,
  Lock,
  LogOut,
  MessageCircle,
  MessageSquare,
  Send,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  UserCheck,
  Users,
  Zap,
} from 'lucide-react';
import { apiRequest } from '../api';
import { EMBLEM_SRC } from '../components/AppShell';
import { ParentTeacherConnectView } from '../components/ParentTeacherConnectView';
import { PsychometricProfileChart } from '../components/PsychometricProfileChart';
import { ResilientImage } from '../components/ResilientImage';
import type { ParentDashboardPayload } from '../types';

type ParentTab = 'home' | 'progress' | 'copilot' | 'teachers' | 'profile';

interface ParentPortalScreenProps {
  data: ParentDashboardPayload;
  onUpdated: () => void;
  onSignOut: () => void;
}

const DINNER_PROMPTS = [
  {
    id: 'prompt-1',
    question:
      '“Alex, how do apps like Spotify or TikTok find your favourite songs and clips so instantly?”',
    context:
      'Alex studied algorithmic complexity and Big-O search efficiency this week. Framing it around everyday entertainment apps bridges computer science theory with real curiosity.',
    tag: 'Connects to Unit 1 · Big-O Mastery',
  },
  {
    id: 'prompt-2',
    question:
      '“Did Buddy AI show you how game developers use Hash Tables to look up character gear in constant time?”',
    context:
      'Games store inventories as key-value pairs for instant O(1) retrieval. Keeping this question playful lowers cognitive pressure while reinforcing Unit 2 Hash Maps.',
    tag: 'Connects to Unit 2 · Hash Maps & Memory',
  },
];

const SUBJECT_SYNERGY = [
  {
    id: 'subj-cs',
    title: 'Computer Studies & Code',
    detail: 'Teacher Certified · Unit 1 Complete',
    score: '94%',
    band: 'High Distinction',
    tone: 'text-emerald-300',
    icon: Code2,
  },
  {
    id: 'subj-math',
    title: 'Mathematics Core (Advanced)',
    detail: 'Algebra & Functions strong · Discrete math ready',
    score: '88%',
    band: 'Strong',
    tone: 'text-sky-300',
    icon: Cpu,
  },
  {
    id: 'subj-phy',
    title: 'Physics & Digital Logic',
    detail: 'Steady pacing across practical labs',
    score: '85%',
    band: 'On Track',
    tone: 'text-amber-300',
    icon: Zap,
  },
];

const COPILOT_STARTERS = [
  'How can I support Alex tonight with Hash Maps & Memory Allocation without adding pressure?',
  'Suggest a 15-minute unplugged weekend STEM activity we can do at home.',
  'Which Term 2 CBC Senior School electives best fit Alex’s verified psychometric profile?',
];

export function ParentPortalScreen({
  data,
  onUpdated,
  onSignOut,
}: ParentPortalScreenProps) {
  const [activeTab, setActiveTab] = useState<ParentTab>('home');
  const [selectedChildId, setSelectedChildId] = useState<string>(
    data.children[0]?.id ?? ''
  );
  const [openPromptId, setOpenPromptId] = useState<string>('prompt-1');
  const [confirming, setConfirming] = useState(false);
  const [sprintSigning, setSprintSigning] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  // Parent AI Copilot state
  const [copilotInput, setCopilotInput] = useState('');
  const [copilotSending, setCopilotSending] = useState(false);
  const [copilotError, setCopilotError] = useState<string | null>(null);

  const child =
    data.children.find((c) => c.id === selectedChildId) ?? data.children[0] ?? null;

  const familySprintDone = Boolean(data.signedEvents?.['weekend_kitchen_sprint']);
  const childRoadmapPct = child?.guardianConsentAllowed ? child.roadmapPct ?? 0 : 0;
  const radius = 26;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (childRoadmapPct / 100) * circumference;

  async function handleConfirmMinorConsent(learnerId: string) {
    setConfirming(true);
    setNotice(null);
    try {
      await apiRequest(`/api/parent/learners/${learnerId}/guardian-consent`, {
        method: 'POST',
        body: JSON.stringify({}),
      });
      setNotice(
        'Kenya DPA 2019 minor guardian consent re-confirmed and recorded in the immutable audit trail.'
      );
      onUpdated();
    } finally {
      setConfirming(false);
    }
  }

  async function handleCompleteFamilySprint() {
    if (sprintSigning || familySprintDone) return;
    setSprintSigning(true);
    setNotice(null);
    try {
      await apiRequest('/api/parent/events/weekend_kitchen_sprint/sign', {
        method: 'POST',
        body: JSON.stringify({
          label: 'Completed Weekend Family Tech Sprint (+15 Family XP)',
        }),
      });
      setNotice('Weekend Family Tech Sprint logged (+15 Family XP)!');
      onUpdated();
    } finally {
      setSprintSigning(false);
    }
  }

  async function sendCopilotPrompt(textToSend: string) {
    if (!child || !textToSend.trim() || copilotSending) return;
    setCopilotSending(true);
    setCopilotError(null);
    try {
      await apiRequest('/api/parent/copilot', {
        method: 'POST',
        body: JSON.stringify({
          learnerId: child.id,
          message: textToSend.trim(),
        }),
      });
      setCopilotInput('');
      onUpdated();
    } catch (err) {
      setCopilotError(
        err instanceof Error ? err.message : 'Unable to reach Parent AI Copilot.'
      );
    } finally {
      setCopilotSending(false);
    }
  }

  function handleAskCopilotTonight() {
    setActiveTab('copilot');
    setCopilotInput(COPILOT_STARTERS[0]);
  }

  const navItems: Array<{ id: ParentTab; label: string; icon: typeof Home }> = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'progress', label: 'Progress', icon: TrendingUp },
    { id: 'copilot', label: 'AI Copilot', icon: Sparkles },
    { id: 'teachers', label: 'Teachers', icon: Users },
    { id: 'profile', label: 'Profile & DPA', icon: ShieldCheck },
  ];

  const childCopilotMessages = (data.copilotMessages ?? []).filter(
    (m) => !child || m.learnerId === child.id
  );

  return (
    <div className="min-h-screen aurora-canvas text-white flex flex-col">
      {/* Responsive 3-Zone Top Header */}
      <header className="sticky top-0 z-30 border-b border-indigo-400/15 bg-[#090E23]/90 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0 shrink-0">
            <ResilientImage
              src={EMBLEM_SRC}
              alt="Future Fit Parent Compass emblem"
              className="w-9 h-9 rounded-xl object-cover border border-sky-400/30 shrink-0"
            />
            <div className="min-w-0">
              <span className="font-display text-base font-semibold text-white whitespace-nowrap block leading-tight">
                Parent Compass
              </span>
              {child && (
                <span className="text-[11px] text-sky-300 truncate block">
                  {child.fullName} · {child.learningStage}
                </span>
              )}
            </div>
          </div>

          {/* Desktop Tab Bar */}
          <nav
            aria-label="Parent Compass navigation"
            className="hidden md:flex items-center gap-1 p-1 rounded-xl bg-[#0D132E]/85 border border-indigo-400/20"
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`min-h-[38px] px-3.5 rounded-lg text-xs font-medium transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={onSignOut}
            className="min-h-[40px] px-3.5 rounded-xl glass-panel-soft text-xs font-medium text-slate-200 hover:text-white inline-flex items-center gap-2 whitespace-nowrap shrink-0"
          >
            <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">Switch Account</span>
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 pb-24 md:pb-10 space-y-6">
        {notice && (
          <div
            role="status"
            className="p-4 rounded-2xl bg-emerald-500/15 border border-emerald-400/35 text-sm text-emerald-200 flex items-center gap-2.5"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{notice}</span>
          </div>
        )}

        {/* TAB 1: HOME — PARENT COMPASS OVERVIEW */}
        {activeTab === 'home' && child && (
          <div className="space-y-6">
            {/* Greeting & Verified Student Switcher Bar */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div>
                <p className="text-xs font-mono text-emerald-300">
                  Sync Active · Kenya DPA 2019 Verified Oversight
                </p>
                <h1 className="mt-1 font-display text-2xl sm:text-3xl font-semibold text-white">
                  Good day, {data.parent.firstName}
                </h1>
              </div>

              <div className="glass-panel rounded-2xl px-4 py-3 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-indigo-500/25 border border-indigo-400/30 flex items-center justify-center shrink-0">
                    <GraduationCap className="w-5 h-5 text-sky-300" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-white truncate">
                      {child.fullName}{' '}
                      <span className="font-normal text-slate-300">
                        · {child.learningStage} · {child.schoolName}
                      </span>
                    </p>
                    <p className="text-xs font-mono text-emerald-300 truncate">
                      UPI: {child.learnerUpi} · Ministry &amp; School Nexus Verified
                    </p>
                  </div>
                </div>
                {data.children.length > 1 && (
                  <select
                    aria-label="Switch linked child"
                    value={child.id}
                    onChange={(e) => setSelectedChildId(e.target.value)}
                    className="min-h-[38px] px-2.5 rounded-lg bg-[#090E23] border border-indigo-400/25 text-xs text-white"
                  >
                    {data.children.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.fullName}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </div>

            {/* Top Bento Row: Active Career Pathway + Parent AI Copilot Spotlight */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
              {/* Active Career Pathway Bento Card */}
              <section className="lg:col-span-6 glass-panel rounded-[24px] p-6 flex flex-col justify-between gap-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-mono text-sky-300 uppercase tracking-wider">
                      Active Career Pathway
                    </p>
                    <h2 className="mt-1 font-display text-xl font-semibold text-white">
                      {child.aspiration || 'Software Engineering & STEM'}
                    </h2>
                  </div>
                  <span className="text-xs font-medium text-emerald-300 inline-flex items-center gap-1 whitespace-nowrap shrink-0">
                    <Award className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>CBC Aligned</span>
                  </span>
                </div>

                {!child.guardianConsentAllowed ? (
                  <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-400/30 text-xs text-amber-100 flex items-start gap-2.5">
                    <Lock className="w-4 h-4 text-amber-300 mt-0.5 shrink-0" aria-hidden="true" />
                    <span>
                      {child.fullName} has paused <span className="font-mono">guardian_visibility</span> in privacy settings. Pathway pacing metrics are hidden until re-enabled.
                    </span>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex items-center gap-4">
                        {/* SVG Circular Progress Ring */}
                        <div className="relative w-16 h-16 flex items-center justify-center shrink-0">
                          <svg
                            className="w-16 h-16 -rotate-90"
                            viewBox="0 0 64 64"
                            aria-hidden="true"
                          >
                            <circle
                              cx="32"
                              cy="32"
                              r={radius}
                              fill="none"
                              stroke="rgba(129,140,248,0.2)"
                              strokeWidth="5"
                            />
                            <circle
                              cx="32"
                              cy="32"
                              r={radius}
                              fill="none"
                              stroke="#34D399"
                              strokeWidth="5"
                              strokeLinecap="round"
                              strokeDasharray={circumference}
                              strokeDashoffset={dashOffset}
                              className="transition-all duration-500"
                            />
                          </svg>
                          <span className="absolute font-display text-base font-bold tabular-nums text-white">
                            {childRoadmapPct}%
                          </span>
                        </div>

                        <div>
                          <p className="text-sm font-semibold text-white">
                            On Track &amp; Pacing Well
                          </p>
                          <p className="text-xs text-slate-300 mt-0.5">
                            {child.completedMilestones} of {child.totalMilestones} milestones completed · Next check-in in 14 days
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => setActiveTab('progress')}
                        className="min-h-[40px] px-3.5 rounded-xl glass-panel-soft hover:border-sky-400/45 text-xs font-semibold text-sky-200 inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                      >
                        <span>Details</span>
                        <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>

                    <div className="h-2 w-full rounded-full bg-indigo-950 overflow-hidden">
                      <div
                        className="h-full cta-gradient rounded-full transition-all duration-500"
                        style={{ width: `${childRoadmapPct}%` }}
                      />
                    </div>
                  </div>
                )}
              </section>

              {/* Parent AI Copilot Spotlight */}
              <section className="lg:col-span-6 glass-panel rounded-[24px] p-6 border border-sky-400/30 flex flex-col justify-between gap-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl cta-gradient flex items-center justify-center shrink-0">
                      <Sparkles className="w-5 h-5 text-white" aria-hidden="true" />
                    </div>
                    <div>
                      <h2 className="font-display text-base font-semibold text-white">
                        Parent AI Copilot
                      </h2>
                      <p className="text-xs text-sky-300">Today&apos;s Family Briefing</p>
                    </div>
                  </div>
                  <span className="text-xs font-mono text-slate-400">Live Sync</span>
                </div>

                <div className="p-4 rounded-2xl bg-[#090E23]/75 border border-indigo-400/20 space-y-1.5 text-sm text-slate-200 leading-relaxed">
                  {child.guardianConsentAllowed ? (
                    <>
                      <p>
                        <strong className="text-white">{child.fullName.split(' ')[0]}</strong> is showing standout strength in{' '}
                        <span className="text-emerald-300 font-semibold">
                          Analytical Thinking &amp; Algorithmic Logic
                        </span>
                        .
                      </p>
                      <p className="text-xs text-slate-300">
                        Advancing into <strong className="text-slate-100">Hash Maps &amp; Memory Allocation</strong> this week. Learners often hit mild cognitive friction here — keep evening check-ins warm, curious, and low-pressure.
                      </p>
                    </>
                  ) : (
                    <p className="text-xs text-amber-200">
                      Guardian visibility is currently paused by the learner. Detailed study intelligence resumes automatically when enabled.
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={handleAskCopilotTonight}
                  className="w-full min-h-[46px] px-4 rounded-xl cta-gradient text-xs sm:text-sm font-semibold text-white inline-flex items-center justify-center gap-2"
                >
                  <span>Ask Copilot how to support tonight</span>
                  <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                </button>
              </section>
            </div>

            {/* Second Row: Dinner & Car Ride Prompts + Track Subject Synergy */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* Dinner & Car Ride Prompts + Weekend Micro-Sprint */}
              <section className="lg:col-span-6 glass-panel rounded-[24px] p-6 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <MessageCircle className="w-4 h-4 text-amber-300 shrink-0" aria-hidden="true" />
                    <h2 className="font-display text-lg font-semibold text-white">
                      Dinner &amp; Car Ride Prompts
                    </h2>
                  </div>
                  <span className="text-xs text-slate-400">Tap to expand</span>
                </div>

                <div className="space-y-3">
                  {DINNER_PROMPTS.map((item, idx) => {
                    const isOpen = openPromptId === item.id;
                    return (
                      <div
                        key={item.id}
                        className="rounded-2xl glass-panel-soft border border-indigo-400/20 overflow-hidden"
                      >
                        <button
                          type="button"
                          onClick={() =>
                            setOpenPromptId((prev) => (prev === item.id ? '' : item.id))
                          }
                          className="w-full p-4 flex items-start justify-between gap-3 text-left min-h-[56px]"
                        >
                          <div className="flex items-start gap-3">
                            <span className="w-6 h-6 rounded-full bg-indigo-500/30 text-sky-200 font-mono text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                              {idx + 1}
                            </span>
                            <span className="text-sm font-medium text-white leading-snug">
                              {item.question}
                            </span>
                          </div>
                          {isOpen ? (
                            <ChevronUp className="w-4 h-4 text-slate-400 shrink-0 mt-1" aria-hidden="true" />
                          ) : (
                            <ChevronDown className="w-4 h-4 text-slate-400 shrink-0 mt-1" aria-hidden="true" />
                          )}
                        </button>
                        {isOpen && (
                          <div className="px-4 pb-4 pl-13 space-y-2 border-t border-indigo-400/15 pt-3 text-xs">
                            <p className="text-slate-300 leading-relaxed">
                              <strong className="text-slate-100">Parent Context: </strong>
                              {item.context}
                            </p>
                            <p className="text-emerald-300 font-medium">{item.tag}</p>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Weekend Family Micro-Sprint */}
                <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-400/30 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-white">
                      Weekend Tech Sprint (15 min)
                    </p>
                    <span className="font-mono text-xs font-semibold text-amber-300">
                      +15 Family XP
                    </span>
                  </div>
                  <p className="text-xs text-slate-200 leading-relaxed">
                    Unplugged Kitchen Sorting: Organize spice jars by index label together to demonstrate Hash Bucket lookups and collisions!
                  </p>
                  <button
                    type="button"
                    disabled={sprintSigning || familySprintDone}
                    onClick={handleCompleteFamilySprint}
                    className={`min-h-[40px] px-4 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 ${
                      familySprintDone
                        ? 'bg-emerald-500/20 border border-emerald-400/45 text-emerald-200'
                        : 'bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/45 text-amber-100'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>
                      {familySprintDone
                        ? 'Family Sprint Completed (+15 XP Logged)'
                        : sprintSigning
                        ? 'Logging Sprint...'
                        : 'Log Weekend Sprint Complete'}
                    </span>
                  </button>
                </div>
              </section>

              {/* Track Subject Synergy + Teacher Verified Endorsement */}
              <div className="lg:col-span-6 space-y-5">
                <section className="glass-panel rounded-[24px] p-6 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-display text-lg font-semibold text-white">
                      Track Subject Synergy
                    </h2>
                    <span className="text-xs font-medium text-emerald-300">
                      Term 2 Certified
                    </span>
                  </div>

                  {!child.guardianConsentAllowed ? (
                    <p className="text-xs text-amber-200 p-4 rounded-xl bg-amber-500/10 border border-amber-400/30">
                      Subject performance indicators are redacted while learner Guardian Visibility is paused.
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {SUBJECT_SYNERGY.map((subj) => {
                        const Icon = subj.icon;
                        return (
                          <div
                            key={subj.id}
                            className="p-3.5 rounded-2xl glass-panel-soft flex items-center justify-between gap-3"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="w-10 h-10 rounded-xl bg-[#090E23]/80 border border-indigo-400/20 flex items-center justify-center shrink-0">
                                <Icon className={`w-4 h-4 ${subj.tone}`} aria-hidden="true" />
                              </div>
                              <div className="min-w-0">
                                <p className="text-sm font-semibold text-white truncate">
                                  {subj.title}
                                </p>
                                <p className="text-xs text-slate-400 truncate">{subj.detail}</p>
                              </div>
                            </div>
                            <div className="text-right shrink-0">
                              <p className="font-display text-base font-bold tabular-nums text-white">
                                {subj.score}
                              </p>
                              <p className={`text-[11px] font-medium ${subj.tone}`}>
                                {subj.band}
                              </p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>

                {/* Teacher Verified Endorsement + Direct Connect CTA */}
                <section className="glass-panel rounded-[24px] p-6 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-medium text-emerald-300">
                        Teacher Verified Endorsement · Signed Off
                      </p>
                      <h2 className="font-display text-base font-semibold text-white mt-0.5">
                        Ms. Grace Achieng · Head of STEM
                      </h2>
                    </div>
                    <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" aria-hidden="true" />
                  </div>

                  <blockquote className="p-4 rounded-2xl bg-[#090E23]/70 border border-indigo-400/20 text-xs sm:text-sm text-slate-200 leading-relaxed">
                    “{child.fullName.split(' ')[0]} shows strong natural aptitude for structured problem decomposition. I recommend enrolling in next term’s <strong className="text-white">Data Structures &amp; Robotics Elective</strong>.”
                  </blockquote>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <span className="text-xs text-slate-400">
                      Recorded during Term 2 STEM Cluster Review
                    </span>
                    <button
                      type="button"
                      onClick={() => setActiveTab('teachers')}
                      className="min-h-[40px] px-4 rounded-xl glass-panel-soft hover:border-sky-400/45 text-xs font-semibold text-sky-200 inline-flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <MessageSquare className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>Message Faculty Mentors</span>
                    </button>
                  </div>
                </section>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: PROGRESS — PSYCHOMETRICS & MILESTONES */}
        {activeTab === 'progress' && child && (
          <div className="space-y-6">
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-semibold text-white">
                {child.fullName} · Verified Progress
              </h1>
              <p className="mt-1 text-sm text-slate-300">
                Read-only psychometric snapshot and live roadmap milestones governed by Kenya DPA 2019.
              </p>
            </div>

            <section className="glass-panel rounded-[24px] p-6 space-y-5">
              {!child.guardianConsentAllowed ? (
                <div className="p-6 rounded-2xl bg-amber-500/10 border border-amber-400/30 space-y-2.5">
                  <div className="flex items-center gap-2.5 text-amber-300">
                    <Lock className="w-5 h-5 shrink-0" aria-hidden="true" />
                    <h2 className="font-display text-lg font-semibold">
                      Guardian Visibility Paused by Learner
                    </h2>
                  </div>
                  <p className="text-sm text-slate-200">
                    {child.fullName} has toggled{' '}
                    <span className="font-mono text-amber-200">guardian_visibility</span> off in Learner Compass privacy controls. Psychometric scores and roadmap tasks are redacted until re-enabled.
                  </p>
                </div>
              ) : child.insights ? (
                <>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-indigo-400/15">
                    <div>
                      <h2 className="font-display text-xl font-semibold text-white">
                        Verified Strengths &amp; Career Alignment
                      </h2>
                      <p className="text-xs text-slate-300 mt-0.5">
                        {child.insights.reportTitle} · v{child.insights.version} · Certified by{' '}
                        {child.insights.certifiedBy || 'School Nexus'}
                      </p>
                    </div>
                    <span className="text-xs font-medium text-emerald-300">
                      Immutable Read-Only Snapshot
                    </span>
                  </div>

                  <PsychometricProfileChart dimensions={child.insights.dimensions} />

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-4 border-t border-indigo-400/15">
                    <div className="space-y-3">
                      <h3 className="font-display text-base font-semibold text-white">
                        Upcoming Milestones ({child.upcomingMilestones.length})
                      </h3>
                      {child.upcomingMilestones.length === 0 ? (
                        <p className="text-xs text-slate-400">No upcoming milestones pending.</p>
                      ) : (
                        <div className="space-y-2.5">
                          {child.upcomingMilestones.map((m) => (
                            <div
                              key={m.id}
                              className="p-4 rounded-2xl glass-panel-soft space-y-1"
                            >
                              <p className="text-xs text-sky-300">
                                {m.category} · Due in {m.dueDays}d
                              </p>
                              <p className="text-sm font-medium text-white">{m.title}</p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="space-y-3">
                      <h3 className="font-display text-base font-semibold text-white">
                        Completed Milestones ({child.completedMilestonesList?.length ?? 0})
                      </h3>
                      {!child.completedMilestonesList?.length ? (
                        <p className="text-xs text-slate-400">No completed milestones yet.</p>
                      ) : (
                        <div className="space-y-2.5">
                          {child.completedMilestonesList.map((m) => (
                            <div
                              key={m.id}
                              className="p-4 rounded-2xl bg-emerald-500/8 border border-emerald-400/25 flex items-start gap-2.5"
                            >
                              <CheckCircle2
                                className="w-4 h-4 text-emerald-400 mt-0.5 shrink-0"
                                aria-hidden="true"
                              />
                              <div>
                                <p className="text-sm font-medium text-white">{m.title}</p>
                                <p className="text-xs text-slate-400">{m.category} · Completed</p>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </>
              ) : (
                <p className="text-sm text-slate-300">
                  No verified psychometric report is linked for {child.fullName} yet.
                </p>
              )}
            </section>
          </div>
        )}

        {/* TAB 3: LIVE PARENT AI COPILOT */}
        {activeTab === 'copilot' && child && (
          <div className="max-w-4xl mx-auto space-y-5">
            <section className="glass-panel rounded-[24px] p-6 space-y-2">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl cta-gradient flex items-center justify-center shrink-0">
                    <Sparkles className="w-5 h-5 text-white" aria-hidden="true" />
                  </div>
                  <div>
                    <h1 className="font-display text-xl sm:text-2xl font-semibold text-white">
                      Parent AI Copilot
                    </h1>
                    <p className="text-xs text-slate-300">
                      Grounded family coaching for {child.fullName} ({child.learningStage}) · Consent-Gated
                    </p>
                  </div>
                </div>
                <span className="text-xs font-mono text-emerald-300 hidden sm:inline">
                  Kenya DPA Verified
                </span>
              </div>
            </section>

            {!child.guardianConsentAllowed ? (
              <div className="glass-panel rounded-[24px] p-6 border border-amber-400/35 space-y-2">
                <p className="text-base font-semibold text-amber-200 flex items-center gap-2">
                  <Lock className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Parent AI Copilot Paused by Learner Privacy Toggle</span>
                </p>
                <p className="text-sm text-slate-300">
                  {child.fullName} has paused <span className="font-mono text-amber-200">guardian_visibility</span> under Kenya DPA 2019 controls. Parent AI Copilot cannot read learner records until visibility is re-enabled.
                </p>
              </div>
            ) : (
              <section className="glass-panel rounded-[24px] p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap gap-2">
                  {COPILOT_STARTERS.map((starter) => (
                    <button
                      key={starter}
                      type="button"
                      disabled={copilotSending}
                      onClick={() => sendCopilotPrompt(starter)}
                      className="min-h-[38px] px-3.5 py-2 rounded-xl glass-panel-soft hover:border-sky-400/45 text-left text-xs text-sky-200 transition-colors"
                    >
                      {starter}
                    </button>
                  ))}
                </div>

                <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
                  {childCopilotMessages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`p-4 rounded-2xl text-sm leading-relaxed whitespace-pre-line ${
                        msg.role === 'user'
                          ? 'bg-sky-500/18 border border-sky-400/35 text-white ml-8'
                          : 'bg-[#090E23]/75 border border-indigo-400/20 text-slate-200 mr-4'
                      }`}
                    >
                      <p className="text-[11px] font-semibold text-sky-300 mb-1">
                        {msg.role === 'user' ? `${data.parent.firstName} (Parent)` : 'Parent AI Copilot'}
                      </p>
                      <p>{msg.text}</p>
                    </div>
                  ))}
                  {copilotSending && (
                    <p className="text-xs text-sky-300 px-2">
                      Preparing grounded family guidance...
                    </p>
                  )}
                </div>

                {copilotError && (
                  <div
                    role="alert"
                    className="p-3 rounded-xl bg-rose-500/15 border border-rose-400/30 text-xs text-rose-200"
                  >
                    {copilotError}
                  </div>
                )}

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    sendCopilotPrompt(copilotInput);
                  }}
                  className="flex items-center gap-2.5 pt-2 border-t border-indigo-400/15"
                >
                  <input
                    type="text"
                    value={copilotInput}
                    onChange={(e) => setCopilotInput(e.target.value)}
                    placeholder="Ask how to encourage Alex tonight, explore electives, or plan a weekend activity..."
                    className="flex-1 min-h-[46px] px-4 rounded-xl bg-[#090E23]/85 border border-indigo-400/25 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
                  />
                  <button
                    type="submit"
                    disabled={copilotSending || !copilotInput.trim()}
                    className="min-h-[46px] px-5 rounded-xl cta-gradient text-xs sm:text-sm font-semibold text-white inline-flex items-center gap-1.5 disabled:opacity-45 whitespace-nowrap"
                  >
                    <Send className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Ask</span>
                  </button>
                </form>
              </section>
            )}
          </div>
        )}

        {/* TAB 4: TEACHERS — DIRECT SCHOOL PORTAL & FACULTY MENTORS */}
        {activeTab === 'teachers' && child && (
          <ParentTeacherConnectView
            child={child}
            messages={data.messages ?? []}
            conferences={data.conferences ?? []}
            signedEvents={data.signedEvents ?? {}}
            onUpdated={onUpdated}
          />
        )}

        {/* TAB 5: PROFILE & KENYA DPA 2019 GOVERNANCE */}
        {activeTab === 'profile' && child && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
              <section className="lg:col-span-6 glass-panel rounded-[24px] p-6 space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-indigo-500/25 border border-sky-400/35 flex items-center justify-center font-display text-base font-bold text-white shrink-0">
                    {data.parent.firstName[0]}
                    {data.parent.surname[0]}
                  </div>
                  <div>
                    <h1 className="font-display text-xl font-semibold text-white">
                      {data.parent.firstName} {data.parent.surname}
                    </h1>
                    <p className="text-xs text-slate-300">
                      Verified Parent / Legal Guardian · {data.parent.email}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-indigo-400/15">
                  <div className="p-3.5 rounded-2xl glass-panel-soft space-y-1">
                    <p className="text-xs text-slate-400">Linked Learner</p>
                    <p className="text-sm font-semibold text-white">{child.fullName}</p>
                    <p className="text-xs font-mono text-sky-300">{child.learnerUpi}</p>
                  </div>
                  <div className="p-3.5 rounded-2xl glass-panel-soft space-y-1">
                    <p className="text-xs text-slate-400 flex items-center gap-1.5">
                      <UserCheck className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                      <span>Guardian Protection</span>
                    </p>
                    <p className="text-sm font-semibold text-white">
                      {child.isMinor ? 'Minor DPA Gate Active' : 'Adult Learner'}
                    </p>
                    <p className="text-xs text-emerald-300 capitalize">
                      Verification {child.guardianLinkStatus}
                    </p>
                  </div>
                </div>
              </section>

              <section className="lg:col-span-6 glass-panel rounded-[24px] p-6 flex flex-col justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-emerald-300">
                    <ShieldCheck className="w-5 h-5 shrink-0" aria-hidden="true" />
                    <h2 className="font-display text-lg font-semibold text-white">
                      Kenya DPA 2019 Section 33 Minor Consent
                    </h2>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                    Learners under 18 require verified parent or legal guardian consent for psychometric processing and educational guidance.
                  </p>
                  <p className="text-xs text-slate-400">
                    Last acknowledged:{' '}
                    <span className="font-mono text-sky-300">
                      {data.parent.guardianConsentAcknowledgedAt
                        ? new Date(
                            data.parent.guardianConsentAcknowledgedAt
                          ).toLocaleString()
                        : 'Pending'}
                    </span>
                  </p>
                </div>

                <button
                  type="button"
                  disabled={confirming}
                  onClick={() => handleConfirmMinorConsent(child.id)}
                  className="w-full min-h-[46px] rounded-xl cta-gradient text-sm font-semibold text-white inline-flex items-center justify-center gap-2"
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>
                    {confirming ? 'Recording Consent...' : 'Re-confirm Guardian Consent'}
                  </span>
                </button>
              </section>
            </div>

            {/* Family Governance Audit Trail */}
            <section className="glass-panel rounded-[24px] p-6 space-y-4">
              <h2 className="font-display text-lg font-semibold text-white">
                Guardian Governance Audit Log
              </h2>
              {data.auditLogs.length === 0 ? (
                <p className="text-sm text-slate-400">No guardian audit events recorded yet.</p>
              ) : (
                <div className="space-y-2.5">
                  {data.auditLogs.map((log) => (
                    <div
                      key={log.id}
                      className="p-3.5 rounded-xl bg-[#090E23]/70 border border-indigo-400/15 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                    >
                      <div>
                        <p className="font-mono text-sky-200">{log.action}</p>
                        <p className="text-slate-300 mt-0.5">{log.reason}</p>
                      </div>
                      <span className="font-mono text-slate-500 shrink-0">
                        {new Date(log.occurredAt).toLocaleTimeString()}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}
      </main>

      {/* Mobile Bottom 5-Tab Navigation Bar */}
      <nav
        aria-label="Mobile Parent Compass navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-indigo-400/20 bg-[#090E23]/95 backdrop-blur-xl px-2 py-1.5"
      >
        <div className="grid grid-cols-5 gap-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`min-h-[48px] rounded-xl flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors ${
                  active ? 'text-sky-300 bg-indigo-500/20' : 'text-slate-400'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{item.label.split(' ')[0]}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
