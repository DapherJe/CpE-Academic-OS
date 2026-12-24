import React, { useEffect, useState } from 'react';
import { Calculator, Info, Plus, Trash2, X } from 'lucide-react';
import { LEDGER_LABELS, VALID_GRADES } from '../data/curriculum';
import {
  explainCourseCalculation,
  fmtGrade,
  fmtNum,
  isNum,
  pctToGrade,
  requiredFinalTermPct,
} from '../lib/academicEngine';
import type { AppState, ComputedCourse, CourseRecord, ScoreField } from '../types';

interface CourseModalProps {
  course: ComputedCourse | null;
  state: AppState;
  onClose: () => void;
  onSave: (code: string, rec: CourseRecord, isTaking: boolean) => void;
}

export function CourseModal({ course, state, onClose, onSave }: CourseModalProps) {
  const [tab, setTab] = useState<'scores' | 'ledger' | 'details' | 'retakes'>('scores');
  const [draft, setDraft] = useState<CourseRecord>({});
  const [taking, setTaking] = useState(false);
  const [itemField, setItemField] = useState<ScoreField>('ma');
  const [itemName, setItemName] = useState('');
  const [itemEarned, setItemEarned] = useState('');
  const [itemTotal, setItemTotal] = useState('');
  const [retakeGrade, setRetakeGrade] = useState('5.0');
  const [retakeTerm, setRetakeTerm] = useState('');

  useEffect(() => {
    if (!course) return;
    setTab('scores');
    setDraft(JSON.parse(JSON.stringify(state.s[course.k] || {})));
    setTaking(state.currentCourses.includes(course.k));
  }, [course, state]);

  useEffect(() => {
    if (!course) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [course, onClose]);

  if (!course) return null;

  const previewState: AppState = {
    ...state,
    s: { ...state.s, [course.k]: draft },
  };
  const taskWeight = isNum(draft.tw) ? Math.max(0, Math.min(100, Number(draft.tw))) / 100 : 0.6;
  const ledgerVal = (f: ScoreField) => {
    const items = (draft.items || []).filter((i) => i.f === f);
    if (!items.length) return { val: draft[f], overridden: false };
    const tot = items.reduce((a, b) => a + b.t, 0);
    const earn = items.reduce((a, b) => a + b.e, 0);
    return { val: tot > 0 ? (100 * earn) / tot : 0, overridden: true };
  };
  const ma = ledgerVal('ma');
  const me = ledgerVal('me');
  const fa = ledgerVal('fa');
  const fe = ledgerVal('fe');
  const mPct = isNum(ma.val) && isNum(me.val) ? Number(ma.val) * taskWeight + Number(me.val) * (1 - taskWeight) : null;
  const fPct = isNum(fa.val) && isNum(fe.val) ? Number(fa.val) * taskWeight + Number(fe.val) * (1 - taskWeight) : null;
  const liveMid = draft.mg || (mPct != null ? pctToGrade(mPct, true, previewState) : '');
  const liveFin = draft.fg || (fPct != null ? pctToGrade(fPct, false, previewState) : '');
  const avgPct = mPct != null && fPct != null ? (mPct + fPct) / 2 : null;
  const liveCourse: ComputedCourse = {
    ...course,
    s: draft,
    m: mPct,
    f: fPct,
    avg: avgPct,
    mg: liveMid,
    fg: liveFin,
    g: draft.o || (isNum(liveMid) && isNum(liveFin) ? Math.min(5, Math.floor((Number(liveMid) + Number(liveFin)) * 5 + 0.5) / 10 > 3 ? 5 : Math.floor((Number(liveMid) + Number(liveFin)) * 5 + 0.5) / 10) : ''),
  };
  const explanation = explainCourseCalculation(liveCourse, previewState);
  const req15 = isNum(liveMid) ? requiredFinalTermPct(Number(liveMid), 1.5, previewState) : null;
  const req175 = isNum(liveMid) ? requiredFinalTermPct(Number(liveMid), 1.8, previewState) : null;

  const addLedgerItem = () => {
    const e = Number(itemEarned);
    const t = Number(itemTotal);
    if (!itemName.trim() || !Number.isFinite(e) || !Number.isFinite(t) || t <= 0) return;
    setDraft((prev) => ({
      ...prev,
      items: [...(prev.items || []), { f: itemField, n: itemName.trim(), e, t }],
    }));
    setItemName('');
    setItemEarned('');
    setItemTotal('');
  };

  const addRetake = () => {
    setDraft((prev) => ({
      ...prev,
      tries: [...(prev.tries || []), { g: Number(retakeGrade) || 5.0, term: retakeTerm.trim() }],
    }));
    setRetakeTerm('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="course-modal-title"
      onClick={onClose}
    >
      <div
        className="os-card flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-[var(--line)] px-5 py-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs font-bold text-[var(--pine)]">{course.k}</span>
              <span className="os-badge bg-[var(--surface-muted)] text-[var(--mute)]">{course.t}</span>
              <span className="os-badge bg-[var(--surface-muted)] text-[var(--mute)]">{course.cu} unit{course.cu === 1 ? '' : 's'}</span>
              {course.hasSavedTarget && (
                <span className="os-badge bg-[var(--gold-soft)] text-[var(--warn)]">Target: {state.pick[course.k]}</span>
              )}
              {course.hasSavedSimulation && (
                <span className="os-badge bg-[var(--pine-soft)] text-[var(--pine)]">Sim: {state.simGrades[course.k]}</span>
              )}
            </div>
            <h2 id="course-modal-title" className="mt-1 font-display text-lg font-bold text-[var(--ink)]">
              {course.n}
            </h2>
          </div>
          <button
            type="button"
            className="rounded-lg p-1.5 text-[var(--mute)] hover:bg-[var(--surface-muted)]"
            aria-label="Close course editor"
            onClick={onClose}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex gap-1 border-b border-[var(--line)] bg-[var(--surface-muted)]/60 px-5 pt-2">
          {([
            ['scores', 'Scores & Grade'],
            ['ledger', `Score Ledger (${(draft.items || []).length})`],
            ['details', 'Class Details'],
            ['retakes', `Retakes (${(draft.tries || []).length})`],
          ] as const).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`border-b-2 px-3 py-2 text-xs font-semibold transition ${
                tab === id
                  ? 'border-[var(--pine)] text-[var(--pine)]'
                  : 'border-transparent text-[var(--mute)] hover:text-[var(--ink)]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="os-scroll flex-1 overflow-y-auto p-5">
          {tab === 'scores' && (
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-3">
                <div className="os-card-flat p-3 text-center">
                  <div className="text-[11px] font-semibold text-[var(--mute)]">Midterm</div>
                  <div className="mt-1 font-mono text-xl font-bold tabular-nums">{fmtGrade(liveMid)}</div>
                  <div className="font-mono text-[11px] text-[var(--mute)]">{mPct != null ? `${mPct.toFixed(1)}%` : '—'}</div>
                </div>
                <div className="os-card-flat p-3 text-center">
                  <div className="text-[11px] font-semibold text-[var(--mute)]">Final Term</div>
                  <div className="mt-1 font-mono text-xl font-bold tabular-nums">{fmtGrade(liveFin)}</div>
                  <div className="font-mono text-[11px] text-[var(--mute)]">{fPct != null ? `${fPct.toFixed(1)}%` : '—'}</div>
                </div>
                <div className="rounded-xl border border-[var(--pine)]/30 bg-[var(--pine-soft)] p-3 text-center">
                  <div className="text-[11px] font-semibold text-[var(--pine)]">Computed Final</div>
                  <div className="mt-1 font-mono text-xl font-bold text-[var(--pine)] tabular-nums">
                    {fmtGrade(liveCourse.g)}
                  </div>
                  <div className="font-mono text-[11px] text-[var(--pine)]/80">
                    {avgPct != null ? `Avg ${avgPct.toFixed(1)}%` : 'Actual record'}
                  </div>
                </div>
              </div>

              <label className="flex items-center gap-2 text-sm font-medium text-[var(--ink)]">
                <input
                  type="checkbox"
                  checked={taking}
                  onChange={(e) => setTaking(e.target.checked)}
                  className="h-4 w-4 accent-[var(--pine)]"
                />
                Currently enrolled / taking this semester
              </label>

              <div className="grid gap-3 sm:grid-cols-2">
                {(['ma', 'me', 'fa', 'fe'] as const).map((field) => {
                  const info = ledgerVal(field);
                  return (
                    <div key={field}>
                      <div className="mb-1 flex items-center justify-between">
                        <label className="text-xs font-semibold text-[var(--mute)]" htmlFor={`cm-${field}`}>
                          {LEDGER_LABELS[field]} (%)
                        </label>
                        {info.overridden && (
                          <span className="text-[10px] font-semibold text-[var(--warn)]">
                            Ledger overrides ({Number(info.val).toFixed(1)}%)
                          </span>
                        )}
                      </div>
                      <input
                        id={`cm-${field}`}
                        type="number"
                        step="0.1"
                        min="0"
                        max="100"
                        className="os-input font-mono tabular-nums"
                        value={draft[field] || ''}
                        onChange={(e) => setDraft({ ...draft, [field]: e.target.value })}
                        placeholder={info.overridden ? `Auto: ${Number(info.val).toFixed(1)}%` : '0–100'}
                      />
                    </div>
                  );
                })}
              </div>

              <div className="grid gap-3 sm:grid-cols-4">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--mute)]" htmlFor="cm-tw">
                    Task Weight %
                  </label>
                  <input
                    id="cm-tw"
                    type="number"
                    min="0"
                    max="100"
                    className="os-input font-mono tabular-nums"
                    value={draft.tw || ''}
                    placeholder="60"
                    onChange={(e) => setDraft({ ...draft, tw: e.target.value })}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--mute)]" htmlFor="cm-mg">
                    Midterm Grade
                  </label>
                  <select
                    id="cm-mg"
                    className="os-input font-mono"
                    value={draft.mg || ''}
                    onChange={(e) => setDraft({ ...draft, mg: e.target.value })}
                  >
                    <option value="">Auto</option>
                    {VALID_GRADES.map((g) => (
                      <option key={g} value={g}>{g}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--mute)]" htmlFor="cm-fg">
                    Final Term Grade
                  </label>
                  <select
                    id="cm-fg"
                    className="os-input font-mono"
                    value={draft.fg || ''}
                    onChange={(e) => setDraft({ ...draft, fg: e.target.value })}
                  >
                    <option value="">Auto</option>
                    {VALID_GRADES.map((g) => (
                      <option key={g} value={g}>{g}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--mute)]" htmlFor="cm-o">
                    Recorded Final
                  </label>
                  <select
                    id="cm-o"
                    className="os-input font-mono"
                    value={draft.o || ''}
                    onChange={(e) => setDraft({ ...draft, o: e.target.value })}
                  >
                    <option value="">Auto</option>
                    {VALID_GRADES.map((g) => (
                      <option key={g} value={g}>{g}</option>
                    ))}
                  </select>
                </div>
              </div>

              {draft.o === 'INC' && (
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--mute)]" htmlFor="cm-inc">
                    INC Date Recorded (1-year lapse tracker)
                  </label>
                  <input
                    id="cm-inc"
                    type="date"
                    className="os-input font-mono"
                    value={draft.incDate || ''}
                    onChange={(e) => setDraft({ ...draft, incDate: e.target.value })}
                  />
                </div>
              )}

              {isNum(liveMid) && (
                <div className="os-card-flat flex flex-wrap items-center gap-4 px-3.5 py-2.5 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--ink)]">
                    <Calculator className="h-3.5 w-3.5 text-[var(--pine)]" /> Needed in Final Term:
                  </span>
                  <span className="font-mono text-[var(--mute)] tabular-nums">
                    For <strong>1.5</strong>: {req15 && req15 <= 100 ? `${req15}%` : 'Unreachable'}
                  </span>
                  <span className="font-mono text-[var(--mute)] tabular-nums">
                    For <strong>1.8</strong>: {req175 && req175 <= 100 ? `${req175}%` : 'Unreachable'}
                  </span>
                </div>
              )}

              <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-muted)]/60 p-3">
                <div className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-[var(--ink)]">
                  <Info className="h-3.5 w-3.5 text-[var(--pine)]" /> Calculation Breakdown
                </div>
                <ul className="space-y-1 font-mono text-[11px] text-[var(--mute)]">
                  {explanation.map((line, i) => (
                    <li key={i}>• {line}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {tab === 'ledger' && (
            <div className="space-y-4">
              <p className="text-xs leading-relaxed text-[var(--mute)]">
                Add individual quizzes, labs, or exams. When at least one entry exists for a component
                (e.g. Midterm task), its weighted total automatically overrides the manual percentage input.
              </p>
              <div className="grid gap-2 sm:grid-cols-12">
                <select
                  className="os-input sm:col-span-3"
                  value={itemField}
                  onChange={(e) => setItemField(e.target.value as ScoreField)}
                >
                  {(Object.keys(LEDGER_LABELS) as ScoreField[]).map((f) => (
                    <option key={f} value={f}>{LEDGER_LABELS[f]}</option>
                  ))}
                </select>
                <input
                  className="os-input sm:col-span-4"
                  placeholder="Item title (e.g. Lab 2)"
                  value={itemName}
                  onChange={(e) => setItemName(e.target.value)}
                />
                <input
                  type="number"
                  className="os-input font-mono sm:col-span-2"
                  placeholder="Score"
                  value={itemEarned}
                  onChange={(e) => setItemEarned(e.target.value)}
                />
                <input
                  type="number"
                  className="os-input font-mono sm:col-span-2"
                  placeholder="Total"
                  value={itemTotal}
                  onChange={(e) => setItemTotal(e.target.value)}
                />
                <button type="button" className="os-btn os-btn-primary sm:col-span-1" onClick={addLedgerItem} aria-label="Add score ledger item">
                  <Plus className="h-4 w-4" />
                </button>
              </div>
              {(draft.items || []).length === 0 ? (
                <div className="rounded-xl border border-dashed border-[var(--line)] p-6 text-center text-sm text-[var(--mute)]">
                  No ledger items yet. Manual percentages in the Scores &amp; Grade tab are active.
                </div>
              ) : (
                <div className="divide-y divide-[var(--line)] rounded-xl border border-[var(--line)]">
                  {(draft.items || []).map((it, idx) => (
                    <div key={idx} className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-sm">
                      <div>
                        <span className="os-badge mr-2 bg-[var(--surface-muted)] text-[var(--mute)]">
                          {LEDGER_LABELS[it.f]}
                        </span>
                        <span className="font-medium text-[var(--ink)]">{it.n}</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-mono text-xs tabular-nums">
                          {it.e} / {it.t} ({it.t > 0 ? ((it.e / it.t) * 100).toFixed(1) : '0'}%)
                        </span>
                        <button
                          type="button"
                          className="text-[var(--mute)] hover:text-[var(--bad)]"
                          onClick={() =>
                            setDraft((prev) => ({
                              ...prev,
                              items: (prev.items || []).filter((_, i) => i !== idx),
                            }))
                          }
                          aria-label={`Remove ${it.n}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'details' && (
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--mute)]">Instructor</label>
                <input
                  className="os-input"
                  value={draft.instructor || ''}
                  onChange={(e) => setDraft({ ...draft, instructor: e.target.value })}
                  placeholder="e.g. Engr. Santos"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--mute)]">Room / Lab</label>
                <input
                  className="os-input"
                  value={draft.room || ''}
                  onChange={(e) => setDraft({ ...draft, room: e.target.value })}
                  placeholder="e.g. CpE 201"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--mute)]">Section</label>
                <input
                  className="os-input"
                  value={draft.section || ''}
                  onChange={(e) => setDraft({ ...draft, section: e.target.value })}
                  placeholder="e.g. BSCpE-2A"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-[var(--mute)]">Personal Notes</label>
                <textarea
                  className="os-input min-h-24"
                  value={draft.note || ''}
                  onChange={(e) => setDraft({ ...draft, note: e.target.value })}
                  placeholder="Syllabus details, grading policy notes, reminders…"
                />
              </div>
            </div>
          )}

          {tab === 'retakes' && (
            <div className="space-y-4">
              <p className="text-xs text-[var(--mute)]">
                Record any previous attempts. A past 5.0 grade affects Latin Honors eligibility when the
                disqualification rule is enabled in Settings.
              </p>
              <div className="flex flex-wrap gap-2">
                <select className="os-input w-28 font-mono" value={retakeGrade} onChange={(e) => setRetakeGrade(e.target.value)}>
                  <option value="5.0">5.0</option>
                  <option value="3.0">3.0</option>
                  <option value="2.5">2.5</option>
                </select>
                <input
                  className="os-input flex-1"
                  placeholder="Term (e.g. Y1 Sem 1 2024-2025)"
                  value={retakeTerm}
                  onChange={(e) => setRetakeTerm(e.target.value)}
                />
                <button type="button" className="os-btn os-btn-primary" onClick={addRetake}>
                  <Plus className="h-4 w-4" /> Log Attempt
                </button>
              </div>
              {(draft.tries || []).length === 0 ? (
                <div className="rounded-xl border border-dashed border-[var(--line)] p-6 text-center text-sm text-[var(--mute)]">
                  No past retake attempts recorded.
                </div>
              ) : (
                <div className="divide-y divide-[var(--line)] rounded-xl border border-[var(--line)]">
                  {(draft.tries || []).map((tr, i) => (
                    <div key={i} className="flex items-center justify-between px-3.5 py-2.5 text-sm">
                      <span>
                        <strong className="font-mono text-[var(--bad)]">{Number(tr.g).toFixed(1)}</strong>
                        {tr.term ? ` · ${tr.term}` : ''}
                      </span>
                      <button
                        type="button"
                        className="text-[var(--mute)] hover:text-[var(--bad)]"
                        onClick={() =>
                          setDraft((prev) => ({
                            ...prev,
                            tries: (prev.tries || []).filter((_, idx) => idx !== i),
                          }))
                        }
                        aria-label="Delete retake attempt"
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

        <div className="flex items-center justify-between gap-2 border-t border-[var(--line)] px-5 py-3.5">
          <button
            type="button"
            className="os-btn os-btn-danger"
            onClick={() => setDraft({})}
          >
            Clear Course Draft
          </button>
          <div className="flex gap-2">
            <button type="button" className="os-btn os-btn-ghost" onClick={onClose}>
              Cancel
            </button>
            <button
              type="button"
              className="os-btn os-btn-primary"
              onClick={() => {
                onSave(course.k, draft, taking);
                onClose();
              }}
            >
              Save Changes
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
