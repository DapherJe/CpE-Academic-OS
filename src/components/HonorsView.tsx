import React, { useState } from 'react';
import { Award, CheckCircle2, Info, RotateCcw, ShieldAlert, Target, XCircle } from 'lucide-react';
import { NUMERIC_GRADES, VALID_GRADES } from '../data/curriculum';
import {
  computeDeansList,
  computeHonorsRequirement,
  computeSimulation,
  computeSubjectPlan,
  fmtNum,
  getDisqualificationReasons,
  getHonorsConfig,
  getHonorsRules,
} from '../lib/academicEngine';
import type { AcademicSummary, AppState } from '../types';

interface HonorsViewProps {
  state: AppState;
  summary: AcademicSummary;
  onChangeGoal: (goal: string) => void;
  onUpdateSimGrade: (code: string, grade: string) => void;
  onClearSimGrades: () => void;
  onUpdateTargetGrade: (code: string, grade: string) => void;
  onClearTargetGrades: () => void;
  onToggleDeansListField: (term: string, field: 'regularLoad' | 'noMisconduct' | 'annexB' | 'annexC', value: boolean) => void;
}

export function HonorsView({
  state,
  summary,
  onChangeGoal,
  onUpdateSimGrade,
  onClearSimGrades,
  onUpdateTargetGrade,
  onClearTargetGrades,
  onToggleDeansListField,
}: HonorsViewProps) {
  const [tab, setTab] = useState<'simulator' | 'planner' | 'deans'>('simulator');
  const rules = getHonorsRules(state);
  const cfg = getHonorsConfig(state);
  const disqReasons = getDisqualificationReasons(state, summary);
  const sim = computeSimulation(state, summary);
  const plan = computeSubjectPlan(state, summary);
  const deansRows = computeDeansList(state, summary);

  // Visual GWA progress indicator scale: 2.2 (left) -> 1.0 (right)
  const scalePos = (g: number) => Math.max(0, Math.min(100, ((2.2 - g) / 1.2) * 100));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-[var(--ink)]">Latin Honors Survival Simulator</h1>
          <p className="text-sm text-[var(--mute)]">
            Estimates only — GWA alone does not determine official eligibility. {cfg.notes}
          </p>
        </div>
        <select
          aria-label="Target Latin Honors standing"
          className="os-input w-auto min-w-[230px] shrink-0 font-semibold"
          value={state.goal}
          onChange={(e) => onChangeGoal(e.target.value)}
        >
          {rules.map((r) => (
            <option key={r.name} value={r.name}>
              Goal: {r.name} (≤ {r.maxGwa.toFixed(2)})
            </option>
          ))}
        </select>
      </div>

      {/* Distinct 5-Metric Clarity Strip */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <div className="os-card p-3.5">
          <div className="text-[11px] font-semibold text-[var(--mute)]">Current Actual GWA</div>
          <div className="mt-1 font-mono text-2xl font-bold tabular-nums">{fmtNum(summary.gwa)}</div>
          <div className="text-[10px] text-[var(--mute)]">{summary.gradedUnits} graded units</div>
        </div>
        <div className="os-card p-3.5">
          <div className="text-[11px] font-semibold text-[var(--mute)]">Simulated Projected</div>
          <div className="mt-1 font-mono text-2xl font-bold text-[var(--pine)] tabular-nums">
            {sim.simUnits > 0 ? fmtNum(sim.simulatedGwa) : '—'}
          </div>
          <div className="text-[10px] text-[var(--mute)]">
            {sim.simUnits > 0
              ? `${sim.simUnits} sim units (${sim.deltaFromCurrent != null ? (sim.deltaFromCurrent <= 0 ? sim.deltaFromCurrent.toFixed(3) : `+${sim.deltaFromCurrent.toFixed(3)}`) : ''})`
              : 'Enter sim grades below'}
          </div>
        </div>
        <div className="os-card p-3.5">
          <div className="text-[11px] font-semibold text-[var(--mute)]">Target Goal Cutoff</div>
          <div className="mt-1 font-mono text-2xl font-bold text-[var(--gold)] tabular-nums">
            ≤ {plan.targetRule.maxGwa.toFixed(2)}
          </div>
          <div className="text-[10px] text-[var(--mute)]">{plan.targetRule.name}</div>
        </div>
        <div className="os-card p-3.5">
          <div className="text-[11px] font-semibold text-[var(--mute)]">Required Remaining Avg</div>
          <div className="mt-1 font-mono text-2xl font-bold tabular-nums">
            {(() => {
              const r = computeHonorsRequirement(plan.targetRule, state, summary);
              return r.status === 'achievable'
                ? fmtNum(r.requiredAvg, 2)
                : r.status === 'impossible'
                  ? 'Impossible'
                  : r.status === 'met'
                    ? 'Met'
                    : 'Flagged';
            })()}
          </div>
          <div className="text-[10px] text-[var(--mute)]">{summary.remainingUnits} units open</div>
        </div>
        <div className="os-card col-span-2 p-3.5 lg:col-span-1">
          <div className="text-[11px] font-semibold text-[var(--mute)]">Official Status</div>
          <div className="mt-1 text-sm font-bold leading-snug text-[var(--ink)]">
            {disqReasons.length > 0 ? (
              <span className="text-[var(--bad)]">Check Disqualification</span>
            ) : (
              <span>Unconfirmed (Registrar)</span>
            )}
          </div>
          <div className="mt-0.5 text-[10px] text-[var(--mute)]">Estimate only</div>
        </div>
      </section>

      {disqReasons.length > 0 && (
        <div className="flex items-start gap-3 rounded-xl border border-[var(--bad)]/30 bg-[var(--bad-soft)] p-4 text-sm text-[var(--bad)]">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" />
          <div>
            <div className="font-bold">Disqualification Rule Triggered</div>
            <ul className="mt-1 list-disc pl-4 text-xs">
              {disqReasons.map((r, i) => (
                <li key={i}>{r}</li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* Visual Latin Honors Progress Indicator */}
      <section className="os-card p-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-bold text-[var(--ink)]">Visual Honors Threshold Track (2.20 → 1.00)</h2>
          <span className="text-xs text-[var(--mute)]">Better GWA moves right →</span>
        </div>
        <div className="relative h-6 rounded-full bg-[var(--surface-muted)]">
          {rules.map((r) => (
            <div
              key={r.name}
              className="absolute top-0 bottom-0 border-l-2 border-dashed border-[var(--gold)]"
              style={{ left: `${scalePos(r.maxGwa)}%` }}
              title={`${r.name}: ≤ ${r.maxGwa.toFixed(2)}`}
            >
              <span className="absolute -top-5 -translate-x-1/2 whitespace-nowrap font-mono text-[10px] font-semibold text-[var(--mute)]">
                {r.maxGwa.toFixed(2)}
              </span>
            </div>
          ))}
          {summary.gwa != null && (
            <div
              className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-[var(--pine)] shadow"
              style={{ left: `${scalePos(summary.gwa)}%` }}
              title={`Current Actual GWA: ${fmtNum(summary.gwa)}`}
            />
          )}
          {sim.simUnits > 0 && sim.simulatedGwa != null && (
            <div
              className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-[var(--gold)] shadow"
              style={{ left: `${scalePos(sim.simulatedGwa)}%` }}
              title={`Simulated GWA: ${fmtNum(sim.simulatedGwa)}`}
            />
          )}
        </div>
        <div className="mt-2.5 flex flex-wrap items-center gap-4 text-[11px] text-[var(--mute)]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[var(--pine)]" /> Current actual GWA
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[var(--gold)]" /> Simulated GWA
          </span>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {rules.map((rule) => {
            const req = computeHonorsRequirement(rule, state, summary);
            return (
              <div key={rule.name} className="os-card-flat p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-[var(--ink)]">{rule.name}</span>
                  <span className="font-mono text-xs text-[var(--mute)]">≤ {rule.maxGwa.toFixed(2)}</span>
                </div>
                <div className="mt-2 text-xs">
                  {req.status === 'achievable' && (
                    <span className="inline-flex items-center gap-1 font-semibold text-[var(--ok)]">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Need {fmtNum(req.requiredAvg, 2)} avg over {req.remainingUnits}u
                    </span>
                  )}
                  {req.status === 'met' && (
                    <span className="inline-flex items-center gap-1 font-semibold text-[var(--ok)]">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Met on current completed units
                    </span>
                  )}
                  {req.status === 'impossible' && (
                    <span className="inline-flex items-center gap-1 font-semibold text-[var(--bad)]">
                      <XCircle className="h-3.5 w-3.5" />
                      Unreachable (even 1.0 gives {fmtNum(req.bestPossibleIfAllOne)})
                    </span>
                  )}
                  {req.status === 'disqualified' && (
                    <span className="inline-flex items-center gap-1 font-semibold text-[var(--bad)]">
                      <XCircle className="h-3.5 w-3.5" /> Blocked by disqualification rule
                    </span>
                  )}
                  {req.status === 'missed' && (
                    <span className="text-[var(--mute)]">Cutoff missed (no remaining open units)</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[var(--line)]">
        {([
          ['simulator', 'What-If Grade Simulator'],
          ['planner', 'Independent Target Planner'],
          ['deans', "Dean's List Checklist"],
        ] as const).map(([id, label]) => (
          <button
            key={id}
            type="button"
            className={`border-b-2 px-4 py-2.5 text-sm font-semibold transition ${
              tab === id
                ? 'border-[var(--pine)] text-[var(--pine)]'
                : 'border-transparent text-[var(--mute)] hover:text-[var(--ink)]'
            }`}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'simulator' && (
        <section className="os-card overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--line)] px-4 py-3">
            <div className="text-xs text-[var(--mute)]">
              <Info className="mr-1 inline h-3.5 w-3.5 text-[var(--pine)]" />
              Hypothetical grades below <strong>never overwrite</strong> your actual recorded grades.
            </div>
            <button type="button" className="os-btn os-btn-ghost py-1 text-xs" onClick={onClearSimGrades}>
              <RotateCcw className="h-3.5 w-3.5" /> Clear Simulation
            </button>
          </div>
          {sim.rows.length === 0 ? (
            <div className="p-8 text-center text-sm text-[var(--mute)]">
              All GWA-bearing courses already have actual grades recorded.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] text-sm">
                <thead>
                  <tr className="border-b border-[var(--line)] text-left text-[11px] font-semibold uppercase text-[var(--mute)]">
                    <th className="px-4 py-2.5">Course</th>
                    <th className="px-3 py-2.5">Term</th>
                    <th className="px-3 py-2.5 text-right">Units</th>
                    <th className="px-3 py-2.5">Simulated Grade</th>
                    <th className="px-4 py-2.5 text-right">Single-Course Impact</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--line)]">
                  {sim.rows.map((r) => (
                    <tr key={r.course.k} className="hover:bg-[var(--surface-muted)]/40">
                      <td className="px-4 py-2">
                        <span className="font-mono text-xs font-bold text-[var(--pine)]">{r.course.k}</span>
                        <div className="text-xs text-[var(--mute)]">{r.course.n}</div>
                      </td>
                      <td className="px-3 py-2 text-xs text-[var(--mute)]">{r.course.t}</td>
                      <td className="px-3 py-2 text-right font-mono text-xs tabular-nums">{r.course.cu}</td>
                      <td className="px-3 py-2">
                        <select
                          aria-label={`Simulated grade for ${r.course.k}`}
                          className="os-input w-24 py-1 font-mono text-xs"
                          value={state.simGrades[r.course.k] || ''}
                          onChange={(e) => onUpdateSimGrade(r.course.k, e.target.value)}
                        >
                          <option value="">—</option>
                          {VALID_GRADES.slice(0, 22).map((g) => (
                            <option key={g} value={g}>{g}</option>
                          ))}
                        </select>
                      </td>
                      <td className="px-4 py-2 text-right font-mono text-xs tabular-nums">
                        {r.singleDelta == null ? (
                          '—'
                        ) : (
                          <span className={r.singleDelta <= 0 ? 'text-[var(--ok)]' : 'text-[var(--bad)]'}>
                            {r.singleDelta <= 0 ? r.singleDelta.toFixed(4) : `+${r.singleDelta.toFixed(4)}`}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {tab === 'planner' && (
        <section className="os-card overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--line)] px-4 py-3">
            <div className="flex items-center gap-2 text-xs text-[var(--mute)]">
              <Target className="h-4 w-4 text-[var(--pine)]" />
              <span>
                Locked targets: <strong>{plan.lockedUnits}u</strong> · Unassigned: <strong>{plan.unassignedUnits}u</strong> ·
                {plan.requiredOnUnassigned != null
                  ? ` Remaining avg needed: ${plan.requiredOnUnassigned < 1 ? 'Impossible (< 1.0)' : fmtNum(plan.requiredOnUnassigned, 2)}`
                  : plan.projectedWithTargets != null
                    ? ` Projected GWA: ${fmtNum(plan.projectedWithTargets)}`
                    : ''}
              </span>
            </div>
            <button type="button" className="os-btn os-btn-ghost py-1 text-xs" onClick={onClearTargetGrades}>
              <RotateCcw className="h-3.5 w-3.5" /> Reset Targets
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[540px] text-sm">
              <thead>
                <tr className="border-b border-[var(--line)] text-left text-[11px] font-semibold uppercase text-[var(--mute)]">
                  <th className="px-4 py-2.5">Course</th>
                  <th className="px-3 py-2.5">Term</th>
                  <th className="px-3 py-2.5 text-right">Units</th>
                  <th className="px-4 py-2.5">Target Grade (1.0–3.0)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--line)]">
                {plan.planned.map((p) => (
                  <tr key={p.course.k}>
                    <td className="px-4 py-2">
                      <span className="font-mono text-xs font-bold text-[var(--pine)]">{p.course.k}</span>
                      <div className="text-xs text-[var(--mute)]">{p.course.n}</div>
                    </td>
                    <td className="px-3 py-2 text-xs text-[var(--mute)]">{p.course.t}</td>
                    <td className="px-3 py-2 text-right font-mono text-xs tabular-nums">{p.course.cu}</td>
                    <td className="px-4 py-2">
                      <select
                        aria-label={`Target grade for ${p.course.k}`}
                        className="os-input w-24 py-1 font-mono text-xs"
                        value={state.pick[p.course.k] || ''}
                        onChange={(e) => onUpdateTargetGrade(p.course.k, e.target.value)}
                      >
                        <option value="">Auto</option>
                        {NUMERIC_GRADES.map((g) => (
                          <option key={g} value={g}>{g}</option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {tab === 'deans' && (
        <section className="space-y-3">
          {deansRows.length === 0 ? (
            <div className="os-card p-8 text-center text-sm text-[var(--mute)]">
              Record semester grades to evaluate Dean&apos;s List criteria (18+ units, GWA ≤ 1.75, no failing/INC, regular load, no misconduct).
            </div>
          ) : (
            deansRows.map((row) => (
              <div key={row.term} className="os-card flex flex-wrap items-center justify-between gap-4 p-4">
                <div>
                  <div className="flex items-center gap-2">
                    <Award className={`h-4 w-4 ${row.eligible ? 'text-[var(--ok)]' : 'text-[var(--mute)]'}`} />
                    <span className="font-display text-base font-bold">{row.term}</span>
                    <span
                      className={`os-badge ${
                        row.eligible
                          ? 'bg-[var(--ok-soft)] text-[var(--ok)]'
                          : 'bg-[var(--surface-muted)] text-[var(--mute)]'
                      }`}
                    >
                      {row.eligible ? 'Estimate: Eligible' : 'Estimate: Not Eligible'}
                    </span>
                  </div>
                  <div className="mt-1 font-mono text-xs text-[var(--mute)] tabular-nums">
                    GWA: <strong className="text-[var(--ink)]">{fmtNum(row.gwa)}</strong> · Graded Units: {row.gradedUnits} ·
                    {row.hasFail ? ' Has failing grade' : ' No failing'} · {row.hasInc ? 'Has INC' : 'No INC'}
                  </div>
                </div>
                <div className="flex flex-wrap gap-3 text-xs">
                  {([
                    ['regularLoad', 'Regular load'],
                    ['noMisconduct', 'No misconduct'],
                    ['annexB', 'Annex B'],
                    ['annexC', 'Annex C'],
                  ] as const).map(([field, lbl]) => (
                    <label key={field} className="inline-flex items-center gap-1.5 font-medium">
                      <input
                        type="checkbox"
                        checked={Boolean(row.entry[field] ?? (field === 'regularLoad' ? row.regularLoad : field === 'noMisconduct' ? row.noMisconduct : false))}
                        onChange={(e) => onToggleDeansListField(row.term, field, e.target.checked)}
                        className="accent-[var(--pine)]"
                      />
                      {lbl}
                    </label>
                  ))}
                </div>
              </div>
            ))
          )}
        </section>
      )}
    </div>
  );
}
