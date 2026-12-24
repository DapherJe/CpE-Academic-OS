import React, { useState } from 'react';
import { Award, Plus, Trash2 } from 'lucide-react';
import { localDateStr } from '../data/curriculum';
import { fmtNum, relativeDueLabel } from '../lib/academicEngine';
import type { AcademicSummary, AppState, Scholarship } from '../types';

interface ScholarshipsViewProps {
  state: AppState;
  summary: AcademicSummary;
  onUpdateScholarships: (list: Scholarship[]) => void;
}

export function ScholarshipsView({ state, summary, onUpdateScholarships }: ScholarshipsViewProps) {
  const [name, setName] = useState('');
  const [provider, setProvider] = useState('');
  const [minGwa, setMinGwa] = useState('1.75');
  const [deadline, setDeadline] = useState(localDateStr());
  const [reqs, setReqs] = useState('');

  const addScholarship = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onUpdateScholarships([
      ...state.scholarships,
      {
        id: `sch-${Date.now()}`,
        name: name.trim(),
        provider: provider.trim() || 'Provider TBA',
        minGwa: minGwa.trim(),
        deadline,
        requirements: reqs.trim(),
        applicationStatus: 'Planning',
        renewalStatus: 'Pending',
        notes: '',
        documents: [
          { id: `d1-${Date.now()}`, label: 'Certified True Copy of Grades', done: false },
          { id: `d2-${Date.now()}`, label: 'Certificate of Registration', done: false },
        ],
      },
    ]);
    setName('');
    setProvider('');
    setReqs('');
  };

  const updateOne = (id: string, patch: Partial<Scholarship>) => {
    onUpdateScholarships(state.scholarships.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-bold text-[var(--ink)]">Scholarships &amp; Renewals</h1>
        <p className="text-sm text-[var(--mute)]">
          Track scholarship applications, GWA cutoffs, document checklists, and renewal deadlines. Current GWA:{' '}
          <strong className="font-mono">{fmtNum(summary.gwa)}</strong>.
        </p>
      </div>

      <form onSubmit={addScholarship} className="os-card grid gap-2.5 p-4 sm:grid-cols-6">
        <input className="os-input sm:col-span-2" placeholder="Scholarship name" value={name} onChange={(e) => setName(e.target.value)} required />
        <input className="os-input sm:col-span-1" placeholder="Provider" value={provider} onChange={(e) => setProvider(e.target.value)} />
        <input className="os-input font-mono sm:col-span-1" placeholder="Max GWA" value={minGwa} onChange={(e) => setMinGwa(e.target.value)} />
        <input type="date" className="os-input font-mono sm:col-span-1" value={deadline} onChange={(e) => setDeadline(e.target.value)} />
        <button type="submit" className="os-btn os-btn-primary sm:col-span-1">
          <Plus className="h-4 w-4" /> Add
        </button>
        <input className="os-input sm:col-span-6" placeholder="Requirements / notes (replace with official guidelines)" value={reqs} onChange={(e) => setReqs(e.target.value)} />
      </form>

      {state.scholarships.length === 0 ? (
        <div className="os-card p-8 text-center text-sm text-[var(--mute)]">
          No scholarship trackers added yet.
        </div>
      ) : (
        <div className="space-y-3">
          {state.scholarships.map((sch) => {
            const cutoff = Number(sch.minGwa);
            const meets = summary.gwa != null && Number.isFinite(cutoff) && cutoff > 0 ? summary.gwa <= cutoff : null;
            return (
              <div key={sch.id} className="os-card p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Award className="h-4 w-4 text-[var(--pine)]" />
                      <h2 className="font-display text-base font-bold text-[var(--ink)]">{sch.name}</h2>
                      {meets === true && <span className="os-badge bg-[var(--ok-soft)] text-[var(--ok)]">GWA Meets Cutoff</span>}
                      {meets === false && <span className="os-badge bg-[var(--bad-soft)] text-[var(--bad)]">GWA Above Cutoff</span>}
                    </div>
                    <div className="mt-0.5 text-xs text-[var(--mute)]">
                      {sch.provider} · Cutoff: ≤ {sch.minGwa || '—'} · Deadline: {sch.deadline || '—'}{' '}
                      {sch.deadline ? `(${relativeDueLabel(sch.deadline)})` : ''}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      className="os-input w-32 py-1 text-xs"
                      value={sch.applicationStatus}
                      onChange={(e) => updateOne(sch.id, { applicationStatus: e.target.value as Scholarship['applicationStatus'] })}
                    >
                      <option value="Planning">Planning</option>
                      <option value="Submitted">Submitted</option>
                      <option value="Awarded">Awarded</option>
                      <option value="Waitlisted">Waitlisted</option>
                      <option value="Declined">Declined</option>
                    </select>
                    <select
                      className="os-input w-28 py-1 text-xs"
                      value={sch.renewalStatus}
                      onChange={(e) => updateOne(sch.id, { renewalStatus: e.target.value as Scholarship['renewalStatus'] })}
                    >
                      <option value="Pending">Pending</option>
                      <option value="Renewed">Renewed</option>
                      <option value="At Risk">At Risk</option>
                      <option value="N/A">N/A</option>
                    </select>
                    <button
                      type="button"
                      className="text-[var(--mute)] hover:text-[var(--bad)]"
                      onClick={() => onUpdateScholarships(state.scholarships.filter((x) => x.id !== sch.id))}
                      aria-label={`Delete scholarship ${sch.name}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                {sch.requirements && <p className="mt-2 text-xs text-[var(--mute)]">{sch.requirements}</p>}
                <div className="mt-3 flex flex-wrap gap-3 border-t border-[var(--line)] pt-3">
                  {sch.documents.map((doc) => (
                    <label key={doc.id} className="inline-flex items-center gap-1.5 text-xs">
                      <input
                        type="checkbox"
                        checked={doc.done}
                        onChange={() =>
                          updateOne(sch.id, {
                            documents: sch.documents.map((d) => (d.id === doc.id ? { ...d, done: !d.done } : d)),
                          })
                        }
                        className="accent-[var(--pine)]"
                      />
                      <span className={doc.done ? 'line-through text-[var(--mute)]' : ''}>{doc.label}</span>
                    </label>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
