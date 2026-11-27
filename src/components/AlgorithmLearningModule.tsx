import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Bookmark,
  CheckCircle2,
  Cpu,
  Database,
  Layers,
  Play,
  RotateCcw,
  Sparkles,
  Zap,
} from 'lucide-react';
import { apiRequest } from '../api';

interface AlgorithmLearningModuleProps {
  onClose: () => void;
  onMilestonePinned: () => void;
}

type ModuleView = 'overview' | 'hash_maps' | 'sprint_quiz';

const UNITS = [
  {
    number: 1,
    title: 'Foundations of Algorithmic Thinking',
    meta: 'Big-O · Insertion Sort Trace · +20 XP',
    status: 'In Progress',
  },
  {
    number: 2,
    title: 'Data Structures: Arrays & Hash Maps',
    meta: 'Hash Engine · Collisions · Load Factor α = 0.75',
    status: 'Interactive Blueprint',
  },
  {
    number: 3,
    title: 'Recursion & Divide-and-Conquer',
    meta: 'Call Stacks · Merge Sort · Binary Search',
    status: 'Next Up',
  },
  {
    number: 4,
    title: 'Real-World System Logic Capstone',
    meta: 'Kenyan Transit Routing · Portfolio Defense',
    status: 'Capstone',
  },
];

const TRACE_STEPS = [
  {
    array: [1, 2, 4, 3, 5],
    highlight: [0, 1],
    note: 'Pass 1–2: Elements 1, 2, and 4 are already in ascending order — 1 comparison each, 0 shifts.',
  },
  {
    array: [1, 2, 4, 3, 5],
    highlight: [2, 3],
    note: 'Pass 3: Key = 3. Compare 3 < 4 -> shift 4 one slot right.',
  },
  {
    array: [1, 2, 3, 4, 5],
    highlight: [2],
    note: 'Insert 3 at index 2. Compare 3 > 2 -> inner loop stops immediately.',
  },
  {
    array: [1, 2, 3, 4, 5],
    highlight: [4],
    note: 'Pass 4: 5 > 4 -> done! Total comparisons scale linearly: O(n).',
  },
];

interface SprintQuestion {
  id: string;
  prompt: string;
  options: Array<{ label: string; notation: string }>;
  correctIndex: number;
  explanation: string;
  complexityRef: string;
}

const SPRINT_QUESTIONS: SprintQuestion[] = [
  {
    id: 'q1',
    prompt:
      'Insertion Sort runs on a Grade 10 attendance list that is already nearly sorted. What is its best-case time complexity?',
    options: [
      { label: 'Constant Time', notation: 'O(1)' },
      { label: 'Linear Time', notation: 'O(n)' },
      { label: 'Linearithmic Time', notation: 'O(n log n)' },
      { label: 'Quadratic Time', notation: 'O(n²)' },
    ],
    correctIndex: 1,
    explanation:
      'Because each element only compares once against its sorted left neighbor and exits the inner loop immediately, Insertion Sort finishes in O(n) linear time.',
    complexityRef: 'Best: O(n) · Average: O(n²) · Space: O(1)',
  },
  {
    id: 'q2',
    prompt:
      'You store 1,200 School Nexus Learner UPI records in a well-sized Hash Map (load factor α < 0.75). What is the average lookup time?',
    options: [
      { label: 'Constant Time', notation: 'O(1)' },
      { label: 'Logarithmic Time', notation: 'O(log n)' },
      { label: 'Linear Time', notation: 'O(n)' },
      { label: 'Quadratic Time', notation: 'O(n²)' },
    ],
    correctIndex: 0,
    explanation:
      'The hash function maps the Learner UPI directly to a memory bucket index in constant time, avoiding scanning all 1,200 records.',
    complexityRef: 'Avg Lookup: O(1) · Worst Collision: O(n)',
  },
  {
    id: 'q3',
    prompt:
      'If timestamps are inserted strictly in sorted order into an unbalanced Binary Search Tree, what is the worst-case search complexity?',
    options: [
      { label: 'Constant Time', notation: 'O(1)' },
      { label: 'Logarithmic Time', notation: 'O(log n)' },
      { label: 'Linear Time', notation: 'O(n)' },
      { label: 'Exponential Time', notation: 'O(2ⁿ)' },
    ],
    correctIndex: 2,
    explanation:
      'Sorted insertions skew an unbalanced BST into a single linked chain of height n, degrading search from O(log n) to O(n).',
    complexityRef: 'Balanced BST: O(log n) · Skewed Worst: O(n)',
  },
];

function computeSimpleHash(key: string): { hashCode: number; bucket: number } {
  let hash = 0;
  for (let i = 0; i < key.length; i += 1) {
    hash = (hash * 31 + key.charCodeAt(i)) % 9973;
  }
  return { hashCode: hash, bucket: hash % 8 };
}

export function AlgorithmLearningModule({
  onClose,
  onMilestonePinned,
}: AlgorithmLearningModuleProps) {
  const [view, setView] = useState<ModuleView>('overview');
  const [bookmarked, setBookmarked] = useState(false);

  // Overview: Diagnostic Spark & Trace state
  const [sparkAnswer, setSparkAnswer] = useState<number | null>(null);
  const [traceStep, setTraceStep] = useState(0);

  // Unit 2: Hash Engine state
  const [hashKeyInput, setHashKeyInput] = useState('SYNTH-UPI-0001');
  const [hashCheckAnswer, setHashCheckAnswer] = useState<string | null>(null);

  // Sprint Quiz state
  const [quizIndex, setQuizIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});
  const [quizFinished, setQuizFinished] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [pinning, setPinning] = useState(false);
  const [pinnedSuccess, setPinnedSuccess] = useState(false);

  useEffect(() => {
    if (view !== 'sprint_quiz' || quizFinished) return;
    const id = window.setInterval(() => {
      setElapsedSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [view, quizFinished]);

  const { hashCode, bucket } = computeSimpleHash(hashKeyInput || 'key');
  const currentQ = SPRINT_QUESTIONS[quizIndex];
  const currentSelection = selectedAnswers[currentQ.id];
  const correctCount = SPRINT_QUESTIONS.filter(
    (q) => selectedAnswers[q.id] === q.correctIndex
  ).length;
  const accuracyPct = Math.round((correctCount / SPRINT_QUESTIONS.length) * 100);

  async function handlePinMilestone() {
    if (pinning || pinnedSuccess) return;
    setPinning(true);
    try {
      await apiRequest('/api/learner/roadmap/milestones', {
        method: 'POST',
        body: JSON.stringify({
          title: `Big-O Complexity Sprint Certified (${accuracyPct}% · +15 XP)`,
          category: 'Algorithm Logic',
          dueDays: 0,
          isCompleted: true,
          sourceType: 'buddy_ai_approved',
        }),
      });
      setPinnedSuccess(true);
      onMilestonePinned();
    } finally {
      setPinning(false);
    }
  }

  function resetSprint() {
    setQuizIndex(0);
    setSelectedAnswers({});
    setQuizFinished(false);
    setElapsedSeconds(0);
    setPinnedSuccess(false);
  }

  return (
    <div className="space-y-6">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onClose}
          className="min-h-[44px] px-3.5 rounded-xl glass-panel-soft text-sm font-medium text-slate-200 hover:text-white inline-flex items-center gap-2"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to My Roadmap</span>
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setBookmarked((b) => !b)}
            aria-pressed={bookmarked}
            className={`min-h-[42px] px-3.5 rounded-xl border text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
              bookmarked
                ? 'bg-amber-500/18 border-amber-400/45 text-amber-200'
                : 'glass-panel-soft border-indigo-400/20 text-slate-200 hover:text-white'
            }`}
          >
            <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{bookmarked ? 'Bookmarked' : 'Bookmark'}</span>
          </button>
          <button
            type="button"
            onClick={() => setView('sprint_quiz')}
            className="min-h-[42px] px-4 rounded-xl cta-gradient text-xs font-semibold text-white inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Zap className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Big-O Quick Sprint (+15 XP)</span>
          </button>
        </div>
      </div>

      {/* Module Navigation Switcher */}
      <div className="flex items-center gap-1 p-1 rounded-2xl bg-[#0B112B]/85 border border-indigo-400/20 overflow-x-auto">
        {(
          [
            { id: 'overview', label: 'Unit 1 · Algorithm Logic & Trace' },
            { id: 'hash_maps', label: 'Unit 2 · Hash Maps & Memory' },
            { id: 'sprint_quiz', label: 'Big-O 3-Question Sprint' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setView(tab.id)}
            className={`min-h-[42px] px-4 rounded-xl text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
              view === tab.id
                ? 'bg-indigo-600 text-white'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* VIEW 1: MODULE OVERVIEW + DIAGNOSTIC SPARK + INSERTION SORT TRACE */}
      {view === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 space-y-5">
            {/* Hero Intro */}
            <section className="glass-panel rounded-[24px] p-6 space-y-3">
              <p className="text-xs font-mono text-sky-300">
                Software Engineering Track · 4 Guided Units · +60 XP Available
              </p>
              <h1 className="font-display text-2xl font-semibold text-white">
                Master Algorithm Logic
              </h1>
              <p className="text-sm text-slate-300 leading-relaxed">
                Build real intuition for Big-O efficiency, step through sorting traces, and inspect how hash maps index thousands of records in constant time.
              </p>
            </section>

            {/* Diagnostic Spark Warmup */}
            <section className="glass-panel rounded-[24px] p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-sky-300 shrink-0" aria-hidden="true" />
                  <h2 className="font-display text-base font-semibold text-white">
                    Diagnostic Spark · Warmup Check
                  </h2>
                </div>
                <span className="text-xs font-mono text-emerald-300">+5 XP</span>
              </div>

              <p className="text-sm text-slate-200">
                When Insertion Sort runs on an array that is nearly sorted{' '}
                <code className="font-mono text-sky-200">[1, 2, 4, 3, 5]</code>, how does its runtime scale?
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {[
                  { label: 'O(n) Linear', idx: 0 },
                  { label: 'O(n log n)', idx: 1 },
                  { label: 'O(n²) Quadratic', idx: 2 },
                ].map((opt) => {
                  const chosen = sparkAnswer === opt.idx;
                  const isRight = opt.idx === 0;
                  return (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() => setSparkAnswer(opt.idx)}
                      className={`min-h-[46px] px-3 rounded-xl border text-xs font-semibold transition-colors ${
                        chosen
                          ? isRight
                            ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                            : 'bg-rose-500/20 border-rose-400 text-rose-200'
                          : 'glass-panel-soft border-indigo-400/20 text-slate-200 hover:border-sky-400/45'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>

              {sparkAnswer !== null && (
                <div className="p-4 rounded-2xl bg-sky-500/10 border border-sky-400/30 space-y-2 text-xs text-slate-200">
                  <p className="font-semibold text-white">
                    {sparkAnswer === 0
                      ? 'Spot on! Best-case Insertion Sort is O(n).'
                      : 'Not quite — Insertion Sort drops to O(n) on nearly sorted data.'}
                  </p>
                  <p className="text-slate-300 leading-relaxed">
                    Buddy AI Note: Each element is compared against its immediate left neighbor. When almost every element is already positioned correctly, the inner while-loop exits in 1 step.
                  </p>
                  <div className="grid grid-cols-4 gap-2 pt-1 font-mono text-[11px] text-center">
                    <div className="p-2 rounded-lg bg-[#090E23]/80">
                      <p className="text-slate-400">Best</p>
                      <p className="text-emerald-300 font-semibold">O(n)</p>
                    </div>
                    <div className="p-2 rounded-lg bg-[#090E23]/80">
                      <p className="text-slate-400">Avg</p>
                      <p className="text-amber-300 font-semibold">O(n²)</p>
                    </div>
                    <div className="p-2 rounded-lg bg-[#090E23]/80">
                      <p className="text-slate-400">Worst</p>
                      <p className="text-rose-300 font-semibold">O(n²)</p>
                    </div>
                    <div className="p-2 rounded-lg bg-[#090E23]/80">
                      <p className="text-slate-400">Space</p>
                      <p className="text-sky-300 font-semibold">O(1)</p>
                    </div>
                  </div>
                </div>
              )}
            </section>

            {/* Interactive Insertion Sort Visual Trace */}
            <section className="glass-panel rounded-[24px] p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-base font-semibold text-white">
                  Interactive Trace: Insertion Sort on [1, 2, 4, 3, 5]
                </h2>
                <span className="font-mono text-xs text-sky-300 tabular-nums">
                  Step {traceStep + 1} / {TRACE_STEPS.length}
                </span>
              </div>

              <div className="flex items-center justify-center gap-2.5 py-2">
                {TRACE_STEPS[traceStep].array.map((num, idx) => {
                  const active = TRACE_STEPS[traceStep].highlight.includes(idx);
                  return (
                    <div
                      key={`${idx}-${num}`}
                      className={`w-12 h-12 sm:w-14 sm:h-14 rounded-2xl border flex items-center justify-center font-mono text-lg font-bold transition-all ${
                        active
                          ? 'bg-sky-500/25 border-sky-400 text-white scale-105'
                          : 'bg-[#090E23]/80 border-indigo-400/20 text-slate-300'
                      }`}
                    >
                      {num}
                    </div>
                  );
                })}
              </div>

              <p className="text-xs text-slate-200 bg-[#090E23]/70 border border-indigo-400/15 rounded-xl p-3.5">
                {TRACE_STEPS[traceStep].note}
              </p>

              <div className="flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setTraceStep(0)}
                  className="min-h-[42px] px-3.5 rounded-xl glass-panel-soft text-xs font-medium text-slate-200 inline-flex items-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Reset</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setTraceStep((s) => (s + 1) % TRACE_STEPS.length)
                  }
                  className="min-h-[42px] px-4 rounded-xl cta-gradient text-xs font-semibold text-white inline-flex items-center gap-1.5"
                >
                  <Play className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>
                    {traceStep === TRACE_STEPS.length - 1 ? 'Replay Trace' : 'Next Step'}
                  </span>
                </button>
              </div>
            </section>
          </div>

          {/* Right Column: 4-Unit Guided Path */}
          <aside className="lg:col-span-5 space-y-4">
            <section className="glass-panel rounded-[24px] p-6 space-y-4">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-sky-300 shrink-0" aria-hidden="true" />
                <h2 className="font-display text-base font-semibold text-white">
                  4-Unit Learning Path
                </h2>
              </div>
              <div className="space-y-3">
                {UNITS.map((unit) => (
                  <button
                    key={unit.number}
                    type="button"
                    onClick={() => {
                      if (unit.number === 2) setView('hash_maps');
                      else if (unit.number === 1) setView('sprint_quiz');
                    }}
                    className="w-full text-left p-4 rounded-2xl glass-panel-soft hover:border-sky-400/45 transition-colors space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="font-mono text-sky-300">Unit 0{unit.number}</span>
                      <span className="text-slate-400">{unit.status}</span>
                    </div>
                    <p className="text-sm font-semibold text-white">{unit.title}</p>
                    <p className="text-xs text-slate-400">{unit.meta}</p>
                  </button>
                ))}
              </div>
            </section>
          </aside>
        </div>
      )}

      {/* VIEW 2: UNIT 2 HASH MAPS & MEMORY MODELS BLUEPRINT */}
      {view === 'hash_maps' && (
        <div className="space-y-5">
          <section className="glass-panel rounded-[24px] p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-xs font-mono text-sky-300">
                  Unit 02 Blueprint · Constant-Time Indexing
                </p>
                <h2 className="mt-1 font-display text-xl sm:text-2xl font-semibold text-white">
                  Hash Maps &amp; Memory Models
                </h2>
              </div>
              <span className="font-mono text-xs text-emerald-300">
                Avg Lookup: O(1) · Resize Threshold: α = 0.75
              </span>
            </div>

            {/* Interactive Hash Engine */}
            <div className="p-5 rounded-2xl bg-[#090E23]/80 border border-indigo-400/20 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <label
                  htmlFor="hash-key-input"
                  className="text-xs font-semibold text-slate-200 flex items-center gap-2"
                >
                  <Cpu className="w-4 h-4 text-sky-300" aria-hidden="true" />
                  <span>Try Live Hash Engine Pipeline (8-Bucket RAM Table)</span>
                </label>
                <input
                  id="hash-key-input"
                  type="text"
                  value={hashKeyInput}
                  onChange={(e) => setHashKeyInput(e.target.value)}
                  placeholder="Enter any key..."
                  className="min-h-[42px] px-3.5 rounded-xl bg-[#10183B] border border-indigo-400/30 font-mono text-xs text-white focus:outline-none focus:border-sky-400 sm:w-64"
                />
              </div>

              {/* Pipeline Boxes */}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-3 rounded-xl glass-panel-soft">
                  <p className="text-slate-400">1. Raw Key</p>
                  <p className="mt-1 font-mono text-white truncate">
                    &quot;{hashKeyInput || 'key'}&quot;
                  </p>
                </div>
                <div className="p-3 rounded-xl glass-panel-soft">
                  <p className="text-slate-400">2. Hash Code</p>
                  <p className="mt-1 font-mono text-sky-300 tabular-nums">
                    {hashCode}
                  </p>
                </div>
                <div className="p-3 rounded-xl glass-panel-soft">
                  <p className="text-slate-400">3. Modulo Compression</p>
                  <p className="mt-1 font-mono text-violet-300 tabular-nums">
                    {hashCode} % 8 = {bucket}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-400/40">
                  <p className="text-emerald-200">4. RAM Slot</p>
                  <p className="mt-1 font-mono font-semibold text-white">
                    Bucket [{bucket}]
                  </p>
                </div>
              </div>

              {/* 8 RAM Slots Grid */}
              <div className="grid grid-cols-4 sm:grid-cols-8 gap-2 pt-1">
                {[0, 1, 2, 3, 4, 5, 6, 7].map((slot) => {
                  const active = slot === bucket;
                  return (
                    <div
                      key={slot}
                      className={`p-2.5 rounded-xl border text-center font-mono text-xs transition-colors ${
                        active
                          ? 'bg-sky-500/25 border-sky-400 text-white font-semibold'
                          : 'bg-[#0B112B] border-indigo-400/15 text-slate-400'
                      }`}
                    >
                      [{slot}]
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Collision Resolution & Load Factor */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-2xl glass-panel-soft space-y-1.5">
                <p className="text-sm font-semibold text-white flex items-center gap-2">
                  <Database className="w-4 h-4 text-sky-300" aria-hidden="true" />
                  <span>Collision Resolution</span>
                </p>
                <p className="text-xs text-slate-300 leading-relaxed">
                  When two distinct keys map to the same bucket index, <strong className="text-white">Separate Chaining</strong> stores a small linked list at that slot, while <strong className="text-white">Open Addressing</strong> probes for the next open slot.
                </p>
              </div>
              <div className="p-4 rounded-2xl glass-panel-soft space-y-1.5">
                <p className="text-sm font-semibold text-white">
                  Load Factor (α = n / capacity)
                </p>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Once a hash table passes <span className="font-mono text-emerald-300">α = 0.75</span> (75% full), modern runtimes double capacity and rehash entries to keep lookups near <span className="font-mono text-sky-300">O(1)</span>.
                </p>
              </div>
            </div>

            {/* Quick Intuition Check */}
            <div className="p-5 rounded-2xl bg-indigo-950/55 border border-indigo-400/20 space-y-3">
              <p className="text-xs font-semibold text-sky-300">
                Quick Intuition Check
              </p>
              <p className="text-sm text-white">
                Why does a Hash Map double its backing array once load factor α exceeds 0.75?
              </p>
              <div className="flex flex-wrap gap-2">
                {[
                  {
                    id: 'collisions',
                    label: 'To prevent collision chains from slowing O(1) lookups toward O(n)',
                  },
                  {
                    id: 'sorting',
                    label: 'To keep all keys sorted alphabetically in memory',
                  },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setHashCheckAnswer(opt.id)}
                    className={`min-h-[42px] px-4 py-2 rounded-xl border text-xs font-medium text-left transition-colors ${
                      hashCheckAnswer === opt.id
                        ? opt.id === 'collisions'
                          ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                          : 'bg-rose-500/20 border-rose-400 text-rose-200'
                        : 'glass-panel-soft border-indigo-400/20 text-slate-200'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              {hashCheckAnswer && (
                <p className="text-xs text-slate-300">
                  {hashCheckAnswer === 'collisions'
                    ? 'Correct! Rehashing into a larger table redistributes keys and preserves constant-time lookup.'
                    : 'Hash maps are unordered by design — resizing specifically minimizes hash collisions.'}
                </p>
              )}
            </div>
          </section>
        </div>
      )}

      {/* VIEW 3: BIG-O 3-QUESTION SPRINT QUIZ + XP CELEBRATION SUMMARY */}
      {view === 'sprint_quiz' && (
        <section className="glass-panel rounded-[24px] p-6 sm:p-8 max-w-3xl mx-auto space-y-6">
          {!quizFinished ? (
            <>
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-mono text-sky-300">
                    Big-O Quick Quiz Sprint · Question {quizIndex + 1} of {SPRINT_QUESTIONS.length}
                  </p>
                  <h2 className="mt-1 font-display text-xl font-semibold text-white">
                    Test Your Complexity Intuition
                  </h2>
                </div>
                <span className="font-mono text-xs tabular-nums text-slate-300">
                  {Math.floor(elapsedSeconds / 60)}:
                  {String(elapsedSeconds % 60).padStart(2, '0')}
                </span>
              </div>

              <div className="h-2 w-full rounded-full bg-indigo-950 overflow-hidden">
                <div
                  className="h-full cta-gradient transition-all duration-300"
                  style={{
                    width: `${Math.round(
                      ((quizIndex + 1) / SPRINT_QUESTIONS.length) * 100
                    )}%`,
                  }}
                />
              </div>

              <p className="text-base text-white leading-relaxed font-medium">
                {currentQ.prompt}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {currentQ.options.map((opt, idx) => {
                  const chosen = currentSelection === idx;
                  const isCorrect = idx === currentQ.correctIndex;
                  const revealed = currentSelection !== undefined;
                  let style =
                    'glass-panel-soft border-indigo-400/20 text-slate-200 hover:border-sky-400/50';
                  if (revealed && isCorrect) {
                    style = 'bg-emerald-500/20 border-emerald-400 text-emerald-100';
                  } else if (revealed && chosen && !isCorrect) {
                    style = 'bg-rose-500/20 border-rose-400 text-rose-100';
                  }
                  return (
                    <button
                      key={opt.notation}
                      type="button"
                      disabled={revealed}
                      onClick={() =>
                        setSelectedAnswers((prev) => ({
                          ...prev,
                          [currentQ.id]: idx,
                        }))
                      }
                      className={`min-h-[56px] px-4 py-3 rounded-2xl border text-left transition-colors flex items-center justify-between gap-3 ${style}`}
                    >
                      <span className="text-sm font-medium">{opt.label}</span>
                      <span className="font-mono text-sm font-bold">{opt.notation}</span>
                    </button>
                  );
                })}
              </div>

              {currentSelection !== undefined && (
                <div className="p-4 rounded-2xl bg-sky-500/10 border border-sky-400/30 space-y-1.5 text-xs">
                  <p className="font-semibold text-white">
                    {currentSelection === currentQ.correctIndex
                      ? 'Correct — Buddy AI Breakdown'
                      : 'Review — Buddy AI Breakdown'}
                  </p>
                  <p className="text-slate-200 leading-relaxed">
                    {currentQ.explanation}
                  </p>
                  <p className="font-mono text-sky-300 pt-1">
                    {currentQ.complexityRef}
                  </p>
                </div>
              )}

              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={currentSelection === undefined}
                  onClick={() => {
                    if (quizIndex < SPRINT_QUESTIONS.length - 1) {
                      setQuizIndex((i) => i + 1);
                    } else {
                      setQuizFinished(true);
                    }
                  }}
                  className="min-h-[46px] px-6 rounded-xl cta-gradient text-sm font-semibold text-white disabled:opacity-40 inline-flex items-center gap-2"
                >
                  <span>
                    {quizIndex < SPRINT_QUESTIONS.length - 1
                      ? 'Next Question'
                      : 'View Sprint Summary'}
                  </span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </>
          ) : (
            /* Sprint Mastered Celebration Summary */
            <div className="space-y-6">
              <div className="text-center space-y-2">
                <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center">
                  <Award className="w-7 h-7 text-emerald-300" aria-hidden="true" />
                </div>
                <p className="text-xs font-mono text-emerald-300">
                  Sprint Complete · Algorithm Logic
                </p>
                <h2 className="font-display text-2xl font-semibold text-white">
                  {accuracyPct >= 67 ? 'Big-O Sprint Mastered!' : 'Sprint Completed'}
                </h2>
              </div>

              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="p-4 rounded-2xl glass-panel-soft">
                  <p className="font-display text-2xl font-bold tabular-nums text-white">
                    {accuracyPct}%
                  </p>
                  <p className="text-xs text-slate-400 mt-0.5">Accuracy</p>
                </div>
                <div className="p-4 rounded-2xl glass-panel-soft">
                  <p className="font-display text-2xl font-bold tabular-nums text-sky-300">
                    {elapsedSeconds}s
                  </p>
                  <p className="text-xs text-slate-400 mt-0.5">Time Elapsed</p>
                </div>
                <div className="p-4 rounded-2xl glass-panel-soft">
                  <p className="font-display text-2xl font-bold tabular-nums text-emerald-300">
                    +15 XP
                  </p>
                  <p className="text-xs text-slate-400 mt-0.5">XP Bounty</p>
                </div>
              </div>

              <div className="space-y-2">
                {SPRINT_QUESTIONS.map((q, idx) => {
                  const passed = selectedAnswers[q.id] === q.correctIndex;
                  return (
                    <div
                      key={q.id}
                      className="p-3.5 rounded-xl glass-panel-soft flex items-center justify-between gap-3 text-xs"
                    >
                      <span className="text-slate-200 truncate">
                        Q{idx + 1}: {q.complexityRef}
                      </span>
                      <span
                        className={`font-semibold shrink-0 ${
                          passed ? 'text-emerald-300' : 'text-amber-300'
                        }`}
                      >
                        {passed ? 'Passed' : 'Reviewed'}
                      </span>
                    </div>
                  );
                })}
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  type="button"
                  disabled={pinning || pinnedSuccess}
                  onClick={handlePinMilestone}
                  className="flex-1 min-h-[48px] px-5 rounded-xl cta-gradient text-sm font-semibold text-white flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>
                    {pinnedSuccess
                      ? 'Pinned to Your Roadmap!'
                      : pinning
                      ? 'Pinning Milestone...'
                      : 'Claim +15 XP & Pin to Roadmap'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={resetSprint}
                  className="min-h-[48px] px-5 rounded-xl glass-panel-soft text-sm font-medium text-slate-200 inline-flex items-center justify-center gap-2"
                >
                  <RotateCcw className="w-4 h-4" aria-hidden="true" />
                  <span>Retry Sprint</span>
                </button>
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
