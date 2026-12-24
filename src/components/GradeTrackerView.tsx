import React, { useState } from 'react';
import { Calculator, Edit3, Info, Plus, Search, Trash2 } from 'lucide-react';
import { TERMS, VALID_GRADES } from '../data/curriculum';
import {
  computeTermStats,
  explainGwaCalculation,
  fmtGrade,
  fmtNum,
} from '../lib/academicEngine';
import type { AcademicSummary, AppState, Course, TermKey, TrackKey } from '../types';

interface GradeTrackerViewProps {
  state: AppState;
  summary: AcademicSummary;
  onQuickGrade: (code: string, grade: string) => void;
  onEditCourse: (code: string) => void;
  onAddCustomCourse: (course: Course) => void;
  onDeleteCustomCourse: (code: string) => void;
  onSetAcademicYear: (term: string, year: string) => void;
}

export function GradeTrackerView({
  state,
  summary,
  onQuickGrade,
  onEditCourse,
  onAddCustomCourse,
  onDeleteCustomCourse,
  onSetAcademicYear,
}: GradeTrackerViewProps) {
  const [selectedTerm, setSelectedTerm] = useState<'all' | TermKey>('all');
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'graded' | 'open' | 'taking' | 'failed'>('all');
  const [showFormula, setShowFormula] = useState(false);
  const [showAdd, setShowAdd] = useState(false);

  const [newCode, setNewCode] = useState('');
  const [newTitle, setNewTitle] = useState('');
  const [newTerm, setNewTerm] = useState<TermKey>('Y4 Sem 1');
  const [newUnits, setNewUnits] = useState('3');
  const [newCat, setNewCat] = useState<Course['cat']>('Major');
  const [newTrack, setNewTrack] = useState<TrackKey>('Programming');

  const termStats = computeTermStats(state, summary);

  const visibleTerms = termStats.filter((t) => selectedTerm === 'all' || t.term === selectedTerm);

  const matchesCourse = (c: (typeof summary.courses)[number]) => {
    if (query.trim()) {
      const q = query.toLowerCase();
      if (!c.k.toLowerCase().includes(q) && !c.n.toLowerCase().includes(q)) return false;
    }
    if (statusFilter === 'graded' && c.open) return false;
    if (statusFilter === 'open' && !c.open) return false;
    if (statusFilter === 'taking' && !state.currentCourses.includes(c.k)) return false;
    if (statusFilter === 'failed' && !c.fail) return false;
    return true;
  };

  const handleCreateCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCode.trim() || !newTitle.trim()) return;
    onAddCustomCourse({
      k: newCode.trim(),
      n: newTitle.trim(),
      t: newTerm,
      cu: Math.max(0, Math.min(12, Number(newUnits) || 0)),
      cat: newCat,
      r: newTrack,
      isCustom: true,
    });
    setNewCode('');
    setNewTitle('');
    setShowAdd(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-[var(--ink)]">Grade Tracker</h1>
          <p className="text-sm text-[var(--mute)]">
            Authoritative 80-course SLSU BSCpE record · Actual grades are strictly separated from Simulations and Targets.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className="os-btn os-btn-ghost"
            onClick={() => setShowFormula((v) => !v)}
          >
            <Calculator className="h-4 w-4" /> Formula Breakdown
          </button>
          <button
            type="button"
            className="os-btn os-btn-primary"
            onClick={() => setShowAdd((v) => !v)}
          >
            <Plus className="h-4 w-4" /> Add Custom Subject
          </button>
        </div>
      </div>

      {showFormula && (
        <div className="os-card p-4">
          <div className="flex items-start gap-2.5 text-sm">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[var(--pine)]" />
            <div className="space-y-1">
              <div className="font-bold text-[var(--ink)]">Active Calculation Formula</div>
              <p className="font-mono text-xs text-[var(--mute)]">{explainGwaCalculation(summary)}</p>
              <p className="text-xs text-[var(--mute)]">
                Method: <strong>{state.method === 'pct' ? 'Averaged Term Percentages' : 'Transmuted Term Grades (SLSU default)'}</strong> ·
                1.0–3.0 passing · 5.0 or lapsed INC failing · Non-GWA courses (NSTP/MS 31) excluded from GWA unit denominator.
              </p>
            </div>
          </div>
        </div>
      )}

      {showAdd && (
        <form onSubmit={handleCreateCustom} className="os-card grid gap-3 p-4 sm:grid-cols-6">
          <div className="sm:col-span-6">
            <h3 className="text-sm font-bold text-[var(--ink)]">Add Custom / Elective Subject</h3>
            <p className="text-xs text-[var(--mute)]">
              Kept separately from the 80 official BSCpE courses and flagged cleanly inside the Data Integrity Checker.
            </p>
          </div>
          <input className="os-input sm:col-span-1" placeholder="Code" value={newCode} onChange={(e) => setNewCode(e.target.value)} required />
          <input className="os-input sm:col-span-2" placeholder="Subject Title" value={newTitle} onChange={(e) => setNewTitle(e.target.value)} required />
          <select className="os-input sm:col-span-1" value={newTerm} onChange={(e) => setNewTerm(e.target.value as TermKey)}>
            {TERMS.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
          <input type="number" min="0" max="12" className="os-input font-mono sm:col-span-1" value={newUnits} onChange={(e) => setNewUnits(e.target.value)} />
          <div className="flex gap-2 sm:col-span-1">
            <button type="submit" className="os-btn os-btn-primary flex-1">Add</button>
          </div>
          <select className="os-input sm:col-span-2" value={newCat} onChange={(e) => setNewCat(e.target.value as Course['cat'])}>
            <option value="Major">Major</option>
            <option value="GE">GE</option>
            <option value="Math">Math</option>
            <option value="Basic">Basic</option>
            <option value="Non-GWA">Non-GWA</option>
          </select>
          <select className="os-input sm:col-span-2" value={newTrack} onChange={(e) => setNewTrack(e.target.value as TrackKey)}>
            <option value="Programming">Programming</option>
            <option value="Hardware">Hardware</option>
            <option value="Math">Math</option>
            <option value="Science">Science</option>
            <option value="GE & Languages">GE &amp; Languages</option>
            <option value="Engineering & Research">Engineering &amp; Research</option>
          </select>
          <button type="button" className="os-btn os-btn-ghost sm:col-span-2" onClick={() => setShowAdd(false)}>
            Cancel
          </button>
        </form>
      )}

      {/* Summary KPI strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="os-card p-3.5">
          <div className="text-[11px] font-semibold text-[var(--mute)]">Cumulative GWA</div>
          <div className="mt-0.5 font-mono text-xl font-bold text-[var(--pine)] tabular-nums">{fmtNum(summary.gwa)}</div>
        </div>
        <div className="os-card p-3.5">
          <div className="text-[11px] font-semibold text-[var(--mute)]">Earned / Total Units</div>
          <div className="mt-0.5 font-mono text-xl font-bold tabular-nums">{summary.earnedUnits} / {summary.totalUnits}</div>
        </div>
        <div className="os-card p-3.5">
          <div className="text-[11px] font-semibold text-[var(--mute)]">Passed / Failed</div>
          <div className="mt-0.5 font-mono text-xl font-bold tabular-nums">
            <span className="text-[var(--ok)]">{summary.passedCount}</span> / <span className="text-[var(--bad)]">{summary.failedCount}</span>
          </div>
        </div>
        <div className="os-card p-3.5">
          <div className="text-[11px] font-semibold text-[var(--mute)]">Quality Points</div>
          <div className="mt-0.5 font-mono text-xl font-bold tabular-nums">{summary.qualityPoints.toFixed(2)}</div>
        </div>
      </div>

      {/* Filters */}
      <div className="os-card flex flex-wrap items-center gap-2.5 p-3">
        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[var(--mute)]" />
          <input
            className="os-input pl-9"
            placeholder="Search course code or title…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <select
          className="os-input w-40"
          value={selectedTerm}
          onChange={(e) => setSelectedTerm(e.target.value as 'all' | TermKey)}
        >
          <option value="all">All Semesters</option>
          {TERMS.map((t) => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>
        <select
          className="os-input w-36"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
        >
          <option value="all">All Status</option>
          <option value="graded">Graded</option>
          <option value="open">Pending / Open</option>
          <option value="taking">Currently Taking</option>
          <option value="failed">Failed</option>
        </select>
      </div>

      {/* Term tables */}
      <div className="space-y-4">
        {visibleTerms.map((term) => {
          const filtered = term.courses.filter(matchesCourse);
          if (filtered.length === 0) return null;
          return (
            <section key={term.term} className="os-card overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--line)] bg-[var(--surface-muted)]/60 px-4 py-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h2 className="font-display text-base font-bold text-[var(--ink)]">{term.term}</h2>
                  <input
                    className="w-28 rounded-lg border border-[var(--line)] bg-[var(--surface)] px-2 py-0.5 font-mono text-[11px] text-[var(--ink)]"
                    placeholder="AY 2025-2026"
                    value={term.academicYear}
                    onChange={(e) => onSetAcademicYear(term.term, e.target.value)}
                    aria-label={`Academic year for ${term.term}`}
                  />
                </div>
                <div className="flex items-center gap-4 text-xs font-mono tabular-nums">
                  <span className="text-[var(--mute)]">
                    Units: <strong className="text-[var(--ink)]">{term.earnedUnits}/{term.totalUnits}</strong>
                  </span>
                  <span className="text-[var(--mute)]">
                    Term GWA: <strong className="text-[var(--pine)]">{fmtNum(term.gwa)}</strong>
                  </span>
                  <span className="hidden text-[var(--mute)] sm:inline">
                    Cum: <strong className="text-[var(--ink)]">{fmtNum(term.cumGwa)}</strong>
                  </span>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[680px] text-sm">
                  <thead>
                    <tr className="border-b border-[var(--line)] text-left text-[11px] font-semibold uppercase tracking-wide text-[var(--mute)]">
                      <th className="px-4 py-2.5">Code</th>
                      <th className="px-4 py-2.5">Subject Title</th>
                      <th className="px-3 py-2.5 text-right">Units</th>
                      <th className="px-3 py-2.5 text-right">Midterm</th>
                      <th className="px-3 py-2.5 text-right">Final Term</th>
                      <th className="px-3 py-2.5">Final Grade</th>
                      <th className="px-4 py-2.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--line)]">
                    {filtered.map((c) => {
                      const taking = state.currentCourses.includes(c.k);
                      return (
                        <tr key={c.k} className="hover:bg-[var(--surface-muted)]/40">
                          <td className="whitespace-nowrap px-4 py-2">
                            <div className="font-mono text-xs font-bold text-[var(--pine)]">{c.k}</div>
                            <div className="flex flex-wrap gap-1">
                              {c.isCustom && (
                                <span className="text-[10px] font-semibold text-[var(--warn)]">Custom</span>
                              )}
                              {taking && (
                                <span className="text-[10px] font-semibold text-[var(--gold)]">Ongoing</span>
                              )}
                            </div>
                          </td>
                          <td className="px-4 py-2">
                            <div className="font-medium text-[var(--ink)]">{c.n}</div>
                            <div className="text-[11px] text-[var(--mute)]">
                              {c.cat} {c.r ? `· ${c.r}` : ''}
                              {c.hasSavedTarget ? ` · Target ${state.pick[c.k]}` : ''}
                              {c.hasSavedSimulation ? ` · Sim ${state.simGrades[c.k]}` : ''}
                            </div>
                          </td>
                          <td className="px-3 py-2 text-right font-mono text-xs tabular-nums">
                            {c.cat === 'Non-GWA' ? '0*' : c.cu}
                          </td>
                          <td className="px-3 py-2 text-right font-mono text-xs text-[var(--mute)] tabular-nums">
                            {fmtGrade(c.mg)}
                          </td>
                          <td className="px-3 py-2 text-right font-mono text-xs text-[var(--mute)] tabular-nums">
                            {fmtGrade(c.fg)}
                          </td>
                          <td className="px-3 py-2">
                            <select
                              aria-label={`Final grade for ${c.k}`}
                              className={`os-input w-28 py-1 font-mono text-xs font-semibold tabular-nums ${
                                c.fail
                                  ? 'border-[var(--bad)] bg-[var(--bad-soft)] text-[var(--bad)]'
                                  : c.pass
                                    ? 'border-[var(--ok)]/40 bg-[var(--ok-soft)]/60 text-[var(--ok)]'
                                    : ''
                              }`}
                              value={c.s.o || ''}
                              onChange={(e) => onQuickGrade(c.k, e.target.value)}
                            >
                              <option value="">{c.g !== '' && !c.s.o ? `Auto (${fmtGrade(c.g)})` : '—'}</option>
                              {VALID_GRADES.map((g) => (
                                <option key={g} value={g}>{g}</option>
                              ))}
                            </select>
                          </td>
                          <td className="whitespace-nowrap px-4 py-2 text-right">
                            <button
                              type="button"
                              className="os-btn os-btn-ghost px-2.5 py-1 text-xs"
                              onClick={() => onEditCourse(c.k)}
                            >
                              <Edit3 className="h-3.5 w-3.5" /> Details
                            </button>
                            {c.isCustom && (
                              <button
                                type="button"
                                className="ml-1.5 rounded-lg p-1.5 text-[var(--mute)] hover:bg-[var(--bad-soft)] hover:text-[var(--bad)]"
                                onClick={() => onDeleteCustomCourse(c.k)}
                                aria-label={`Delete custom course ${c.k}`}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
