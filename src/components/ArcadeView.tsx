import React, { useEffect, useState } from 'react';
import { ArrowLeft, Gamepad2, Trophy, Zap } from 'lucide-react';
import { ARCADE_CATEGORIES, ARCADE_GAMES, type ArcadeGame, type ArcadeQuestion } from '../data/arcadeGames';
import type { AppState } from '../types';

interface ArcadeViewProps {
  state: AppState;
  onScoreResult: (gameId: string, score: number, xpEarned: number) => void;
}

function LogicGateSvg({ gate }: { gate: { k: string; a: number; b: number } }) {
  const isAndFamily = gate.k.endsWith('AND');
  const inverted = /^(NAND|NOR|XNOR)$/.test(gate.k);
  const outX = inverted ? 154 : 140;
  return (
    <svg viewBox="0 0 200 120" className="mx-auto w-full max-w-[280px]" role="img" aria-label={`${gate.k} gate with inputs ${gate.a} and ${gate.b}`} fill="none" stroke="currentColor" strokeWidth="3">
      <path d={`M22 40H${isAndFamily ? 60 : 66}M22 80H${isAndFamily ? 60 : 66}M${outX} 60H178`} />
      <path
        fill="var(--surface-muted)"
        d={
          isAndFamily
            ? 'M60 28H102A32 32 0 0 1 102 92H60Z'
            : 'M58 28C72 44 72 76 58 92H88C114 92 132 76 140 60C132 44 114 28 88 28Z'
        }
      />
      {(gate.k === 'XOR' || gate.k === 'XNOR') && <path d="M50 28C64 44 64 76 50 92" />}
      {inverted && <circle cx="147" cy="60" r="6" fill="var(--surface)" />}
      <text x="14" y="45" fill="currentColor" fontSize="14" fontWeight="700" stroke="none" textAnchor="middle">{gate.a}</text>
      <text x="14" y="85" fill="currentColor" fontSize="14" fontWeight="700" stroke="none" textAnchor="middle">{gate.b}</text>
      <text x="100" y="64" fill="currentColor" fontSize="13" fontWeight="700" stroke="none" textAnchor="middle">{gate.k}</text>
      <text x="188" y="65" fill="var(--pine)" fontSize="15" fontWeight="700" stroke="none" textAnchor="middle">?</text>
    </svg>
  );
}

function ResistorSvg({ bands }: { bands: Array<{ name: string; color: string }> }) {
  return (
    <svg viewBox="0 0 260 80" className="mx-auto w-full max-w-[300px]" role="img" aria-label={`Resistor bands: ${bands.map((b) => b.name).join(', ')}`}>
      <line x1="10" y1="40" x2="60" y2="40" stroke="var(--mute)" strokeWidth="5" />
      <line x1="200" y1="40" x2="250" y2="40" stroke="var(--mute)" strokeWidth="5" />
      <rect x="60" y="18" width="140" height="44" rx="14" fill="#d9c39e" stroke="#8a7452" strokeWidth="2" />
      {[82, 108, 134, 174].map((x, idx) => (
        <rect key={idx} x={x} y="19" width="12" height="42" fill={bands[idx]?.color || '#333'} />
      ))}
    </svg>
  );
}

export function ArcadeView({ state, onScoreResult }: ArcadeViewProps) {
  const [catFilter, setCatFilter] = useState('All');
  const [active, setActive] = useState<ArcadeGame | null>(null);
  const [question, setQuestion] = useState<ArcadeQuestion | null>(null);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [feedback, setFeedback] = useState<string>('');
  const [bits, setBits] = useState<number[]>([]);
  const [timeLeft, setTimeLeft] = useState(60);
  const [ended, setEnded] = useState(false);

  const startGame = (game: ArcadeGame) => {
    setActive(game);
    setScore(0);
    setStreak(0);
    setFeedback('');
    setEnded(false);
    setTimeLeft(60);
    const q = game.generate(0);
    setQuestion(q);
    setBits(Array(q.flipWidth || 4).fill(0));
  };

  useEffect(() => {
    if (!active || ended) return;
    const endAt = Date.now() + timeLeft * 1000;
    const timer = window.setInterval(() => {
      const rem = Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
      setTimeLeft(rem);
      if (rem === 0) {
        window.clearInterval(timer);
        setEnded(true);
        onScoreResult(active.id, score, score * 10);
      }
    }, 250);
    return () => window.clearInterval(timer);
    // Intentionally start clock only when active game or ended changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, ended]);

  const answer = (val: string | number) => {
    if (!active || !question || ended) return;
    const ok = String(val) === String(question.answer);
    const nextScore = ok ? score + 1 : score;
    const nextStreak = ok ? streak + 1 : 0;
    setScore(nextScore);
    setStreak(nextStreak);
    setFeedback(ok ? 'Correct!' : `Answer: ${question.answer}`);
    const level = Math.min(2, Math.floor(nextScore / 4));
    const nextQ = active.generate(level);
    setQuestion(nextQ);
    setBits(Array(nextQ.flipWidth || 4).fill(0));
  };

  const levelNum = Math.floor(state.xp / 200) + 1;
  const xpInLevel = state.xp % 200;

  if (active && question) {
    const bitTotal = bits.reduce((acc, b, idx) => acc + (b ? 2 ** (bits.length - 1 - idx) : 0), 0);
    return (
      <div className="mx-auto max-w-2xl space-y-4">
        <div className="flex items-center justify-between">
          <button type="button" className="os-btn os-btn-ghost text-xs" onClick={() => setActive(null)}>
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Arcade
          </button>
          <div className="flex gap-3 font-mono text-sm font-bold tabular-nums">
            <span className="text-[var(--pine)]">Score: {score}</span>
            <span className="text-[var(--gold)]">Streak: {streak}</span>
            <span className={timeLeft <= 10 ? 'text-[var(--bad)]' : 'text-[var(--ink)]'}>{timeLeft}s</span>
          </div>
        </div>

        <div className="os-card p-6 text-center">
          <div className="text-xs font-bold uppercase tracking-wider text-[var(--mute)]">{active.category}</div>
          <h2 className="mt-1 font-display text-2xl font-bold">{active.icon} {active.title}</h2>

          {ended ? (
            <div className="py-8">
              <Trophy className="mx-auto h-10 w-10 text-[var(--gold)]" />
              <div className="mt-3 font-mono text-4xl font-bold text-[var(--pine)]">{score}</div>
              <div className="mt-1 text-sm text-[var(--mute)]">
                Best: {Math.max(score, state.hi[active.id] || 0)} · Earned +{score * 10} XP
              </div>
              <button type="button" className="os-btn os-btn-primary mt-5" onClick={() => startGame(active)}>
                Play Again
              </button>
            </div>
          ) : (
            <div className="mt-5 space-y-4">
              {question.promptText && <p className="text-sm font-medium text-[var(--mute)]">{question.promptText}</p>}
              {question.gate && <LogicGateSvg gate={question.gate} />}
              {question.resistor && (
                <div>
                  <ResistorSvg bands={question.resistor.bands} />
                  <div className="mt-1 text-xs text-[var(--mute)]">{question.resistor.label}</div>
                </div>
              )}
              {question.bigValue && (
                <div className="font-mono text-3xl font-bold text-[var(--ink)]">{question.bigValue}</div>
              )}
              {question.codeText && (
                <pre className="mx-auto max-w-md overflow-x-auto rounded-xl bg-[var(--surface-muted)] p-4 text-left font-mono text-xs text-[var(--ink)]">
                  {question.codeText}
                </pre>
              )}

              {question.kind === 'bits' ? (
                <div className="space-y-4">
                  <div className="font-mono text-4xl font-bold text-[var(--pine)]">{question.answer}</div>
                  <div className="flex flex-wrap justify-center gap-2">
                    {bits.map((b, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setBits((prev) => prev.map((x, idx) => (idx === i ? 1 - x : x)))}
                        className={`flex h-14 w-12 flex-col items-center justify-center rounded-xl border font-mono transition ${
                          b ? 'border-[var(--pine)] bg-[var(--pine)] text-[var(--on)]' : 'border-[var(--line)] bg-[var(--surface-muted)]'
                        }`}
                      >
                        <span className="text-lg font-bold">{b}</span>
                        <span className="text-[9px] opacity-75">{2 ** (bits.length - 1 - i)}</span>
                      </button>
                    ))}
                  </div>
                  <div className="text-xs text-[var(--mute)]">Current value: <strong className="font-mono">{bitTotal}</strong></div>
                  <button type="button" className="os-btn os-btn-primary" onClick={() => answer(bitTotal)}>
                    Submit Bits
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2.5 pt-2">
                  {question.options.map((opt) => (
                    <button
                      key={String(opt)}
                      type="button"
                      className="os-btn os-btn-ghost py-3.5 font-mono text-base"
                      onClick={() => answer(opt)}
                    >
                      {String(opt)}
                    </button>
                  ))}
                </div>
              )}

              {feedback && (
                <div className={`text-xs font-bold ${feedback === 'Correct!' ? 'text-[var(--ok)]' : 'text-[var(--bad)]'}`}>
                  {feedback}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 font-display text-2xl font-bold text-[var(--ink)]">
            <Gamepad2 className="h-6 w-6 text-[var(--pine)]" /> CpE Arcade
          </h1>
          <p className="text-sm text-[var(--mute)]">
            20 timed drills spanning logic gates, binary/hex, circuits, C++, Big-O, OS scheduling, and 8086 registers.
          </p>
        </div>
        <div className="os-card-flat flex items-center gap-3 px-4 py-2 text-xs">
          <Zap className="h-4 w-4 text-[var(--gold)]" />
          <div>
            <div className="font-bold">Level {levelNum}</div>
            <div className="font-mono text-[10px] text-[var(--mute)]">{state.xp} XP ({xpInLevel}/200)</div>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {['All', ...ARCADE_CATEGORIES].map((cat) => (
          <button
            key={cat}
            type="button"
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              catFilter === cat
                ? 'bg-[var(--pine)] text-[var(--on)]'
                : 'border border-[var(--line)] bg-[var(--surface)] text-[var(--mute)] hover:text-[var(--ink)]'
            }`}
            onClick={() => setCatFilter(cat)}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {ARCADE_GAMES.filter((g) => catFilter === 'All' || g.category === catFilter).map((g) => (
          <button
            key={g.id}
            type="button"
            onClick={() => startGame(g)}
            className="os-card flex flex-col justify-between p-4 text-left transition hover:border-[var(--pine)]"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="text-2xl">{g.icon}</span>
                {state.hi[g.id] != null && (
                  <span className="font-mono text-[10px] font-bold text-[var(--gold)]">Best: {state.hi[g.id]}</span>
                )}
              </div>
              <div className="mt-2 font-display text-sm font-bold text-[var(--ink)]">{g.title}</div>
              <div className="mt-0.5 text-xs text-[var(--mute)]">{g.description}</div>
            </div>
            <div className="mt-3 text-[10px] font-semibold uppercase tracking-wide text-[var(--pine)]">
              {g.category}
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
