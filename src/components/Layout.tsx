import React, { useState } from 'react';
import {
  Award,
  BarChart3,
  Bell,
  BookOpen,
  Calendar,
  FileSpreadsheet,
  Gamepad2,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Pause,
  Play,
  Settings,
  Sparkles,
  Sun,
  Timer,
  Wallet,
  X,
} from 'lucide-react';
import type { RouteId } from '../types';

export const NAV_ITEMS: Array<{
  id: RouteId;
  label: string;
  group: 'Academic' | 'Tools' | 'System';
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'dashboard', label: 'Dashboard', group: 'Academic', icon: LayoutDashboard },
  { id: 'grades', label: 'Grade Tracker', group: 'Academic', icon: BookOpen },
  { id: 'honors', label: 'Latin Honors', group: 'Academic', icon: Award },
  { id: 'analytics', label: 'Analytics & Risk', group: 'Academic', icon: BarChart3 },
  { id: 'curriculum', label: 'Curriculum Map', group: 'Academic', icon: GraduationCap },
  { id: 'history', label: 'Transcript', group: 'Academic', icon: FileSpreadsheet },
  { id: 'schedule', label: 'Schedule', group: 'Tools', icon: Calendar },
  { id: 'study', label: 'Study Center', group: 'Tools', icon: Timer },
  { id: 'finance', label: 'Student Finance', group: 'Tools', icon: Wallet },
  { id: 'assistant', label: 'AI Study Tutor', group: 'Tools', icon: Sparkles },
  { id: 'scholarships', label: 'Scholarships', group: 'Tools', icon: Award },
  { id: 'arcade', label: 'CpE Arcade', group: 'Tools', icon: Gamepad2 },
  { id: 'notifications', label: 'Notifications', group: 'System', icon: Bell },
  { id: 'settings', label: 'Settings & Audit', group: 'System', icon: Settings },
];

interface LayoutProps {
  route: RouteId;
  onNavigate: (r: RouteId) => void;
  dark: boolean;
  onToggleTheme: () => void;
  userLabel: string;
  isGuest: boolean;
  isDemoData: boolean;
  unreadCount: number;
  storageError: string | null;
  onLogout: () => void;
  pomodoro: {
    running: boolean;
    secondsLeft: number;
    phase: 'Focus' | 'Short Break' | 'Long Break';
    courseCode: string;
    onToggle: () => void;
  };
  children: React.ReactNode;
}

export function Layout({
  route,
  onNavigate,
  dark,
  onToggleTheme,
  userLabel,
  isGuest,
  isDemoData,
  unreadCount,
  storageError,
  onLogout,
  pomodoro,
  children,
}: LayoutProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const activeNav = NAV_ITEMS.find((n) => n.id === route) || NAV_ITEMS[0];
  const mm = String(Math.floor(pomodoro.secondsLeft / 60)).padStart(2, '0');
  const ss = String(pomodoro.secondsLeft % 60).padStart(2, '0');

  const renderNav = () => (
    <nav className="flex flex-col gap-4 py-3" aria-label="Main navigation">
      {(['Academic', 'Tools', 'System'] as const).map((grp) => (
        <div key={grp}>
          <div className="mb-1.5 px-3 text-[10px] font-bold uppercase tracking-wider text-[var(--mute)]">
            {grp}
          </div>
          <div className="space-y-0.5">
            {NAV_ITEMS.filter((item) => item.group === grp).map((item) => {
              const Icon = item.icon;
              const active = route === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onNavigate(item.id);
                    setMobileOpen(false);
                  }}
                  aria-current={active ? 'page' : undefined}
                  className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm font-medium transition ${
                    active
                      ? 'bg-[var(--pine-soft)] font-semibold text-[var(--pine)]'
                      : 'text-[var(--mute)] hover:bg-[var(--surface-muted)] hover:text-[var(--ink)]'
                  }`}
                >
                  <span className="flex items-center gap-2.5 truncate">
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.id === 'notifications' && unreadCount > 0 && (
                    <span className="ml-2 rounded-full bg-[var(--bad)] px-1.5 py-0.5 font-mono text-[10px] font-bold text-white tabular-nums">
                      {unreadCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );

  return (
    <div className="flex min-h-screen bg-[var(--bg)] text-[var(--ink)]">
      {/* Desktop sidebar */}
      <aside className="no-print sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-[var(--line)] bg-[var(--surface)] lg:flex">
        <div className="flex items-center gap-2.5 border-b border-[var(--line)] px-4 py-4">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--pine)] font-display text-xs font-bold text-[var(--on)]">
            CpE
          </div>
          <div className="min-w-0">
            <div className="truncate font-display text-sm font-bold text-[var(--ink)]">SLSU CpE OS</div>
            <div className="truncate text-[11px] text-[var(--mute)]">Academic Suite V2.0</div>
          </div>
        </div>
        <div className="os-scroll flex-1 overflow-y-auto px-2.5">{renderNav()}</div>
        <div className="border-t border-[var(--line)] p-3">
          <div className="flex items-center justify-between gap-2 rounded-xl bg-[var(--surface-muted)] px-3 py-2">
            <div className="min-w-0">
              <div className="truncate text-xs font-semibold text-[var(--ink)]">{userLabel}</div>
              <div className="text-[10px] text-[var(--mute)]">{isGuest ? 'Guest · Local' : 'Encrypted Vault'}</div>
            </div>
            <button
              type="button"
              onClick={onLogout}
              className="rounded-lg p-1.5 text-[var(--mute)] hover:bg-[var(--surface)] hover:text-[var(--bad)]"
              title="Lock or switch account"
              aria-label="Lock or switch account"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div className="fixed inset-0 bg-black/45" onClick={() => setMobileOpen(false)} />
          <aside className="relative z-50 flex h-full w-68 flex-col bg-[var(--surface)] shadow-xl">
            <div className="flex items-center justify-between border-b border-[var(--line)] px-4 py-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--pine)] font-display text-xs font-bold text-[var(--on)]">
                  CpE
                </div>
                <span className="font-display text-sm font-bold">SLSU CpE OS</span>
              </div>
              <button
                type="button"
                className="rounded-lg p-1.5 text-[var(--mute)] hover:bg-[var(--surface-muted)]"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="os-scroll flex-1 overflow-y-auto px-2.5">{renderNav()}</div>
            <div className="border-t border-[var(--line)] p-3">
              <button type="button" className="os-btn os-btn-ghost w-full" onClick={onLogout}>
                <LogOut className="h-4 w-4" /> Sign Out / Switch
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="no-print sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-[var(--line)] bg-[var(--surface)]/95 px-4 py-3 backdrop-blur-sm lg:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              className="rounded-lg p-1.5 text-[var(--ink)] hover:bg-[var(--surface-muted)] lg:hidden"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs text-[var(--mute)]">
                <span>{activeNav.group}</span>
                <span>/</span>
                <span className="truncate font-semibold text-[var(--ink)]">{activeNav.label}</span>
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {(pomodoro.running || pomodoro.secondsLeft < 25 * 60) && route !== 'study' && (
              <button
                type="button"
                className="os-btn os-btn-soft hidden py-1.5 font-mono text-xs tabular-nums sm:inline-flex"
                onClick={pomodoro.onToggle}
                title="Pause or resume study timer"
              >
                {pomodoro.running ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                <span>
                  {mm}:{ss} · {pomodoro.courseCode || pomodoro.phase}
                </span>
              </button>
            )}
            <button
              type="button"
              className="os-btn os-btn-ghost relative p-2"
              onClick={() => onNavigate('notifications')}
              aria-label={`Notifications (${unreadCount} unread)`}
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[var(--bad)]" />
              )}
            </button>
            <button
              type="button"
              className="os-btn os-btn-ghost p-2"
              onClick={onToggleTheme}
              aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'}
            >
              {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </header>

        {storageError && (
          <div className="no-print border-b border-[var(--bad)]/30 bg-[var(--bad-soft)] px-4 py-2 text-xs font-semibold text-[var(--bad)] lg:px-6">
            Storage warning: {storageError} — Please export a JSON backup in Settings so your changes are not lost.
          </div>
        )}
        {isDemoData && (
          <div className="no-print flex flex-wrap items-center justify-between gap-2 border-b border-[var(--gold)]/35 bg-[var(--gold-soft)] px-4 py-2 text-xs text-[var(--ink)] lg:px-6">
            <span>
              <strong>Preview / Sample Data Active.</strong> Values shown are illustrative samples — replace with your official grades or reset in Settings.
            </span>
            <button
              type="button"
              className="font-semibold text-[var(--pine)] underline"
              onClick={() => onNavigate('settings')}
            >
              Manage in Settings
            </button>
          </div>
        )}

        <main className="mx-auto w-full max-w-6xl flex-1 p-4 lg:p-6">{children}</main>
      </div>
    </div>
  );
}
