import React, { useState } from 'react';
import {
  ArrowRight,
  Building2,
  Eye,
  EyeOff,
  GraduationCap,
  Lock,
  Sparkles,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { apiRequest, setStoredToken } from '../api';
import { AVATAR_SRC, EMBLEM_SRC } from '../components/AppShell';
import { ResilientImage } from '../components/ResilientImage';
import type { UserAccount } from '../types';

interface AuthEntryScreenProps {
  onAuthenticated: (user: UserAccount) => void;
}

export function AuthEntryScreen({ onAuthenticated }: AuthEntryScreenProps) {
  const [mode, setMode] = useState<'welcome' | 'signin' | 'register'>('welcome');
  const [identifier, setIdentifier] = useState('alex.kamau@greenwood.synth.ke');
  const [password, setPassword] = useState('FutureFitDemo!2026');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleDemoEnter(
    demoMode: 'verified' | 'teacher' | 'parent' | 'school_admin' | 'new_onboarding'
  ) {
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<{ token: string; user: UserAccount }>(
        '/api/auth/demo-session',
        {
          method: 'POST',
          body: JSON.stringify({ mode: demoMode }),
        }
      );
      setStoredToken(res.token);
      onAuthenticated(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to start session');
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      if (mode === 'register') {
        const res = await apiRequest<{ token: string; user: UserAccount }>(
          '/api/auth/register',
          {
            method: 'POST',
            body: JSON.stringify({
              email: identifier.includes('@') ? identifier : undefined,
              phoneE164: identifier.includes('@') ? undefined : identifier,
              password,
            }),
          }
        );
        setStoredToken(res.token);
        onAuthenticated(res.user);
      } else {
        const res = await apiRequest<{ token: string; user: UserAccount }>(
          '/api/auth/login',
          {
            method: 'POST',
            body: JSON.stringify({ identifier, password }),
          }
        );
        setStoredToken(res.token);
        onAuthenticated(res.user);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen aurora-canvas text-white flex flex-col justify-center px-4 py-8 sm:px-6 lg:px-8">
      <div className="w-full max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        {/* Left Hero Column — Matches Attached Screens 1 & 3 */}
        <section className="lg:col-span-7 glass-panel rounded-[24px] p-6 sm:p-10 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-3">
              <ResilientImage
                src={EMBLEM_SRC}
                alt="Future Fit Learning Solutions emblem"
                className="w-12 h-12 rounded-2xl object-cover border border-sky-400/30 shrink-0"
              />
              <div>
                <p className="font-display text-lg font-semibold tracking-tight text-white">
                  Future Fit Learning Solutions
                </p>
                <p className="text-xs text-slate-300">
                  Learner Compass &amp; Teacher Catalyst · Verified Psychometric Guidance
                </p>
              </div>
            </div>

            <div className="mt-8 grid grid-cols-1 sm:grid-cols-12 gap-6 items-center">
              <div className="sm:col-span-7 space-y-4">
                <h1 className="font-display text-3xl sm:text-4xl font-semibold leading-tight text-white">
                  Your Future Starts Here
                </h1>
                <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                  Connect your verified school record, explore immutable psychometric strengths, and collaborate across Learner Compass and Teacher Catalyst under Kenya DPA 2019 privacy safeguards.
                </p>
              </div>
              <div className="sm:col-span-5 flex justify-center">
                <ResilientImage
                  src={AVATAR_SRC}
                  alt="Kenyan secondary school learner"
                  className="w-40 h-40 sm:w-44 sm:h-44 rounded-3xl object-cover border border-sky-400/25 shadow-2xl"
                />
              </div>
            </div>
          </div>

          <div className="mt-8 pt-6 border-t border-indigo-400/15 space-y-3">
            <p className="text-xs text-slate-400">
              Explore connected Future Fit workspaces in the Greenwood High School sandbox
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                disabled={loading}
                onClick={() => handleDemoEnter('verified')}
                className="min-h-[48px] px-4 py-3 rounded-xl cta-gradient text-sm font-semibold text-white flex items-center justify-center gap-2 transition-transform active:scale-[0.99] whitespace-nowrap"
              >
                <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Alex Kamau · Learner</span>
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={() => handleDemoEnter('teacher')}
                className="min-h-[48px] px-4 py-3 rounded-xl bg-indigo-500/20 border border-sky-400/35 hover:bg-indigo-500/30 text-sm font-semibold text-white flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
              >
                <GraduationCap className="w-4 h-4 text-sky-300 shrink-0" aria-hidden="true" />
                <span>Ms. Achieng · Teacher</span>
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={() => handleDemoEnter('parent')}
                className="min-h-[46px] px-4 py-2.5 rounded-xl glass-panel-soft hover:bg-white/10 text-xs sm:text-sm font-medium text-slate-100 flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
              >
                <UserCheck className="w-4 h-4 text-emerald-300 shrink-0" aria-hidden="true" />
                <span>Samuel Kamau · Parent</span>
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={() => handleDemoEnter('school_admin')}
                className="min-h-[46px] px-4 py-2.5 rounded-xl glass-panel-soft hover:bg-white/10 text-xs sm:text-sm font-medium text-slate-100 flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
              >
                <Building2 className="w-4 h-4 text-amber-300 shrink-0" aria-hidden="true" />
                <span>Mr. Omondi · School Admin</span>
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={() => handleDemoEnter('new_onboarding')}
                className="sm:col-span-2 min-h-[46px] px-4 py-2.5 rounded-xl bg-[#090E23]/65 border border-indigo-400/20 hover:border-sky-400/45 text-xs sm:text-sm font-medium text-sky-200 flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
              >
                <UserPlus className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Start Unified Onboarding Flow</span>
              </button>
            </div>
          </div>
        </section>

        {/* Right Sign-In / Create Account Card — Matches Attached Screen 2 */}
        <section className="lg:col-span-5 glass-panel rounded-[24px] p-6 sm:p-8 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-4 mb-6">
              <h2 className="font-display text-xl font-semibold text-white">
                {mode === 'register' ? 'Create Your Account' : 'Welcome Back'}
              </h2>
              <div className="flex items-center gap-1 p-1 rounded-xl bg-[#090E23]/70 border border-indigo-400/15">
                <button
                  type="button"
                  onClick={() => {
                    setMode('signin');
                    setError(null);
                  }}
                  className={`min-h-[36px] px-3 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                    mode !== 'register'
                      ? 'bg-indigo-600/80 text-white'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('register');
                    setIdentifier('');
                    setPassword('');
                    setError(null);
                  }}
                  className={`min-h-[36px] px-3 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                    mode === 'register'
                      ? 'bg-indigo-600/80 text-white'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Register
                </button>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="auth-identifier"
                  className="block text-xs font-medium text-slate-300 mb-1.5"
                >
                  Email or Phone Number
                </label>
                <input
                  id="auth-identifier"
                  type="text"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="learner@school.ke or +2547..."
                  className="w-full min-h-[46px] px-4 rounded-xl bg-[#090E23]/75 border border-indigo-400/25 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
                />
              </div>

              <div>
                <label
                  htmlFor="auth-password"
                  className="block text-xs font-medium text-slate-300 mb-1.5"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="w-full min-h-[46px] pl-4 pr-12 rounded-xl bg-[#090E23]/75 border border-indigo-400/25 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-1 top-1/2 -translate-y-1/2 min-h-[40px] min-w-[40px] flex items-center justify-center text-slate-400 hover:text-white"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Eye className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>
                </div>

                {mode === 'register' && password.length > 0 && (() => {
                  let score = 0;
                  if (password.length >= 6) score += 1;
                  if (password.length >= 10) score += 1;
                  if (/[A-Z]/.test(password) && /[0-9]/.test(password)) score += 1;
                  if (/[^A-Za-z0-9]/.test(password)) score += 1;
                  const label =
                    password.length < 6
                      ? 'Too short'
                      : score <= 1
                      ? 'Weak'
                      : score === 2
                      ? 'Fair'
                      : score === 3
                      ? 'Strong'
                      : 'Very strong';
                  const barColor =
                    password.length < 6 || score <= 1
                      ? 'bg-rose-400'
                      : score === 2
                      ? 'bg-amber-400'
                      : score === 3
                      ? 'bg-sky-400'
                      : 'bg-emerald-400';
                  const textColor =
                    password.length < 6 || score <= 1
                      ? 'text-rose-300'
                      : score === 2
                      ? 'text-amber-300'
                      : score === 3
                      ? 'text-sky-300'
                      : 'text-emerald-300';
                  return (
                    <div className="mt-2.5 space-y-1.5">
                      <div className="grid grid-cols-4 gap-1.5" aria-hidden="true">
                        {[1, 2, 3, 4].map((seg) => (
                          <div
                            key={seg}
                            className={`h-1.5 rounded-full transition-colors ${
                              seg <= score ? barColor : 'bg-indigo-950'
                            }`}
                          />
                        ))}
                      </div>
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-slate-400">
                          Use 8+ chars with uppercase, number &amp; symbol
                        </span>
                        <span className={`font-medium ${textColor}`}>{label}</span>
                      </div>
                    </div>
                  );
                })()}
              </div>

              {error && (
                <div
                  role="alert"
                  className="p-3 rounded-xl bg-rose-500/15 border border-rose-400/30 text-xs text-rose-200"
                >
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full min-h-[48px] px-5 rounded-xl cta-gradient text-sm font-semibold text-white flex items-center justify-center gap-2 transition-transform active:scale-[0.99]"
              >
                <span>
                  {loading
                    ? 'Connecting...'
                    : mode === 'register'
                    ? 'Create Account & Verify'
                    : 'Sign In'}
                </span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </form>
          </div>

          <div className="mt-6 pt-4 border-t border-indigo-400/15 flex items-center gap-2 text-xs text-slate-400">
            <Lock className="w-3.5 h-3.5 text-emerald-400 shrink-0" aria-hidden="true" />
            <span>
              Synthetic cohort sandbox · Kenya Data Protection Act 2019 safeguards enabled
            </span>
          </div>
        </section>
      </div>
    </div>
  );
}
