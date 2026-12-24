import React, { useState } from 'react';
import { Bell, CheckCheck, History, Info, RotateCcw, SlidersHorizontal, Trash2 } from 'lucide-react';
import type { AlertItem, AppState, NotificationPrefs, RouteId } from '../types';

interface NotificationsViewProps {
  state: AppState;
  alerts: AlertItem[];
  onMarkRead: (alert: AlertItem) => void;
  onDismiss: (alert: AlertItem) => void;
  onRestoreDismissed: () => void;
  onMarkAllRead: (alerts: AlertItem[]) => void;
  onClearHistory: () => void;
  onUpdatePrefs: (prefs: NotificationPrefs) => void;
  onNavigate: (r: RouteId) => void;
}

export function NotificationsView({
  state,
  alerts,
  onMarkRead,
  onDismiss,
  onRestoreDismissed,
  onMarkAllRead,
  onClearHistory,
  onUpdatePrefs,
  onNavigate,
}: NotificationsViewProps) {
  const [tab, setTab] = useState<'active' | 'history' | 'settings'>('active');
  const readSet = new Set(state.notificationState.readIds);
  const dismissedSet = new Set(state.notificationState.dismissedIds);
  const activeAlerts = alerts.filter((a) => !dismissedSet.has(a.id));
  const dismissedCount = alerts.filter((a) => dismissedSet.has(a.id)).length;
  const prefs = state.notificationPrefs;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-[var(--ink)]">Notifications &amp; Reminders</h1>
          <p className="text-sm text-[var(--mute)]">
            Exams, deadlines, scholarship renewals, Latin Honors risks, prerequisite warnings, and notification history.
          </p>
        </div>
        <div className="flex gap-1 rounded-xl bg-[var(--surface-muted)] p-1">
          {([
            ['active', `Active (${activeAlerts.length})`, Bell],
            ['history', `History (${state.notificationState.history.length})`, History],
            ['settings', 'Thresholds', SlidersHorizontal],
          ] as const).map(([id, lbl, Icon]) => (
            <button
              key={id}
              type="button"
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                tab === id ? 'bg-[var(--surface)] shadow-xs' : 'text-[var(--mute)]'
              }`}
              onClick={() => setTab(id)}
            >
              <Icon className="h-3.5 w-3.5" /> {lbl}
            </button>
          ))}
        </div>
      </div>

      {/* Explicit Honest Notice: In-app vs OS/Browser notifications */}
      <div className="flex items-start gap-2.5 rounded-xl border border-[var(--line)] bg-[var(--surface-muted)]/70 p-3.5 text-xs text-[var(--mute)]">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[var(--pine)]" />
        <span>
          <strong className="text-[var(--ink)]">In-app alerts only:</strong> Reminders are computed dynamically when you open SLSU CpE Academic OS.
          Because this app runs without a background push server, OS/browser notifications while the tab is closed are <em>not</em> enabled. Export your schedule to <code className="font-mono">.ICS</code> for native calendar alarms.
        </span>
      </div>

      {tab === 'active' && (
        <div className="space-y-3">
          <div className="flex flex-wrap justify-end gap-2">
            {dismissedCount > 0 && (
              <button type="button" className="os-btn os-btn-ghost text-xs" onClick={onRestoreDismissed}>
                <RotateCcw className="h-3.5 w-3.5" /> Restore Dismissed ({dismissedCount})
              </button>
            )}
            {activeAlerts.length > 0 && (
              <button type="button" className="os-btn os-btn-soft text-xs" onClick={() => onMarkAllRead(activeAlerts)}>
                <CheckCheck className="h-3.5 w-3.5" /> Mark All Read
              </button>
            )}
          </div>

          {activeAlerts.length === 0 ? (
            <div className="os-card p-8 text-center text-sm text-[var(--mute)]">
              No active notifications matching your current reminder thresholds.
            </div>
          ) : (
            <div className="space-y-2.5">
              {activeAlerts.map((a) => {
                const isRead = readSet.has(a.id);
                return (
                  <div
                    key={a.id}
                    className={`os-card flex flex-wrap items-start justify-between gap-3 p-4 ${isRead ? 'opacity-75' : ''}`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`os-badge ${
                            a.severity === 'bad'
                              ? 'bg-[var(--bad-soft)] text-[var(--bad)]'
                              : a.severity === 'warn'
                                ? 'bg-[var(--gold-soft)] text-[var(--warn)]'
                                : 'bg-[var(--pine-soft)] text-[var(--pine)]'
                          }`}
                        >
                          {a.category} · {a.severity === 'bad' ? 'High' : a.severity === 'warn' ? 'Medium' : 'Info'}
                        </span>
                        {!isRead && <span className="h-2 w-2 rounded-full bg-[var(--pine)]" />}
                      </div>
                      <button
                        type="button"
                        className="mt-1 text-left text-sm font-bold text-[var(--ink)] hover:underline"
                        onClick={() => {
                          onMarkRead(a);
                          onNavigate(a.targetRoute);
                        }}
                      >
                        {a.title}
                      </button>
                      <p className="mt-0.5 text-xs text-[var(--mute)]">{a.body}</p>
                    </div>
                    <div className="flex gap-1.5">
                      {!isRead && (
                        <button type="button" className="os-btn os-btn-ghost px-2.5 py-1 text-xs" onClick={() => onMarkRead(a)}>
                          Read
                        </button>
                      )}
                      <button type="button" className="os-btn os-btn-ghost px-2.5 py-1 text-xs" onClick={() => onDismiss(a)}>
                        Dismiss
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {tab === 'history' && (
        <div className="space-y-3">
          {state.notificationState.history.length > 0 && (
            <div className="flex justify-end">
              <button type="button" className="os-btn os-btn-danger text-xs" onClick={onClearHistory}>
                <Trash2 className="h-3.5 w-3.5" /> Clear History Log
              </button>
            </div>
          )}
          {state.notificationState.history.length === 0 ? (
            <div className="os-card p-8 text-center text-sm text-[var(--mute)]">
              Alerts you mark as read or dismiss are logged here for audit history.
            </div>
          ) : (
            <div className="os-card divide-y divide-[var(--line)]">
              {[...state.notificationState.history].reverse().map((h, i) => (
                <div key={`${h.id}-${i}`} className="flex items-start justify-between gap-3 px-4 py-3 text-xs">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-[var(--ink)]">{h.title}</span>
                      <span className="os-badge bg-[var(--surface-muted)] text-[var(--mute)]">{h.action || 'logged'}</span>
                    </div>
                    <p className="mt-0.5 text-[var(--mute)]">{h.body}</p>
                  </div>
                  <span className="shrink-0 font-mono text-[10px] text-[var(--mute)]">
                    {new Date(h.timestamp).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'settings' && (
        <section className="os-card grid gap-4 p-5 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[var(--mute)]">Exam Lead Time (days)</label>
            <input
              type="number"
              min="1"
              max="60"
              className="os-input font-mono"
              value={prefs.examLeadDays}
              onChange={(e) => onUpdatePrefs({ ...prefs, examLeadDays: Math.max(1, Number(e.target.value) || 1) })}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[var(--mute)]">Assignment / Deadline Lead (days)</label>
            <input
              type="number"
              min="1"
              max="60"
              className="os-input font-mono"
              value={prefs.deadlineLeadDays}
              onChange={(e) => onUpdatePrefs({ ...prefs, deadlineLeadDays: Math.max(1, Number(e.target.value) || 1) })}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[var(--mute)]">Low-Grade Risk Threshold</label>
            <input
              type="number"
              step="0.1"
              min="1.1"
              max="3.0"
              className="os-input font-mono"
              value={prefs.lowGradeThreshold}
              onChange={(e) => onUpdatePrefs({ ...prefs, lowGradeThreshold: Math.max(1.1, Math.min(3.0, Number(e.target.value) || 2.5)) })}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[var(--mute)]">Scholarship Renewal Lead (days)</label>
            <input
              type="number"
              min="1"
              max="90"
              className="os-input font-mono"
              value={prefs.scholarshipLeadDays}
              onChange={(e) => onUpdatePrefs({ ...prefs, scholarshipLeadDays: Math.max(1, Number(e.target.value) || 7) })}
            />
          </div>
          <div className="space-y-2.5 sm:col-span-2">
            {([
              ['enableLowGradeAlerts', 'Enable low-grade risk alerts'],
              ['enableHonorsRiskAlerts', 'Enable Latin Honors risk alerts'],
              ['enablePrerequisiteAlerts', 'Enable prerequisite sequence warnings'],
              ['enableScholarshipAlerts', 'Enable scholarship renewal alerts'],
              ['enableMilestoneAlerts', 'Enable graduation milestone alerts'],
            ] as const).map(([key, label]) => (
              <label key={key} className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={prefs[key]}
                  onChange={(e) => onUpdatePrefs({ ...prefs, [key]: e.target.checked })}
                  className="h-4 w-4 accent-[var(--pine)]"
                />
                {label}
              </label>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
