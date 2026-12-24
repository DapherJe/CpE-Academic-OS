import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  GitBranch,
  List,
  Plus,
  Trash2,
} from 'lucide-react';
import { TERMS, localDateStr } from '../data/curriculum';
import {
  detectPrereqConflicts,
  fmtGrade,
  getCorequisites,
  getCoursePrereqs,
  getCourseStatus,
  getDependentCourses,
  getUnspecifiedPrereqCount,
  relativeDueLabel,
} from '../lib/academicEngine';
import type { AcademicSummary, AppState, Milestone } from '../types';

interface CurriculumViewProps {
  state: AppState;
  summary: AcademicSummary;
  onEditCourse: (code: string) => void;
  onAddMilestone: (m: Milestone) => void;
  onToggleMilestone: (id: string) => void;
  onDeleteMilestone: (id: string) => void;
}

export function CurriculumView({
  state,
  summary,
  onEditCourse,
  onAddMilestone,
  onToggleMilestone,
  onDeleteMilestone,
}: CurriculumViewProps) {
  const [view, setView] = useState<'map' | 'list' | 'milestones'>('map');
  const [selectedCode, setSelectedCode] = useState<string>('Math 111');
  const [msTitle, setMsTitle] = useState('');
  const [msDate, setMsDate] = useState(localDateStr());

  const byCode = useMemo(
    () => Object.fromEntries(summary.courses.map((c) => [c.k, c])),
    [summary.courses],
  );
  const conflicts = useMemo(() => detectPrereqConflicts(state, summary), [state, summary]);

  const selectedCourse = byCode[selectedCode] || summary.courses[0];
  const prereqs = selectedCourse ? getCoursePrereqs(selectedCourse.k) : [];
  const unspecifiedCount = selectedCourse ? getUnspecifiedPrereqCount(selectedCourse.k) : 0;
  const dependents = selectedCourse ? getDependentCourses(selectedCourse.k) : [];
  const coreqs = selectedCourse ? getCorequisites(selectedCourse.k, state) : [];

  const relatedSet = useMemo(() => {
    const s = new Set<string>();
    if (selectedCourse) {
      s.add(selectedCourse.k);
      prereqs.forEach((p) => s.add(p));
      dependents.forEach((d) => s.add(d));
      coreqs.forEach((c) => s.add(c));
    }
    return s;
  }, [selectedCourse, prereqs, dependents, coreqs]);

  const handleAddMilestone = (e: React.FormEvent) => {
    e.preventDefault();
    if (!msTitle.trim()) return;
    onAddMilestone({
      id: `ms-${Date.now()}`,
      title: msTitle.trim(),
      targetDate: msDate,
      done: false,
    });
    setMsTitle('');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-[var(--ink)]">Graduation &amp; Prerequisite Map</h1>
          <p className="text-sm text-[var(--mute)]">
            {summary.earnedUnits} of {summary.totalUnits} units earned ({summary.completionPct.toFixed(1)}%).
            Percentage completion does not automatically guarantee graduation — confirm clearances with SLSU Registrar.
          </p>
        </div>
        <div className="flex gap-1 rounded-xl bg-[var(--surface-muted)] p-1">
          {([
            ['map', 'Dependency Map', GitBranch],
            ['list', 'Status List', List],
            ['milestones', 'Milestones', CheckCircle2],
          ] as const).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                view === id ? 'bg-[var(--surface)] text-[var(--ink)] shadow-xs' : 'text-[var(--mute)]'
              }`}
              onClick={() => setView(id)}
            >
              <Icon className="h-3.5 w-3.5" /> {label}
            </button>
          ))}
        </div>
      </div>

      {conflicts.length > 0 && (
        <div className="rounded-xl border border-[var(--warn)]/40 bg-[var(--warn-soft)] p-3.5 text-xs text-[var(--ink)]">
          <div className="flex items-center gap-1.5 font-bold text-[var(--warn)]">
            <AlertTriangle className="h-4 w-4" /> {conflicts.length} Prerequisite Sequence Warning(s)
          </div>
          <ul className="mt-1.5 list-disc space-y-0.5 pl-5 text-[var(--mute)]">
            {conflicts.map((conf) => (
              <li key={`${conf.courseCode}-${conf.context}`}>
                <button type="button" className="font-mono font-bold text-[var(--ink)] underline" onClick={() => setSelectedCode(conf.courseCode)}>
                  {conf.courseCode}
                </button>{' '}
                ({conf.context}) is missing passed prerequisite(s): {conf.missingPrereqs.join(', ')}
              </li>
            ))}
          </ul>
        </div>
      )}

      {view === 'map' && (
        <div className="grid gap-5 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-8">
            {/* Legend */}
            <div className="flex flex-wrap gap-3 text-[11px] font-medium text-[var(--mute)]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3 w-3 rounded bg-[var(--pine)]" /> Passed / Completed
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3 w-3 rounded border border-[var(--gold)] bg-[var(--gold-soft)]" /> Ongoing
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3 w-3 rounded bg-[var(--bad)]" /> Failed
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3 w-3 rounded bg-[var(--surface-muted)] border border-[var(--line)]" /> Prerequisite Pending
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3 w-3 rounded border border-dashed border-[var(--line)] bg-[var(--surface)]" /> Ready / Upcoming
              </span>
            </div>

            {TERMS.map((term) => {
              const courses = summary.courses.filter((c) => c.t === term);
              return (
                <section key={term} className="os-card p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <h2 className="font-display text-sm font-bold text-[var(--ink)]">{term}</h2>
                    <span className="font-mono text-[11px] text-[var(--mute)] tabular-nums">
                      {courses.filter((c) => c.pass).length}/{courses.length} passed
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4">
                    {courses.map((c) => {
                      const status = getCourseStatus(c, summary, state);
                      const statusCls =
                        status === 'completed'
                          ? 'ok'
                          : status === 'failed'
                            ? 'bad'
                            : status === 'ongoing'
                              ? 'taking'
                              : status === 'prereq_pending'
                                ? 'lock'
                                : '';
                      const isSelected = selectedCourse?.k === c.k;
                      const isDim = selectedCourse && !relatedSet.has(c.k);
                      return (
                        <button
                          key={c.k}
                          type="button"
                          onClick={() => setSelectedCode(c.k)}
                          className={`chip-node ${statusCls} ${isSelected ? 'selected' : ''} ${isDim ? 'opacity-65 hover:opacity-100' : ''}`}
                          title={`${c.k}: ${c.n}`}
                        >
                          <div className="font-mono text-[11px] font-bold leading-tight">{c.k}</div>
                          <div className="mt-0.5 truncate text-[10px] opacity-85">{c.n}</div>
                          <div className="mt-0.5 font-mono text-[10px] opacity-75">
                            {c.cu}u{c.g !== '' ? ` · ${fmtGrade(c.g)}` : ''}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>

          {/* Interactive Prerequisite Inspector Panel */}
          <aside className="lg:col-span-4">
            {selectedCourse && (
              <div className="os-card sticky top-20 p-5">
                <div className="font-mono text-xs font-bold text-[var(--pine)]">{selectedCourse.k}</div>
                <h3 className="mt-0.5 font-display text-lg font-bold text-[var(--ink)]">{selectedCourse.n}</h3>
                <div className="mt-2 flex flex-wrap gap-1.5 text-[11px]">
                  <span className="os-badge bg-[var(--surface-muted)] text-[var(--mute)]">{selectedCourse.t}</span>
                  <span className="os-badge bg-[var(--surface-muted)] text-[var(--mute)]">{selectedCourse.cu} units</span>
                  <span className="os-badge bg-[var(--pine-soft)] text-[var(--pine)]">
                    Status: {getCourseStatus(selectedCourse, summary, state).replace('_', ' ')}
                  </span>
                </div>

                <div className="mt-4 space-y-4 border-t border-[var(--line)] pt-4 text-xs">
                  <div>
                    <div className="mb-1.5 font-bold uppercase tracking-wide text-[var(--mute)]">Prerequisites</div>
                    {prereqs.length === 0 && unspecifiedCount === 0 ? (
                      <p className="text-[var(--mute)]">No prerequisites listed.</p>
                    ) : (
                      <div className="space-y-1.5">
                        {prereqs.map((code) => {
                          const reqCourse = byCode[code];
                          return (
                            <button
                              key={code}
                              type="button"
                              onClick={() => setSelectedCode(code)}
                              className="flex w-full items-center justify-between rounded-lg border border-[var(--line)] px-2.5 py-2 text-left hover:bg-[var(--surface-muted)]"
                            >
                              <span className="font-mono font-semibold">{code}</span>
                              <span className={reqCourse?.pass ? 'font-semibold text-[var(--ok)]' : 'font-semibold text-[var(--warn)]'}>
                                {reqCourse?.pass ? `Passed (${fmtGrade(reqCourse.g)})` : 'Not passed'}
                              </span>
                            </button>
                          );
                        })}
                        {unspecifiedCount > 0 && (
                          <div className="rounded-lg bg-[var(--warn-soft)] p-2 text-[var(--warn)]">
                            Source prospectus specifies {unspecifiedCount} prerequisite(s) without exact course codes. Confirm with your SLSU adviser.
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {coreqs.length > 0 && (
                    <div>
                      <div className="mb-1.5 font-bold uppercase tracking-wide text-[var(--mute)]">Co-requisites</div>
                      <div className="flex flex-wrap gap-1.5">
                        {coreqs.map((c) => (
                          <button key={c} type="button" onClick={() => setSelectedCode(c)} className="os-badge bg-[var(--surface-muted)] font-mono">
                            {c}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div>
                    <div className="mb-1.5 font-bold uppercase tracking-wide text-[var(--mute)]">Unlocks ({dependents.length})</div>
                    {dependents.length === 0 ? (
                      <p className="text-[var(--mute)]">No direct downstream courses listed.</p>
                    ) : (
                      <div className="space-y-1.5">
                        {dependents.map((code) => (
                          <button
                            key={code}
                            type="button"
                            onClick={() => setSelectedCode(code)}
                            className="flex w-full items-center justify-between rounded-lg border border-[var(--line)] px-2.5 py-1.5 text-left hover:bg-[var(--surface-muted)]"
                          >
                            <span className="inline-flex items-center gap-1.5 font-mono font-semibold">
                              <ArrowRight className="h-3 w-3 text-[var(--pine)]" /> {code}
                            </span>
                            <span className="truncate pl-2 text-[10px] text-[var(--mute)]">{byCode[code]?.t}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  className="os-btn os-btn-primary mt-5 w-full"
                  onClick={() => onEditCourse(selectedCourse.k)}
                >
                  Open Course Grade Editor
                </button>
              </div>
            )}
          </aside>
        </div>
      )}

      {view === 'list' && (
        <div className="os-card overflow-x-auto">
          <table className="w-full min-w-[680px] text-sm">
            <thead>
              <tr className="border-b border-[var(--line)] text-left text-[11px] font-semibold uppercase text-[var(--mute)]">
                <th className="px-4 py-2.5">Code</th>
                <th className="px-4 py-2.5">Course Title</th>
                <th className="px-3 py-2.5">Term</th>
                <th className="px-3 py-2.5">Prerequisites</th>
                <th className="px-3 py-2.5">Status</th>
                <th className="px-4 py-2.5 text-right">Grade</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--line)]">
              {summary.courses.map((c) => {
                const status = getCourseStatus(c, summary, state);
                const prs = getCoursePrereqs(c.k);
                const unsp = getUnspecifiedPrereqCount(c.k);
                return (
                  <tr key={c.k} className="cursor-pointer hover:bg-[var(--surface-muted)]/40" onClick={() => onEditCourse(c.k)}>
                    <td className="px-4 py-2 font-mono text-xs font-bold text-[var(--pine)]">{c.k}</td>
                    <td className="px-4 py-2 font-medium">{c.n}</td>
                    <td className="px-3 py-2 text-xs text-[var(--mute)]">{c.t}</td>
                    <td className="px-3 py-2 font-mono text-[11px] text-[var(--mute)]">
                      {prs.length > 0 ? prs.join(', ') : unsp > 0 ? `${unsp} unspecified` : '—'}
                    </td>
                    <td className="px-3 py-2">
                      <span
                        className={`os-badge ${
                          status === 'completed'
                            ? 'bg-[var(--ok-soft)] text-[var(--ok)]'
                            : status === 'failed'
                              ? 'bg-[var(--bad-soft)] text-[var(--bad)]'
                              : status === 'ongoing'
                                ? 'bg-[var(--gold-soft)] text-[var(--warn)]'
                                : 'bg-[var(--surface-muted)] text-[var(--mute)]'
                        }`}
                      >
                        {status.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="px-4 py-2 text-right font-mono text-xs font-semibold tabular-nums">{fmtGrade(c.g)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {view === 'milestones' && (
        <div className="space-y-4">
          <form onSubmit={handleAddMilestone} className="os-card flex flex-wrap gap-2.5 p-4">
            <input
              className="os-input flex-1 min-w-[200px]"
              placeholder="Milestone (e.g. Defend Thesis 1 Proposal)"
              value={msTitle}
              onChange={(e) => setMsTitle(e.target.value)}
              required
            />
            <input
              type="date"
              className="os-input w-44 font-mono"
              value={msDate}
              onChange={(e) => setMsDate(e.target.value)}
              required
            />
            <button type="submit" className="os-btn os-btn-primary">
              <Plus className="h-4 w-4" /> Add Milestone
            </button>
          </form>

          {state.milestones.length === 0 ? (
            <div className="os-card p-8 text-center text-sm text-[var(--mute)]">
              No graduation milestones yet. Track thesis defenses, OJT placement, or clearance dates here.
            </div>
          ) : (
            <div className="divide-y divide-[var(--line)] os-card overflow-hidden">
              {state.milestones.map((m) => (
                <div key={m.id} className="flex items-center justify-between gap-3 px-4 py-3">
                  <label className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      checked={m.done}
                      onChange={() => onToggleMilestone(m.id)}
                      className="h-4 w-4 accent-[var(--pine)]"
                    />
                    <div>
                      <div className={`text-sm font-semibold ${m.done ? 'line-through text-[var(--mute)]' : 'text-[var(--ink)]'}`}>
                        {m.title}
                      </div>
                      <div className="font-mono text-xs text-[var(--mute)]">
                        {m.targetDate} · {m.done ? 'Completed' : relativeDueLabel(m.targetDate)}
                      </div>
                    </div>
                  </label>
                  <button
                    type="button"
                    className="rounded-lg p-1.5 text-[var(--mute)] hover:bg-[var(--bad-soft)] hover:text-[var(--bad)]"
                    onClick={() => onDeleteMilestone(m.id)}
                    aria-label={`Delete milestone ${m.title}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
