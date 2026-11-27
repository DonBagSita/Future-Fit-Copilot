import React, { useState } from 'react';
import {
  Check,
  Copy,
  Plus,
  QrCode,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { apiRequest } from '../../api';
import type { TeacherInvitation, UserAccount } from '../../types';

interface TeacherInvitationsScreenProps {
  teacher: UserAccount;
  invitations: TeacherInvitation[];
  onUpdated: () => void;
}

/**
 * Deterministic visual QR matrix derived from the invite code string
 */
function InviteQrSvg({ code }: { code: string }) {
  const cells = 9;
  const bits: boolean[] = [];
  for (let i = 0; i < cells * cells; i++) {
    const ch = code.charCodeAt(i % code.length) || 65;
    bits.push(((ch + i * 7) % 3) !== 0);
  }
  return (
    <svg
      viewBox="0 0 90 90"
      className="w-24 h-24 rounded-xl bg-white p-1.5 shrink-0"
      role="img"
      aria-label={`QR code for ${code}`}
    >
      {bits.map((on, idx) => {
        const x = (idx % cells) * 10;
        const y = Math.floor(idx / cells) * 10;
        return on ? (
          <rect key={idx} x={x} y={y} width="9" height="9" rx="1.5" fill="#090E23" />
        ) : null;
      })}
    </svg>
  );
}

export function TeacherInvitationsScreen({
  teacher,
  invitations,
  onUpdated,
}: TeacherInvitationsScreenProps) {
  const [className, setClassName] = useState('Grade 10B — Computer Studies');
  const [scopeType, setScopeType] = useState<'class' | 'learner'>('class');
  const [expiresInDays, setExpiresInDays] = useState(7);
  const [maxUses, setMaxUses] = useState(35);
  const [creating, setCreating] = useState(false);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  async function handleCopy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedCode(text);
      setTimeout(() => setCopiedCode(null), 2000);
    } catch {
      // Ignore clipboard restriction
    }
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!className.trim() || creating) return;
    setCreating(true);
    try {
      await apiRequest('/api/teachers/invitations', {
        method: 'POST',
        body: JSON.stringify({
          className,
          scopeType,
          expiresInDays,
          maxUses,
        }),
      });
      onUpdated();
    } finally {
      setCreating(false);
    }
  }

  async function handleRevoke(id: string) {
    await apiRequest(`/api/teachers/invitations/${id}`, { method: 'DELETE' });
    onUpdated();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold text-white">
          Educator Identity & Scoped Invitations
        </h1>
        <p className="mt-1 text-sm text-slate-300">
          Generate time-limited, school-scoped invitation codes to connect learners safely (ADR-003).
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* M-TCH-01: Permanent Educator ID Card + Security Notice */}
        <section className="lg:col-span-5 space-y-4">
          <div className="rounded-[24px] p-6 bg-gradient-to-br from-[#17244B] via-[#121C44] to-[#0D1330] border border-sky-400/35 space-y-4 shadow-xl">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-sky-300">
                Permanent Teacher ID
              </span>
              <span className="text-xs font-medium text-emerald-300 inline-flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                Verified
              </span>
            </div>

            <div className="flex items-center justify-between gap-3">
              <p className="font-mono text-2xl sm:text-3xl font-bold tracking-wider text-white">
                {teacher.teacherCode || 'TCH-482910'}
              </p>
              <button
                type="button"
                onClick={() => handleCopy(teacher.teacherCode || 'TCH-482910')}
                aria-label="Copy Teacher ID"
                className="min-h-[42px] px-3 rounded-xl glass-panel-soft text-xs font-medium text-sky-200 flex items-center gap-1.5"
              >
                {copiedCode === (teacher.teacherCode || 'TCH-482910') ? (
                  <Check className="w-3.5 h-3.5 text-emerald-300" aria-hidden="true" />
                ) : (
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>Copy</span>
              </button>
            </div>

            <div className="pt-3 border-t border-indigo-400/20 text-xs text-slate-300 space-y-1">
              <p>
                Ms. {teacher.firstName} {teacher.surname} · {teacher.schoolName}
              </p>
              <p className="text-slate-400">
                Permanent Teacher IDs identify your educator profile. Always issue scoped invitations below to connect learners.
              </p>
            </div>
          </div>

          {/* M-TCH-02: Generate Scoped Invitation Form */}
          <form onSubmit={handleCreate} className="glass-panel rounded-[24px] p-6 space-y-4">
            <h2 className="font-display text-lg font-semibold text-white">
              Generate Scoped Invitation
            </h2>

            <div className="flex items-center gap-1 p-1 rounded-xl bg-[#090E23]/75 border border-indigo-400/20">
              {(['class', 'learner'] as const).map((sc) => (
                <button
                  key={sc}
                  type="button"
                  onClick={() => setScopeType(sc)}
                  className={`flex-1 min-h-[38px] rounded-lg text-xs font-medium capitalize ${
                    scopeType === sc
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {sc === 'class' ? 'Class / Cohort' : 'Single Learner'}
                </button>
              ))}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Class or Cohort Name
              </label>
              <input
                type="text"
                value={className}
                onChange={(e) => setClassName(e.target.value)}
                className="w-full min-h-[44px] px-4 rounded-xl bg-[#090E23]/80 border border-indigo-400/25 text-sm text-white focus:outline-none focus:border-sky-400"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Expires In
                </label>
                <select
                  value={expiresInDays}
                  onChange={(e) => setExpiresInDays(Number(e.target.value))}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-[#090E23]/80 border border-indigo-400/25 text-sm text-white"
                >
                  <option value={1}>24 Hours</option>
                  <option value={7}>7 Days</option>
                  <option value={30}>30 Days</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Max Uses
                </label>
                <input
                  type="number"
                  min={1}
                  max={200}
                  value={maxUses}
                  onChange={(e) => setMaxUses(Number(e.target.value))}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-[#090E23]/80 border border-indigo-400/25 font-mono text-sm text-white"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={creating || !className.trim()}
              className="w-full min-h-[46px] rounded-xl cta-gradient text-sm font-semibold text-white flex items-center justify-center gap-2"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>{creating ? 'Generating...' : 'Create Scoped Invitation'}</span>
            </button>
          </form>
        </section>

        {/* Active & Past Invitations List */}
        <section className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-lg font-semibold text-white">
              Issued Learner Invitations
            </h2>
            <span className="text-xs text-slate-400">
              Redeemable during Learner Onboarding
            </span>
          </div>

          {invitations.map((inv) => (
            <div
              key={inv.id}
              className="glass-panel rounded-[22px] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-5"
            >
              <div className="flex items-center gap-4">
                <InviteQrSvg code={inv.inviteCode} />
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs text-slate-400">
                    <QrCode className="w-3.5 h-3.5 text-sky-300" aria-hidden="true" />
                    <span>{inv.scopeType === 'class' ? 'Class Scope' : 'Learner Scope'}</span>
                    <span aria-hidden="true">·</span>
                    <span
                      className={
                        inv.status === 'active'
                          ? 'text-emerald-300 font-medium'
                          : 'text-rose-300 font-medium'
                      }
                    >
                      {inv.status}
                    </span>
                  </div>
                  <p className="font-mono text-xl font-bold text-white">
                    {inv.inviteCode}
                  </p>
                  <p className="text-sm text-slate-200">{inv.className}</p>
                  <p className="text-xs font-mono tabular-nums text-slate-400">
                    {inv.usesCount} / {inv.maxUses} used · Expires{' '}
                    {new Date(inv.expiresAt).toLocaleDateString()}
                  </p>
                </div>
              </div>

              <div className="flex sm:flex-col gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleCopy(inv.inviteCode)}
                  className="min-h-[42px] px-4 rounded-xl glass-panel-soft text-xs font-medium text-sky-200 flex items-center justify-center gap-1.5"
                >
                  {copiedCode === inv.inviteCode ? (
                    <Check className="w-3.5 h-3.5 text-emerald-300" aria-hidden="true" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span>{copiedCode === inv.inviteCode ? 'Copied' : 'Copy Code'}</span>
                </button>

                {inv.status === 'active' && (
                  <button
                    type="button"
                    onClick={() => handleRevoke(inv.id)}
                    className="min-h-[42px] px-4 rounded-xl bg-rose-500/12 border border-rose-400/25 text-xs font-medium text-rose-200 hover:bg-rose-500/20 flex items-center justify-center gap-1.5"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Revoke</span>
                  </button>
                )}
              </div>
            </div>
          ))}
        </section>
      </div>
    </div>
  );
}
