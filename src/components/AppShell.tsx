import React from 'react';
import {
  Bell,
  Compass,
  Home,
  LogOut,
  Map as MapIcon,
  ShieldCheck,
  User,
} from 'lucide-react';
import type { AppTab, UserAccount } from '../types';
import { ResilientImage } from './ResilientImage';

export const EMBLEM_SRC = '/src/assets/images/learner_compass_emblem_1795036741970.jpg';
export const AVATAR_SRC = '/src/assets/images/learner_3d_avatar_1795036741726.jpg';
export const MOUNTAIN_SRC = '/src/assets/images/roadmap_mountain_peak_1795036743364.jpg';

interface AppShellProps {
  user: UserAccount;
  activeTab: AppTab;
  unreadNotifications: number;
  onSelectTab: (tab: AppTab) => void;
  onOpenNotifications: () => void;
  onOpenPrivacy: () => void;
  onSignOut: () => void;
  children: React.ReactNode;
}

export function AppShell({
  user,
  activeTab,
  unreadNotifications,
  onSelectTab,
  onOpenNotifications,
  onOpenPrivacy,
  onSignOut,
  children,
}: AppShellProps) {
  const navItems: Array<{
    id: AppTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'compass', label: 'Compass', icon: Compass },
    { id: 'buddy', label: 'Buddy AI', icon: Compass },
    { id: 'roadmap', label: 'Roadmap', icon: MapIcon },
    { id: 'profile', label: 'Profile', icon: User },
  ];

  return (
    <div className="min-h-screen aurora-canvas text-white flex flex-col lg:flex-row">
      {/* Desktop Left Navigation Rail */}
      <aside className="hidden lg:flex lg:w-72 lg:flex-col lg:fixed lg:inset-y-0 border-r border-indigo-400/15 bg-[#0B112B]/85 backdrop-blur-xl z-30">
        <div className="px-6 py-6 flex items-center gap-3 border-b border-indigo-400/15">
          <ResilientImage
            src={EMBLEM_SRC}
            alt="Future Fit emblem"
            className="w-10 h-10 rounded-xl object-cover border border-sky-400/30 shrink-0"
          />
          <span className="font-display text-lg font-semibold tracking-tight text-white whitespace-nowrap shrink-0">
            Learner Compass
          </span>
        </div>

        <nav className="flex-1 px-4 py-6 space-y-1.5" aria-label="Primary navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            const isBuddy = item.id === 'buddy';
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`w-full min-h-[46px] px-4 rounded-xl flex items-center gap-3 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-sky-400 ${
                  isActive
                    ? isBuddy
                      ? 'cta-gradient text-white'
                      : 'bg-sky-500/18 text-sky-200 border border-sky-400/30'
                    : 'text-slate-300 hover:bg-white/5 hover:text-white'
                }`}
              >
                {isBuddy ? (
                  <ResilientImage
                    src={EMBLEM_SRC}
                    alt=""
                    className="w-5 h-5 rounded-full object-cover shrink-0"
                  />
                ) : (
                  <Icon className="w-5 h-5 shrink-0" aria-hidden="true" />
                )}
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-indigo-400/15 space-y-2">
          <button
            type="button"
            onClick={onOpenPrivacy}
            className="w-full min-h-[44px] px-3.5 rounded-xl flex items-center gap-2.5 text-xs font-medium text-emerald-300 bg-emerald-500/10 border border-emerald-400/20 hover:bg-emerald-500/15 transition-colors whitespace-nowrap"
          >
            <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Kenya DPA Privacy Controls</span>
          </button>

          <div className="flex items-center justify-between gap-2 px-2 py-2">
            <div className="min-w-0">
              <p className="text-sm font-medium text-white truncate">
                {user.firstName} {user.surname}
              </p>
              <p className="text-xs text-slate-400 truncate">
                {user.learningStage} · {user.schoolName || 'School Pending'}
              </p>
            </div>
            <button
              type="button"
              onClick={onSignOut}
              title="Switch account or sign out"
              aria-label="Sign out"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-300 hover:text-white hover:bg-white/10 transition-colors shrink-0"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Responsive Content Column */}
      <div className="flex-1 lg:pl-72 flex flex-col min-h-screen">
        {/* Top Bar (Strictly 3 zones: Brand title — Section links/context — Primary action) */}
        <header className="sticky top-0 z-20 h-[56px] px-4 lg:px-8 flex items-center justify-between gap-8 bg-[#090E23]/80 backdrop-blur-md border-b border-indigo-400/15">
          <div className="flex items-center gap-2.5 lg:hidden">
            <ResilientImage
              src={EMBLEM_SRC}
              alt="Future Fit"
              className="w-8 h-8 rounded-lg object-cover border border-sky-400/30 shrink-0"
            />
            <span className="font-display text-base font-semibold text-white whitespace-nowrap shrink-0">
              Learner Compass
            </span>
          </div>

          <div className="hidden lg:flex items-center gap-6 text-sm font-medium text-slate-300">
            <button
              type="button"
              onClick={() => onSelectTab('home')}
              className={`hover:text-white transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'home' ? 'text-sky-300' : ''
              }`}
            >
              Overview
            </button>
            <button
              type="button"
              onClick={() => onSelectTab('compass')}
              className={`hover:text-white transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'compass' ? 'text-sky-300' : ''
              }`}
            >
              Assessments
            </button>
            <button
              type="button"
              onClick={() => onSelectTab('roadmap')}
              className={`hover:text-white transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'roadmap' ? 'text-sky-300' : ''
              }`}
            >
              Roadmap
            </button>
            <button
              type="button"
              onClick={onOpenPrivacy}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Privacy
            </button>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenNotifications}
              aria-label="Notifications"
              className="relative min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-200 hover:bg-white/10 transition-colors whitespace-nowrap shrink-0"
            >
              <Bell className="w-5 h-5" aria-hidden="true" />
              {unreadNotifications > 0 && (
                <span className="sr-only">{unreadNotifications} unread notifications</span>
              )}
              {unreadNotifications > 0 && (
                <span className="absolute top-2.5 right-2.5 text-[10px] font-mono font-semibold text-sky-300">
                  {unreadNotifications}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={onSignOut}
              className="lg:hidden min-h-[44px] px-3 rounded-xl text-xs font-medium text-slate-200 bg-white/5 border border-indigo-400/20 hover:bg-white/10 whitespace-nowrap shrink-0"
            >
              Switch
            </button>
          </div>
        </header>

        {/* Scrollable Content */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-28 lg:pb-10">
          {children}
        </main>
      </div>

      {/* Mobile Floating Capsule Bottom Bar (<= 15% viewport height, >= 44px touch targets) */}
      <nav
        aria-label="Mobile bottom navigation"
        className="lg:hidden fixed bottom-3 left-3 right-3 z-40 h-[66px] rounded-[28px] glass-panel px-2 flex items-center justify-around shadow-2xl"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;

          if (item.id === 'buddy') {
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab('buddy')}
                aria-label="Buddy AI"
                className="relative -mt-6 flex flex-col items-center justify-center min-w-[60px] min-h-[56px] focus-visible:outline-2 focus-visible:outline-sky-400"
              >
                <span
                  className={`w-14 h-14 rounded-full p-0.5 flex items-center justify-center transition-transform ${
                    isActive
                      ? 'cta-gradient scale-105 ring-2 ring-sky-300/70'
                      : 'bg-gradient-to-br from-violet-600 to-blue-600 border border-sky-400/50'
                  }`}
                >
                  <ResilientImage
                    src={EMBLEM_SRC}
                    alt="Buddy AI"
                    className="w-full h-full rounded-full object-cover"
                  />
                </span>
                <span
                  className={`mt-0.5 text-[10px] font-medium whitespace-nowrap ${
                    isActive ? 'text-sky-300' : 'text-slate-300'
                  }`}
                >
                  Buddy AI
                </span>
              </button>
            );
          }

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className="min-h-[44px] min-w-[52px] flex flex-col items-center justify-center gap-1 rounded-xl transition-colors focus-visible:outline-2 focus-visible:outline-sky-400"
            >
              <Icon
                className={`w-5 h-5 ${
                  isActive ? 'text-sky-300' : 'text-slate-400'
                }`}
                aria-hidden="true"
              />
              <span
                className={`text-[10px] font-medium whitespace-nowrap ${
                  isActive ? 'text-sky-300' : 'text-slate-400'
                }`}
              >
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
