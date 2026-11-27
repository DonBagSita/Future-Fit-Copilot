import React, { useEffect, useState } from 'react';
import {
  Check,
  Lock,
  Send,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
import { ApiError, apiRequest } from '../api';
import { EMBLEM_SRC } from '../components/AppShell';
import { ResilientImage } from '../components/ResilientImage';
import type {
  BuddyActionProposal,
  BuddyChatMessage,
  UserAccount,
} from '../types';

interface BuddyAiScreenProps {
  user: UserAccount;
  onOpenPrivacySettings: () => void;
  onRoadmapUpdated: () => void;
}

const QUICK_PROMPTS = [
  'Explain my psychometric results',
  'Show me the skills I need for Software Engineering',
  'Plan my next 2 study milestones',
  'Change my Analytical Thinking score to 99',
];

export function BuddyAiScreen({
  user,
  onOpenPrivacySettings,
  onRoadmapUpdated,
}: BuddyAiScreenProps) {
  const [messages, setMessages] = useState<BuddyChatMessage[]>([]);
  const [proposals, setProposals] = useState<Record<string, BuddyActionProposal>>({});
  const [consentActive, setConsentActive] = useState(true);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  async function loadHistory() {
    const res = await apiRequest<{
      messages: BuddyChatMessage[];
      proposals: BuddyActionProposal[];
      buddyConsentActive: boolean;
    }>('/api/buddy/history');
    setMessages(res.messages);
    const map: Record<string, BuddyActionProposal> = {};
    for (const p of res.proposals) map[p.id] = p;
    setProposals(map);
    setConsentActive(res.buddyConsentActive);
  }

  useEffect(() => {
    loadHistory();
  }, []);

  async function sendMessage(textToSend: string) {
    const trimmed = textToSend.trim();
    if (!trimmed || sending) return;
    setSending(true);
    setErrorBanner(null);

    const optimisticUser: BuddyChatMessage = {
      id: `temp-${Date.now()}`,
      role: 'user',
      text: trimmed,
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, optimisticUser]);
    setInput('');

    try {
      const res = await apiRequest<{
        userMessage: BuddyChatMessage;
        assistantMessage: BuddyChatMessage;
        proposal: BuddyActionProposal | null;
      }>('/api/buddy/chat', {
        method: 'POST',
        body: JSON.stringify({ message: trimmed }),
      });

      setMessages((prev) => [
        ...prev.filter((m) => m.id !== optimisticUser.id),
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
      setMessages((prev) => prev.filter((m) => m.id !== optimisticUser.id));
      if (err instanceof ApiError && err.code === 'CONSENT_REQUIRED') {
        setConsentActive(false);
      }
      setErrorBanner(
        err instanceof Error ? err.message : 'Unable to reach Buddy AI right now.'
      );
    } finally {
      setSending(false);
    }
  }

  async function handleProposalDecision(
    proposalId: string,
    decision: 'approved' | 'rejected'
  ) {
    const res = await apiRequest<{ proposal: BuddyActionProposal }>(
      `/api/buddy/actions/${proposalId}/confirm`,
      {
        method: 'POST',
        body: JSON.stringify({ decision }),
      }
    );
    setProposals((prev) => ({ ...prev, [proposalId]: res.proposal }));
    if (decision === 'approved') {
      onRoadmapUpdated();
    }
  }

  return (
    <div className="max-w-4xl mx-auto flex flex-col gap-5">
      {/* Buddy AI Header */}
      <section className="glass-panel rounded-[24px] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <ResilientImage
            src={EMBLEM_SRC}
            alt="Buddy AI"
            className="w-12 h-12 rounded-2xl object-cover border border-sky-400/40 shrink-0"
          />
          <div>
            <h1 className="font-display text-xl font-semibold text-white">
              Buddy AI · Educational Copilot
            </h1>
            <p className="text-xs text-slate-300">
              Grounded in {user.firstName}’s verified psychometric record · Human-approved roadmap updates
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 text-xs font-medium text-emerald-300 whitespace-nowrap">
          <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{consentActive ? 'DPA Consent Active' : 'Consent Paused'}</span>
        </div>
      </section>

      {/* Kenya DPA Consent Gate when disabled */}
      {!consentActive && (
        <div className="p-5 rounded-2xl bg-amber-500/12 border border-amber-400/35 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Lock className="w-5 h-5 text-amber-300 mt-0.5 shrink-0" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold text-amber-100">
                Buddy AI Guidance Is Paused
              </p>
              <p className="text-xs text-amber-200/80 mt-0.5">
                You disabled Buddy AI under Kenya DPA 2019 Privacy & Consent controls. Re-enable consent to resume personalized guidance.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenPrivacySettings}
            className="min-h-[44px] px-4 rounded-xl bg-amber-500/25 text-amber-100 text-xs font-semibold whitespace-nowrap shrink-0"
          >
            Open Privacy Controls
          </button>
        </div>
      )}

      {errorBanner && consentActive && (
        <div
          role="alert"
          className="p-4 rounded-2xl bg-rose-500/15 border border-rose-400/35 text-sm text-rose-100 flex items-center gap-3"
        >
          <ShieldAlert className="w-5 h-5 text-rose-300 shrink-0" aria-hidden="true" />
          <span>{errorBanner}</span>
        </div>
      )}

      {/* Quick Prompt Chips */}
      <div className="flex flex-wrap gap-2">
        {QUICK_PROMPTS.map((q) => (
          <button
            key={q}
            type="button"
            disabled={!consentActive || sending}
            onClick={() => sendMessage(q)}
            className="min-h-[40px] px-3.5 py-2 rounded-xl glass-panel-soft text-xs font-medium text-sky-200 hover:bg-white/10 transition-colors disabled:opacity-45 text-left"
          >
            {q}
          </button>
        ))}
      </div>

      {/* Conversation Thread */}
      <section className="glass-panel rounded-[24px] p-5 sm:p-6 space-y-4 min-h-[340px] max-h-[520px] overflow-y-auto">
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
                  isUser
                    ? 'cta-gradient text-white'
                    : msg.refusalTriggered
                    ? 'bg-amber-500/12 border border-amber-400/35 text-amber-100'
                    : 'glass-panel-soft text-slate-100'
                }`}
              >
                {msg.refusalTriggered && (
                  <p className="text-xs font-semibold text-amber-300 mb-1 flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Score Immutability Guardrail</span>
                  </p>
                )}
                {msg.text}
              </div>

              {/* Human-Approved Roadmap Proposal Card (Attached Screen 6) */}
              {proposal && (
                <div className="w-full max-w-[88%] sm:max-w-[78%] rounded-2xl p-4 bg-[#0B1333]/90 border border-sky-400/35 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-display text-sm font-semibold text-white">
                      {proposal.proposalTitle}
                    </p>
                    <span className="text-xs font-medium text-sky-300">
                      {proposal.decision === 'pending'
                        ? 'Awaiting confirmation'
                        : proposal.decision === 'approved'
                        ? 'Added to Roadmap'
                        : 'Declined'}
                    </span>
                  </div>

                  <ul className="space-y-1.5 text-xs text-slate-200">
                    {proposal.proposedItems.map((item, idx) => (
                      <li key={idx} className="flex items-center justify-between gap-3">
                        <span>• {item.title}</span>
                        <span className="font-mono text-slate-400 shrink-0">
                          {item.dueDays}d
                        </span>
                      </li>
                    ))}
                  </ul>

                  {proposal.decision === 'pending' && (
                    <div className="pt-2 border-t border-indigo-400/15 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <p className="text-xs text-slate-300">
                        Want to add these to your roadmap?
                      </p>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleProposalDecision(proposal.id, 'approved')}
                          className="min-h-[40px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white flex items-center gap-1.5"
                        >
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Yes</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleProposalDecision(proposal.id, 'rejected')}
                          className="min-h-[40px] px-4 rounded-xl glass-panel-soft text-xs font-medium text-slate-200 hover:text-white flex items-center gap-1.5"
                        >
                          <X className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>No</span>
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
          <div className="text-xs text-sky-300">
            Buddy AI is checking your verified profile...
          </div>
        )}
      </section>

      {/* Message Composer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage(input);
        }}
        className="glass-panel rounded-2xl p-2 flex items-center gap-2"
      >
        <input
          type="text"
          value={input}
          disabled={!consentActive || sending}
          onChange={(e) => setInput(e.target.value)}
          placeholder={
            consentActive
              ? 'Ask anything about your strengths, careers, or study plan...'
              : 'Enable Buddy AI consent in Privacy Controls to chat'
          }
          className="flex-1 min-h-[46px] px-4 bg-transparent text-sm text-white placeholder:text-slate-400 focus:outline-none disabled:opacity-50"
        />
        <button
          type="submit"
          disabled={!consentActive || sending || !input.trim()}
          aria-label="Send message"
          className="min-h-[44px] min-w-[44px] px-4 rounded-xl cta-gradient text-white flex items-center justify-center disabled:opacity-40"
        >
          <Send className="w-4 h-4" aria-hidden="true" />
        </button>
      </form>
    </div>
  );
}
