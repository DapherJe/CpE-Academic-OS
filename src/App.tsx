import { useEffect, useMemo, useRef, useState } from 'react';
import { createDefaultState, createDemoState, localDateStr, STORAGE_KEYS } from './data/curriculum';
import { computeAlerts, computeSummary } from './lib/academicEngine';
import {
  createBackupSnapshot,
  loadGuestState,
  saveEncryptedAccountState,
  saveGuestState,
} from './lib/storage';
import { AiAssistantView } from './components/AiAssistantView';
import { AnalyticsView } from './components/AnalyticsView';
import { ArcadeView } from './components/ArcadeView';
import { AuthScreen } from './components/AuthScreen';
import { CourseModal } from './components/CourseModal';
import { CurriculumView } from './components/CurriculumView';
import { DashboardView } from './components/DashboardView';
import { FinanceView } from './components/FinanceView';
import { GradeTrackerView } from './components/GradeTrackerView';
import { HistoryView } from './components/HistoryView';
import { HonorsView } from './components/HonorsView';
import { Layout } from './components/Layout';
import { NotificationsView } from './components/NotificationsView';
import { ScheduleView } from './components/ScheduleView';
import { ScholarshipsView } from './components/ScholarshipsView';
import { SettingsView } from './components/SettingsView';
import { StudyCenterView } from './components/StudyCenterView';
import type { AlertItem, AppState, Course, CourseRecord, RouteId, Scholarship } from './types';

interface SessionInfo {
  isGuest: boolean;
  userLabel: string;
  key?: CryptoKey;
  salt?: string;
}

export default function App() {
  const [dark, setDark] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.theme) === 'dark';
    } catch {
      return false;
    }
  });
  const [session, setSession] = useState<SessionInfo | null>(null);
  const [state, setState] = useState<AppState>(() => createDefaultState());
  const [route, setRoute] = useState<RouteId>('dashboard');
  const [editingCourseCode, setEditingCourseCode] = useState<string | null>(null);
  const [storageError, setStorageError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Drift-free Pomodoro timer state
  const [pomoPhase, setPomoPhase] = useState<'Focus' | 'Short Break' | 'Long Break'>('Focus');
  const [pomoCourse, setPomoCourse] = useState<string>('CPE 222');
  const [pomoRunning, setPomoRunning] = useState(false);
  const [pomoSecondsLeft, setPomoSecondsLeft] = useState(25 * 60);
  const [pomoCompleted, setPomoCompleted] = useState(0);
  const pomoEndRef = useRef<number | null>(null);
  const autoBackupCounter = useRef(0);

  const notify = (msg: string) => {
    setToast(msg);
  };

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(t);
  }, [toast]);

  // Apply theme class
  useEffect(() => {
    const root = document.documentElement;
    if (dark) {
      root.classList.add('dark');
      root.setAttribute('data-theme', 'dark');
    } else {
      root.classList.remove('dark');
      root.removeAttribute('data-theme');
    }
    try {
      localStorage.setItem(STORAGE_KEYS.theme, dark ? 'dark' : 'light');
    } catch {
      // ignore storage errors for theme preference
    }
  }, [dark]);

  // Optional ?autostart=1 support for direct guest launch
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1' && !session) {
      const { state: guestState, warning } = loadGuestState();
      setState(guestState);
      setSession({ isGuest: true, userLabel: 'Guest Mode' });
      if (warning) setStorageError(warning);
    }
  }, [session]);

  // Persist state whenever it changes while signed in
  const saveTimerRef = useRef<number | null>(null);
  useEffect(() => {
    if (!session) return;
    if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    saveTimerRef.current = window.setTimeout(async () => {
      if (session.isGuest) {
        const res = saveGuestState(state);
        setStorageError(res.ok ? null : res.error || 'Failed to save data locally.');
      } else if (session.key && session.salt) {
        const res = await saveEncryptedAccountState(session.userLabel, session.key, session.salt, state);
        setStorageError(res.ok ? null : res.error || 'Failed to save encrypted vault.');
      }
    }, 250);
    return () => {
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    };
  }, [state, session]);

  // Drift-free Pomodoro clock tick
  useEffect(() => {
    if (!pomoRunning) {
      pomoEndRef.current = null;
      return;
    }
    if (!pomoEndRef.current) {
      pomoEndRef.current = Date.now() + pomoSecondsLeft * 1000;
    }
    const id = window.setInterval(() => {
      if (!pomoEndRef.current) return;
      const rem = Math.max(0, Math.ceil((pomoEndRef.current - Date.now()) / 1000));
      setPomoSecondsLeft(rem);
      if (rem === 0) {
        window.clearInterval(id);
        setPomoRunning(false);
        pomoEndRef.current = null;
        if (pomoPhase === 'Focus') {
          const mins = state.studyGoals.focusMinutes;
          setPomoCompleted((c) => c + 1);
          setState((prev) => ({
            ...prev,
            studySessions: [
              ...prev.studySessions,
              {
                id: `pomo-${Date.now()}`,
                courseCode: pomoCourse,
                date: localDateStr(),
                startedAt: new Date().toISOString(),
                durationMinutes: mins,
                kind: 'Focus',
              },
            ],
            lastModified: new Date().toISOString(),
          }));
          notify(`Focus block complete (+${mins} min logged for ${pomoCourse}).`);
        } else {
          notify(`${pomoPhase} complete — ready to focus!`);
        }
      }
    }, 250);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pomoRunning, pomoPhase, pomoCourse]);

  const updateState = (updater: (prev: AppState) => AppState, createAutoBackup = false) => {
    setState((prev) => {
      const next = updater(prev);
      next.lastModified = new Date().toISOString();
      if (createAutoBackup) {
        autoBackupCounter.current += 1;
        // Save an automatic local snapshot on every 3rd major academic edit
        if (autoBackupCounter.current === 1 || autoBackupCounter.current % 3 === 0) {
          const snap = createBackupSnapshot(prev, `Auto-backup (${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })})`, 'auto');
          next.backups = [snap, ...next.backups].slice(0, 15);
        }
      }
      return next;
    });
  };

  const summary = useMemo(() => computeSummary(state), [state]);
  const alerts = useMemo(() => computeAlerts(state, summary), [state, summary]);
  const unreadCount = useMemo(() => {
    const read = new Set(state.notificationState.readIds);
    const dismissed = new Set(state.notificationState.dismissedIds);
    return alerts.filter((a) => !read.has(a.id) && !dismissed.has(a.id)).length;
  }, [alerts, state.notificationState]);

  const editingCourse = useMemo(
    () => (editingCourseCode ? summary.courses.find((c) => c.k === editingCourseCode) || null : null),
    [editingCourseCode, summary.courses],
  );

  const selectPomoPhase = (phase: 'Focus' | 'Short Break' | 'Long Break') => {
    setPomoRunning(false);
    pomoEndRef.current = null;
    setPomoPhase(phase);
    const mins =
      phase === 'Focus'
        ? state.studyGoals.focusMinutes
        : phase === 'Short Break'
          ? state.studyGoals.shortBreakMinutes
          : state.studyGoals.longBreakMinutes;
    setPomoSecondsLeft(mins * 60);
  };

  if (!session) {
    return (
      <AuthScreen
        dark={dark}
        onToggleTheme={() => setDark((d) => !d)}
        onUnlockAccount={({ state: unlocked, user, key, salt }) => {
          setState(unlocked);
          setSession({ isGuest: false, userLabel: user, key, salt });
          setStorageError(null);
        }}
        onEnterGuest={() => {
          const { state: guestState, warning } = loadGuestState();
          setState(guestState);
          setSession({ isGuest: true, userLabel: 'Guest Mode' });
          setStorageError(warning || null);
        }}
      />
    );
  }

  const pushHistory = (alert: AlertItem, action: 'read' | 'dismissed') => ({
    id: alert.id,
    title: alert.title,
    body: alert.body,
    category: alert.category,
    severity: alert.severity,
    timestamp: new Date().toISOString(),
    action,
  });

  return (
    <Layout
      route={route}
      onNavigate={setRoute}
      dark={dark}
      onToggleTheme={() => setDark((d) => !d)}
      userLabel={session.userLabel}
      isGuest={session.isGuest}
      isDemoData={state.isDemoData}
      unreadCount={unreadCount}
      storageError={storageError}
      onLogout={() => {
        setSession(null);
        setRoute('dashboard');
      }}
      pomodoro={{
        running: pomoRunning,
        secondsLeft: pomoSecondsLeft,
        phase: pomoPhase,
        courseCode: pomoCourse,
        onToggle: () => setPomoRunning((r) => !r),
      }}
    >
      {route === 'dashboard' && (
        <DashboardView
          state={state}
          summary={summary}
          alerts={alerts}
          onNavigate={setRoute}
          onEditCourse={setEditingCourseCode}
        />
      )}

      {route === 'grades' && (
        <GradeTrackerView
          state={state}
          summary={summary}
          onQuickGrade={(code, grade) => {
            updateState(
              (prev) => ({
                ...prev,
                s: { ...prev.s, [code]: { ...(prev.s[code] || {}), o: grade } },
              }),
              true,
            );
            notify(grade ? `Saved ${code}: ${grade}` : `Cleared override for ${code}`);
          }}
          onEditCourse={setEditingCourseCode}
          onAddCustomCourse={(course: Course) => {
            updateState((prev) => ({ ...prev, customCourses: [...prev.customCourses, course] }), true);
            notify(`Added custom subject ${course.k}.`);
          }}
          onDeleteCustomCourse={(code) => {
            updateState((prev) => ({
              ...prev,
              customCourses: prev.customCourses.filter((c) => c.k !== code),
            }));
            notify(`Removed custom subject ${code}.`);
          }}
          onSetAcademicYear={(term, year) =>
            updateState((prev) => ({
              ...prev,
              academicYears: { ...prev.academicYears, [term]: year },
            }))
          }
        />
      )}

      {route === 'honors' && (
        <HonorsView
          state={state}
          summary={summary}
          onChangeGoal={(goal) => updateState((prev) => ({ ...prev, goal }))}
          onUpdateSimGrade={(code, grade) =>
            updateState((prev) => ({
              ...prev,
              simGrades: { ...prev.simGrades, [code]: grade },
            }))
          }
          onClearSimGrades={() => {
            updateState((prev) => ({ ...prev, simGrades: {} }));
            notify('Cleared hypothetical simulation grades.');
          }}
          onUpdateTargetGrade={(code, grade) =>
            updateState((prev) => ({
              ...prev,
              pick: { ...prev.pick, [code]: grade },
            }))
          }
          onClearTargetGrades={() => {
            updateState((prev) => ({ ...prev, pick: {} }));
            notify('Reset independent target grades.');
          }}
          onToggleDeansListField={(term, field, value) =>
            updateState((prev) => ({
              ...prev,
              dl: { ...prev.dl, [term]: { ...(prev.dl[term] || {}), [field]: value } },
            }))
          }
        />
      )}

      {route === 'analytics' && (
        <AnalyticsView
          state={state}
          summary={summary}
          onEditCourse={setEditingCourseCode}
          onChangeGoal={(goal) => updateState((prev) => ({ ...prev, goal }))}
        />
      )}

      {route === 'curriculum' && (
        <CurriculumView
          state={state}
          summary={summary}
          onEditCourse={setEditingCourseCode}
          onAddMilestone={(m) => updateState((prev) => ({ ...prev, milestones: [...prev.milestones, m] }))}
          onToggleMilestone={(id) =>
            updateState((prev) => ({
              ...prev,
              milestones: prev.milestones.map((m) => (m.id === id ? { ...m, done: !m.done } : m)),
            }))
          }
          onDeleteMilestone={(id) =>
            updateState((prev) => ({
              ...prev,
              milestones: prev.milestones.filter((m) => m.id !== id),
            }))
          }
        />
      )}

      {route === 'schedule' && (
        <ScheduleView
          state={state}
          onAddSlot={(slot) => updateState((prev) => ({ ...prev, schedule: [...prev.schedule, slot] }))}
          onDeleteSlot={(id) => updateState((prev) => ({ ...prev, schedule: prev.schedule.filter((s) => s.id !== id) }))}
          onAddTask={(task) => updateState((prev) => ({ ...prev, tasks: [...prev.tasks, task] }))}
          onToggleTask={(id) =>
            updateState((prev) => ({
              ...prev,
              tasks: prev.tasks.map((t) => (t.id === id ? { ...t, done: !t.done } : t)),
            }))
          }
          onDeleteTask={(id) => updateState((prev) => ({ ...prev, tasks: prev.tasks.filter((t) => t.id !== id) }))}
          onNotify={notify}
        />
      )}

      {route === 'study' && (
        <StudyCenterView
          state={state}
          summary={summary}
          pomodoro={{
            running: pomoRunning,
            secondsLeft: pomoSecondsLeft,
            phase: pomoPhase,
            courseCode: pomoCourse,
            completedCount: pomoCompleted,
            onToggle: () => setPomoRunning((r) => !r),
            onReset: () => selectPomoPhase(pomoPhase),
            onSelectPhase: selectPomoPhase,
            onSelectCourse: setPomoCourse,
          }}
          onUpdateGoals={(goals) => updateState((prev) => ({ ...prev, studyGoals: goals }))}
          onAddManualSession={(s) => {
            updateState((prev) => ({ ...prev, studySessions: [...prev.studySessions, s] }));
            notify(`Logged ${s.durationMinutes} min for ${s.courseCode}.`);
          }}
          onDeleteSession={(id) =>
            updateState((prev) => ({
              ...prev,
              studySessions: prev.studySessions.filter((s) => s.id !== id),
            }))
          }
        />
      )}

      {route === 'finance' && (
        <FinanceView
          state={state}
          onUpdateFinance={(finance) => updateState((prev) => ({ ...prev, finance }))}
        />
      )}

      {route === 'assistant' && (
        <AiAssistantView
          state={state}
          summary={summary}
          onUpdateHistory={(aiHistory) => updateState((prev) => ({ ...prev, aiHistory }))}
        />
      )}

      {route === 'history' && <HistoryView state={state} summary={summary} onNotify={notify} />}

      {route === 'scholarships' && (
        <ScholarshipsView
          state={state}
          summary={summary}
          onUpdateScholarships={(scholarships) => updateState((prev) => ({ ...prev, scholarships }))}
        />
      )}

      {route === 'notifications' && (
        <NotificationsView
          state={state}
          alerts={alerts}
          onMarkRead={(a) =>
            updateState((prev) => ({
              ...prev,
              notificationState: {
                ...prev.notificationState,
                readIds: [...new Set([...prev.notificationState.readIds, a.id])].slice(-300),
                history: [...prev.notificationState.history, pushHistory(a, 'read')].slice(-150),
              },
            }))
          }
          onDismiss={(a) =>
            updateState((prev) => ({
              ...prev,
              notificationState: {
                ...prev.notificationState,
                dismissedIds: [...new Set([...prev.notificationState.dismissedIds, a.id])].slice(-300),
                history: [...prev.notificationState.history, pushHistory(a, 'dismissed')].slice(-150),
              },
            }))
          }
          onRestoreDismissed={() =>
            updateState((prev) => ({
              ...prev,
              notificationState: { ...prev.notificationState, dismissedIds: [] },
            }))
          }
          onMarkAllRead={(list) =>
            updateState((prev) => ({
              ...prev,
              notificationState: {
                ...prev.notificationState,
                readIds: [...new Set([...prev.notificationState.readIds, ...list.map((a) => a.id)])].slice(-300),
                history: [...prev.notificationState.history, ...list.map((a) => pushHistory(a, 'read'))].slice(-150),
              },
            }))
          }
          onClearHistory={() =>
            updateState((prev) => ({
              ...prev,
              notificationState: { ...prev.notificationState, history: [] },
            }))
          }
          onUpdatePrefs={(notificationPrefs) => updateState((prev) => ({ ...prev, notificationPrefs }))}
          onNavigate={setRoute}
        />
      )}

      {route === 'arcade' && (
        <ArcadeView
          state={state}
          onScoreResult={(id, score, xpEarned) =>
            updateState((prev) => ({
              ...prev,
              xp: prev.xp + xpEarned,
              hi: { ...prev.hi, [id]: Math.max(prev.hi[id] || 0, score) },
            }))
          }
        />
      )}

      {route === 'settings' && (
        <SettingsView
          state={state}
          isGuest={session.isGuest}
          onReplaceState={(next, msg) => {
            setState(next);
            if (msg) notify(msg);
          }}
          onLoadDemo={() => {
            const safety = createBackupSnapshot(state, 'Before loading sample data', 'pre-restore');
            const demo = createDemoState();
            demo.backups = [safety, ...state.backups].slice(0, 15);
            setState(demo);
            notify('Loaded labeled sample preview data.');
          }}
          onResetWorkspace={() => {
            const safety = createBackupSnapshot(state, 'Safety copy before reset', 'pre-restore');
            const empty = createDefaultState();
            empty.backups = [safety, ...state.backups].slice(0, 15);
            setState(empty);
            notify('Workspace reset. A safety snapshot was saved in Backups.');
          }}
          onNotify={notify}
        />
      )}

      <CourseModal
        course={editingCourse}
        state={state}
        onClose={() => setEditingCourseCode(null)}
        onSave={(code: string, rec: CourseRecord, isTaking: boolean) => {
          updateState((prev) => {
            const nextTaking = isTaking
              ? [...new Set([...prev.currentCourses, code])]
              : prev.currentCourses.filter((c) => c !== code);
            return {
              ...prev,
              s: { ...prev.s, [code]: rec },
              currentCourses: nextTaking,
            };
          }, true);
          notify(`Saved ${code} details.`);
        }}
      />

      {toast && (
        <div
          role="status"
          className="no-print fixed bottom-5 right-5 z-50 rounded-xl bg-[var(--ink)] px-4 py-2.5 text-xs font-semibold text-[var(--bg)] shadow-lg"
        >
          {toast}
        </div>
      )}
    </Layout>
  );
}
