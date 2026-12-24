import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  Download,
  FileSpreadsheet,
  Info,
  RotateCcw,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import {
  checkStorageHealth,
  createBackupSnapshot,
  exportGradesCsv,
  previewCsvImport,
  restoreFromBackupSnapshot,
  runIntegrityAudit,
  sanitizeState,
  triggerDownload,
  type CsvImportPreview,
} from '../lib/storage';
import { ConfirmDialog } from './ConfirmDialog';
import type { AppState, BackupSnapshot } from '../types';

interface SettingsViewProps {
  state: AppState;
  isGuest: boolean;
  onReplaceState: (next: AppState, msg?: string) => void;
  onLoadDemo: () => void;
  onResetWorkspace: () => void;
  onNotify: (msg: string) => void;
}

export function SettingsView({
  state,
  isGuest,
  onReplaceState,
  onLoadDemo,
  onResetWorkspace,
  onNotify,
}: SettingsViewProps) {
  const [tab, setTab] = useState<'audit' | 'backups' | 'grading' | 'profile'>('audit');
  const [csvPreview, setCsvPreview] = useState<CsvImportPreview | null>(null);
  const [pendingRestore, setPendingRestore] = useState<{ label: string; state: AppState } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const audit = runIntegrityAudit(state);
  const storageHealth = checkStorageHealth();

  const handleManualSnapshot = () => {
    const snap = createBackupSnapshot(state, `Manual snapshot (${new Date().toLocaleDateString()})`, 'manual');
    onReplaceState({ ...state, backups: [snap, ...state.backups].slice(0, 15) }, 'Saved local backup snapshot.');
  };

  const handleJsonExport = () => {
    triggerDownload(
      `slsu-cpe-backup-${new Date().toISOString().slice(0, 10)}.json`,
      JSON.stringify(state, null, 2),
      'application/json',
    );
    onNotify('Downloaded full JSON backup.');
  };

  const handleJsonImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const next = sanitizeState(parsed);
        const safety = createBackupSnapshot(state, 'Safety copy before JSON restore', 'pre-restore');
        next.backups = [safety, ...state.backups].slice(0, 15);
        setPendingRestore({
          label: `Restore from "${file.name}"? Your current data will be saved as a safety snapshot first.`,
          state: next,
        });
      } catch {
        onNotify('Invalid JSON backup file — could not parse.');
      }
    };
    reader.readAsText(file);
  };

  const handleCsvFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setCsvPreview(previewCsvImport(String(reader.result), state));
    };
    reader.readAsText(file);
  };

  const handleSnapshotRestore = (snap: BackupSnapshot) => {
    const res = restoreFromBackupSnapshot(state, snap);
    if (!res.ok) {
      onNotify(res.error);
      return;
    }
    setPendingRestore({
      label: `Restore snapshot "${snap.label}" (${new Date(snap.createdAt).toLocaleString()})? Current data will be backed up first.`,
      state: res.state,
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-[var(--ink)]">Settings, Backups &amp; Data Audit</h1>
          <p className="text-sm text-[var(--mute)]">
            Integrity diagnostics, automatic &amp; manual backups, validated CSV import, grading rules, and profile.
          </p>
        </div>
        <div className="flex flex-wrap gap-1 rounded-xl bg-[var(--surface-muted)] p-1">
          {([
            ['audit', `Integrity Audit (${audit.issues.length})`],
            ['backups', `Backups (${state.backups.length})`],
            ['grading', 'Grading & Honors'],
            ['profile', 'Profile & Data'],
          ] as const).map(([id, label]) => (
            <button
              key={id}
              type="button"
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                tab === id ? 'bg-[var(--surface)] shadow-xs' : 'text-[var(--mute)]'
              }`}
              onClick={() => setTab(id)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {tab === 'audit' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <div className="os-card p-3.5">
              <div className="text-[11px] font-semibold text-[var(--mute)]">Authoritative Curriculum</div>
              <div className="mt-1 font-mono text-2xl font-bold tabular-nums">{audit.stats.authoritativeCourses}</div>
              <div className="text-[11px] text-[var(--mute)]">{audit.stats.totalGwaUnits} total GWA units (+{audit.stats.customCourses} custom)</div>
            </div>
            <div className="os-card p-3.5">
              <div className="text-[11px] font-semibold text-[var(--mute)]">Errors</div>
              <div className={`mt-1 font-mono text-2xl font-bold tabular-nums ${audit.stats.errorCount ? 'text-[var(--bad)]' : 'text-[var(--ok)]'}`}>
                {audit.stats.errorCount}
              </div>
              <div className="text-[11px] text-[var(--mute)]">Must review</div>
            </div>
            <div className="os-card p-3.5">
              <div className="text-[11px] font-semibold text-[var(--mute)]">Warnings</div>
              <div className={`mt-1 font-mono text-2xl font-bold tabular-nums ${audit.stats.warnCount ? 'text-[var(--warn)]' : 'text-[var(--ok)]'}`}>
                {audit.stats.warnCount}
              </div>
              <div className="text-[11px] text-[var(--mute)]">Never auto-deleted</div>
            </div>
            <div className="os-card p-3.5">
              <div className="text-[11px] font-semibold text-[var(--mute)]">Storage Status</div>
              <div className={`mt-1 text-sm font-bold ${storageHealth.available ? 'text-[var(--ok)]' : 'text-[var(--bad)]'}`}>
                {storageHealth.available ? 'Healthy (Local)' : 'Unavailable'}
              </div>
              <div className="font-mono text-[11px] text-[var(--mute)] tabular-nums">
                {storageHealth.estimatedBytes ? `${(storageHealth.estimatedBytes / 1024).toFixed(1)} KB used` : '—'}
              </div>
            </div>
          </div>

          <section className="os-card p-5">
            <h2 className="mb-1 flex items-center gap-2 text-base font-bold">
              <ShieldCheck className="h-4 w-4 text-[var(--pine)]" /> Academic Data Integrity Checker
            </h2>
            <p className="mb-4 text-xs text-[var(--mute)]">
              Detects duplicate course codes, missing metadata, invalid grade formats, unit totals, unspecified prerequisites, schedule conflicts, and duplicate finance entries. Nothing is altered or deleted automatically.
            </p>
            <div className="space-y-2.5">
              {audit.issues.length === 0 ? (
                <div className="flex items-center gap-2 rounded-xl bg-[var(--ok-soft)] p-4 text-sm font-semibold text-[var(--ok)]">
                  <CheckCircle2 className="h-5 w-5" /> No integrity issues detected across your academic records.
                </div>
              ) : (
                audit.issues.map((iss, idx) => (
                  <div key={`${iss.code}-${idx}`} className="os-card-flat flex items-start gap-3 p-3.5">
                    {iss.severity === 'error' ? (
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--bad)]" />
                    ) : iss.severity === 'warn' ? (
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--warn)]" />
                    ) : (
                      <Info className="mt-0.5 h-4 w-4 shrink-0 text-[var(--pine)]" />
                    )}
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span
                          className={`os-badge ${
                            iss.severity === 'error'
                              ? 'bg-[var(--bad-soft)] text-[var(--bad)]'
                              : iss.severity === 'warn'
                                ? 'bg-[var(--gold-soft)] text-[var(--warn)]'
                                : 'bg-[var(--pine-soft)] text-[var(--pine)]'
                          }`}
                        >
                          {iss.severity} · {iss.category}
                        </span>
                        <span className="font-semibold text-[var(--ink)]">{iss.message}</span>
                      </div>
                      <p className="mt-1 text-[11px] text-[var(--mute)]">{iss.recommendation}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>
      )}

      {tab === 'backups' && (
        <div className="space-y-4">
          <div className="flex items-start gap-2.5 rounded-xl border border-[var(--line)] bg-[var(--surface-muted)]/70 p-3.5 text-xs text-[var(--mute)]">
            <Database className="mt-0.5 h-4 w-4 shrink-0 text-[var(--pine)]" />
            <span>
              <strong className="text-[var(--ink)]">Local Storage Notice:</strong> All records live strictly in this browser ({isGuest ? 'Guest Mode' : 'Encrypted Account Vault'}) and are <strong>not</strong> synced to the cloud across devices. Automatic snapshots save inside local history on major updates — download JSON backups for safekeeping.
            </span>
          </div>

          <section className="os-card p-5">
            <h2 className="mb-3 text-base font-bold">JSON Backup &amp; Validated CSV Import</h2>
            <div className="flex flex-wrap gap-2.5">
              <button type="button" className="os-btn os-btn-primary text-xs" onClick={handleManualSnapshot}>
                Save Local Snapshot
              </button>
              <button type="button" className="os-btn os-btn-ghost text-xs" onClick={handleJsonExport}>
                <Download className="h-3.5 w-3.5" /> Export JSON Backup
              </button>
              <label className="os-btn os-btn-ghost cursor-pointer text-xs">
                <Upload className="h-3.5 w-3.5" /> Restore JSON Backup
                <input type="file" accept=".json,application/json" className="hidden" onChange={handleJsonImportFile} />
              </label>
              <button
                type="button"
                className="os-btn os-btn-ghost text-xs"
                onClick={() => triggerDownload('slsu-cpe-grades.csv', exportGradesCsv(state), 'text/csv;charset=utf-8')}
              >
                <FileSpreadsheet className="h-3.5 w-3.5" /> Export Grades CSV
              </button>
              <label className="os-btn os-btn-soft cursor-pointer text-xs">
                <Upload className="h-3.5 w-3.5" /> Preview CSV Import
                <input type="file" accept=".csv,text/csv" className="hidden" onChange={handleCsvFile} />
              </label>
            </div>

            {csvPreview && (
              <div className="mt-4 rounded-xl border border-[var(--line)] bg-[var(--surface-muted)]/60 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-sm font-bold">CSV Import Preview</div>
                  <button type="button" className="text-xs text-[var(--mute)] underline" onClick={() => setCsvPreview(null)}>
                    Close Preview
                  </button>
                </div>
                {!csvPreview.ok ? (
                  <p className="mt-2 text-xs font-semibold text-[var(--bad)]">{csvPreview.error}</p>
                ) : (
                  <>
                    <p className="mt-1 text-xs text-[var(--mute)]">
                      Valid rows: <strong>{csvPreview.validCount}</strong> · Overwrites existing: <strong>{csvPreview.overwriteCount}</strong> · Duplicates skipped: <strong>{csvPreview.duplicateCount}</strong> · Invalid/unknown: <strong>{csvPreview.errorCount}</strong>
                    </p>
                    <div className="os-scroll mt-3 max-h-52 overflow-y-auto rounded-lg border border-[var(--line)] bg-[var(--surface)]">
                      <table className="w-full text-xs">
                        <thead>
                          <tr className="border-b border-[var(--line)] text-left text-[10px] uppercase text-[var(--mute)]">
                            <th className="px-3 py-1.5">Row</th>
                            <th className="px-3 py-1.5">Code</th>
                            <th className="px-3 py-1.5">Final</th>
                            <th className="px-3 py-1.5">Status</th>
                            <th className="px-3 py-1.5">Note</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[var(--line)]">
                          {csvPreview.rows.map((r) => (
                            <tr key={`${r.rowNum}-${r.code}`}>
                              <td className="px-3 py-1.5 font-mono">{r.rowNum}</td>
                              <td className="px-3 py-1.5 font-mono font-semibold">{r.code}</td>
                              <td className="px-3 py-1.5 font-mono">{r.finalGrade || '—'}</td>
                              <td className="px-3 py-1.5 font-semibold">{r.status}</td>
                              <td className="px-3 py-1.5 text-[var(--mute)]">{r.note}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <div className="mt-3 flex justify-end gap-2">
                      <button type="button" className="os-btn os-btn-ghost text-xs" onClick={() => setCsvPreview(null)}>
                        Cancel
                      </button>
                      <button
                        type="button"
                        className="os-btn os-btn-primary text-xs"
                        disabled={csvPreview.validCount === 0}
                        onClick={() => {
                          onReplaceState(csvPreview.apply(), `Imported ${csvPreview.validCount} grade row(s) from CSV.`);
                          setCsvPreview(null);
                        }}
                      >
                        Apply {csvPreview.validCount} Valid Row(s)
                      </button>
                    </div>
                  </>
                )}
              </div>
            )}
          </section>

          <section className="os-card p-5">
            <h2 className="mb-3 text-base font-bold">Snapshot History (max 15 stored locally)</h2>
            {state.backups.length === 0 ? (
              <p className="text-sm text-[var(--mute)]">No snapshots yet. Click “Save Local Snapshot” above or modify grades to trigger automatic checkpoints.</p>
            ) : (
              <div className="divide-y divide-[var(--line)]">
                {state.backups.map((b) => (
                  <div key={b.id} className="flex flex-wrap items-center justify-between gap-3 py-2.5 text-xs">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-[var(--ink)]">{b.label}</span>
                        <span className="os-badge bg-[var(--surface-muted)] text-[var(--mute)]">{b.kind || 'manual'}</span>
                      </div>
                      <div className="font-mono text-[11px] text-[var(--mute)]">
                        {new Date(b.createdAt).toLocaleString()}
                        {b.summary ? ` · ${b.summary.gradedCount} graded · ${b.summary.earnedUnits}u` : ''}
                      </div>
                    </div>
                    <button type="button" className="os-btn os-btn-ghost py-1 text-xs" onClick={() => handleSnapshotRestore(b)}>
                      <RotateCcw className="h-3.5 w-3.5" /> Restore
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {tab === 'grading' && (
        <div className="grid gap-5 lg:grid-cols-2">
          <section className="os-card space-y-4 p-5">
            <h2 className="text-base font-bold">Grade Calculation Method</h2>
            <select
              className="os-input"
              value={state.method}
              onChange={(e) => onReplaceState({ ...state, method: e.target.value as 'grade' | 'pct' })}
            >
              <option value="grade">Transmuted Term Grades (SLSU default)</option>
              <option value="pct">Average Midterm &amp; Final Percentages</option>
            </select>
            <p className="text-xs text-[var(--mute)]">
              Default formula: Midterm &amp; Final term grades are computed separately from weighted task/exam scores, then averaged using half-point rounding (&gt; 3.0 becomes 5.0).
            </p>
          </section>

          <section className="os-card space-y-3 p-5">
            <h2 className="text-base font-bold">Configurable Latin Honors Rules</h2>
            {state.honorsConfig.rules.map((rule, idx) => (
              <div key={rule.name} className="flex items-center justify-between gap-3">
                <span className="text-sm font-medium">{rule.name}</span>
                <input
                  type="number"
                  step="0.01"
                  min="1.0"
                  max="3.0"
                  className="os-input w-24 font-mono text-xs"
                  value={rule.maxGwa}
                  onChange={(e) => {
                    const rules = [...state.honorsConfig.rules];
                    rules[idx] = { ...rule, maxGwa: Math.max(1.0, Math.min(3.0, Number(e.target.value) || rule.maxGwa)) };
                    onReplaceState({ ...state, honorsConfig: { ...state.honorsConfig, rules } });
                  }}
                />
              </div>
            ))}
            <div className="space-y-2 border-t border-[var(--line)] pt-3 text-sm">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={state.honorsConfig.disqualifyOnFive}
                  onChange={(e) =>
                    onReplaceState({ ...state, honorsConfig: { ...state.honorsConfig, disqualifyOnFive: e.target.checked } })
                  }
                  className="accent-[var(--pine)]"
                />
                Disqualify on current failing grade (5.0 / lapsed INC)
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={state.honorsConfig.disqualifyOnPastFive}
                  onChange={(e) =>
                    onReplaceState({ ...state, honorsConfig: { ...state.honorsConfig, disqualifyOnPastFive: e.target.checked } })
                  }
                  className="accent-[var(--pine)]"
                />
                Disqualify on previous failing retake attempt
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={state.mis}
                  onChange={(e) => onReplaceState({ ...state, mis: e.target.checked })}
                  className="accent-[var(--pine)]"
                />
                Mark disciplinary / misconduct flag (manual)
              </label>
            </div>
          </section>
        </div>
      )}

      {tab === 'profile' && (
        <div className="grid gap-5 lg:grid-cols-2">
          <section className="os-card space-y-3 p-5">
            <h2 className="text-base font-bold">Student Profile</h2>
            {([
              ['fullName', 'Full Name', 'e.g. Maria Santos'],
              ['studentId', 'Student ID', 'e.g. 2024-00123'],
              ['yearLevel', 'Year Level', 'e.g. 2nd Year'],
              ['section', 'Section', 'e.g. BSCpE-2A'],
              ['campus', 'Campus', 'SLSU Sogod Main'],
              ['adviser', 'Academic Adviser', 'e.g. Engr. Reyes'],
            ] as const).map(([key, label, ph]) => (
              <div key={key}>
                <label className="mb-1 block text-xs font-semibold text-[var(--mute)]">{label}</label>
                <input
                  className="os-input"
                  value={state.profile[key] || ''}
                  placeholder={ph}
                  onChange={(e) => onReplaceState({ ...state, profile: { ...state.profile, [key]: e.target.value } })}
                />
              </div>
            ))}
          </section>

          <section className="os-card space-y-4 p-5">
            <h2 className="text-base font-bold">Workspace Data Actions</h2>
            <p className="text-xs leading-relaxed text-[var(--mute)]">
              Load illustrative sample preview data to explore all charts, simulations, and analytics immediately — or reset to a clean blank workspace.
            </p>
            <div className="flex flex-col gap-2.5">
              <button type="button" className="os-btn os-btn-soft w-full" onClick={onLoadDemo}>
                Load Sample Preview Data (Labeled Clearly)
              </button>
              <button type="button" className="os-btn os-btn-danger w-full" onClick={() => setConfirmReset(true)}>
                Reset Workspace to Empty
              </button>
            </div>
          </section>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(pendingRestore)}
        title="Confirm Backup Restore"
        message={pendingRestore?.label || ''}
        confirmLabel="Restore Backup"
        onCancel={() => setPendingRestore(null)}
        onConfirm={() => {
          if (pendingRestore) onReplaceState(pendingRestore.state, 'Restored backup snapshot safely.');
          setPendingRestore(null);
        }}
      />

      <ConfirmDialog
        open={confirmReset}
        title="Reset Workspace?"
        message="This clears your active local grades, schedule, study logs, and finance entries. Export a JSON backup first if you want to keep a copy."
        confirmLabel="Reset All Data"
        danger
        onCancel={() => setConfirmReset(false)}
        onConfirm={() => {
          onResetWorkspace();
          setConfirmReset(false);
        }}
      />
    </div>
  );
}
