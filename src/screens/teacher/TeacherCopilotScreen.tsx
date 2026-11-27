import React, { useEffect, useState } from 'react';
import { Check, Send, ShieldCheck, X } from 'lucide-react';
import { apiRequest } from '../../api';
import { EMBLEM_SRC } from '../../components/AppShell';
import { ResilientImage } from '../../components/ResilientImage';
import type {
  BuddyChatMessage,
  TeacherCopilotProposal,
} from '../../types';

interface TeacherCopilotScreenProps {
  authorizedCount: number;
  restrictedCount: number;
}

const PRIORITIES = [
  'Career Guidance',
  'Differentiated Support',
  'Curriculum Alignment',
];

const QUICK_PROMPTS = [
  'Summarize strengths across my consented learners',
  'Suggest a Grade 10B STEM systems challenge brief',
  'How can I support learners with growth focus in storytelling?',
];

export function TeacherCopilotScreen({
  authorizedCount,
  restrictedCount,
}: TeacherCopilotScreenProps) {
  const [priorityFocus, setPriorityFocus] = useState('Career Guidance');
  const [messages, setMessages] = useState<BuddyChatMessage[]>([]);
  const [proposals, setProposals] = useState<Record<string, TeacherCopilotProposal>>({});
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  async function loadHistory() {
    const res = await apiRequest<{
      messages: BuddyChatMessage[];
      proposals: TeacherCopilotProposal[];
    }>('/api/teacher/copilot/history');
    setMessages(res.messages);
    const map: Record<string, TeacherCopilotProposal> = {};
    for (const p of res.proposals) map[p.id] = p;
    setProposals(map);
  }

  useEffect(() => {
    loadHistory();
  }, []);

  async function sendPrompt(textToSend: string) {
    const trimmed = textToSend.trim();
    if (!trimmed || sending) return;
    setSending(true);
    setErrorBanner(null);
    setStatusNotice(null);

    const optimistic: BuddyChatMessage = {
      id: `temp-${Date.now()}`,
      role: 'user',
      text: trimmed,
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, optimistic]);
    setInput('');

    try {
      const res = await apiRequest<{
        userMessage: BuddyChatMessage;
        assistantMessage: BuddyChatMessage;
        proposal: TeacherCopilotProposal | null;
      }>('/api/teacher/copilot/chat', {
        method: 'POST',
        body: JSON.stringify({ message: trimmed, priorityFocus }),
      });
      setMessages((prev) => [
        ...prev.filter((m) => m.id !== optimistic.id),
        res.userMessage,
        res.assistantMessage,
      ]);
      if (res.proposal) {
        setProposals((prev) => ({
          ...prev,
          [res.proposal!.id]: res.proposal!,
        }));
      }
    } catch (err) {
      setMessages((prev) => prev.filter((m) => m.id !== optimistic.id));
      setErrorBanner(
        err instanceof Error ? err.message : 'Unable to reach Teacher Copilot.'
      );
    } finally {
      setSending(false);
    }
  }

  async function handleProposalDecision(
    proposalId: string,
    decision: 'approved' | 'rejected'
  ) {
    const res = await apiRequest<{
      proposal: TeacherCopilotProposal;
      distributedCount: number;
    }>(`/api/teacher/copilot/actions/${proposalId}/confirm`, {
      method: 'POST',
      body: JSON.stringify({ decision }),
    });
    setProposals((prev) => ({ ...prev, [proposalId]: res.proposal }));
    if (decision === 'approved') {
      setStatusNotice(
        `Shared "${res.proposal.title}" with ${res.distributedCount} linked learner(s) in Learner Compass.`
      );
    }
  }

  return (
    <div className="max-w-4xl mx-auto flex flex-col gap-5">
      {/* Header (M-TCH-05) */}
      <section className="glass-panel rounded-[24px] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <ResilientImage
            src={EMBLEM_SRC}
            alt="Teacher Copilot"
            className="w-12 h-12 rounded-2xl object-cover border border-sky-400/40 shrink-0"
          />
          <div>
            <h1 className="font-display text-xl font-semibold text-white">
              Teacher Copilot
            </h1>
            <p className="text-xs text-slate-300">
              Grounded in {authorizedCount} consented learner profile(s) · {restrictedCount} consent-restricted redacted
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 text-xs font-medium text-emerald-300 whitespace-nowrap">
          <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Cohort DPA Guard Active</span>
        </div>
      </section>

      {/* Professional Priorities Selector */}
      <div className="flex flex-wrap items-center gap-2">
        {PRIORITIES.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => setPriorityFocus(p)}
            className={`min-h-[40px] px-4 rounded-xl text-xs font-medium transition-colors whitespace-nowrap ${
              priorityFocus === p
                ? 'bg-sky-500/25 text-sky-200 border border-sky-400/50'
                : 'glass-panel-soft text-slate-300 hover:text-white'
            }`}
          >
            {p}
          </button>
        ))}
      </div>

      {/* Quick Prompts */}
      <div className="flex flex-wrap gap-2">
        {QUICK_PROMPTS.map((q) => (
          <button
            key={q}
            type="button"
            disabled={sending}
            onClick={() => sendPrompt(q)}
            className="min-h-[40px] px-3.5 py-2 rounded-xl glass-panel-soft text-xs font-medium text-sky-200 hover:bg-white/10 transition-colors text-left"
          >
            {q}
          </button>
        ))}
      </div>

      {statusNotice && (
        <div className="p-3.5 rounded-2xl bg-emerald-500/15 border border-emerald-400/35 text-xs text-emerald-200">
          {statusNotice}
        </div>
      )}

      {errorBanner && (
        <div
          role="alert"
          className="p-3.5 rounded-2xl bg-rose-500/15 border border-rose-400/35 text-xs text-rose-200"
        >
          {errorBanner}
        </div>
      )}

      {/* Chat Thread */}
      <section className="glass-panel rounded-[24px] p-5 sm:p-6 space-y-4 min-h-[320px] max-h-[500px] overflow-y-auto">
        {messages.map((msg) => {
          const isUser = msg.role === 'user';
          const proposal = msg.proposalId ? proposals[msg.proposalId] : undefined;

          return (
            <div
              key={msg.id}
              className={`flex flex-col ${isUser ? 'items-end' : 'items-start'} gap-2`}
            >
              <div
                className={`max-w-[88%] sm:max-w-[78%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                  isUser ? 'cta-gradient text-white' : 'glass-panel-soft text-slate-100'
                }`}
              >
                {msg.text}
              </div>

              {proposal && (
                <div className="w-full max-w-[88%] sm:max-w-[78%] rounded-2xl p-4 bg-[#0B1333]/90 border border-sky-400/35 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-display text-sm font-semibold text-white">
                      {proposal.title} · {proposal.className}
                    </p>
                    <span className="text-xs font-medium text-sky-300">
                      {proposal.decision === 'pending'
                        ? `Due in ${proposal.dueDays}d`
                        : proposal.decision === 'approved'
                        ? 'Shared with Class'
                        : 'Dismissed'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300">{proposal.briefDescription}</p>
                  {proposal.decision === 'pending' && (
                    <div className="pt-2 border-t border-indigo-400/15 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <p className="text-xs text-slate-300">
                        Share activity brief with linked learners?
                      </p>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleProposalDecision(proposal.id, 'approved')}
                          className="min-h-[40px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white flex items-center gap-1.5"
                        >
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Approve & Share</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleProposalDecision(proposal.id, 'rejected')}
                          className="min-h-[40px] px-4 rounded-xl glass-panel-soft text-xs font-medium text-slate-200 flex items-center gap-1.5"
                        >
                          <X className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Dismiss</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}

        {sending && (
          <p className="text-xs text-sky-300">
            Teacher Copilot is reviewing consented cohort strengths...
          </p>
        )}
      </section>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendPrompt(input);
        }}
        className="glass-panel rounded-2xl p-2 flex items-center gap-2"
      >
        <input
          type="text"
          value={input}
          disabled={sending}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask Teacher Copilot about your class..."
          className="flex-1 min-h-[46px] px-4 bg-transparent text-sm text-white placeholder:text-slate-400 focus:outline-none"
        />
        <button
          type="submit"
          disabled={sending || !input.trim()}
          aria-label="Send message"
          className="min-h-[44px] min-w-[44px] px-4 rounded-xl cta-gradient text-white flex items-center justify-center disabled:opacity-40"
        >
          <Send className="w-4 h-4" aria-hidden="true" />
        </button>
      </form>
    </div>
  );
}
