import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Circle,
  Cpu,
  Plus,
  Sparkles,
  Target,
  Zap,
} from 'lucide-react';
import { apiRequest } from '../api';
import { AlgorithmLearningModule } from '../components/AlgorithmLearningModule';
import { MOUNTAIN_SRC } from '../components/AppShell';
import { ResilientImage } from '../components/ResilientImage';
import type { RoadmapMilestone } from '../types';

interface RoadmapScreenProps {
  onMilestoneChanged: () => void;
}

export function RoadmapScreen({ onMilestoneChanged }: RoadmapScreenProps) {
  const [careerGoal, setCareerGoal] = useState('Software Engineering');
  const [progressPct, setProgressPct] = useState(0);
  const [statusLabel, setStatusLabel] = useState('On Track');
  const [milestones, setMilestones] = useState<RoadmapMilestone[]>([]);
  const [newTitle, setNewTitle] = useState('');
  const [adding, setAdding] = useState(false);
  const [milestoneTab, setMilestoneTab] = useState<'all' | 'upcoming' | 'completed'>('all');
  const [showAlgorithmModule, setShowAlgorithmModule] = useState(false);

  async function loadRoadmap() {
    const res = await apiRequest<{
      careerGoal: string;
      progressPct: number;
      statusLabel: string;
      milestones: RoadmapMilestone[];
    }>('/api/learner/roadmap');
    setCareerGoal(res.careerGoal);
    setProgressPct(res.progressPct);
    setStatusLabel(res.statusLabel);
    setMilestones(res.milestones);
  }

  useEffect(() => {
    loadRoadmap();
  }, []);

  async function toggleMilestone(id: string) {
    await apiRequest(`/api/learner/roadmap/milestones/${id}`, {
      method: 'PATCH',
    });
    await loadRoadmap();
    onMilestoneChanged();
  }

  async function handleAddMilestone(e: React.FormEvent) {
    e.preventDefault();
    if (!newTitle.trim() || adding) return;
    setAdding(true);
    try {
      await apiRequest('/api/learner/roadmap/milestones', {
        method: 'POST',
        body: JSON.stringify({
          title: newTitle.trim(),
          dueDays: 10,
          category: careerGoal,
        }),
      });
      setNewTitle('');
      await loadRoadmap();
      onMilestoneChanged();
    } finally {
      setAdding(false);
    }
  }

  if (showAlgorithmModule) {
    return (
      <AlgorithmLearningModule
        onClose={() => setShowAlgorithmModule(false)}
        onMilestonePinned={() => {
          loadRoadmap();
          onMilestoneChanged();
        }}
      />
    );
  }

  const completedCount = milestones.filter((m) => m.isCompleted).length;
  const upcomingCount = milestones.length - completedCount;
  const nextMilestone = milestones.find((m) => !m.isCompleted) ?? null;
  const filteredMilestones = milestones.filter((m) => {
    if (milestoneTab === 'upcoming') return !m.isCompleted;
    if (milestoneTab === 'completed') return m.isCompleted;
    return true;
  });

  // SVG progress ring math (radius = 34, circumference ≈ 213.6)
  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (progressPct / 100) * circumference;

  return (
    <div className="space-y-6">
      {/* Mountain Summit Hero Card with Interactive Circular Progress Dial */}
      <section className="relative overflow-hidden rounded-[24px] border border-indigo-400/25 min-h-[228px] flex items-end">
        <ResilientImage
          src={MOUNTAIN_SRC}
          alt="Learning journey mountain peak"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#090E23] via-[#090E23]/72 to-[#090E23]/25"
        />
        <div className="relative z-10 w-full p-6 sm:p-8 flex flex-col sm:flex-row sm:items-end justify-between gap-5">
          <div>
            <p className="text-xs font-medium text-emerald-300">
              {statusLabel} · Career Goal
            </p>
            <h1 className="mt-1 font-display text-2xl sm:text-3xl font-semibold text-white">
              My Roadmap: {careerGoal}
            </h1>
            <p className="mt-1 text-sm text-slate-300">
              Track personal goals, interactive skill tracks, teacher activities, and human-approved Buddy AI milestones.
            </p>
          </div>

          <div className="glass-panel rounded-2xl px-4 py-3 flex items-center gap-3.5 shrink-0">
            <div className="relative w-20 h-20 flex items-center justify-center">
              <svg className="w-20 h-20 -rotate-90" viewBox="0 0 80 80" aria-hidden="true">
                <circle
                  cx="40"
                  cy="40"
                  r={radius}
                  fill="none"
                  stroke="rgba(129,140,248,0.2)"
                  strokeWidth="6"
                />
                <circle
                  cx="40"
                  cy="40"
                  r={radius}
                  fill="none"
                  stroke="#38BDF8"
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={dashOffset}
                  className="transition-all duration-500"
                />
              </svg>
              <span className="absolute font-display text-lg font-bold tabular-nums text-white">
                {progressPct}%
              </span>
            </div>
            <div className="text-left">
              <p className="text-xs font-semibold text-white">Journey Progress</p>
              <p className="text-xs font-mono tabular-nums text-slate-300 mt-0.5">
                {completedCount} / {milestones.length} Done
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Interactive Track + Next Milestone Spotlight */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <section className="lg:col-span-7 glass-panel rounded-[22px] p-5 sm:p-6 border border-sky-400/30 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-mono text-sky-300 inline-flex items-center gap-1.5">
                <Cpu className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Interactive Skill Track · 4 Units</span>
              </span>
              <span className="font-mono text-emerald-300 inline-flex items-center gap-1">
                <Zap className="w-3.5 h-3.5" aria-hidden="true" />
                <span>+15 XP Sprint</span>
              </span>
            </div>
            <h2 className="font-display text-lg sm:text-xl font-semibold text-white">
              Master Algorithm Logic &amp; Big-O Foundations
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Step through Insertion Sort traces, inspect the interactive Unit 2 Hash Engine memory table, and pass the 3-question Big-O sprint to pin a certified milestone to your roadmap.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setShowAlgorithmModule(true)}
              className="min-h-[44px] px-5 rounded-xl cta-gradient text-xs sm:text-sm font-semibold text-white inline-flex items-center gap-2 whitespace-nowrap"
            >
              <span>Launch Interactive Module</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </section>

        <section className="lg:col-span-5 glass-panel rounded-[22px] p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <p className="text-xs font-medium text-violet-300 inline-flex items-center gap-1.5">
              <Target className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Next Priority Milestone</span>
            </p>
            {nextMilestone ? (
              <>
                <h2 className="font-display text-base sm:text-lg font-semibold text-white">
                  {nextMilestone.title}
                </h2>
                <p className="text-xs text-slate-300">
                  {nextMilestone.category} · Due in {nextMilestone.dueDays} days
                </p>
              </>
            ) : (
              <>
                <h2 className="font-display text-base sm:text-lg font-semibold text-emerald-200">
                  All current milestones completed!
                </h2>
                <p className="text-xs text-slate-300">
                  Add a personal goal below or ask Buddy AI to propose your next sprint.
                </p>
              </>
            )}
          </div>
          {nextMilestone && (
            <button
              type="button"
              onClick={() => toggleMilestone(nextMilestone.id)}
              className="w-full min-h-[44px] px-4 rounded-xl glass-panel-soft hover:border-emerald-400/50 text-xs font-semibold text-emerald-200 inline-flex items-center justify-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Mark Next Milestone Complete</span>
            </button>
          )}
        </section>
      </div>

      {/* Add Custom Milestone */}
      <form
        onSubmit={handleAddMilestone}
        className="glass-panel rounded-2xl p-3 flex flex-col sm:flex-row gap-3"
      >
        <input
          type="text"
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
          placeholder="Add a personal study milestone (e.g., Explore universities in Nairobi)..."
          className="flex-1 min-h-[44px] px-4 rounded-xl bg-[#090E23]/75 border border-indigo-400/20 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-sky-400"
        />
        <button
          type="submit"
          disabled={adding || !newTitle.trim()}
          className="min-h-[44px] px-5 rounded-xl cta-gradient text-sm font-semibold text-white flex items-center justify-center gap-2 disabled:opacity-45 whitespace-nowrap"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Add Milestone</span>
        </button>
      </form>

      {/* Interactive Checklist with Upcoming / Completed Filter */}
      <section className="glass-panel rounded-[24px] p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="font-display text-lg font-semibold text-white">
            Milestones &amp; Upcoming Activities
          </h2>
          <div className="flex items-center gap-1 p-1 rounded-xl bg-[#090E23]/80 border border-indigo-400/20 self-start">
            {(
              [
                { id: 'all', label: `All (${milestones.length})` },
                { id: 'upcoming', label: `Upcoming (${upcomingCount})` },
                { id: 'completed', label: `Completed (${completedCount})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setMilestoneTab(tab.id)}
                className={`min-h-[36px] px-3 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                  milestoneTab === tab.id
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {filteredMilestones.length === 0 ? (
          <p className="text-sm text-slate-400 py-4 text-center">
            No milestones in this view yet.
          </p>
        ) : (
          <div className="space-y-3">
            {filteredMilestones.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => toggleMilestone(m.id)}
                className="w-full min-h-[60px] p-4 rounded-2xl glass-panel-soft hover:border-sky-400/40 transition-colors flex items-center justify-between gap-4 text-left"
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  {m.isCompleted ? (
                    <CheckCircle2
                      className="w-5 h-5 text-emerald-400 mt-0.5 shrink-0"
                      aria-hidden="true"
                    />
                  ) : (
                    <Circle
                      className="w-5 h-5 text-slate-400 mt-0.5 shrink-0"
                      aria-hidden="true"
                    />
                  )}
                  <div className="min-w-0">
                    <p
                      className={`text-sm font-medium ${
                        m.isCompleted ? 'line-through text-slate-400' : 'text-white'
                      }`}
                    >
                      {m.title}
                    </p>
                    <p className="text-xs text-slate-400 mt-0.5 flex flex-wrap items-center gap-1.5">
                      <span>{m.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {m.isCompleted ? 'Completed' : `Due in ${m.dueDays} days`}
                      </span>
                      {m.sourceType === 'buddy_ai_approved' && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-sky-300 inline-flex items-center gap-1">
                            <Sparkles className="w-3 h-3" aria-hidden="true" />
                            Buddy AI Approved
                          </span>
                        </>
                      )}
                    </p>
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

