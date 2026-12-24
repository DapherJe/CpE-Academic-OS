import React, { useState } from 'react';
import { AlertTriangle, Award, Flame, TrendingDown, TrendingUp } from 'lucide-react';
import { ANALYTICS_CATEGORIES } from '../data/curriculum';
import {
  computeFilteredAnalytics,
  computeForecastScenarios,
  computeHonorsRequirement,
  computeInsights,
  computeTermStats,
  fmtGrade,
  fmtNum,
  getHonorsRules,
} from '../lib/academicEngine';
import { GwaTrendChart, HorizontalGwaBars } from './Charts';
import type { AcademicSummary, AppState } from '../types';

interface AnalyticsViewProps {
  state: AppState;
  summary: AcademicSummary;
  onEditCourse: (code: string) => void;
  onChangeGoal: (goal: string) => void;
}

export function AnalyticsView({ state, summary, onEditCourse, onChangeGoal }: AnalyticsViewProps) {
  const [year, setYear] = useState('all');
  const [semester, setSemester] = useState('all');
  const [category, setCategory] = useState('all');
  const [type, setType] = useState<'all' | 'lecture' | 'lab'>('all');

  const filtered = computeFilteredAnalytics(summary, { year, semester, category, type });
  const insights = computeInsights(state, summary);
  const forecasts = computeForecastScenarios(state, summary);
  const termStats = computeTermStats(state, summary);
  const rules = getHonorsRules(state);
  const goalRule = rules.find((r) => r.name === state.goal) || rules[rules.length - 1];
  const advisorReq = computeHonorsRequirement(goalRule, state, summary);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-bold text-[var(--ink)]">Academic Intelligence &amp; Risk</h1>
        <p className="text-sm text-[var(--mute)]">
          Performance diagnostics, high-leverage courses, scenario forecasting, and grade goal guidance.
        </p>
      </div>

      {/* Filters */}
      <div className="os-card grid gap-2.5 p-3 sm:grid-cols-4">
        <select className="os-input" value={year} onChange={(e) => setYear(e.target.value)} aria-label="Filter by year level">
          <option value="all">All Year Levels</option>
          <option value="Year 1">Year 1</option>
          <option value="Year 2">Year 2</option>
          <option value="Year 3">Year 3</option>
          <option value="Year 4">Year 4</option>
        </select>
        <select className="os-input" value={semester} onChange={(e) => setSemester(e.target.value)} aria-label="Filter by semester">
          <option value="all">All Semesters</option>
          <option value="1st Semester">1st Semester</option>
          <option value="2nd Semester">2nd Semester</option>
          <option value="Summer">Summer</option>
        </select>
        <select className="os-input" value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Filter by category">
          <option value="all">All Categories</option>
          {ANALYTICS_CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>{cat}</option>
          ))}
        </select>
        <select className="os-input" value={type} onChange={(e) => setType(e.target.value as typeof type)} aria-label="Filter by course type">
          <option value="all">Lecture &amp; Lab</option>
          <option value="lecture">Lecture only</option>
          <option value="lab">Lab only</option>
        </select>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="os-card p-3.5">
          <div className="text-[11px] font-semibold text-[var(--mute)]">Filtered GWA</div>
          <div className="mt-1 font-mono text-2xl font-bold text-[var(--pine)] tabular-nums">{fmtNum(filtered.gwa)}</div>
          <div className="text-[11px] text-[var(--mute)]">{filtered.units} graded units</div>
        </div>
        <div className="os-card p-3.5">
          <div className="text-[11px] font-semibold text-[var(--mute)]">Graded Courses</div>
          <div className="mt-1 font-mono text-2xl font-bold tabular-nums">{filtered.graded.length}</div>
          <div className="text-[11px] text-[var(--mute)]">of {filtered.filtered.length} matching</div>
        </div>
        <div className="os-card p-3.5">
          <div className="text-[11px] font-semibold text-[var(--mute)]">Below Target / Risk</div>
          <div className="mt-1 font-mono text-2xl font-bold text-[var(--warn)] tabular-nums">{insights.belowTarget.length}</div>
          <div className="text-[11px] text-[var(--mute)]">Above alert cutoff</div>
        </div>
        <div className="os-card p-3.5">
          <div className="text-[11px] font-semibold text-[var(--mute)]">Latest Trend</div>
          <div className="mt-1 text-xs font-bold leading-snug text-[var(--ink)]">
            {insights.improvingTrend ? (
              <span className="inline-flex items-center gap-1 text-[var(--ok)]">
                <TrendingUp className="h-3.5 w-3.5 shrink-0" /> Improving
              </span>
            ) : insights.decliningTrend ? (
              <span className="inline-flex items-center gap-1 text-[var(--bad)]">
                <TrendingDown className="h-3.5 w-3.5 shrink-0" /> Declining
              </span>
            ) : (
              <span className="text-[var(--mute)]">Stable / Insufficient data</span>
            )}
          </div>
          <div className="mt-0.5 text-[10px] text-[var(--mute)]">
            {insights.improvingTrend || insights.decliningTrend || 'Add 2+ graded terms'}
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid gap-5 lg:grid-cols-12">
        <section className="os-card p-5 lg:col-span-6">
          <h2 className="mb-3 text-base font-bold">Semester Trend</h2>
          <GwaTrendChart data={termStats.map((t) => ({ label: t.term, gwa: t.gwa, cumGwa: t.cumGwa }))} />
        </section>
        <section className="os-card p-5 lg:col-span-6">
          <h2 className="mb-3 text-base font-bold">GWA by Category</h2>
          <HorizontalGwaBars
            items={filtered.byCategory.map((b) => ({
              label: b.category,
              gwa: b.gwa,
              units: b.units,
              count: b.count,
            }))}
          />
        </section>
      </div>

      {/* Forecasting + Grade Goal Advisor */}
      <div className="grid gap-5 lg:grid-cols-12">
        <section className="os-card p-5 lg:col-span-7">
          <h2 className="text-base font-bold">Academic Forecasting (Scenarios &amp; Assumptions)</h2>
          <p className="mt-0.5 text-xs text-[var(--mute)]">
            Estimates cumulative and next-semester GWA strictly without modifying actual grades.
          </p>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            {forecasts.map((fc) => (
              <div key={fc.id} className="os-card-flat p-3.5">
                <div className="text-xs font-bold uppercase tracking-wide text-[var(--mute)]">{fc.label}</div>
                <div className="mt-1 font-mono text-2xl font-bold text-[var(--pine)] tabular-nums">
                  {fmtNum(fc.projectedCumulativeGwa)}
                </div>
                <div className="mt-0.5 font-mono text-[11px] text-[var(--ink)] tabular-nums">
                  Assumed avg: {fc.assumedGrade.toFixed(2)}
                </div>
                <div className="mt-1 text-[11px] font-semibold text-[var(--gold)]">{fc.standing}</div>
                <p className="mt-2 text-[11px] leading-relaxed text-[var(--mute)]">{fc.assumption}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="os-card p-5 lg:col-span-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-1.5 text-base font-bold">
              <Award className="h-4 w-4 text-[var(--pine)]" /> Grade Goal Advisor
            </h2>
          </div>
          <select
            className="os-input mt-3"
            value={state.goal}
            onChange={(e) => onChangeGoal(e.target.value)}
            aria-label="Select target academic standing"
          >
            {rules.map((r) => (
              <option key={r.name} value={r.name}>
                {r.name} (≤ {r.maxGwa.toFixed(2)})
              </option>
            ))}
          </select>
          <div className="os-card-flat mt-3 p-3.5 text-sm">
            {advisorReq.status === 'achievable' ? (
              <>
                <div className="text-xs text-[var(--mute)]">Suggested average for remaining {advisorReq.remainingUnits} units</div>
                <div className="mt-1 font-mono text-3xl font-bold text-[var(--pine)] tabular-nums">
                  {fmtNum(advisorReq.requiredAvg, 2)}
                </div>
                <p className="mt-2 text-xs text-[var(--mute)]">
                  Aim for roughly <strong>{advisorReq.requiredAvg! <= 1.25 ? '1.0–1.2' : advisorReq.requiredAvg! <= 1.55 ? '1.2–1.5' : '1.5–1.8'}</strong> on high-unit major courses (3u–6u) such as Thesis, OJT, and Embedded Systems for maximum leverage.
                </p>
              </>
            ) : advisorReq.status === 'impossible' ? (
              <p className="text-xs font-semibold text-[var(--bad)]">
                {state.goal} cannot be reached mathematically from current completed grades. Best achievable GWA with all 1.0s is {fmtNum(advisorReq.bestPossibleIfAllOne)}.
              </p>
            ) : advisorReq.status === 'disqualified' ? (
              <p className="text-xs font-semibold text-[var(--bad)]">
                A configured disqualification rule is active. Review the Latin Honors tab.
              </p>
            ) : (
              <p className="text-xs text-[var(--mute)]">
                All units are graded. Current standing: <strong>{advisorReq.status === 'met' ? 'Target met' : 'Target missed'}</strong>.
              </p>
            )}
          </div>
        </section>
      </div>

      {/* Strongest, Weakest, High Leverage, Below Target */}
      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
        <section className="os-card p-4">
          <h3 className="mb-2.5 text-sm font-bold text-[var(--ok)]">Strongest Subjects</h3>
          {insights.strongest.length === 0 ? (
            <p className="text-xs text-[var(--mute)]">No graded courses yet.</p>
          ) : (
            <div className="space-y-1.5">
              {insights.strongest.map((c) => (
                <button key={c.k} type="button" onClick={() => onEditCourse(c.k)} className="flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left hover:bg-[var(--surface-muted)]">
                  <span className="truncate text-xs font-semibold">{c.k}</span>
                  <span className="font-mono text-xs font-bold text-[var(--ok)]">{fmtGrade(c.g)}</span>
                </button>
              ))}
            </div>
          )}
        </section>

        <section className="os-card p-4">
          <h3 className="mb-2.5 text-sm font-bold text-[var(--bad)]">Weakest Subjects</h3>
          {insights.weakest.length === 0 ? (
            <p className="text-xs text-[var(--mute)]">No graded courses yet.</p>
          ) : (
            <div className="space-y-1.5">
              {insights.weakest.map((c) => (
                <button key={c.k} type="button" onClick={() => onEditCourse(c.k)} className="flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left hover:bg-[var(--surface-muted)]">
                  <span className="truncate text-xs font-semibold">{c.k}</span>
                  <span className="font-mono text-xs font-bold text-[var(--bad)]">{fmtGrade(c.g)}</span>
                </button>
              ))}
            </div>
          )}
        </section>

        <section className="os-card p-4">
          <h3 className="mb-2.5 flex items-center gap-1 text-sm font-bold text-[var(--warn)]">
            <AlertTriangle className="h-3.5 w-3.5" /> Below Target
          </h3>
          {insights.belowTarget.length === 0 ? (
            <p className="text-xs text-[var(--mute)]">No graded subjects flagged below target.</p>
          ) : (
            <div className="space-y-1.5">
              {insights.belowTarget.slice(0, 5).map((c) => (
                <button key={c.k} type="button" onClick={() => onEditCourse(c.k)} className="flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left hover:bg-[var(--surface-muted)]">
                  <span className="truncate text-xs font-semibold">{c.k}</span>
                  <span className="font-mono text-xs font-bold text-[var(--warn)]">{fmtGrade(c.g)}</span>
                </button>
              ))}
            </div>
          )}
        </section>

        <section className="os-card p-4">
          <h3 className="mb-2.5 flex items-center gap-1 text-sm font-bold text-[var(--pine)]">
            <Flame className="h-3.5 w-3.5" /> Highest GWA Influence
          </h3>
          <div className="space-y-1.5">
            {insights.highInfluence.slice(0, 5).map((item) => (
              <button key={item.course.k} type="button" onClick={() => onEditCourse(item.course.k)} className="flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left hover:bg-[var(--surface-muted)]">
                <span className="truncate text-xs font-semibold">{item.course.k}</span>
                <span className="font-mono text-[11px] text-[var(--mute)]">{item.course.cu}u</span>
              </button>
            ))}
          </div>
        </section>
      </div>

      {/* Track breakdown */}
      <section className="os-card p-5">
        <h2 className="mb-3 text-base font-bold">Performance by Engineering Track</h2>
        <HorizontalGwaBars
          items={filtered.byTrack.map((b) => ({
            label: b.track,
            gwa: b.gwa,
            units: b.units,
            count: b.count,
          }))}
        />
      </section>
    </div>
  );
}
