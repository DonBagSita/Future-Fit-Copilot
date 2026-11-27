import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Bell,
  Building2,
  CheckCircle2,
  Download,
  HelpCircle,
  Info,
  Lock,
  ShieldCheck,
} from 'lucide-react';
import { apiRequest } from '../api';
import { AVATAR_SRC } from '../components/AppShell';
import { ResilientImage } from '../components/ResilientImage';
import type {
  AuditLogEntry,
  ConsentState,
  NotificationItem,
  ProfileSubView,
  UserAccount,
} from '../types';

interface ProfilePrivacyScreenProps {
  user: UserAccount;
  initialView?: ProfileSubView;
  onConsentChanged: () => void;
  onOpenAssessmentHistory: () => void;
  onSignOut: () => void;
}

export function ProfilePrivacyScreen({
  user,
  initialView = 'overview',
  onConsentChanged,
  onOpenAssessmentHistory,
  onSignOut,
}: ProfilePrivacyScreenProps) {
  const [view, setView] = useState<ProfileSubView>(initialView);
  const [consent, setConsent] = useState<ConsentState | null>(null);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [exportStatus, setExportStatus] = useState<string | null>(null);
  const [inviteCodeInput, setInviteCodeInput] = useState('');
  const [inviteFeedback, setInviteFeedback] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);
  const [linkingTeacher, setLinkingTeacher] = useState(false);
  const [showCoreExplainer, setShowCoreExplainer] = useState(false);

  useEffect(() => {
    setView(initialView);
  }, [initialView]);

  async function loadPrivacy() {
    const res = await apiRequest<{
      consent: ConsentState;
      auditLogs: AuditLogEntry[];
    }>('/api/settings/privacy');
    setConsent(res.consent);
    setAuditLogs(res.auditLogs);
  }

  async function loadNotifications() {
    const res = await apiRequest<{ notifications: NotificationItem[] }>(
      '/api/notifications'
    );
    setNotifications(res.notifications);
  }

  useEffect(() => {
    if (view === 'privacy') loadPrivacy();
    if (view === 'notifications') loadNotifications();
  }, [view]);

  async function toggleConsent(
    key:
      | 'psychometric_assessment'
      | 'teacher_insight_sharing'
      | 'guardian_visibility'
      | 'buddy_ai_guidance',
    value: boolean
  ) {
    const res = await apiRequest<{ consent: ConsentState }>(
      '/api/settings/privacy',
      {
        method: 'PUT',
        body: JSON.stringify({ [key]: value }),
      }
    );
    setConsent(res.consent);
    await loadPrivacy();
    onConsentChanged();
  }

  async function handleExportData() {
    const payload = await apiRequest<Record<string, unknown>>(
      '/api/settings/export-data'
    );
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `futurefit-kenya-dpa-export-${user.firstName.toLowerCase()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setExportStatus('Personal data archive downloaded and logged to audit trail.');
    await loadPrivacy();
  }

  if (view === 'privacy') {
    return (
      <div className="space-y-6">
        <button
          type="button"
          onClick={() => setView('overview')}
          className="min-h-[44px] px-3 rounded-xl glass-panel-soft text-sm text-slate-200 inline-flex items-center gap-2"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to Profile</span>
        </button>

        <section className="glass-panel rounded-[24px] p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="font-display text-2xl font-semibold text-white">
                Settings & Kenya DPA 2019 Privacy
              </h1>
              <p className="mt-1 text-sm text-slate-300">
                Manage granular consent permissions and inspect immutable governance audit records.
              </p>
            </div>
            <button
              type="button"
              onClick={handleExportData}
              className="min-h-[44px] px-4 rounded-xl glass-panel-soft text-xs font-semibold text-sky-200 flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              <span>Export My Data</span>
            </button>
          </div>

          {exportStatus && (
            <p className="text-xs text-emerald-300">{exportStatus}</p>
          )}

          {user.isMinor && (
            <div className="p-4 rounded-2xl bg-sky-500/10 border border-sky-400/30 flex items-start gap-3 text-xs text-slate-200">
              <ShieldCheck className="w-4 h-4 text-sky-300 mt-0.5 shrink-0" aria-hidden="true" />
              <p className="leading-relaxed">
                <span className="font-semibold text-white">Minor Protection Active (ODPC Sec 32 · Kenya DPA 2019): </span>
                Learner accounts under 18 require verified parent or legal guardian acknowledgement before external data sharing is enabled.
              </p>
            </div>
          )}

          {consent && (
            <div className="space-y-3">
              <div className="p-4 rounded-2xl bg-[#090E23]/60 border border-indigo-400/15 space-y-2.5">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <Lock className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
                    <div>
                      <p className="text-sm font-medium text-white">
                        Core Account Processing
                      </p>
                      <p className="text-xs text-slate-400">
                        Required for authentication and educational record integrity
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setShowCoreExplainer((v) => !v)}
                      className="text-xs text-sky-300 hover:text-sky-200 inline-flex items-center gap-1"
                    >
                      <Info className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Why?</span>
                    </button>
                    <span className="text-xs font-medium text-emerald-300">Always Active</span>
                  </div>
                </div>
                {showCoreExplainer && (
                  <p className="text-xs text-slate-300 pt-2 border-t border-indigo-400/15 leading-relaxed">
                    Essential processing stores your encrypted session, Learner UPI linkage, and immutable SHA-256 verification audit trail as required for academic integrity and statutory child-data protection.
                  </p>
                )}
              </div>

              {[
                {
                  key: 'buddy_ai_guidance' as const,
                  title: 'Buddy AI Personalized Guidance',
                  desc: 'Allows Buddy AI to explain verified assessment findings and propose roadmap milestones.',
                  impactOff:
                    'Buddy AI chat and personalized roadmap proposals are paused immediately until you re-enable this toggle.',
                },
                {
                  key: 'teacher_insight_sharing' as const,
                  title: 'Share Insights with Linked Teacher',
                  desc: 'Grants scoped visibility to your verified School Nexus teacher.',
                  impactOff:
                    'Your teacher can still verify your school enrollment, but your psychometric scores and roadmap insights are hidden in Teacher Catalyst.',
                },
                {
                  key: 'guardian_visibility' as const,
                  title: 'Parent / Guardian Progress Visibility',
                  desc: 'Allows verified parent or guardian accounts to view authorized insights.',
                  impactOff:
                    'Your parent or guardian portal shows only enrollment status — psychometric scores and roadmap milestones are masked.',
                },
                {
                  key: 'psychometric_assessment' as const,
                  title: 'Psychometric Assessment Processing',
                  desc: 'Enables Learner Intelligence Profile aggregation across verified versions.',
                  impactOff:
                    'Existing verified records remain preserved and immutable, but new career match recalculations are paused.',
                },
              ].map((item) => {
                const isEnabled = consent[item.key];
                return (
                  <div key={item.key} className="space-y-2">
                    <label className="p-4 rounded-2xl glass-panel-soft flex items-center justify-between gap-4 cursor-pointer">
                      <div>
                        <p className="text-sm font-medium text-white">{item.title}</p>
                        <p className="text-xs text-slate-400 mt-0.5">{item.desc}</p>
                      </div>
                      <input
                        type="checkbox"
                        checked={isEnabled}
                        onChange={(e) => toggleConsent(item.key, e.target.checked)}
                        className="w-5 h-5 accent-sky-400 shrink-0"
                      />
                    </label>
                    {!isEnabled && (
                      <div
                        role="status"
                        className="px-4 py-3 rounded-xl bg-amber-500/10 border border-amber-400/30 flex items-start gap-2.5 text-xs text-amber-100"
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
          )}
        </section>

        {/* Immutable Governance Audit Trail */}
        <section className="glass-panel rounded-[24px] p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold text-white">
            Immutable Governance Audit Log
          </h2>
          <div className="space-y-2.5">
            {auditLogs.map((log) => (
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
      </div>
    );
  }

  if (view === 'school') {
    return (
      <div className="space-y-6">
        <button
          type="button"
          onClick={() => setView('overview')}
          className="min-h-[44px] px-3 rounded-xl glass-panel-soft text-sm text-slate-200 inline-flex items-center gap-2"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to Profile</span>
        </button>

        <section className="glass-panel rounded-[24px] p-6 space-y-4">
          <h1 className="font-display text-2xl font-semibold text-white">
            My School & Verified Links
          </h1>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-2xl glass-panel-soft space-y-1">
              <p className="text-xs text-slate-400">School Nexus Membership</p>
              <p className="text-base font-semibold text-white">
                {user.schoolName || 'Not connected'}
              </p>
              <p className="text-xs text-emerald-300">Status: {user.schoolStatus}</p>
            </div>
            <div className="p-4 rounded-2xl glass-panel-soft space-y-1">
              <p className="text-xs text-slate-400">Learner UPI</p>
              <p className="font-mono text-base font-semibold text-sky-300">
                {user.learnerUpi || 'Pending'}
              </p>
              <p className="text-xs text-slate-300">
                Source: {user.upiAuthoritySource || 'N/A'} · {user.upiStatus}
              </p>
            </div>
            <div className="p-4 rounded-2xl glass-panel-soft space-y-1">
              <p className="text-xs text-slate-400">Linked Educator</p>
              <p className="text-base font-semibold text-white">
                {user.teacherName || 'Not linked'}
              </p>
              <p className="text-xs text-slate-300">
                Invite: {user.teacherLinkCode || 'None'} · {user.teacherLinkStatus}
              </p>
            </div>
            <div className="p-4 rounded-2xl glass-panel-soft space-y-1">
              <p className="text-xs text-slate-400">Verified Parent / Guardian</p>
              <p className="text-base font-semibold text-white">
                {user.guardianName || 'Not linked'}
              </p>
              <p className="text-xs text-slate-300">
                {user.isMinor ? 'Minor protection active' : 'Adult account'} · {user.guardianLinkStatus}
              </p>
            </div>
          </div>

          {/* Redeem a scoped Teacher Catalyst invitation code post-onboarding */}
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!inviteCodeInput.trim() || linkingTeacher) return;
              setLinkingTeacher(true);
              setInviteFeedback(null);
              try {
                await apiRequest('/api/learners/teacher-link', {
                  method: 'POST',
                  body: JSON.stringify({ inviteCode: inviteCodeInput.trim() }),
                });
                setInviteCodeInput('');
                setInviteFeedback({
                  type: 'ok',
                  text: 'Teacher invitation redeemed and verified against your school boundary.',
                });
                onConsentChanged();
              } catch (err) {
                setInviteFeedback({
                  type: 'err',
                  text:
                    err instanceof Error
                      ? err.message
                      : 'Unable to redeem teacher invitation code.',
                });
              } finally {
                setLinkingTeacher(false);
              }
            }}
            className="pt-4 border-t border-indigo-400/15 space-y-3"
          >
            <div>
              <h2 className="font-display text-base font-semibold text-white">
                Redeem Scoped Teacher Invitation Code
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Enter an active <span className="font-mono text-sky-300">FF-INV-*</span> code issued by an educator at {user.schoolName}.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="text"
                value={inviteCodeInput}
                onChange={(e) => setInviteCodeInput(e.target.value)}
                placeholder="FF-INV-9K4P"
                className="flex-1 min-h-[44px] px-4 rounded-xl bg-[#090E23]/80 border border-indigo-400/25 font-mono text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
              />
              <button
                type="submit"
                disabled={linkingTeacher || !inviteCodeInput.trim()}
                className="min-h-[44px] px-5 rounded-xl cta-gradient text-xs font-semibold text-white whitespace-nowrap disabled:opacity-50"
              >
                {linkingTeacher ? 'Linking...' : 'Redeem Invitation'}
              </button>
            </div>
            {inviteFeedback && (
              <p
                className={`text-xs ${
                  inviteFeedback.type === 'ok' ? 'text-emerald-300' : 'text-rose-300'
                }`}
              >
                {inviteFeedback.text}
              </p>
            )}
          </form>
        </section>
      </div>
    );
  }

  if (view === 'notifications') {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => setView('overview')}
            className="min-h-[44px] px-3 rounded-xl glass-panel-soft text-sm text-slate-200 inline-flex items-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back</span>
          </button>
          <button
            type="button"
            onClick={async () => {
              await apiRequest('/api/notifications/mark-read', { method: 'POST' });
              await loadNotifications();
              onConsentChanged();
            }}
            className="min-h-[40px] px-4 rounded-xl text-xs font-medium text-sky-300 hover:bg-white/5"
          >
            Mark all as read
          </button>
        </div>

        <section className="glass-panel rounded-[24px] p-6 space-y-3">
          <h1 className="font-display text-2xl font-semibold text-white">
            Notifications
          </h1>
          {notifications.map((n) => (
            <div
              key={n.id}
              className={`p-4 rounded-2xl border ${
                n.isRead
                  ? 'glass-panel-soft border-indigo-400/15'
                  : 'bg-sky-500/10 border-sky-400/35'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-semibold text-white">{n.title}</p>
                {!n.isRead && (
                  <span className="text-[11px] font-medium text-sky-300">New</span>
                )}
              </div>
              <p className="text-xs text-slate-300 mt-1">{n.body}</p>
            </div>
          ))}
        </section>
      </div>
    );
  }

  if (view === 'support') {
    return (
      <div className="space-y-6">
        <button
          type="button"
          onClick={() => setView('overview')}
          className="min-h-[44px] px-3 rounded-xl glass-panel-soft text-sm text-slate-200 inline-flex items-center gap-2"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back</span>
        </button>

        <section className="glass-panel rounded-[24px] p-6 space-y-4">
          <h1 className="font-display text-2xl font-semibold text-white">
            Help &amp; Support
          </h1>
          <div className="space-y-3 text-sm text-slate-300">
            <div className="p-4 rounded-2xl glass-panel-soft">
              <p className="font-semibold text-white">How do I find my Learner UPI?</p>
              <p className="mt-1 text-xs">
                Ask your school administrator in School Nexus, or choose school-assisted identification during onboarding.
              </p>
            </div>
            <div className="p-4 rounded-2xl glass-panel-soft">
              <p className="font-semibold text-white">Why can’t Buddy AI edit my assessment score?</p>
              <p className="mt-1 text-xs">
                Original psychometric assessment scores are immutable for academic integrity. Updates only happen through certified re-evaluation versions.
              </p>
            </div>
          </div>
        </section>
      </div>
    );
  }

  // Default: 9. My Profile Overview
  return (
    <div className="space-y-6">
      <section className="glass-panel rounded-[24px] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div className="flex items-center gap-4">
          <ResilientImage
            src={AVATAR_SRC}
            alt={`${user.firstName} profile avatar`}
            className="w-16 h-16 rounded-2xl object-cover border border-sky-400/35 shrink-0"
          />
          <div>
            <h1 className="font-display text-2xl font-semibold text-white">
              {user.firstName} {user.surname}
            </h1>
            <p className="text-sm text-slate-300">
              {user.learningStage} · {user.schoolName || 'School Nexus'}
            </p>
            <p className="text-xs text-emerald-300 mt-1 inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Profile Complete · {user.learnerUpi || 'UPI Pending'}</span>
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onSignOut}
          className="min-h-[44px] px-4 rounded-xl glass-panel-soft text-xs font-medium text-slate-200 hover:text-white whitespace-nowrap"
        >
          Switch Account
        </button>
      </section>

      <section className="glass-panel rounded-[24px] divide-y divide-indigo-400/15 overflow-hidden">
        {[
          {
            label: 'My School & Verified Links',
            sub: `${user.schoolName || 'Not connected'} · ${user.teacherName || 'Teacher link'}`,
            icon: Building2,
            action: () => setView('school'),
          },
          {
            label: 'Assessment History & Immutability',
            sub: 'Inspect verified report versions & provenance hashes',
            icon: CheckCircle2,
            action: onOpenAssessmentHistory,
          },
          {
            label: 'Settings & Privacy (Kenya DPA 2019)',
            sub: 'Consent toggles, data portability export, and audit log',
            icon: ShieldCheck,
            action: () => setView('privacy'),
          },
          {
            label: 'Notifications',
            sub: 'Career matches, assessment verifications, and approvals',
            icon: Bell,
            action: () => setView('notifications'),
          },
          {
            label: 'Help & Support',
            sub: 'UPI assistance, assessment integrity FAQs',
            icon: HelpCircle,
            action: () => setView('support'),
          },
        ].map((row) => {
          const Icon = row.icon;
          return (
            <button
              key={row.label}
              type="button"
              onClick={row.action}
              className="w-full min-h-[64px] px-6 py-4 flex items-center justify-between gap-4 hover:bg-white/5 transition-colors text-left"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <Icon className="w-5 h-5 text-sky-300 shrink-0" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-white">{row.label}</p>
                  <p className="text-xs text-slate-400 truncate">{row.sub}</p>
                </div>
              </div>
              <span className="text-xs text-slate-400 shrink-0">Open</span>
            </button>
          );
        })}
      </section>
    </div>
  );
}
