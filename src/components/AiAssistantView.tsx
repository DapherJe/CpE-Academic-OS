import React, { useEffect, useState } from 'react';
import { AlertCircle, Send, Sparkles, Trash2 } from 'lucide-react';
import { AI_MODES, AI_TOPICS } from '../data/curriculum';
import { fmtNum } from '../lib/academicEngine';
import type { AcademicSummary, AiChatMessage, AppState } from '../types';

interface AiAssistantViewProps {
  state: AppState;
  summary: AcademicSummary;
  onUpdateHistory: (history: AiChatMessage[]) => void;
}

const QUICK_PROMPTS = [
  'Explain K-map minimization with a 3-variable SOP example.',
  'Walk through solving a first-order linear differential equation step by step.',
  'Debug why a C++ pointer array traversal causes off-by-one errors.',
  'Generate a 4-question quiz on Ohm’s Law and voltage dividers with answers.',
];

export function AiAssistantView({ state, summary, onUpdateHistory }: AiAssistantViewProps) {
  const [topic, setTopic] = useState<string>(AI_TOPICS[0]);
  const [mode, setMode] = useState<string>(AI_MODES[0]);
  const [prompt, setPrompt] = useState('');
  const [includeContext, setIncludeContext] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [serverStatus, setServerStatus] = useState<{ checked: boolean; configured: boolean; model?: string }>({
    checked: false,
    configured: false,
  });

  useEffect(() => {
    let active = true;
    fetch('/api/ai/status')
      .then((res) => (res.ok ? res.json() : { configured: false }))
      .then((data) => {
        if (active) setServerStatus({ checked: true, configured: Boolean(data.configured), model: data.model });
      })
      .catch(() => {
        if (active) setServerStatus({ checked: true, configured: false });
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSend = async (textOverride?: string) => {
    const query = (textOverride ?? prompt).trim();
    if (!query || busy) return;
    setError('');
    setBusy(true);

    const userMsg: AiChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: query,
      topic,
      mode,
      timestamp: new Date().toISOString(),
    };
    const nextHistory = [...state.aiHistory, userMsg];
    onUpdateHistory(nextHistory);
    if (!textOverride) setPrompt('');

    const academicContext = includeContext
      ? `Cumulative GWA: ${fmtNum(summary.gwa)}, Units earned: ${summary.earnedUnits}/${summary.totalUnits}, Current courses: ${state.currentCourses.join(', ') || 'None'}.`
      : '';

    try {
      const res = await fetch('/api/ai/study', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: query,
          topic,
          mode,
          academicContext,
          history: state.aiHistory.slice(-6).map((m) => ({ role: m.role, content: m.content })),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.reply) {
        setError(data.error || 'AI study service is currently unavailable. Configure GEMINI_API_KEY on the backend server.');
        return;
      }
      const assistantMsg: AiChatMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        content: String(data.reply),
        topic,
        mode,
        timestamp: new Date().toISOString(),
      };
      onUpdateHistory([...nextHistory, assistantMsg].slice(-40));
    } catch {
      setError('Could not reach the backend AI endpoint (/api/ai/study). Ensure the Express server is running.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 font-display text-2xl font-bold text-[var(--ink)]">
            <Sparkles className="h-6 w-6 text-[var(--pine)]" /> CpE AI Study Assistant
          </h1>
          <p className="text-sm text-[var(--mute)]">
            Live server-side tutoring for C/C++, calculus, digital logic, electronics, architecture, and embedded systems.
          </p>
        </div>
        {state.aiHistory.length > 0 && (
          <button type="button" className="os-btn os-btn-ghost text-xs" onClick={() => onUpdateHistory([])}>
            <Trash2 className="h-3.5 w-3.5" /> Clear Thread
          </button>
        )}
      </div>

      {serverStatus.checked && !serverStatus.configured && (
        <div className="flex items-start gap-2.5 rounded-xl border border-[var(--warn)]/40 bg-[var(--warn-soft)] p-3.5 text-xs text-[var(--ink)]">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--warn)]" />
          <div>
            <strong>Backend AI integration ready, API key not configured.</strong> This workspace runs securely through{' '}
            <code className="font-mono">POST /api/ai/study</code> with zero browser-side API keys. Set{' '}
            <code className="font-mono">GEMINI_API_KEY</code> in the server environment secrets to activate live responses.
          </div>
        </div>
      )}

      {/* Controls */}
      <div className="os-card grid gap-3 p-4 sm:grid-cols-3">
        <div>
          <label className="mb-1 block text-xs font-semibold text-[var(--mute)]">Topic Focus</label>
          <select className="os-input" value={topic} onChange={(e) => setTopic(e.target.value)}>
            {AI_TOPICS.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-[var(--mute)]">Study Mode</label>
          <select className="os-input" value={mode} onChange={(e) => setMode(e.target.value)}>
            {AI_MODES.map((m) => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>
        </div>
        <div className="flex items-end">
          <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-[var(--line)] bg-[var(--surface-muted)] px-3 py-2 text-xs font-medium text-[var(--ink)]">
            <input
              type="checkbox"
              checked={includeContext}
              onChange={(e) => setIncludeContext(e.target.checked)}
              className="accent-[var(--pine)]"
            />
            Share current GWA &amp; enrolled courses
          </label>
        </div>
      </div>

      {/* Chat Transcript */}
      <div className="os-card flex min-h-[380px] flex-col p-4">
        <div className="os-scroll flex-1 space-y-3 overflow-y-auto pr-1">
          {state.aiHistory.length === 0 ? (
            <div className="py-8 text-center">
              <p className="text-sm font-semibold text-[var(--ink)]">Ask an engineering question to begin.</p>
              <p className="mt-1 text-xs text-[var(--mute)]">
                Try one of the starter prompts below or enter your own problem statement.
              </p>
              <div className="mx-auto mt-5 grid max-w-2xl gap-2 sm:grid-cols-2">
                {QUICK_PROMPTS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => handleSend(q)}
                    className="rounded-xl border border-[var(--line)] bg-[var(--surface-muted)]/60 p-3 text-left text-xs text-[var(--ink)] transition hover:border-[var(--pine)]"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            state.aiHistory.map((m) => (
              <div
                key={m.id}
                className={`rounded-2xl p-3.5 text-sm leading-relaxed ${
                  m.role === 'user'
                    ? 'ml-auto max-w-[85%] bg-[var(--pine)] text-[var(--on)]'
                    : 'mr-auto max-w-[92%] border border-[var(--line)] bg-[var(--surface-muted)] text-[var(--ink)]'
                }`}
              >
                <div className="mb-1 text-[10px] font-semibold uppercase tracking-wide opacity-75">
                  {m.role === 'user' ? 'You' : 'CpE Study Tutor'} · {m.topic} · {m.mode}
                </div>
                <div className="whitespace-pre-wrap break-words font-sans text-sm">{m.content}</div>
              </div>
            ))
          )}
          {busy && (
            <div className="mr-auto max-w-xs rounded-2xl border border-[var(--line)] bg-[var(--surface-muted)] px-4 py-3 text-xs font-medium text-[var(--mute)]">
              Working through your question…
            </div>
          )}
        </div>

        {error && (
          <div className="mt-3 rounded-xl bg-[var(--bad-soft)] px-3 py-2 text-xs font-semibold text-[var(--bad)]" role="alert">
            {error}
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="mt-4 flex gap-2 border-t border-[var(--line)] pt-3"
        >
          <textarea
            rows={2}
            className="os-input flex-1 resize-none"
            placeholder="Paste a problem, concept, C/C++ snippet, or ask for a practice quiz…"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
          />
          <button type="submit" className="os-btn os-btn-primary self-end px-4 py-3" disabled={busy || !prompt.trim()}>
            <Send className="h-4 w-4" /> Send
          </button>
        </form>
      </div>
    </div>
  );
}
