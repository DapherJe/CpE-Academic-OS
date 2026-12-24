import React from 'react';
import { AlertTriangle, Download, FileCode, Printer } from 'lucide-react';
import { computeTermStats, fmtGrade, fmtNum } from '../lib/academicEngine';
import { exportGradesCsv, exportOfflineHtmlReport, runIntegrityAudit, triggerDownload } from '../lib/storage';
import type { AcademicSummary, AppState } from '../types';

interface HistoryViewProps {
  state: AppState;
  summary: AcademicSummary;
  onNotify: (msg: string) => void;
}

export function HistoryView({ state, summary, onNotify }: HistoryViewProps) {
  const termStats = computeTermStats(state, summary);
  const audit = runIntegrityAudit(state);
  const warnOrErr = audit.stats.errorCount + audit.stats.warnCount;

  return (
    <div className="space-y-5">
      <div className="no-print flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-[var(--ink)]">Academic History &amp; Transcript</h1>
          <p className="text-sm text-[var(--mute)]">
            Unofficial student-generated record across all 10 BSCpE terms. Confirm official copies with SLSU Registrar.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className="os-btn os-btn-ghost text-xs"
            onClick={() => {
              triggerDownload('slsu-cpe-grades.csv', exportGradesCsv(state), 'text/csv;charset=utf-8');
              onNotify('Exported grades CSV.');
            }}
          >
            <Download className="h-3.5 w-3.5" /> CSV
          </button>
          <button
            type="button"
            className="os-btn os-btn-ghost text-xs"
            onClick={() => {
              triggerDownload('SLSU-CpE-Report.html', exportOfflineHtmlReport(state), 'text/html;charset=utf-8');
              onNotify('Downloaded offline HTML report.');
            }}
          >
            <FileCode className="h-3.5 w-3.5" /> Offline HTML Report
          </button>
          <button type="button" className="os-btn os-btn-primary text-xs" onClick={() => window.print()}>
            <Printer className="h-3.5 w-3.5" /> Print / Save PDF
          </button>
        </div>
      </div>

      {warnOrErr > 0 && (
        <div className="no-print flex items-center gap-2 rounded-xl border border-[var(--warn)]/40 bg-[var(--warn-soft)] px-4 py-2.5 text-xs text-[var(--ink)]">
          <AlertTriangle className="h-4 w-4 shrink-0 text-[var(--warn)]" />
          <span>
            Integrity Checker flagged <strong>{warnOrErr}</strong> item(s) ({audit.stats.errorCount} error, {audit.stats.warnCount} warning). Review in Settings &amp; Audit before submitting reports.
          </span>
        </div>
      )}

      <div className="os-card p-5">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-4 border-b border-[var(--line)] pb-4">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-[var(--pine)]">
              Southern Leyte State University
            </div>
            <h2 className="font-display text-xl font-bold text-[var(--ink)]">
              BS in Computer Engineering — Unofficial Transcript
            </h2>
            <div className="mt-1 text-xs text-[var(--mute)]">
              {state.profile.fullName || 'Student Name Not Set'}
              {state.profile.studentId ? ` · ID: ${state.profile.studentId}` : ''}
              {state.profile.section ? ` · Section: ${state.profile.section}` : ''}
            </div>
          </div>
          <div className="flex gap-5 font-mono text-xs tabular-nums">
            <div>
              <div className="text-[var(--mute)]">Cumulative GWA</div>
              <div className="text-xl font-bold text-[var(--pine)]">{fmtNum(summary.gwa)}</div>
            </div>
            <div>
              <div className="text-[var(--mute)]">Units Earned</div>
              <div className="text-xl font-bold">{summary.earnedUnits} / {summary.totalUnits}</div>
            </div>
          </div>
        </div>

        <div className="space-y-5">
          {termStats.map((t) => (
            <div key={t.term}>
              <div className="mb-1.5 flex items-center justify-between text-xs">
                <span className="font-display text-sm font-bold text-[var(--ink)]">
                  {t.term} {t.academicYear ? `· AY ${t.academicYear}` : ''}
                </span>
                <span className="font-mono text-[var(--mute)] tabular-nums">
                  Term GWA: <strong className="text-[var(--ink)]">{fmtNum(t.gwa)}</strong> · Earned: {t.earnedUnits}/{t.totalUnits}u
                </span>
              </div>
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-[var(--line)] text-left text-[10px] font-semibold uppercase text-[var(--mute)]">
                    <th className="py-1.5 pr-3">Code</th>
                    <th className="py-1.5 pr-3">Title</th>
                    <th className="py-1.5 pr-3 text-right">Units</th>
                    <th className="py-1.5 pr-3 text-right">Mid</th>
                    <th className="py-1.5 pr-3 text-right">Fin Term</th>
                    <th className="py-1.5 text-right">Final</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--line)]/60">
                  {t.courses.map((c) => (
                    <tr key={c.k}>
                      <td className="py-1.5 pr-3 font-mono font-semibold text-[var(--pine)]">{c.k}</td>
                      <td className="py-1.5 pr-3">{c.n}</td>
                      <td className="py-1.5 pr-3 text-right font-mono tabular-nums">{c.cat === 'Non-GWA' ? '0*' : c.cu}</td>
                      <td className="py-1.5 pr-3 text-right font-mono text-[var(--mute)] tabular-nums">{fmtGrade(c.mg)}</td>
                      <td className="py-1.5 pr-3 text-right font-mono text-[var(--mute)] tabular-nums">{fmtGrade(c.fg)}</td>
                      <td className="py-1.5 text-right font-mono font-bold tabular-nums">{fmtGrade(c.g)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
