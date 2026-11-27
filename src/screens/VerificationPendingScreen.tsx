import { Building2, Clock, RefreshCw, ShieldCheck } from 'lucide-react';
import { EMBLEM_SRC } from '../components/AppShell';
import { ResilientImage } from '../components/ResilientImage';
import type { UserAccount } from '../types';

interface VerificationPendingScreenProps {
  user: UserAccount;
  banner: string | null;
  onRefresh: () => void;
  onSignOut: () => void;
}

export function VerificationPendingScreen({
  user,
  banner,
  onRefresh,
  onSignOut,
}: VerificationPendingScreenProps) {
  return (
    <div className="min-h-screen aurora-canvas text-white flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-xl glass-panel rounded-[24px] p-6 sm:p-8 space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <ResilientImage
              src={EMBLEM_SRC}
              alt="Future Fit emblem"
              className="w-10 h-10 rounded-xl object-cover border border-sky-400/30"
            />
            <span className="font-display text-base font-semibold text-white">
              School Nexus Verification Gate
            </span>
          </div>
          <button
            type="button"
            onClick={onSignOut}
            className="min-h-[40px] px-3 rounded-xl glass-panel-soft text-xs font-medium text-slate-300 hover:text-white whitespace-nowrap"
          >
            Switch Account
          </button>
        </div>

        <div className="p-5 rounded-2xl bg-amber-500/12 border border-amber-400/30 space-y-2.5">
          <div className="flex items-center gap-2.5 text-amber-300">
            <Clock className="w-5 h-5 shrink-0" aria-hidden="true" />
            <h1 className="font-display text-xl font-semibold text-white">
              School Verification Pending
            </h1>
          </div>
          <p className="text-sm text-slate-200 leading-relaxed">
            {banner ||
              'Your school membership request is queued for confirmation by a School Nexus Administrator.'}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
          <div className="p-4 rounded-2xl glass-panel-soft space-y-1">
            <p className="text-xs text-slate-400 flex items-center gap-1.5">
              <Building2 className="w-3.5 h-3.5 text-sky-300" aria-hidden="true" />
              <span>Requested School</span>
            </p>
            <p className="font-medium text-white">{user.schoolName || 'School Nexus'}</p>
            <p className="text-xs text-amber-300">Status: {user.schoolStatus}</p>
          </div>
          <div className="p-4 rounded-2xl glass-panel-soft space-y-1">
            <p className="text-xs text-slate-400 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
              <span>Account Profile</span>
            </p>
            <p className="font-medium text-white">
              {user.firstName} {user.surname}
            </p>
            <p className="text-xs text-slate-300 capitalize">
              {user.role?.replace('_', ' ')} · {user.learnerUpi || user.teacherCode || 'ID Pending'}
            </p>
          </div>
        </div>

        <p className="text-xs text-slate-400 leading-relaxed">
          To test instant approval in this sandbox, switch to{' '}
          <span className="text-sky-300 font-medium">Mr. David Omondi (School Admin)</span>{' '}
          on the sign-in screen and approve this membership in School Nexus.
        </p>

        <button
          type="button"
          onClick={onRefresh}
          className="w-full min-h-[48px] rounded-xl cta-gradient text-sm font-semibold text-white flex items-center justify-center gap-2"
        >
          <RefreshCw className="w-4 h-4" aria-hidden="true" />
          <span>Check Verification Status</span>
        </button>
      </div>
    </div>
  );
}
