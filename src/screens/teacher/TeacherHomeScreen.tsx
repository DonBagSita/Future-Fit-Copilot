import {
  ArrowRight,
  CheckCircle2,
  QrCode,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { EMBLEM_SRC } from '../../components/AppShell';
import { ResilientImage } from '../../components/ResilientImage';
import { TEACHER_AVATAR_SRC } from '../../components/TeacherShell';
import type { TeacherDashboardPayload, TeacherTab } from '../../types';

interface TeacherHomeScreenProps {
  data: TeacherDashboardPayload;
  onSelectTab: (tab: TeacherTab) => void;
}

export function TeacherHomeScreen({
  data,
  onSelectTab,
}: TeacherHomeScreenProps) {
  const { teacher, totalConnected, pendingLinks, consentAuthorizedCount, consentRestrictedCount } = data;
  const totalCohort = totalConnected + pendingLinks;
  const connectedRatio =
    totalCohort > 0 ? Math.round((totalConnected / totalCohort) * 100) : 0;

  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (connectedRatio / 100) * circumference;

  return (
    <div className="space-y-6">
      {/* Greeting Header (M-TCH-03) */}
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-white">
            Good morning, Ms. {teacher.surname || teacher.firstName}
          </h1>
          <p className="mt-1 text-sm text-slate-300">
            {teacher.schoolName || 'School Nexus'} ·{' '}
            <span className="font-mono text-sky-300">
              {teacher.teacherCode || 'TCH-PENDING'}
            </span>
          </p>
        </div>
        <button
          type="button"
          onClick={() => onSelectTab('profile')}
          aria-label="Open educator profile"
          className="shrink-0 rounded-2xl focus-visible:outline-2 focus-visible:outline-sky-400"
        >
          <ResilientImage
            src={TEACHER_AVATAR_SRC}
            alt={`${teacher.firstName} educator avatar`}
            className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl object-cover border border-sky-400/35"
          />
        </button>
      </div>

      {/* Main Responsive Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Hero Cohort Status Card */}
        <section className="lg:col-span-7 glass-panel rounded-[24px] p-6 sm:p-7 flex flex-col justify-between">
          <div className="flex flex-col sm:flex-row sm:items-center gap-6">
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
                  {totalConnected}/{totalCohort}
                </span>
                <span className="text-[11px] font-medium text-emerald-300">
                  Connected
                </span>
              </div>
            </div>

            <div className="space-y-1.5">
              <p className="text-xs font-medium text-emerald-300 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>
                  {consentAuthorizedCount} learner profiles shared under Kenya DPA consent
                </span>
              </p>
              <h2 className="font-display text-xl font-semibold text-white">
                {teacher.teacherDesignation || 'STEM & Career Guidance Cohort'}
              </h2>
              <p className="text-xs text-slate-300">
                {consentRestrictedCount > 0
                  ? `${consentRestrictedCount} learner currently consent-restricted (basic enrollment only)`
                  : 'All connected learners have active insight sharing'}
              </p>
            </div>
          </div>

          <div className="mt-6 pt-5 border-t border-indigo-400/15 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="text-xs font-medium text-slate-400">Pending Confirmations</p>
              <p className="text-sm font-medium text-white mt-0.5">
                {pendingLinks > 0
                  ? `${pendingLinks} learner link request awaiting your confirmation`
                  : 'All school learner links are up to date'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onSelectTab('copilot')}
              className="min-h-[44px] px-5 rounded-xl cta-gradient text-sm font-semibold text-white flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
            >
              <ResilientImage
                src={EMBLEM_SRC}
                alt=""
                className="w-5 h-5 rounded-full object-cover"
              />
              <span>Ask Teacher Copilot</span>
            </button>
          </div>
        </section>

        {/* 2x2 Action Tiles */}
        <section className="lg:col-span-5 grid grid-cols-2 gap-4">
          <button
            type="button"
            onClick={() => onSelectTab('learners')}
            className="glass-panel rounded-[20px] p-5 text-left hover:border-sky-400/45 transition-colors flex flex-col justify-between min-h-[126px]"
          >
            <Users className="w-6 h-6 text-sky-300" aria-hidden="true" />
            <div>
              <p className="font-display text-base font-semibold text-white">
                Assigned Learners
              </p>
              <p className="text-xs text-slate-300 mt-0.5">
                {totalConnected} active · {pendingLinks} pending
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onSelectTab('copilot')}
            className="glass-panel rounded-[20px] p-5 text-left hover:border-sky-400/45 transition-colors flex flex-col justify-between min-h-[126px]"
          >
            <Sparkles className="w-6 h-6 text-violet-300" aria-hidden="true" />
            <div>
              <p className="font-display text-base font-semibold text-white">
                Class Insights
              </p>
              <p className="text-xs text-slate-300 mt-0.5">
                Plan differentiated tasks
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onSelectTab('invitations')}
            className="glass-panel rounded-[20px] p-5 text-left hover:border-sky-400/45 transition-colors flex flex-col justify-between min-h-[126px]"
          >
            <QrCode className="w-6 h-6 text-emerald-300" aria-hidden="true" />
            <div>
              <p className="font-display text-base font-semibold text-white">
                Create Invitation
              </p>
              <p className="text-xs text-slate-300 mt-0.5">
                {data.activeInvitationsCount} active code(s)
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onSelectTab('profile')}
            className="glass-panel rounded-[20px] p-5 text-left hover:border-sky-400/45 transition-colors flex flex-col justify-between min-h-[126px]"
          >
            <ShieldCheck className="w-6 h-6 text-amber-300" aria-hidden="true" />
            <div>
              <p className="font-display text-base font-semibold text-white">
                Educator Identity
              </p>
              <p className="text-xs font-mono text-sky-300 mt-0.5">
                {teacher.teacherCode}
              </p>
            </div>
          </button>
        </section>
      </div>

      {/* Cohort Snapshot + Consented Strengths Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-7 glass-panel rounded-[24px] p-6">
          <div className="flex items-center justify-between gap-4 mb-4">
            <h2 className="font-display text-lg font-semibold text-white">
              Connected Learners Snapshot
            </h2>
            <button
              type="button"
              onClick={() => onSelectTab('learners')}
              className="text-xs font-medium text-sky-300 hover:text-sky-200 flex items-center gap-1 whitespace-nowrap"
            >
              <span>Open Learner Roster</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {data.cohort.map((learner) => (
              <button
                key={learner.id}
                type="button"
                onClick={() => onSelectTab('learners')}
                className="p-4 rounded-2xl glass-panel-soft hover:border-sky-400/45 transition-colors text-left space-y-1.5"
              >
                <p className="text-sm font-semibold text-white">{learner.fullName}</p>
                <p className="text-xs text-slate-400">
                  {learner.learningStage} · {learner.linkStatus === 'active' ? 'Linked' : 'Pending'}
                </p>
                <p className="text-xs font-medium pt-1">
                  {!learner.consentAllowed ? (
                    <span className="text-amber-300">Consent Restricted — Summary Only</span>
                  ) : learner.insights ? (
                    <span className="text-emerald-300">
                      Insights Shared · {learner.roadmapPct ?? 0}% Roadmap
                    </span>
                  ) : (
                    <span className="text-slate-300">Assessment Pending</span>
                  )}
                </p>
              </button>
            ))}
          </div>
        </section>

        <section className="lg:col-span-5 glass-panel rounded-[24px] p-6 space-y-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-white">
              Consented Cohort Strengths
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Aggregated strictly from {consentAuthorizedCount} consented learner profile(s)
            </p>
          </div>

          <div className="space-y-3">
            {data.cohort
              .filter((l) => l.consentAllowed && l.insights)
              .flatMap((l) =>
                (l.insights?.dimensions ?? [])
                  .filter((d) => d.dimensionType === 'strength' || d.dimensionType === 'development_area')
                  .slice(0, 2)
                  .map((d) => ({ learnerName: l.fullName, dim: d }))
              )
              .slice(0, 4)
              .map(({ learnerName, dim }) => (
                <div key={`${learnerName}-${dim.id}`} className="space-y-1">
                  <div className="flex items-baseline justify-between gap-2 text-xs">
                    <span className="text-slate-200 font-medium truncate">
                      {dim.displayLabel} · <span className="text-slate-400">{learnerName}</span>
                    </span>
                    <span className="font-mono tabular-nums text-sky-300 shrink-0">
                      {dim.scoreNumeric}/100
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-indigo-950 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        dim.dimensionType === 'development_area'
                          ? 'bg-amber-400'
                          : 'bg-gradient-to-r from-emerald-400 to-sky-400'
                      }`}
                      style={{ width: `${dim.scoreNumeric}%` }}
                    />
                  </div>
                </div>
              ))}
          </div>
        </section>
      </div>
    </div>
  );
}
