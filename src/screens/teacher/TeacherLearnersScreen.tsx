import React, { useState } from 'react';
import {
  CheckCircle2,
  Lock,
  Search,
  Send,
  ShieldCheck,
  X,
} from 'lucide-react';
import { apiRequest } from '../../api';
import { PsychometricProfileChart } from '../../components/PsychometricProfileChart';
import type { TeacherCohortLearner } from '../../types';

interface TeacherLearnersScreenProps {
  cohort: TeacherCohortLearner[];
  onCohortUpdated: () => void;
}

export function TeacherLearnersScreen({
  cohort,
  onCohortUpdated,
}: TeacherLearnersScreenProps) {
  const [search, setSearch] = useState('');
  const [stageFilter, setStageFilter] = useState<string>('all');
  const [selectedLearnerId, setSelectedLearnerId] = useState<string | null>(
    cohort[0]?.id ?? null
  );
  const [busyId, setBusyId] = useState<string | null>(null);
  const [activityTitle, setActivityTitle] = useState('');
  const [activityDueDays, setActivityDueDays] = useState(7);
  const [assigning, setAssigning] = useState(false);
  const [assignNotice, setAssignNotice] = useState<string | null>(null);

  const stages = Array.from(new Set(cohort.map((c) => c.learningStage)));

  const filtered = cohort.filter((l) => {
    const matchesSearch =
      !search.trim() ||
      l.fullName.toLowerCase().includes(search.trim().toLowerCase()) ||
      (l.learnerUpi ?? '').toLowerCase().includes(search.trim().toLowerCase());
    const matchesStage =
      stageFilter === 'all' || l.learningStage === stageFilter;
    return matchesSearch && matchesStage;
  });

  const selectedLearner =
    filtered.find((l) => l.id === selectedLearnerId) ?? filtered[0] ?? null;

  async function handleLinkDecision(
    learnerId: string,
    decision: 'active' | 'rejected'
  ) {
    setBusyId(learnerId);
    try {
      await apiRequest(`/api/teacher/learners/${learnerId}/approve-link`, {
        method: 'POST',
        body: JSON.stringify({ decision }),
      });
      onCohortUpdated();
    } finally {
      setBusyId(null);
    }
  }

  async function handleAssignActivity(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedLearner || !activityTitle.trim() || assigning) return;
    setAssigning(true);
    setAssignNotice(null);
    try {
      await apiRequest(`/api/teacher/learners/${selectedLearner.id}/assign-activity`, {
        method: 'POST',
        body: JSON.stringify({
          title: activityTitle.trim(),
          dueDays: activityDueDays,
          category: 'Differentiated Activity',
        }),
      });
      setAssignNotice(
        `Sent "${activityTitle.trim()}" to ${selectedLearner.fullName}'s Learner Compass roadmap.`
      );
      setActivityTitle('');
      onCohortUpdated();
    } finally {
      setAssigning(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold text-white">
          Assigned Learners & Insights
        </h1>
        <p className="mt-1 text-sm text-slate-300">
          Showing only learners linked within your verified school · Psychometric insights follow live Kenya DPA 2019 consent toggles.
        </p>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search learner name or UPI..."
            className="w-full min-h-[46px] pl-10 pr-4 rounded-xl bg-[#090E23]/80 border border-indigo-400/25 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-sky-400"
          />
        </div>

        <div className="flex items-center gap-1 p-1 rounded-xl bg-[#0B112B]/85 border border-indigo-400/20 overflow-x-auto">
          <button
            type="button"
            onClick={() => setStageFilter('all')}
            className={`min-h-[38px] px-3.5 rounded-lg text-xs font-medium whitespace-nowrap ${
              stageFilter === 'all'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            All Classes
          </button>
          {stages.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStageFilter(st)}
              className={`min-h-[38px] px-3.5 rounded-lg text-xs font-medium whitespace-nowrap ${
                stageFilter === st
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* 2-Column Split: Roster List + Read-Only Insight Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-5 space-y-3">
          {filtered.length === 0 ? (
            <div className="glass-panel rounded-[20px] p-6 text-sm text-slate-300">
              No assigned learners match your filter.
            </div>
          ) : (
            filtered.map((learner) => {
              const isSelected = selectedLearner?.id === learner.id;
              return (
                <div
                  key={learner.id}
                  className={`rounded-[20px] p-4 border transition-colors ${
                    isSelected
                      ? 'bg-sky-500/14 border-sky-400/60'
                      : 'glass-panel border-indigo-400/20'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setSelectedLearnerId(learner.id)}
                    className="w-full text-left flex items-start justify-between gap-3"
                  >
                    <div>
                      <p className="font-display text-base font-semibold text-white">
                        {learner.fullName}
                      </p>
                      <p className="text-xs text-slate-400 mt-0.5">
                        {learner.learningStage} ·{' '}
                        <span className="font-mono">{learner.learnerUpi}</span>
                      </p>
                    </div>
                    <span
                      className={`text-xs font-medium shrink-0 ${
                        !learner.consentAllowed
                          ? 'text-amber-300'
                          : learner.insights
                          ? 'text-emerald-300'
                          : 'text-slate-400'
                      }`}
                    >
                      {!learner.consentAllowed
                        ? 'Consent Restricted'
                        : learner.insights
                        ? 'Verified'
                        : 'Pending Report'}
                    </span>
                  </button>

                  {learner.linkStatus === 'pending' && (
                    <div className="mt-3 pt-3 border-t border-indigo-400/15 flex items-center justify-between gap-2">
                      <span className="text-xs text-amber-200">
                        Link confirmation needed
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={busyId === learner.id}
                          onClick={() => handleLinkDecision(learner.id, 'active')}
                          className="min-h-[36px] px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white"
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          disabled={busyId === learner.id}
                          onClick={() => handleLinkDecision(learner.id, 'rejected')}
                          aria-label={`Decline ${learner.fullName}`}
                          className="min-h-[36px] px-2.5 rounded-lg glass-panel-soft text-xs text-slate-300"
                        >
                          <X className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </section>

        {/* Right Insight Detail Panel */}
        <section className="lg:col-span-7 glass-panel rounded-[24px] p-6 space-y-5">
          {!selectedLearner ? (
            <p className="text-sm text-slate-400">
              Select a learner to view authorized insights.
            </p>
          ) : !selectedLearner.consentAllowed ? (
            <div className="p-6 rounded-2xl bg-amber-500/10 border border-amber-400/30 space-y-3">
              <div className="flex items-center gap-2.5 text-amber-300">
                <Lock className="w-5 h-5 shrink-0" aria-hidden="true" />
                <h2 className="font-display text-lg font-semibold">
                  Consent Restricted — Summary Only
                </h2>
              </div>
              <p className="text-sm text-slate-200">
                {selectedLearner.fullName} ({selectedLearner.learningStage}) has paused{' '}
                <span className="font-mono text-amber-200">teacher_insight_sharing</span>{' '}
                under Kenya Data Protection Act 2019 controls. Psychometric scores and roadmap details are hidden until consent is restored.
              </p>
            </div>
          ) : !selectedLearner.insights ? (
            <div className="p-6 rounded-2xl glass-panel-soft space-y-2">
              <h2 className="font-display text-lg font-semibold text-white">
                {selectedLearner.fullName}
              </h2>
              <p className="text-sm text-slate-300">
                This learner has not yet linked or verified a psychometric assessment report.
              </p>
            </div>
          ) : (
            <>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-indigo-400/15">
                <div>
                  <h2 className="font-display text-xl font-semibold text-white">
                    {selectedLearner.fullName}
                  </h2>
                  <p className="text-xs text-slate-300 mt-0.5">
                    {selectedLearner.insights.reportTitle} · v{selectedLearner.insights.version} · Read-Only
                  </p>
                </div>
                <div className="flex items-center gap-2 text-xs font-medium text-emerald-300">
                  <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Roadmap {selectedLearner.roadmapPct ?? 0}% Complete</span>
                </div>
              </div>

              <PsychometricProfileChart
                dimensions={selectedLearner.insights.dimensions}
                compact
              />

              {selectedLearner.linkStatus === 'active' && (
                <form
                  onSubmit={handleAssignActivity}
                  className="pt-4 border-t border-indigo-400/15 space-y-3"
                >
                  <p className="font-display text-sm font-semibold text-white">
                    Assign Targeted Milestone to {selectedLearner.fullName}
                  </p>
                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <input
                      type="text"
                      value={activityTitle}
                      onChange={(e) => setActivityTitle(e.target.value)}
                      placeholder="e.g., Prepare 3-minute architecture pitch for STEM club"
                      className="flex-1 min-h-[44px] px-4 rounded-xl bg-[#090E23]/80 border border-indigo-400/25 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
                    />
                    <select
                      value={activityDueDays}
                      onChange={(e) => setActivityDueDays(Number(e.target.value))}
                      aria-label="Due days"
                      className="min-h-[44px] px-3 rounded-xl bg-[#090E23]/80 border border-indigo-400/25 text-xs text-white"
                    >
                      <option value={3}>3 days</option>
                      <option value={7}>7 days</option>
                      <option value={14}>14 days</option>
                    </select>
                    <button
                      type="submit"
                      disabled={assigning || !activityTitle.trim()}
                      className="min-h-[44px] px-4 rounded-xl cta-gradient text-xs font-semibold text-white flex items-center justify-center gap-1.5 whitespace-nowrap disabled:opacity-50"
                    >
                      <Send className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{assigning ? 'Sending...' : 'Send Milestone'}</span>
                    </button>
                  </div>
                  {assignNotice && (
                    <p className="text-xs text-emerald-300">{assignNotice}</p>
                  )}
                </form>
              )}

              <p className="text-xs text-slate-400 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
                <span>
                  Educators view authorized insights read-only; original psychometric records remain immutable.
                </span>
              </p>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
