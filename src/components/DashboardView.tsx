import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  ShieldAlert,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import {
  computeForecastScenarios,
  computeHonorsRequirement,
  computeTermStats,
  explainGwaCalculation,
  fmtNum,
  getHonorsRules,
  getStanding,
  relativeDueLabel,
} from '../lib/academicEngine';
import { computeStudyAnalytics } from '../lib/studyAndFinance';
import { GwaTrendChart, ProgressRing } from './Charts';
import type { AcademicSummary, AlertItem, AppState, RouteId } from '../types';

interface DashboardViewProps {
  state: AppState;
  summary: AcademicSummary;
  alerts: AlertItem[];
  onNavigate: (r: RouteId) => void;
  onEditCourse: (code: string) => void;
}

export function DashboardView({ state, summary, alerts, onNavigate, onEditCourse }: DashboardViewProps) {
  const standing = getStanding(summary.gwa, state, summary);
  const rules = getHonorsRules(state);
  const goalRule = rules.find((r) => r.name === state.goal) || rules[rules.length - 1];
  const req = computeHonorsRequirement(goalRule, state, summary);
  const forecasts = computeForecastScenarios(state, summary);
  const termStats = computeTermStats(state, summary);
  const study = computeStudyAnalytics(state.studySessions, summary.courses);
  const upcomingTasks = [...state.tasks]
    .filter((t) => !t.done && t.d)
    .sort((a, b) => a.d.localeCompare(b.d))
    .slice(0, 4);
  const currentList = summary.courses.filter((c) => state.currentCourses.includes(c.k));

  return (
    <div className="space-y-6">
      {/* Hero Summary Card */}
      <section className="os-hero p-6">
        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div className="max-w-xl">
            <div className="text-xs font-semibold uppercase tracking-wider text-white/75">
              SLSU · Bachelor of Science in Computer Engineering
            </div>
            <h1 className="mt-1.5 font-display text-2xl font-bold text-white sm:text-3xl">
              {state.profile.fullName ? `Welcome back, ${state.profile.fullName}` : 'Academic Overview'}
            </h1>
            <p className="mt-2 text-sm text-white/85">
              {summary.gwa == null
                ? 'Start recording grades in Grade Tracker or load sample preview data in Settings to unlock full analytics and Latin Honors forecasting.'
                : explainGwaCalculation(summary)}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                className="os-btn bg-white text-[#0b3b2a] hover:bg-white/90"
                onClick={() => onNavigate('grades')}
              >
                <BookOpen className="h-4 w-4" /> Open Grade Tracker
              </button>
              <button
                type="button"
                className="os-btn border border-white/25 bg-white/10 text-white hover:bg-white/20"
                onClick={() => onNavigate('honors')}
              >
                <Award className="h-4 w-4" /> Honors Simulator
              </button>
              <button
                type="button"
                className="os-btn border border-white/25 bg-white/10 text-white hover:bg-white/20"
                onClick={() => onNavigate('assistant')}
              >
                <Sparkles className="h-4 w-4" /> AI Study Tutor
              </button>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-5">
            <ProgressRing
              percent={summary.completionPct}
              size={118}
              stroke={10}
              label={`${summary.completionPct.toFixed(0)}%`}
              sublabel={`${summary.earnedUnits}/${summary.totalUnits}u`}
              color="#e8b83f"
              trackColor="rgba(255,255,255,0.2)"
              textColor="#ffffff"
            />
            <div>
              <div className="text-xs font-medium text-white/75">Cumulative GWA</div>
              <div className="font-mono text-4xl font-bold leading-none text-white tabular-nums">
                {fmtNum(summary.gwa)}
              </div>
              <div className="mt-2 inline-flex items-center gap-1 rounded-md bg-white/15 px-2 py-0.5 text-xs font-semibold text-white">
                {standing}
                {summary.provisional && summary.gwa != null ? ' · Provisional' : ''}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* KPI Strip */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="os-card p-4">
          <div className="text-xs font-semibold text-[var(--mute)]">Units Remaining</div>
          <div className="mt-1 font-mono text-2xl font-bold tabular-nums">{summary.remainingUnits}</div>
          <div className="mt-0.5 text-[11px] text-[var(--mute)]">
            {summary.openCount} course{summary.openCount === 1 ? '' : 's'} left
          </div>
        </div>
        <div className="os-card p-4">
          <div className="text-xs font-semibold text-[var(--mute)]">Target: {state.goal}</div>
          <div className="mt-1 font-mono text-2xl font-bold tabular-nums">
            {req.status === 'achievable'
              ? fmtNum(req.requiredAvg, 2)
              : req.status === 'met'
                ? 'Met'
                : req.status === 'disqualified'
                  ? 'Flagged'
                  : 'Locked'}
          </div>
          <div className="mt-0.5 text-[11px] text-[var(--mute)]">
            {req.status === 'achievable'
              ? `Avg needed (≤ ${goalRule.maxGwa.toFixed(2)})`
              : req.status === 'impossible'
                ? `Best possible: ${fmtNum(req.bestPossibleIfAllOne)}`
                : 'See Honors Simulator'}
          </div>
        </div>
        <div className="os-card p-4">
          <div className="text-xs font-semibold text-[var(--mute)]">Study This Week</div>
          <div className="mt-1 font-mono text-2xl font-bold tabular-nums">
            {(study.weekMinutes / 60).toFixed(1)}h
          </div>
          <div className="mt-0.5 text-[11px] text-[var(--mute)]">
            {study.streakDays}-day streak · {(study.monthMinutes / 60).toFixed(1)}h month
          </div>
        </div>
        <div className="os-card p-4">
          <div className="text-xs font-semibold text-[var(--mute)]">Active Alerts</div>
          <div className="mt-1 font-mono text-2xl font-bold tabular-nums">{alerts.length}</div>
          <div className="mt-0.5 text-[11px] text-[var(--mute)]">
            {alerts.filter((a) => a.severity === 'bad').length} critical · {summary.incCount} INC
          </div>
        </div>
      </section>

      {/* Main Grid: Trend + Forecasting */}
      <div className="grid gap-5 lg:grid-cols-12">
        <section className="os-card p-5 lg:col-span-7">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-[var(--ink)]">GWA Trajectory</h2>
              <p className="text-xs text-[var(--mute)]">Semester vs cumulative unit-weighted average</p>
            </div>
            <button type="button" className="os-btn os-btn-soft text-xs" onClick={() => onNavigate('analytics')}>
              Full Analytics <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <GwaTrendChart data={termStats.map((t) => ({ label: t.term, gwa: t.gwa, cumGwa: t.cumGwa }))} />
        </section>

        <section className="os-card p-5 lg:col-span-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div>
              <h2 className="flex items-center gap-1.5 text-base font-bold text-[var(--ink)]">
                <TrendingUp className="h-4 w-4 text-[var(--pine)]" /> Final GWA Forecast
              </h2>
              <p className="text-xs text-[var(--mute)]">Three modeled scenarios (read-only estimates)</p>
            </div>
          </div>
          <div className="space-y-2.5">
            {forecasts.map((fc) => (
              <div key={fc.id} className="os-card-flat p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[var(--ink)]">{fc.label}</span>
                  <span className="font-mono text-base font-bold text-[var(--pine)] tabular-nums">
                    {fmtNum(fc.projectedCumulativeGwa)}
                  </span>
                </div>
                <p className="mt-1 text-[11px] leading-relaxed text-[var(--mute)]">{fc.assumption}</p>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Bottom Grid: Current Courses + Deadlines + Alerts */}
      <div className="grid gap-5 lg:grid-cols-12">
        <section className="os-card p-5 lg:col-span-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-bold text-[var(--ink)]">Currently Enrolled</h2>
            <span className="font-mono text-xs text-[var(--mute)] tabular-nums">{currentList.length} courses</span>
          </div>
          {currentList.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[var(--line)] p-5 text-center text-sm text-[var(--mute)]">
              No active courses selected. Open a course in Grade Tracker and check “Currently enrolled”.
            </div>
          ) : (
            <div className="divide-y divide-[var(--line)]">
              {currentList.slice(0, 6).map((c) => (
                <button
                  key={c.k}
                  type="button"
                  onClick={() => onEditCourse(c.k)}
                  className="flex w-full items-center justify-between gap-2 py-2.5 text-left hover:bg-[var(--surface-muted)]/60"
                >
                  <div className="min-w-0">
                    <div className="font-mono text-xs font-bold text-[var(--pine)]">{c.k}</div>
                    <div className="truncate text-xs text-[var(--ink)]">{c.n}</div>
                  </div>
                  <span className="font-mono text-xs text-[var(--mute)] tabular-nums">{c.cu}u</span>
                </button>
              ))}
            </div>
          )}
        </section>

        <section className="os-card p-5 lg:col-span-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="flex items-center gap-1.5 text-base font-bold text-[var(--ink)]">
              <CalendarClock className="h-4 w-4 text-[var(--pine)]" /> Upcoming
            </h2>
            <button type="button" className="text-xs font-semibold text-[var(--pine)]" onClick={() => onNavigate('schedule')}>
              View all
            </button>
          </div>
          {upcomingTasks.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[var(--line)] p-5 text-center text-sm text-[var(--mute)]">
              No upcoming exams or deadlines logged.
            </div>
          ) : (
            <div className="space-y-2">
              {upcomingTasks.map((t) => (
                <div key={String(t.id)} className="os-card-flat p-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-bold text-[var(--pine)]">{t.k}</span>
                    <span className="text-[10px] font-semibold text-[var(--warn)]">{relativeDueLabel(t.d)}</span>
                  </div>
                  <div className="mt-0.5 text-xs font-medium text-[var(--ink)]">{t.n}</div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="os-card p-5 lg:col-span-3">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-bold text-[var(--ink)]">Signals</h2>
            <button type="button" className="text-xs font-semibold text-[var(--pine)]" onClick={() => onNavigate('notifications')}>
              History
            </button>
          </div>
          {alerts.length === 0 ? (
            <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-[var(--line)] p-5 text-center text-xs text-[var(--mute)]">
              <CheckCircle2 className="h-5 w-5 text-[var(--ok)]" />
              All clear — no active risk alerts.
            </div>
          ) : (
            <div className="space-y-2">
              {alerts.slice(0, 4).map((a) => (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => onNavigate(a.targetRoute)}
                  className="flex w-full items-start gap-2 rounded-xl border border-[var(--line)] p-2.5 text-left hover:bg-[var(--surface-muted)]"
                >
                  {a.severity === 'bad' ? (
                    <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--bad)]" />
                  ) : (
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--warn)]" />
                  )}
                  <div className="min-w-0">
                    <div className="truncate text-xs font-semibold text-[var(--ink)]">{a.title}</div>
                    <div className="line-clamp-2 text-[10px] text-[var(--mute)]">{a.body}</div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
