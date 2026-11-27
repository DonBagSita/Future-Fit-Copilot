import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  FileUp,
  Lock,
  PlayCircle,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { ApiError, apiRequest } from '../api';
import { CareerTrackCalibration } from '../components/CareerTrackCalibration';
import { PsychometricProfileChart } from '../components/PsychometricProfileChart';
import type {
  AssessmentImportJob,
  AssessmentRecord,
  LearningResource,
  UserAccount,
} from '../types';

export type CompassSubTab = 'available' | 'completed' | 'resources' | 'careers';

interface CompassScreenProps {
  user: UserAccount;
  initialSubTab?: CompassSubTab;
  onDataChanged: () => void;
}

const SESSION_QUESTIONS = [
  {
    key: 'interest',
    question: 'Which field excites you most when solving real-world problems?',
    options: [
      'Science & Technology',
      'Arts & Creativity',
      'Business & Finance',
      'Social Impact & Healthcare',
    ],
  },
  {
    key: 'style',
    question: 'How do you prefer to learn new concepts?',
    options: [
      'Hands-on Prototyping & Building',
      'Visual Diagrams & Storytelling',
      'Structured Quantitative Analysis',
      'Collaborative Group Projects',
    ],
  },
  {
    key: 'environment',
    question: 'Which collaborative environment helps you do your best work?',
    options: [
      'Small technical project teams',
      'Independent deep-focus research',
      'Community leadership & mentoring',
      'Fast-paced creative studio',
    ],
  },
  {
    key: 'goal',
    question: 'What is your top priority over the next 12 months?',
    options: [
      'Build a practical STEM portfolio',
      'Explore Kenyan & global universities',
      'Strengthen presentation & communication skills',
      'Prepare for national subject competitions',
    ],
  },
];

export function CompassScreen({
  user,
  initialSubTab = 'available',
  onDataChanged,
}: CompassScreenProps) {
  const [subTab, setSubTab] = useState<CompassSubTab>(initialSubTab);
  const [records, setRecords] = useState<AssessmentRecord[]>([]);
  const [resources, setResources] = useState<LearningResource[]>([]);
  const [resourceFilter, setResourceFilter] = useState<'all' | 'video' | 'guide'>('all');
  const [loading, setLoading] = useState(true);

  // Interactive Assessment Session (Screen 12)
  const [activeSessionTitle, setActiveSessionTitle] = useState<string | null>(null);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});

  // Official Import / Upload Modal
  const [showImportPanel, setShowImportPanel] = useState(false);
  const [importJob, setImportJob] = useState<AssessmentImportJob | null>(null);
  const [immutabilityAlert, setImmutabilityAlert] = useState<string | null>(null);

  useEffect(() => {
    setSubTab(initialSubTab);
  }, [initialSubTab]);

  async function loadAll() {
    setLoading(true);
    try {
      const [assessRes, resList] = await Promise.all([
        apiRequest<{ records: AssessmentRecord[] }>('/api/learner/assessments'),
        apiRequest<{ resources: LearningResource[] }>(
          `/api/learner/resources?type=${resourceFilter}`
        ),
      ]);
      setRecords(assessRes.records);
      setResources(resList.resources);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
  }, [resourceFilter]);

  async function handleTestImmutability(recordId: string) {
    setImmutabilityAlert(null);
    try {
      await apiRequest(`/api/assessments/${recordId}`, {
        method: 'PATCH',
        body: JSON.stringify({ scoreNumeric: 99 }),
      });
    } catch (err) {
      if (err instanceof ApiError) {
        setImmutabilityAlert(
          `Blocked (HTTP ${err.status}): ${err.message} Logged to Governance Audit Trail.`
        );
      }
    }
  }

  async function handleFinishSession() {
    if (!activeSessionTitle) return;
    await apiRequest('/api/learner/assessments/sessions', {
      method: 'POST',
      body: JSON.stringify({
        moduleTitle: activeSessionTitle,
        answers,
      }),
    });
    setActiveSessionTitle(null);
    setQuestionIndex(0);
    setAnswers({});
    setSubTab('completed');
    await loadAll();
    onDataChanged();
  }

  // Screen 12: Active Assessment Session View
  if (activeSessionTitle) {
    const currentQ = SESSION_QUESTIONS[questionIndex];
    const selectedOpt = answers[currentQ.key];
    return (
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => setActiveSessionTitle(null)}
            className="min-h-[44px] px-3 rounded-xl glass-panel-soft text-sm text-slate-200 flex items-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Exit Session</span>
          </button>
          <span className="font-mono text-sm tabular-nums text-sky-300">
            {questionIndex + 1} / {SESSION_QUESTIONS.length}
          </span>
        </div>

        <div className="h-2 w-full rounded-full bg-indigo-950 overflow-hidden">
          <div
            className="h-full cta-gradient transition-all duration-300"
            style={{
              width: `${Math.round(((questionIndex + 1) / SESSION_QUESTIONS.length) * 100)}%`,
            }}
          />
        </div>

        <div className="glass-panel rounded-[24px] p-6 sm:p-8 space-y-6">
          <div>
            <p className="text-xs font-medium text-sky-300">{activeSessionTitle}</p>
            <h1 className="mt-1 font-display text-xl sm:text-2xl font-semibold text-white">
              {currentQ.question}
            </h1>
          </div>

          <div className="space-y-3">
            {currentQ.options.map((opt) => {
              const active = selectedOpt === opt;
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() =>
                    setAnswers((prev) => ({ ...prev, [currentQ.key]: opt }))
                  }
                  className={`w-full min-h-[52px] px-5 py-3.5 rounded-2xl border text-left text-sm font-medium transition-colors flex items-center justify-between gap-3 ${
                    active
                      ? 'bg-sky-500/20 border-sky-400 text-white'
                      : 'glass-panel-soft border-indigo-400/20 text-slate-200 hover:border-indigo-300/45'
                  }`}
                >
                  <span>{opt}</span>
                  {active && (
                    <CheckCircle2 className="w-4 h-4 text-sky-300 shrink-0" aria-hidden="true" />
                  )}
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between gap-4 pt-2">
            <button
              type="button"
              disabled={questionIndex === 0}
              onClick={() => setQuestionIndex((i) => Math.max(0, i - 1))}
              className="min-h-[46px] px-5 rounded-xl glass-panel-soft text-sm font-medium text-slate-200 disabled:opacity-40"
            >
              Previous
            </button>
            {questionIndex < SESSION_QUESTIONS.length - 1 ? (
              <button
                type="button"
                disabled={!selectedOpt}
                onClick={() => setQuestionIndex((i) => i + 1)}
                className="min-h-[46px] px-6 rounded-xl cta-gradient text-sm font-semibold text-white disabled:opacity-40 flex items-center gap-2"
              >
                <span>Next</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            ) : (
              <button
                type="button"
                disabled={!selectedOpt}
                onClick={handleFinishSession}
                className="min-h-[46px] px-6 rounded-xl cta-gradient text-sm font-semibold text-white disabled:opacity-40"
              >
                Save Immutable Profile
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-white">
            Compass & Assessments
          </h1>
          <p className="mt-1 text-sm text-slate-300">
            Explore immutable psychometric insights, run discovery modules, and browse learning guides.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setShowImportPanel((v) => !v);
            setImportJob(null);
          }}
          className="min-h-[46px] px-4 rounded-xl cta-gradient text-sm font-semibold text-white flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
        >
          <FileUp className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Import Official Report</span>
        </button>
      </div>

      {/* Segmented Navigation Tabs */}
      <div className="flex items-center gap-1 p-1 rounded-2xl bg-[#0B112B]/85 border border-indigo-400/20 overflow-x-auto">
        {(
          [
            { id: 'available', label: 'Available' },
            { id: 'completed', label: 'Completed' },
            { id: 'careers', label: 'Career Explorer' },
            { id: 'resources', label: 'Learning Resources' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSubTab(tab.id)}
            className={`min-h-[42px] px-4 rounded-xl text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
              subTab === tab.id
                ? 'bg-indigo-600 text-white'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Official Import / Upload Drawer (ADR-002) */}
      {showImportPanel && (
        <div className="glass-panel rounded-[24px] p-6 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-display text-lg font-semibold text-white">
              Import or Upload Psychometric Report
            </h2>
            <button
              type="button"
              onClick={() => setShowImportPanel(false)}
              className="text-xs text-slate-300 hover:text-white"
            >
              Close
            </button>
          </div>
          {!importJob ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <button
                type="button"
                onClick={async () => {
                  const res = await apiRequest<{ job: AssessmentImportJob }>(
                    '/api/assessments/import',
                    { method: 'POST', body: JSON.stringify({}) }
                  );
                  setImportJob(res.job);
                }}
                className="p-4 rounded-2xl bg-sky-500/12 border border-sky-400/35 text-left space-y-1"
              >
                <p className="text-sm font-semibold text-white">
                  Retrieve via Verified UPI ({user.learnerUpi || 'Required'})
                </p>
                <p className="text-xs text-slate-300">
                  Direct Assessment Connector · Creates verified append-only version
                </p>
              </button>
              <button
                type="button"
                onClick={async () => {
                  const res = await apiRequest<{ job: AssessmentImportJob }>(
                    '/api/assessments/upload',
                    {
                      method: 'POST',
                      body: JSON.stringify({
                        fileName: 'term2_psychometric_scan.pdf',
                        mimeType: 'application/pdf',
                      }),
                    }
                  );
                  setImportJob(res.job);
                }}
                className="p-4 rounded-2xl glass-panel-soft text-left space-y-1"
              >
                <p className="text-sm font-semibold text-white">
                  Upload PDF / JPG / PNG Scan
                </p>
                <p className="text-xs text-slate-300">
                  Enforces mandatory human review before certification (ADR-002)
                </p>
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-sm text-sky-200">{importJob.reviewReason}</p>
              <button
                type="button"
                onClick={async () => {
                  await apiRequest(`/api/assessments/${importJob.id}/confirm`, {
                    method: 'POST',
                    body: JSON.stringify({}),
                  });
                  setShowImportPanel(false);
                  setImportJob(null);
                  setSubTab('completed');
                  await loadAll();
                  onDataChanged();
                }}
                className="min-h-[44px] px-5 rounded-xl cta-gradient text-sm font-semibold text-white"
              >
                Commit New Immutable Version
              </button>
            </div>
          )}
        </div>
      )}

      {/* TAB: Available Interactive Modules */}
      {subTab === 'available' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            {
              title: 'Career Interests',
              desc: 'Discover fields aligned with your curiosity and Kenyan university tracks.',
              duration: '4 questions · 3 min',
            },
            {
              title: 'Learning Styles',
              desc: 'Identify how you absorb technical concepts fastest.',
              duration: '4 questions · 3 min',
            },
            {
              title: 'Skills Assessment',
              desc: 'Reflect on analytical, creative, and teamwork strengths.',
              duration: '4 questions · 4 min',
            },
          ].map((mod) => (
            <div
              key={mod.title}
              className="glass-panel rounded-[20px] p-6 flex flex-col justify-between gap-5"
            >
              <div>
                <p className="text-xs text-slate-400">{mod.duration}</p>
                <h2 className="mt-1 font-display text-lg font-semibold text-white">
                  {mod.title}
                </h2>
                <p className="mt-2 text-sm text-slate-300">{mod.desc}</p>
              </div>
              <button
                type="button"
                onClick={() => setActiveSessionTitle(mod.title)}
                className="w-full min-h-[44px] rounded-xl cta-gradient text-sm font-semibold text-white"
              >
                Start Assessment
              </button>
            </div>
          ))}
        </div>
      )}

      {/* TAB: Completed Immutable Records */}
      {subTab === 'completed' && (
        <div className="space-y-4">
          {immutabilityAlert && (
            <div
              role="status"
              className="p-4 rounded-2xl bg-amber-500/15 border border-amber-400/35 text-sm text-amber-100 flex items-center gap-3"
            >
              <ShieldAlert className="w-5 h-5 text-amber-300 shrink-0" aria-hidden="true" />
              <span>{immutabilityAlert}</span>
            </div>
          )}

          {loading ? (
            <p className="text-sm text-slate-400">Loading assessment records...</p>
          ) : records.length === 0 ? (
            <div className="glass-panel rounded-[20px] p-6 text-sm text-slate-300">
              No assessment records recorded yet.
            </div>
          ) : (
            records.map((rec) => (
              <article
                key={rec.id}
                className="glass-panel rounded-[22px] p-6 space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-slate-400">
                      <span className="font-mono text-sky-300">v{rec.version}</span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={
                          rec.authenticityStatus === 'verified'
                            ? 'text-emerald-300'
                            : rec.authenticityStatus === 'rejected'
                            ? 'text-rose-300'
                            : 'text-amber-300'
                        }
                      >
                        {rec.authenticityStatus === 'verified'
                          ? 'Verified Immutable Record'
                          : rec.authenticityStatus === 'rejected'
                          ? 'Returned for Resubmission'
                          : 'Pending Human Review'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{rec.provenanceType.replace(/_/g, ' ')}</span>
                    </div>
                    <h2 className="mt-1 font-display text-lg font-semibold text-white">
                      {rec.title}
                    </h2>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleTestImmutability(rec.id)}
                    className="min-h-[40px] px-3.5 rounded-xl glass-panel-soft text-xs font-medium text-slate-200 hover:text-white flex items-center gap-2 whitespace-nowrap shrink-0"
                  >
                    <Lock className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                    <span>Test Score Immutability</span>
                  </button>
                </div>

                <PsychometricProfileChart dimensions={rec.dimensions} compact />

                <p className="text-xs font-mono text-slate-500 truncate">
                  SHA-256: {rec.sha256Hash}
                </p>
              </article>
            ))
          )}
        </div>
      )}

      {/* TAB: Career Explorer & Interactive Track Calibration */}
      {subTab === 'careers' && (
        <CareerTrackCalibration user={user} onCalibrated={onDataChanged} />
      )}

      {/* TAB: Learning Resources (Screen 13) */}
      {subTab === 'resources' && (
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'video', label: 'Videos' },
                { id: 'guide', label: 'Guides' },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setResourceFilter(f.id)}
                className={`min-h-[40px] px-4 rounded-xl text-xs font-medium transition-colors ${
                  resourceFilter === f.id
                    ? 'bg-sky-500/25 text-sky-200 border border-sky-400/40'
                    : 'glass-panel-soft text-slate-300 hover:text-white'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {resources.map((res) => (
              <div key={res.id} className="glass-panel rounded-[20px] p-5 flex gap-4">
                <div className="w-11 h-11 rounded-xl bg-indigo-500/20 border border-indigo-400/25 flex items-center justify-center shrink-0">
                  {res.resourceType === 'video' ? (
                    <PlayCircle className="w-5 h-5 text-sky-300" aria-hidden="true" />
                  ) : (
                    <BookOpen className="w-5 h-5 text-violet-300" aria-hidden="true" />
                  )}
                </div>
                <div className="space-y-1">
                  <p className="text-xs text-slate-400">
                    {res.metaLabel} · {res.tag}
                  </p>
                  <h3 className="font-display text-base font-semibold text-white">
                    {res.title}
                  </h3>
                  <p className="text-xs text-slate-300">{res.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
