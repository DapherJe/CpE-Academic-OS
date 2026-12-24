import React, { useState } from 'react';
import { Flame, Pause, Play, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { getAllCourses, localDateStr } from '../data/curriculum';
import { computeStudyAnalytics } from '../lib/studyAndFinance';
import { SimpleBarChart } from './Charts';
import type { AcademicSummary, AppState, StudyGoals, StudySession } from '../types';

interface StudyCenterViewProps {
  state: AppState;
  summary: AcademicSummary;
  pomodoro: {
    running: boolean;
    secondsLeft: number;
    phase: 'Focus' | 'Short Break' | 'Long Break';
    courseCode: string;
    completedCount: number;
    onToggle: () => void;
    onReset: () => void;
    onSelectPhase: (p: 'Focus' | 'Short Break' | 'Long Break') => void;
    onSelectCourse: (code: string) => void;
  };
  onUpdateGoals: (goals: StudyGoals) => void;
  onAddManualSession: (s: StudySession) => void;
  onDeleteSession: (id: string) => void;
}

export function StudyCenterView({
  state,
  summary,
  pomodoro,
  onUpdateGoals,
  onAddManualSession,
  onDeleteSession,
}: StudyCenterViewProps) {
  const analytics = computeStudyAnalytics(state.studySessions, summary.courses);
  const courses = getAllCourses(state);
  const [chartView, setChartView] = useState<'daily' | 'monthly'>('daily');
  const [manualCourse, setManualCourse] = useState(state.currentCourses[0] || 'CPE 222');
  const [manualMins, setManualMins] = useState('45');
  const [manualDate, setManualDate] = useState(localDateStr());

  const mm = String(Math.floor(pomodoro.secondsLeft / 60)).padStart(2, '0');
  const ss = String(pomodoro.secondsLeft % 60).padStart(2, '0');

  const handleLogManual = (e: React.FormEvent) => {
    e.preventDefault();
    const mins = Math.max(1, Math.min(600, Number(manualMins) || 0));
    onAddManualSession({
      id: `ss-${Date.now()}`,
      courseCode: manualCourse,
      date: manualDate,
      startedAt: new Date().toISOString(),
      durationMinutes: mins,
      kind: 'Focus',
    });
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-bold text-[var(--ink)]">Study Center 2.0</h1>
        <p className="text-sm text-[var(--mute)]">
          Timestamp-accurate Pomodoro focus timer with daily, weekly, and monthly analytics.
        </p>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="os-card p-3.5">
          <div className="text-[11px] font-semibold text-[var(--mute)]">Today</div>
          <div className="mt-1 font-mono text-2xl font-bold text-[var(--pine)] tabular-nums">
            {(analytics.todayMinutes / 60).toFixed(1)}h
          </div>
          <div className="text-[11px] text-[var(--mute)]">Goal: {(state.studyGoals.dailyMinutes / 60).toFixed(1)}h/day</div>
        </div>
        <div className="os-card p-3.5">
          <div className="text-[11px] font-semibold text-[var(--mute)]">This Week (7d)</div>
          <div className="mt-1 font-mono text-2xl font-bold tabular-nums">{(analytics.weekMinutes / 60).toFixed(1)}h</div>
          <div className="text-[11px] text-[var(--mute)]">Goal: {(state.studyGoals.weeklyMinutes / 60).toFixed(1)}h/wk</div>
        </div>
        <div className="os-card p-3.5">
          <div className="text-[11px] font-semibold text-[var(--mute)]">This Month</div>
          <div className="mt-1 font-mono text-2xl font-bold tabular-nums">{(analytics.monthMinutes / 60).toFixed(1)}h</div>
          <div className="text-[11px] text-[var(--mute)]">{analytics.sessionCount} total focus logs</div>
        </div>
        <div className="os-card p-3.5">
          <div className="text-[11px] font-semibold text-[var(--mute)]">Study Streak</div>
          <div className="mt-1 flex items-center gap-1.5 font-mono text-2xl font-bold text-[var(--gold)] tabular-nums">
            <Flame className="h-5 w-5" /> {analytics.streakDays}d
          </div>
          <div className="text-[11px] text-[var(--mute)]">Completed this session: {pomodoro.completedCount}</div>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        {/* Pomodoro Timer */}
        <section className="os-card flex flex-col justify-between p-5 lg:col-span-5">
          <div>
            <div className="flex gap-1 rounded-xl bg-[var(--surface-muted)] p-1">
              {(['Focus', 'Short Break', 'Long Break'] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => pomodoro.onSelectPhase(p)}
                  className={`flex-1 rounded-lg px-2 py-1.5 text-xs font-semibold transition ${
                    pomodoro.phase === p ? 'bg-[var(--surface)] text-[var(--ink)] shadow-xs' : 'text-[var(--mute)]'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>

            <div className="my-7 text-center">
              <div className="font-mono text-6xl font-bold tracking-tight text-[var(--pine)] tabular-nums">
                {mm}:{ss}
              </div>
              <div className="mt-2 text-xs font-semibold text-[var(--mute)]">
                {pomodoro.running ? 'Timer active (drift-free clock sync)' : 'Paused / Ready'}
              </div>
            </div>

            <div className="flex justify-center gap-2.5">
              <button type="button" className="os-btn os-btn-primary px-6 py-2.5" onClick={pomodoro.onToggle}>
                {pomodoro.running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                <span>{pomodoro.running ? 'Pause' : 'Start / Resume'}</span>
              </button>
              <button type="button" className="os-btn os-btn-ghost" onClick={pomodoro.onReset} aria-label="Reset timer">
                <RotateCcw className="h-4 w-4" /> Reset
              </button>
            </div>
          </div>

          <div className="mt-6 space-y-3 border-t border-[var(--line)] pt-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--mute)]">Active Subject</label>
              <select
                className="os-input"
                value={pomodoro.courseCode}
                onChange={(e) => pomodoro.onSelectCourse(e.target.value)}
              >
                {courses.map((c) => (
                  <option key={c.k} value={c.k}>{c.k} — {c.n}</option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {([
                ['focusMinutes', 'Focus (m)'],
                ['shortBreakMinutes', 'Short (m)'],
                ['longBreakMinutes', 'Long (m)'],
              ] as const).map(([key, label]) => (
                <div key={key}>
                  <label className="mb-0.5 block text-[10px] font-semibold text-[var(--mute)]">{label}</label>
                  <input
                    type="number"
                    min="1"
                    max="120"
                    className="os-input py-1.5 font-mono text-xs tabular-nums"
                    value={state.studyGoals[key]}
                    onChange={(e) =>
                      onUpdateGoals({
                        ...state.studyGoals,
                        [key]: Math.max(1, Math.min(120, Number(e.target.value) || 1)),
                      })
                    }
                  />
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Charts & Observations */}
        <section className="os-card p-5 lg:col-span-7">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold">Study Hours Trend</h2>
              <p className="text-xs text-[var(--mute)]">Daily (14d) and monthly (6mo) logged focus minutes</p>
            </div>
            <div className="flex gap-1 rounded-lg bg-[var(--surface-muted)] p-0.5 text-xs">
              <button
                type="button"
                className={`rounded-md px-2.5 py-1 font-semibold ${chartView === 'daily' ? 'bg-[var(--surface)] shadow-xs' : 'text-[var(--mute)]'}`}
                onClick={() => setChartView('daily')}
              >
                Daily
              </button>
              <button
                type="button"
                className={`rounded-md px-2.5 py-1 font-semibold ${chartView === 'monthly' ? 'bg-[var(--surface)] shadow-xs' : 'text-[var(--mute)]'}`}
                onClick={() => setChartView('monthly')}
              >
                Monthly
              </button>
            </div>
          </div>

          {chartView === 'daily' ? (
            <SimpleBarChart
              data={analytics.dailySeries.map((d) => ({
                label: d.label.split(' ')[1] || d.label,
                value: d.minutes,
                tooltip: `${d.label}: ${d.minutes} min`,
              }))}
              unitSuffix=" min"
              emptyText="Log a study session to see your 14-day focus trend."
            />
          ) : (
            <SimpleBarChart
              data={analytics.monthlySeries.map((m) => ({
                label: m.label,
                value: Number((m.minutes / 60).toFixed(1)),
                tooltip: `${m.label}: ${(m.minutes / 60).toFixed(1)} hrs`,
              }))}
              unitSuffix=" hrs"
              barColor="var(--gold)"
              emptyText="Log study sessions to populate your 6-month trend."
            />
          )}

          <div className="os-card-flat mt-4 p-3 text-xs leading-relaxed text-[var(--mute)]">
            <strong className="text-[var(--ink)]">Observed pattern:</strong> {analytics.observation}
          </div>
        </section>
      </div>

      {/* Subject Breakdown & Manual Log */}
      <div className="grid gap-5 lg:grid-cols-12">
        <section className="os-card p-5 lg:col-span-6">
          <h2 className="mb-3 text-base font-bold">Subject Focus vs. Grade</h2>
          {analytics.correlationRows.length === 0 ? (
            <p className="text-sm text-[var(--mute)]">Log sessions tied to courses to compare hours alongside grades.</p>
          ) : (
            <div className="space-y-2.5">
              {analytics.correlationRows.map((row) => (
                <div key={row.courseCode} className="flex items-center justify-between gap-3 rounded-xl border border-[var(--line)] px-3 py-2 text-xs">
                  <div>
                    <div className="font-mono font-bold text-[var(--pine)]">{row.courseCode}</div>
                    <div className="text-[var(--mute)]">{(row.minutes / 60).toFixed(1)} hrs ({row.minutes} min)</div>
                  </div>
                  <div className="font-mono font-bold tabular-nums">
                    {row.grade != null ? `Grade ${row.grade.toFixed(1)}` : 'Ongoing / Open'}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="os-card p-5 lg:col-span-6">
          <h2 className="mb-3 text-base font-bold">Session History &amp; Manual Log</h2>
          <form onSubmit={handleLogManual} className="mb-3 flex flex-wrap gap-2">
            <select className="os-input flex-1 min-w-[140px]" value={manualCourse} onChange={(e) => setManualCourse(e.target.value)}>
              {courses.map((c) => (
                <option key={c.k} value={c.k}>{c.k}</option>
              ))}
            </select>
            <input type="number" min="1" max="600" className="os-input w-20 font-mono" value={manualMins} onChange={(e) => setManualMins(e.target.value)} aria-label="Minutes" />
            <input type="date" className="os-input w-36 font-mono" value={manualDate} onChange={(e) => setManualDate(e.target.value)} />
            <button type="submit" className="os-btn os-btn-primary">
              <Plus className="h-4 w-4" /> Log
            </button>
          </form>
          <div className="os-scroll max-h-60 divide-y divide-[var(--line)] overflow-y-auto rounded-xl border border-[var(--line)]">
            {state.studySessions.length === 0 ? (
              <div className="p-4 text-center text-xs text-[var(--mute)]">No focus sessions recorded yet.</div>
            ) : (
              [...state.studySessions].reverse().slice(0, 20).map((s) => (
                <div key={s.id} className="flex items-center justify-between px-3 py-2 text-xs">
                  <div>
                    <span className="font-mono font-bold text-[var(--pine)]">{s.courseCode}</span> · {s.date}
                  </div>
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono font-semibold tabular-nums">{s.durationMinutes} min</span>
                    <button
                      type="button"
                      className="text-[var(--mute)] hover:text-[var(--bad)]"
                      onClick={() => onDeleteSession(s.id)}
                      aria-label="Delete study session"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
