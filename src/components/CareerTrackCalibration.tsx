import { useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Code2,
  Cpu,
  HeartPulse,
  Info,
  Layers,
  Palette,
  Save,
  Sparkles,
  X,
} from 'lucide-react';
import { apiRequest } from '../api';
import type { UserAccount } from '../types';

interface CareerTrackCalibrationProps {
  user: UserAccount;
  onCalibrated: () => void;
}

interface SyllabusLevel {
  level: number;
  title: string;
  duration: string;
  summary: string;
  modules: Array<{ code: string; title: string; detail: string }>;
  lab: string;
}

interface CareerCluster {
  id: string;
  title: string;
  aspiration: string;
  matchPct: number;
  tagline: string;
  subjects: string;
  emergingRoles: string[];
  competencies: Array<{ label: string; pct: number }>;
  sampleProject: string;
  buddyNote: string;
  syllabus: SyllabusLevel[];
}

const CAREER_CLUSTERS: CareerCluster[] = [
  {
    id: 'technology_software',
    title: 'Technology & Software',
    aspiration: 'Software Engineering',
    matchPct: 94,
    tagline:
      'Architect scalable web, mobile, and intelligent systems aligned with East Africa’s digital economy.',
    subjects: 'Mathematics · Computer Studies · Physics',
    emergingRoles: [
      'Full-Stack Software Engineer',
      'AI & Machine Learning Systems Engineer',
      'Mobile FinTech Developer (M-Pesa / Open APIs)',
      'Cloud & Cybersecurity Architect',
    ],
    competencies: [
      { label: 'Analytical & Algorithmic Thinking', pct: 92 },
      { label: 'Systems Problem Solving', pct: 88 },
      { label: 'Structured Code Prototyping', pct: 84 },
    ],
    sampleProject:
      'Build a school timetable & CBC revision tracker web app with offline sync and algorithmically optimized study blocks.',
    buddyNote:
      'Your verified Analytical Thinking (89) and Systems Problem Solving scores place you in the top readiness tier for Software Engineering.',
    syllabus: [
      {
        level: 1,
        title: 'Foundations of Computational Logic',
        duration: '4 Weeks',
        summary: 'Core algorithmic thinking, Big-O efficiency, and clean problem decomposition.',
        modules: [
          {
            code: '1.1',
            title: 'Algorithmic Patterns & Complexity',
            detail: 'Sorting traces, Big-O notation, and space-time trade-offs.',
          },
          {
            code: '1.2',
            title: 'Structured Programming Fundamentals',
            detail: 'Control flow, pure functions, and debugging workflows.',
          },
          {
            code: '1.3',
            title: 'Arrays, Hash Maps & Memory Models',
            detail: 'Constant-time lookups, hashing collisions, and load factors.',
          },
          {
            code: '1.4',
            title: 'Version Control & Collaborative Git',
            detail: 'Branching, pull requests, and peer code reviews.',
          },
        ],
        lab: 'Hands-on Lab: Implement a fast student UPI lookup index using hash tables and benchmark O(1) vs O(n) queries.',
      },
      {
        level: 2,
        title: 'Applied Web & API Engineering',
        duration: '6 Weeks',
        summary: 'Design accessible interfaces, REST APIs, and privacy-safe data persistence.',
        modules: [
          {
            code: '2.1',
            title: 'Responsive Interface Architecture',
            detail: 'Semantic HTML, accessible components, and mobile-first layouts.',
          },
          {
            code: '2.2',
            title: 'REST API Design & Validation',
            detail: 'HTTP semantics, schema validation, and error handling.',
          },
          {
            code: '2.3',
            title: 'Relational & Document Data Modeling',
            detail: 'Normalized tables, audit trails, and query indexing.',
          },
          {
            code: '2.4',
            title: 'Security & Kenya DPA Privacy by Design',
            detail: 'Least privilege, consent enforcement, and hashing.',
          },
        ],
        lab: 'Hands-on Lab: Ship a full-stack community noticeboard with role-scoped access and automated validation.',
      },
      {
        level: 3,
        title: 'Data Structures & Intelligent Systems',
        duration: '6 Weeks',
        summary: 'Trees, graphs, and grounded applied AI workflows.',
        modules: [],
        lab: 'Hands-on Lab: Build a route finder for Nairobi commuter corridors using Dijkstra’s algorithm.',
      },
      {
        level: 4,
        title: 'Capstone & University Portfolio',
        duration: '4 Weeks',
        summary: 'Deploy a verified showcase project ready for KUCCPS & global applications.',
        modules: [],
        lab: 'Capstone: Present a live deployed application with architecture write-up and performance benchmarks.',
      },
    ],
  },
  {
    id: 'creative_digital_media',
    title: 'Creative & Digital Media',
    aspiration: 'Digital Product & UX Design',
    matchPct: 82,
    tagline:
      'Blend visual craft, interactive storytelling, and human-centered product research.',
    subjects: 'Art & Design · Computer Studies · English',
    emergingRoles: [
      'Product & UX Designer',
      'Interactive Motion Designer',
      'Design Systems Engineer',
      'Digital Media Producer',
    ],
    competencies: [
      { label: 'Visual Composition & Typography', pct: 86 },
      { label: 'User Research & Empathy Mapping', pct: 84 },
      { label: 'Interactive Prototyping', pct: 80 },
    ],
    sampleProject:
      'Redesign a mobile agricultural advisory app for smallholder farmers with low-literacy visual flows.',
    buddyNote:
      'Strong Technology & Product Design interest pairs well with structured UX research and accessible interface engineering.',
    syllabus: [
      {
        level: 1,
        title: 'Visual Hierarchy & Interaction Foundations',
        duration: '4 Weeks',
        summary: 'Color contrast, typography scales, grid systems, and mobile touch ergonomics.',
        modules: [
          {
            code: '1.1',
            title: 'Typography & Scannable Layouts',
            detail: 'Type pairing, modular scale, and WCAG AA legibility.',
          },
          {
            code: '1.2',
            title: 'Color Systems & Contrast',
            detail: 'Semantic surfaces, dark-mode balance, and accessible accents.',
          },
          {
            code: '1.3',
            title: 'Wireframing User Journeys',
            detail: 'Task flows, edge states, and onboarding clarity.',
          },
          {
            code: '1.4',
            title: 'Design Critique & Iteration',
            detail: 'Usability heuristics and evidence-backed refinements.',
          },
        ],
        lab: 'Hands-on Lab: Prototype a 4-screen mobile onboarding journey and test it with 3 classmates.',
      },
      {
        level: 2,
        title: 'Component Systems & Front-End Handoff',
        duration: '6 Weeks',
        summary: 'Reusable tokens, responsive breakpoints, and collaborative developer specs.',
        modules: [
          {
            code: '2.1',
            title: 'Design Tokens & Component States',
            detail: 'Interactive states, focus rings, and spacing rhythms.',
          },
          {
            code: '2.2',
            title: 'Micro-Interactions & Motion Craft',
            detail: 'Purposeful transitions and reduced-motion accessibility.',
          },
          {
            code: '2.3',
            title: 'Qualitative Usability Testing',
            detail: 'Interview scripts, task completion tracking, and synthesis.',
          },
          {
            code: '2.4',
            title: 'Code-Ready Handoff',
            detail: 'Translating layouts directly into Tailwind and React components.',
          },
        ],
        lab: 'Hands-on Lab: Publish a documented 12-component design kit with live interactive states.',
      },
      {
        level: 3,
        title: 'Brand Identity & Editorial Storytelling',
        duration: '5 Weeks',
        summary: 'Multi-platform visual narratives and accessible data visualization.',
        modules: [],
        lab: 'Hands-on Lab: Craft an interactive climate impact editorial microsite.',
      },
      {
        level: 4,
        title: 'Case Study Portfolio',
        duration: '4 Weeks',
        summary: 'Publish 3 end-to-end UX case studies showing problem framing through measurable outcomes.',
        modules: [],
        lab: 'Capstone: Present a live design portfolio reviewed by industry mentors.',
      },
    ],
  },
  {
    id: 'healthcare_biosciences',
    title: 'Healthcare & Bio-Sciences',
    aspiration: 'Biomedical Engineering & Health Tech',
    matchPct: 78,
    tagline:
      'Apply quantitative biology, diagnostics, and health informatics to improve community wellbeing.',
    subjects: 'Biology · Chemistry · Mathematics',
    emergingRoles: [
      'Biomedical Systems Engineer',
      'Clinical Data & Public Health Analyst',
      'Telemedicine Product Specialist',
      'Bioinformatics Researcher',
    ],
    competencies: [
      { label: 'Quantitative Scientific Reasoning', pct: 85 },
      { label: 'Diagnostic Pattern Analysis', pct: 82 },
      { label: 'Health Data Ethics & Privacy', pct: 89 },
    ],
    sampleProject:
      'Design a county-level clinic triage & vaccination coverage dashboard using synthetic public health datasets.',
    buddyNote:
      'Your strong analytical profile translates smoothly into Biomedical Engineering and Public Health Informatics.',
    syllabus: [
      {
        level: 1,
        title: 'Foundations of Human Biology & Diagnostics',
        duration: '4 Weeks',
        summary: 'Cellular systems, vital-sign telemetry, and evidence-based inquiry.',
        modules: [
          {
            code: '1.1',
            title: 'Physiological Systems Overview',
            detail: 'Cardiovascular, respiratory, and neural feedback loops.',
          },
          {
            code: '1.2',
            title: 'Biostatistics Essentials',
            detail: 'Distributions, sensitivity, specificity, and clinical trials.',
          },
          {
            code: '1.3',
            title: 'Medical Ethics & Patient Confidentiality',
            detail: 'Informed consent and Kenya DPA health-data safeguards.',
          },
          {
            code: '1.4',
            title: 'Lab Measurement & Calibration',
            detail: 'Sensor accuracy, error margins, and reproducible logging.',
          },
        ],
        lab: 'Hands-on Lab: Analyze synthetic clinic vital-sign trends to flag early fever outbreaks.',
      },
      {
        level: 2,
        title: 'Health Informatics & Assistive Devices',
        duration: '6 Weeks',
        summary: 'Connecting low-cost sensors and digital health records.',
        modules: [
          {
            code: '2.1',
            title: 'Electronic Health Record Schemas',
            detail: 'Structured patient records and interoperability standards.',
          },
          {
            code: '2.2',
            title: 'Low-Cost Diagnostic Prototyping',
            detail: 'Microcontrollers, pulse oximetry principles, and calibration.',
          },
          {
            code: '2.3',
            title: 'Epidemiology & Outbreak Modeling',
            detail: 'Basic SIR curves and regional intervention planning.',
          },
          {
            code: '2.4',
            title: 'Community Telehealth Workflows',
            detail: 'Rural referral coordination and SMS alert protocols.',
          },
        ],
        lab: 'Hands-on Lab: Model a county vaccination supply chain and optimize cold-chain routing.',
      },
      {
        level: 3,
        title: 'Applied Genomics & Bio-Data',
        duration: '5 Weeks',
        summary: 'Sequence alignment fundamentals and computational biology tools.',
        modules: [],
        lab: 'Hands-on Lab: Compare synthetic pathogen sequence motifs in Python.',
      },
      {
        level: 4,
        title: 'Health Innovation Capstone',
        duration: '4 Weeks',
        summary: 'Document a clinical problem statement and testable solution blueprint.',
        modules: [],
        lab: 'Capstone: Pitch a validated health-tech concept with ethical review checklist.',
      },
    ],
  },
];

const SUBJECTS = [
  { key: 'mathematics_logic', label: 'Mathematics & Logic' },
  { key: 'computer_science', label: 'Computer Science & Coding' },
  { key: 'physics_mechanics', label: 'Physics & Mechanics' },
] as const;

const PROFICIENCY_LABELS: Record<number, string> = {
  1: 'Novice',
  2: 'Developing',
  3: 'Confident',
  4: 'Advanced',
  5: 'Mastery',
};

const PACE_OPTIONS = [
  {
    id: 'fast_track' as const,
    label: 'Fast Track',
    cadence: '30 min/day',
    desc: 'Accelerated sprints for competitive STEM & portfolio readiness.',
  },
  {
    id: 'balanced' as const,
    label: 'Balanced',
    cadence: '15 min/day',
    desc: 'Steady weekday habit alongside Kenyan Senior School coursework.',
  },
  {
    id: 'gentle' as const,
    label: 'Gentle',
    cadence: 'Weekend Focus',
    desc: 'Two focused 45-minute weekend deep-dive sessions.',
  },
];

export function CareerTrackCalibration({
  user,
  onCalibrated,
}: CareerTrackCalibrationProps) {
  const initialCluster =
    CAREER_CLUSTERS.find(
      (c) =>
        c.id === user.careerCluster ||
        c.aspiration.toLowerCase() === (user.aspiration || '').toLowerCase()
    )?.id ?? 'technology_software';

  const [selectedClusterId, setSelectedClusterId] = useState<string>(initialCluster);
  const [previewCluster, setPreviewCluster] = useState<CareerCluster | null>(null);
  const [modalTab, setModalTab] = useState<'overview' | 'curriculum'>('overview');
  const [expandedLevel, setExpandedLevel] = useState<number>(1);

  const [baseline, setBaseline] = useState<Record<string, number>>({
    mathematics_logic: user.subjectBaseline?.mathematics_logic ?? 4,
    computer_science: user.subjectBaseline?.computer_science ?? 4,
    physics_mechanics: user.subjectBaseline?.physics_mechanics ?? 3,
  });

  const [pace, setPace] = useState<'fast_track' | 'balanced' | 'gentle'>(
    user.learningPace ?? 'balanced'
  );
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const activeCluster =
    CAREER_CLUSTERS.find((c) => c.id === selectedClusterId) ?? CAREER_CLUSTERS[0];

  function getClusterIcon(id: string) {
    if (id === 'creative_digital_media') return Palette;
    if (id === 'healthcare_biosciences') return HeartPulse;
    return Code2;
  }

  async function handleSaveCalibration() {
    setSaving(true);
    setSavedNotice(null);
    try {
      await apiRequest('/api/learner/calibration', {
        method: 'PUT',
        body: JSON.stringify({
          careerCluster: activeCluster.id,
          aspiration: activeCluster.aspiration,
          learningPace: pace,
          subjectBaseline: baseline,
        }),
      });
      setSavedNotice(
        `Saved ${activeCluster.title} (${PACE_OPTIONS.find((p) => p.id === pace)?.label}) to your Learner Compass profile.`
      );
      onCalibrated();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Section 1: Career Pathway Clusters */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h2 className="font-display text-lg sm:text-xl font-semibold text-white">
              Career Pathway Clusters
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 mt-0.5">
              Select a cluster aligned with your verified psychometric strengths or preview its 4-stage curriculum.
            </p>
          </div>
          <span className="text-xs font-mono text-sky-300 whitespace-nowrap">
            Active Goal: {activeCluster.aspiration}
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {CAREER_CLUSTERS.map((cluster) => {
            const Icon = getClusterIcon(cluster.id);
            const selected = cluster.id === selectedClusterId;
            return (
              <div
                key={cluster.id}
                className={`rounded-[22px] p-5 border transition-colors flex flex-col justify-between gap-4 ${
                  selected
                    ? 'bg-sky-500/12 border-sky-400/60 shadow-lg shadow-sky-950/30'
                    : 'glass-panel border-indigo-400/20 hover:border-indigo-300/45'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="w-11 h-11 rounded-xl bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center shrink-0">
                      <Icon className="w-5 h-5 text-sky-300" aria-hidden="true" />
                    </div>
                    <span className="font-mono text-xs font-semibold tabular-nums text-emerald-300">
                      {cluster.matchPct}% Match
                    </span>
                  </div>

                  <div>
                    <h3 className="font-display text-base font-semibold text-white">
                      {cluster.title}
                    </h3>
                    <p className="mt-1 text-xs text-slate-300 leading-relaxed">
                      {cluster.tagline}
                    </p>
                  </div>

                  <p className="text-[11px] text-slate-400">
                    Focus: {cluster.subjects}
                  </p>
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-indigo-400/15">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedClusterId(cluster.id);
                      setSavedNotice(null);
                    }}
                    className={`flex-1 min-h-[42px] px-3 rounded-xl text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap ${
                      selected
                        ? 'bg-emerald-500/25 border border-emerald-400/50 text-emerald-200'
                        : 'cta-gradient text-white'
                    }`}
                  >
                    {selected && (
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    )}
                    <span>{selected ? 'Selected' : 'Select Track'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPreviewCluster(cluster);
                      setModalTab('overview');
                      setExpandedLevel(1);
                    }}
                    aria-label={`Preview ${cluster.title} curriculum`}
                    className="min-h-[42px] px-3 rounded-xl glass-panel-soft hover:border-sky-400/50 text-xs font-medium text-sky-200 flex items-center gap-1.5 whitespace-nowrap shrink-0"
                  >
                    <Info className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Syllabus</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Section 2: Subject Baseline Calibration + Learning Pace */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Subject Baseline (1-5 Proficiency Selector) */}
        <div className="lg:col-span-7 glass-panel rounded-[22px] p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <Cpu className="w-4 h-4 text-sky-300 shrink-0" aria-hidden="true" />
            <div>
              <h3 className="font-display text-base font-semibold text-white">
                Subject Baseline Calibration
              </h3>
              <p className="text-xs text-slate-400">
                Calibrate your current comfort level (1 = Novice, 5 = Mastery) to tune Buddy AI milestones.
              </p>
            </div>
          </div>

          <div className="space-y-4">
            {SUBJECTS.map((subj) => {
              const level = baseline[subj.key] ?? 3;
              return (
                <div key={subj.key} className="space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-slate-100">{subj.label}</span>
                    <span className="font-mono tabular-nums text-sky-300">
                      {PROFICIENCY_LABELS[level]} · {level}/5
                    </span>
                  </div>
                  <div
                    role="group"
                    aria-label={`${subj.label} proficiency level`}
                    className="grid grid-cols-5 gap-2"
                  >
                    {[1, 2, 3, 4, 5].map((step) => {
                      const filled = step <= level;
                      return (
                        <button
                          key={step}
                          type="button"
                          onClick={() => {
                            setBaseline((prev) => ({ ...prev, [subj.key]: step }));
                            setSavedNotice(null);
                          }}
                          aria-pressed={step === level}
                          className={`min-h-[40px] rounded-xl font-mono text-xs font-semibold transition-colors border ${
                            filled
                              ? 'bg-sky-500/25 border-sky-400/60 text-white'
                              : 'bg-[#090E23]/75 border-indigo-400/20 text-slate-400 hover:border-indigo-300/40'
                          }`}
                        >
                          {step}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Preferred Learning Pace + Save */}
        <div className="lg:col-span-5 glass-panel rounded-[22px] p-5 sm:p-6 flex flex-col justify-between gap-5">
          <div className="space-y-4">
            <div className="flex items-center gap-2.5">
              <Clock className="w-4 h-4 text-violet-300 shrink-0" aria-hidden="true" />
              <div>
                <h3 className="font-display text-base font-semibold text-white">
                  Preferred Learning Pace
                </h3>
                <p className="text-xs text-slate-400">
                  Sets weekly roadmap workload cadence.
                </p>
              </div>
            </div>

            <div className="space-y-2.5">
              {PACE_OPTIONS.map((opt) => {
                const active = pace === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setPace(opt.id);
                      setSavedNotice(null);
                    }}
                    className={`w-full text-left p-3.5 rounded-2xl border transition-colors ${
                      active
                        ? 'bg-indigo-500/22 border-sky-400/60'
                        : 'glass-panel-soft border-indigo-400/15 hover:border-indigo-300/40'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-white">
                        {opt.label}
                      </span>
                      <span className="font-mono text-xs text-sky-300">
                        {opt.cadence}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-300">{opt.desc}</p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2.5 pt-2 border-t border-indigo-400/15">
            <button
              type="button"
              disabled={saving}
              onClick={handleSaveCalibration}
              className="w-full min-h-[46px] px-4 rounded-xl cta-gradient text-sm font-semibold text-white flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <Save className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{saving ? 'Saving Calibration...' : 'Save Career Track & Calibration'}</span>
            </button>
            {savedNotice && (
              <p role="status" className="text-xs text-emerald-300">
                {savedNotice}
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Curriculum & Cluster Preview Modal */}
      {previewCluster && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="cluster-modal-title"
          className="fixed inset-0 z-50 bg-[#050816]/80 backdrop-blur-md flex items-center justify-center p-4"
        >
          <div className="w-full max-w-2xl max-h-[88vh] overflow-hidden glass-panel rounded-[26px] border border-sky-400/30 flex flex-col">
            {/* Modal Header */}
            <div className="p-5 sm:p-6 border-b border-indigo-400/15 flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-mono text-emerald-300">
                  {previewCluster.matchPct}% Psychometric Alignment · {previewCluster.subjects}
                </p>
                <h2
                  id="cluster-modal-title"
                  className="mt-1 font-display text-xl font-semibold text-white"
                >
                  {previewCluster.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setPreviewCluster(null)}
                aria-label="Close pathway preview"
                className="min-h-[40px] min-w-[40px] rounded-xl glass-panel-soft flex items-center justify-center text-slate-300 hover:text-white shrink-0"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {/* Modal Tabs */}
            <div className="px-5 sm:px-6 pt-4">
              <div className="flex items-center gap-1 p-1 rounded-xl bg-[#090E23]/80 border border-indigo-400/20">
                <button
                  type="button"
                  onClick={() => setModalTab('overview')}
                  className={`flex-1 min-h-[40px] rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                    modalTab === 'overview'
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Overview &amp; Competencies
                </button>
                <button
                  type="button"
                  onClick={() => setModalTab('curriculum')}
                  className={`flex-1 min-h-[40px] rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                    modalTab === 'curriculum'
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  4-Stage Guided Curriculum
                </button>
              </div>
            </div>

            {/* Modal Scroll Body */}
            <div className="p-5 sm:p-6 overflow-y-auto space-y-5 flex-1">
              {modalTab === 'overview' ? (
                <>
                  <div className="space-y-2.5">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Top Emerging Roles
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {previewCluster.emergingRoles.map((role) => (
                        <div
                          key={role}
                          className="p-3 rounded-xl glass-panel-soft text-xs font-medium text-slate-100 flex items-center gap-2"
                        >
                          <Layers className="w-3.5 h-3.5 text-sky-300 shrink-0" aria-hidden="true" />
                          <span>{role}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-3">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Key Competencies Developed
                    </h3>
                    {previewCluster.competencies.map((comp) => (
                      <div key={comp.label} className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-slate-200">{comp.label}</span>
                          <span className="font-mono tabular-nums text-sky-300">
                            {comp.pct}%
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-indigo-950 overflow-hidden">
                          <div
                            className="h-full cta-gradient rounded-full"
                            style={{ width: `${comp.pct}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="p-4 rounded-2xl bg-indigo-950/60 border border-indigo-400/25 space-y-1.5">
                    <p className="text-xs font-semibold text-sky-300 flex items-center gap-1.5">
                      <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Sample Milestone Project</span>
                    </p>
                    <p className="text-xs text-slate-200 leading-relaxed">
                      {previewCluster.sampleProject}
                    </p>
                  </div>

                  <div className="p-4 rounded-2xl bg-sky-500/10 border border-sky-400/30 flex items-start gap-3">
                    <Sparkles className="w-4 h-4 text-sky-300 mt-0.5 shrink-0" aria-hidden="true" />
                    <p className="text-xs text-slate-200 leading-relaxed">
                      <span className="font-semibold text-white">Buddy AI Alignment: </span>
                      {previewCluster.buddyNote}
                    </p>
                  </div>
                </>
              ) : (
                <div className="space-y-3">
                  {previewCluster.syllabus.map((stage) => {
                    const isOpen = expandedLevel === stage.level;
                    return (
                      <div
                        key={stage.level}
                        className="rounded-2xl glass-panel-soft border border-indigo-400/20 overflow-hidden"
                      >
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedLevel((prev) =>
                              prev === stage.level ? 0 : stage.level
                            )
                          }
                          className="w-full p-4 flex items-center justify-between gap-3 text-left min-h-[56px]"
                        >
                          <div>
                            <p className="text-[11px] font-mono text-sky-300">
                              Level {stage.level} · {stage.duration}
                            </p>
                            <p className="text-sm font-semibold text-white mt-0.5">
                              {stage.title}
                            </p>
                          </div>
                          {isOpen ? (
                            <ChevronUp className="w-4 h-4 text-slate-300 shrink-0" aria-hidden="true" />
                          ) : (
                            <ChevronDown className="w-4 h-4 text-slate-300 shrink-0" aria-hidden="true" />
                          )}
                        </button>

                        {isOpen && (
                          <div className="px-4 pb-4 pt-1 border-t border-indigo-400/15 space-y-3">
                            <p className="text-xs text-slate-300">{stage.summary}</p>
                            {stage.modules.length > 0 && (
                              <div className="space-y-2">
                                {stage.modules.map((mod) => (
                                  <div
                                    key={mod.code}
                                    className="p-3 rounded-xl bg-[#090E23]/75 border border-indigo-400/15"
                                  >
                                    <p className="text-xs font-semibold text-white">
                                      <span className="font-mono text-sky-300 mr-1.5">
                                        {mod.code}
                                      </span>
                                      {mod.title}
                                    </p>
                                    <p className="text-[11px] text-slate-400 mt-0.5">
                                      {mod.detail}
                                    </p>
                                  </div>
                                ))}
                              </div>
                            )}
                            <p className="text-xs text-emerald-200 bg-emerald-500/10 border border-emerald-400/25 rounded-xl p-3">
                              {stage.lab}
                            </p>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-5 border-t border-indigo-400/15 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setPreviewCluster(null)}
                className="min-h-[44px] px-4 rounded-xl glass-panel-soft text-xs font-medium text-slate-200"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedClusterId(previewCluster.id);
                  setPreviewCluster(null);
                  setSavedNotice(null);
                }}
                className="min-h-[44px] px-5 rounded-xl cta-gradient text-xs font-semibold text-white"
              >
                Select This Pathway
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
