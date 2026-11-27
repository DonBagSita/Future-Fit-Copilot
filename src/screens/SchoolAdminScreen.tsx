import { useState } from 'react';
import {
  Building2,
  Check,
  FileCheck2,
  Lock,
  LogOut,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { apiRequest } from '../api';
import { EMBLEM_SRC } from '../components/AppShell';
import { ResilientImage } from '../components/ResilientImage';
import type { SchoolAdminDashboardPayload } from '../types';

interface SchoolAdminScreenProps {
  data: SchoolAdminDashboardPayload;
  onUpdated: () => void;
  onSignOut: () => void;
}

type AdminSection = 'certifications' | 'memberships' | 'roster' | 'audit';

export function SchoolAdminScreen({
  data,
  onUpdated,
  onSignOut,
}: SchoolAdminScreenProps) {
  const [section, setSection] = useState<AdminSection>('certifications');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function handleCertifyAssessment(
    assessmentId: string,
    decision: 'verified' | 'rejected'
  ) {
    setBusyId(assessmentId);
    setNotice(null);
    try {
      await apiRequest(`/api/school-admin/assessments/${assessmentId}/certify`, {
        method: 'POST',
        body: JSON.stringify({ decision }),
      });
      setNotice(
        decision === 'verified'
          ? 'Assessment certified (ADR-002) and learner notified in Learner Compass.'
          : 'Uploaded assessment returned for resubmission and logged to audit trail.'
      );
      onUpdated();
    } finally {
      setBusyId(null);
    }
  }

  async function handleApproveMembership(userId: string) {
    setBusyId(userId);
    setNotice(null);
    try {
      await apiRequest(`/api/school-admin/users/${userId}/verify-membership`, {
        method: 'POST',
        body: JSON.stringify({}),
      });
      setNotice(
        'School membership and UPI status verified (ADR-001). Workspace access unlocked.'
      );
      onUpdated();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="min-h-screen aurora-canvas text-white flex flex-col">
      {/* Compact 3-zone Top Header */}
      <header className="sticky top-0 z-30 border-b border-indigo-400/15 bg-[#090E23]/88 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
          <div className="flex items-center gap-3 min-w-0">
            <ResilientImage
              src={EMBLEM_SRC}
              alt="Future Fit emblem"
              className="w-9 h-9 rounded-xl object-cover border border-sky-400/30 shrink-0"
            />
            <span className="font-display text-base sm:text-lg font-semibold text-white whitespace-nowrap shrink-0">
              School Nexus
            </span>
          </div>

          <p className="hidden md:block text-xs text-slate-300 truncate">
            {data.school.name} ({data.school.schoolCode}) · {data.admin.firstName}{' '}
            {data.admin.surname}
          </p>

          <button
            type="button"
            onClick={onSignOut}
            className="min-h-[42px] px-4 rounded-xl glass-panel-soft text-xs font-medium text-slate-200 hover:text-white flex items-center gap-2 whitespace-nowrap shrink-0"
          >
            <LogOut className="w-4 h-4" aria-hidden="true" />
            <span>Switch Account</span>
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-white">
            {data.school.name} Governance Console
          </h1>
          <p className="mt-1 text-sm text-slate-300">
            {data.school.county} · {data.school.schoolType} · Institutional verification &amp; ADR-002 human report certification.
          </p>
        </div>

        {/* 4-Column Operational KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              label: 'Pending Report Certifications',
              value: data.stats.pendingCertifications,
              accent: data.stats.pendingCertifications > 0 ? 'text-amber-300' : 'text-emerald-300',
              sub: 'ADR-002 Human Gate',
            },
            {
              label: 'Pending School Approvals',
              value: data.stats.pendingMemberships,
              accent: data.stats.pendingMemberships > 0 ? 'text-amber-300' : 'text-emerald-300',
              sub: 'ADR-001 Membership / UPI',
            },
            {
              label: 'Enrolled Learners',
              value: data.stats.totalLearners,
              accent: 'text-sky-300',
              sub: 'Operational Roster',
            },
            {
              label: 'Verified Educators',
              value: data.stats.totalTeachers,
              accent: 'text-emerald-300',
              sub: 'Teacher Catalyst',
            },
          ].map((stat) => (
            <div key={stat.label} className="glass-panel rounded-[20px] p-5 space-y-1">
              <p className="text-xs text-slate-400">{stat.label}</p>
              <p className={`font-display text-2xl sm:text-3xl font-bold tabular-nums ${stat.accent}`}>
                {stat.value}
              </p>
              <p className="text-xs text-slate-400">{stat.sub}</p>
            </div>
          ))}
        </div>

        {notice && (
          <div className="p-4 rounded-2xl bg-emerald-500/15 border border-emerald-400/35 text-sm text-emerald-200">
            {notice}
          </div>
        )}

        {/* Section Tabs */}
        <div className="flex items-center gap-1 p-1 rounded-2xl bg-[#0B112B]/85 border border-indigo-400/20 overflow-x-auto">
          {(
            [
              {
                id: 'certifications',
                label: `Report Certification (${data.pendingAssessments.length})`,
              },
              {
                id: 'memberships',
                label: `Membership & UPI (${data.pendingMemberships.length})`,
              },
              { id: 'roster', label: 'School Roster' },
              { id: 'audit', label: 'Audit Trail' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSection(tab.id)}
              className={`min-h-[42px] px-4 rounded-xl text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                section === tab.id
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* TAB 1: ADR-002 Human Certification Queue */}
        {section === 'certifications' && (
          <section className="space-y-4">
            <div className="p-4 rounded-2xl glass-panel-soft flex items-center gap-3 text-xs text-slate-300">
              <FileCheck2 className="w-4 h-4 text-sky-300 shrink-0" aria-hidden="true" />
              <span>
                Uploaded PDF, JPG, and PNG reports never self-certify. Verify SHA-256 provenance and UPI alignment before approving into a learner’s verified intelligence profile.
              </span>
            </div>

            {data.pendingAssessments.length === 0 ? (
              <div className="glass-panel rounded-[22px] p-6 text-sm text-slate-300">
                All uploaded assessment reports at {data.school.name} have been reviewed.
              </div>
            ) : (
              data.pendingAssessments.map((item) => (
                <article
                  key={item.id}
                  className="glass-panel rounded-[22px] p-6 space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div>
                      <p className="text-xs text-amber-300 font-medium">
                        Pending Human Certification · v{item.version} · {item.learnerName} ({item.learnerUpi})
                      </p>
                      <h2 className="mt-1 font-display text-lg font-semibold text-white">
                        {item.title}
                      </h2>
                      <p className="mt-1 text-xs font-mono text-slate-400 break-all">
                        SHA-256: {item.sha256Hash}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={busyId === item.id}
                        onClick={() => handleCertifyAssessment(item.id, 'verified')}
                        className="min-h-[42px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white flex items-center gap-1.5 whitespace-nowrap"
                      >
                        <Check className="w-4 h-4" aria-hidden="true" />
                        <span>Certify Report</span>
                      </button>
                      <button
                        type="button"
                        disabled={busyId === item.id}
                        onClick={() => handleCertifyAssessment(item.id, 'rejected')}
                        className="min-h-[42px] px-4 rounded-xl bg-rose-500/15 border border-rose-400/30 text-xs font-medium text-rose-200 hover:bg-rose-500/25 flex items-center gap-1.5 whitespace-nowrap"
                      >
                        <X className="w-4 h-4" aria-hidden="true" />
                        <span>Reject</span>
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-indigo-400/15">
                    {item.dimensions.map((d) => (
                      <div key={d.id} className="p-3.5 rounded-xl glass-panel-soft">
                        <p className="text-xs text-slate-400 capitalize">
                          {d.dimensionType.replace('_', ' ')}
                        </p>
                        <p className="text-sm font-medium text-white">{d.displayLabel}</p>
                        <p className="text-xs font-mono tabular-nums text-sky-300 mt-0.5">
                          {d.scoreNumeric}/100 · {d.scoreBand}
                        </p>
                      </div>
                    ))}
                  </div>
                </article>
              ))
            )}
          </section>
        )}

        {/* TAB 2: ADR-001 Membership & UPI Queue */}
        {section === 'memberships' && (
          <section className="space-y-4">
            {data.pendingMemberships.length === 0 ? (
              <div className="glass-panel rounded-[22px] p-6 text-sm text-slate-300">
                No pending school membership or school-assisted UPI verification requests.
              </div>
            ) : (
              data.pendingMemberships.map((member) => (
                <div
                  key={member.id}
                  className="glass-panel rounded-[22px] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <p className="font-display text-base font-semibold text-white">
                      {member.fullName}
                    </p>
                    <p className="text-xs text-slate-300 capitalize">
                      {member.role?.replace('_', ' ')} · {member.learningStage} · School:{' '}
                      <span className="text-amber-300">{member.schoolStatus}</span> · UPI:{' '}
                      <span className="font-mono text-sky-300">
                        {member.learnerUpi || 'N/A'} ({member.upiStatus})
                      </span>
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={busyId === member.id}
                    onClick={() => handleApproveMembership(member.id)}
                    className="min-h-[44px] px-4 rounded-xl cta-gradient text-xs font-semibold text-white flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
                  >
                    <Building2 className="w-4 h-4" aria-hidden="true" />
                    <span>Verify Membership &amp; UPI</span>
                  </button>
                </div>
              ))
            )}
          </section>
        )}

        {/* TAB 3: Operational Roster (Zero Unconsented Psychometric Exposure) */}
        {section === 'roster' && (
          <section className="glass-panel rounded-[24px] p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Users className="w-5 h-5 text-sky-300" aria-hidden="true" />
                <h2 className="font-display text-lg font-semibold text-white">
                  Operational School Roster
                </h2>
              </div>
              <p className="text-xs text-emerald-300 flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Psychometric scores isolated per Kenya DPA 2019</span>
              </p>
            </div>

            <div className="divide-y divide-indigo-400/15">
              {data.rosterSummary.map((row) => (
                <div
                  key={row.id}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div>
                    <p className="text-sm font-semibold text-white">{row.fullName}</p>
                    <p className="text-xs text-slate-400 capitalize">
                      {row.role} · {row.learningStage} ·{' '}
                      <span className="font-mono text-sky-300">
                        {row.identifier || 'Pending ID'}
                      </span>
                    </p>
                  </div>
                  <span className="text-xs font-medium text-emerald-300 capitalize">
                    School {row.schoolStatus} · ID {row.verificationStatus || 'verified'}
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* TAB 4: Institutional Audit Stream */}
        {section === 'audit' && (
          <section className="glass-panel rounded-[24px] p-6 space-y-4">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-emerald-400" aria-hidden="true" />
              <h2 className="font-display text-lg font-semibold text-white">
                Immutable School Governance Audit Log
              </h2>
            </div>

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
                  <div className="text-right shrink-0">
                    <span
                      className={`font-semibold uppercase ${
                        log.decision === 'deny'
                          ? 'text-rose-300'
                          : log.decision === 'allow'
                          ? 'text-emerald-300'
                          : 'text-sky-300'
                      }`}
                    >
                      {log.decision}
                    </span>
                    <p className="font-mono text-slate-500">
                      {new Date(log.occurredAt).toLocaleTimeString()}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
