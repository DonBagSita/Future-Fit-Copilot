import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Compass,
  Map as MapIcon,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { AVATAR_SRC, EMBLEM_SRC } from '../components/AppShell';
import { PsychometricProfileChart } from '../components/PsychometricProfileChart';
import { ResilientImage } from '../components/ResilientImage';
import type { AppTab, DashboardPayload } from '../types';

interface HomeDashboardScreenProps {
  data: DashboardPayload;
  onNavigateTab: (tab: AppTab) => void;
  onOpenCareers: () => void;
  onOpenResources: () => void;
}

export function HomeDashboardScreen({
  data,
  onNavigateTab,
  onOpenCareers,
  onOpenResources,
}: HomeDashboardScreenProps) {
  const { user, progressPct, nextMilestone, assessments, resolved } = data;
  const verifiedRecord = assessments.find((a) => a.authenticityStatus === 'verified');
  const topStrength = verifiedRecord?.dimensions.find((d) => d.dimensionType === 'strength');
  const topCareer = verifiedRecord?.dimensions.find((d) => d.dimensionType === 'career_match');

  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (progressPct / 100) * circumference;

  return (
    <div className="space-y-6">
      {/* Greeting Header */}
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-white">
            Hello, {user.firstName} {user.surname}
          </h1>
          <p className="mt-1 text-sm text-slate-300">
            {user.learningStage} · {user.schoolName || 'School Nexus'} ·{' '}
            <span className="font-mono text-sky-300">{user.learnerUpi}</span>
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigateTab('profile')}
          aria-label="Open profile"
          className="shrink-0 rounded-2xl focus-visible:outline-2 focus-visible:outline-sky-400"
        >
          <ResilientImage
            src={AVATAR_SRC}
            alt={`${user.firstName} avatar`}
            className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl object-cover border border-sky-400/35"
          />
        </button>
      </div>

      {/* Contextual State Banner from Returning-User Workspace Resolver */}
      {resolved.banner === 'ASSESSMENT_MISSING' && (
        <div className="p-4 rounded-2xl bg-amber-500/12 border border-amber-400/30 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <ShieldAlert className="w-5 h-5 text-amber-300 shrink-0" aria-hidden="true" />
            <p className="text-sm text-amber-100">
              Connect or upload your psychometric report in Compass to unlock verified Buddy AI insights.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('compass')}
            className="min-h-[40px] px-4 rounded-xl bg-amber-500/20 text-amber-200 text-xs font-semibold whitespace-nowrap shrink-0"
          >
            Go to Compass
          </button>
        </div>
      )}

      {resolved.banner === 'ASSESSMENT_PENDING_REVIEW' && (
        <div className="p-4 rounded-2xl bg-sky-500/12 border border-sky-400/30 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <ShieldAlert className="w-5 h-5 text-sky-300 shrink-0" aria-hidden="true" />
            <p className="text-sm text-sky-100">
              Your uploaded psychometric report is awaiting human certification in School Nexus (ADR-002).
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('compass')}
            className="min-h-[40px] px-4 rounded-xl bg-sky-500/20 text-sky-200 text-xs font-semibold whitespace-nowrap shrink-0"
          >
            View Status
          </button>
        </div>
      )}

      {resolved.banner === 'TEACHER_PENDING' && (
        <div className="p-4 rounded-2xl glass-panel-soft flex items-center justify-between gap-4">
          <p className="text-sm text-slate-200">
            Teacher link pending school confirmation · Personal Compass tools remain active.
          </p>
          <button
            type="button"
            onClick={() => onNavigateTab('profile')}
            className="min-h-[40px] px-3 rounded-xl text-xs font-medium text-sky-300 hover:bg-white/5 whitespace-nowrap shrink-0"
          >
            View School
          </button>
        </div>
      )}

      {/* Main Responsive Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Focal Hero Anchor: Readiness Ring + Buddy AI Quick Launch */}
        <section className="lg:col-span-7 glass-panel rounded-[24px] p-6 sm:p-7 flex flex-col justify-between">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div className="flex items-center gap-5">
              <div className="relative w-28 h-28 shrink-0 flex items-center justify-center">
                <svg className="w-28 h-28 -rotate-90" viewBox="0 0 100 100" aria-hidden="true">
                  <circle
                    cx="50"
                    cy="50"
                    r={radius}
                    fill="none"
                    stroke="rgba(148, 163, 184, 0.18)"
                    strokeWidth="8"
                  />
                  <circle
                    cx="50"
                    cy="50"
                    r={radius}
                    fill="none"
                    stroke="#34D399"
                    strokeWidth="8"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={dashOffset}
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="font-display text-2xl font-bold tabular-nums text-white">
                    {progressPct}%
                  </span>
                  <span className="text-[11px] font-medium text-emerald-300">
                    On Track
                  </span>
                </div>
              </div>

              <div className="space-y-1.5">
                <p className="text-xs font-medium text-emerald-300 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>
                    {data.completedMilestones} of {data.totalMilestones} milestones complete
                  </span>
                </p>
                <h2 className="font-display text-xl font-semibold text-white">
                  {topCareer?.displayLabel || user.aspiration || 'Future Career Pathway'}
                </h2>
                <p className="text-xs text-slate-300">
                  {topStrength
                    ? `Top verified strength: ${topStrength.displayLabel} (${topStrength.scoreNumeric}/100)`
                    : 'Complete an assessment in Compass to surface strengths'}
                </p>
              </div>
            </div>
          </div>

          {/* Next Milestone */}
          <div className="mt-6 pt-5 border-t border-indigo-400/15 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="text-xs font-medium text-slate-400">Next Milestone</p>
              <p className="text-sm font-medium text-white truncate mt-0.5">
                {nextMilestone
                  ? `${nextMilestone.title} · Due in ${nextMilestone.dueDays} days`
                  : 'All current milestones completed'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('buddy')}
              className="min-h-[44px] px-5 rounded-xl cta-gradient text-sm font-semibold text-white flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
            >
              <ResilientImage
                src={EMBLEM_SRC}
                alt=""
                className="w-5 h-5 rounded-full object-cover"
              />
              <span>Ask Buddy AI</span>
            </button>
          </div>
        </section>

        {/* 2x2 Action Tiles — Matches Attached Screen 4 */}
        <section className="lg:col-span-5 grid grid-cols-2 gap-4">
          <button
            type="button"
            onClick={() => onNavigateTab('compass')}
            className="glass-panel rounded-[20px] p-5 text-left hover:border-sky-400/45 transition-colors flex flex-col justify-between min-h-[126px]"
          >
            <Sparkles className="w-6 h-6 text-sky-300" aria-hidden="true" />
            <div>
              <p className="font-display text-base font-semibold text-white">
                My Insights
              </p>
              <p className="text-xs text-slate-300 mt-0.5">
                Immutable psychometric profile
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={onOpenCareers}
            className="glass-panel rounded-[20px] p-5 text-left hover:border-sky-400/45 transition-colors flex flex-col justify-between min-h-[126px]"
          >
            <Compass className="w-6 h-6 text-violet-300" aria-hidden="true" />
            <div>
              <p className="font-display text-base font-semibold text-white">
                Career Explorer
              </p>
              <p className="text-xs text-slate-300 mt-0.5">
                Matched pathways & roles
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab('roadmap')}
            className="glass-panel rounded-[20px] p-5 text-left hover:border-sky-400/45 transition-colors flex flex-col justify-between min-h-[126px]"
          >
            <MapIcon className="w-6 h-6 text-emerald-300" aria-hidden="true" />
            <div>
              <p className="font-display text-base font-semibold text-white">
                My Roadmap
              </p>
              <p className="text-xs text-slate-300 mt-0.5">
                Track milestones & goals
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={onOpenResources}
            className="glass-panel rounded-[20px] p-5 text-left hover:border-sky-400/45 transition-colors flex flex-col justify-between min-h-[126px]"
          >
            <BookOpen className="w-6 h-6 text-amber-300" aria-hidden="true" />
            <div>
              <p className="font-display text-base font-semibold text-white">
                Resources
              </p>
              <p className="text-xs text-slate-300 mt-0.5">
                Curated videos & guides
              </p>
            </div>
          </button>
        </section>
      </div>

      {/* Verified Strengths Summary */}
      {verifiedRecord && (
        <section className="glass-panel rounded-[24px] p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-semibold text-white">
                Verified Psychometric Intelligence
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                {verifiedRecord.title} · v{verifiedRecord.version} · Certified immutable record
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('compass')}
              className="text-xs font-medium text-sky-300 hover:text-sky-200 flex items-center gap-1 whitespace-nowrap"
            >
              <span>Inspect full immutable report</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          <PsychometricProfileChart dimensions={verifiedRecord.dimensions} />
        </section>
      )}
    </div>
  );
}
