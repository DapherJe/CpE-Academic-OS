import React, { useState } from 'react';
import { Lock, Moon, ShieldCheck, Sun, UserPlus } from 'lucide-react';
import { createEncryptedAccount, getStoredAccount, unlockEncryptedAccount } from '../lib/storage';
import type { AppState } from '../types';

interface AuthScreenProps {
  dark: boolean;
  onToggleTheme: () => void;
  onUnlockAccount: (payload: { state: AppState; user: string; key: CryptoKey; salt: string }) => void;
  onEnterGuest: () => void;
}

export function AuthScreen({ dark, onToggleTheme, onUnlockAccount, onEnterGuest }: AuthScreenProps) {
  const existing = getStoredAccount();
  const [mode, setMode] = useState<'login' | 'signup'>(existing ? 'login' : 'signup');
  const [user, setUser] = useState(existing?.user || '');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const isSignup = mode === 'signup';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (isSignup) {
        if (password !== confirm) {
          setError('Passwords do not match.');
          return;
        }
        const res = await createEncryptedAccount(user.trim(), password);
        if (!res.ok) {
          setError(res.error);
          return;
        }
        onUnlockAccount({ state: res.state, user: user.trim(), key: res.key, salt: res.salt });
      } else {
        const res = await unlockEncryptedAccount(password);
        if (!res.ok) {
          setError(res.error);
          return;
        }
        onUnlockAccount({ state: res.state, user: res.user, key: res.key, salt: res.salt });
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg)] px-4 py-10 text-[var(--ink)]">
      <div className="mx-auto max-w-4xl">
        <div className="mb-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--pine)] font-display text-sm font-bold text-[var(--on)]">
              CpE
            </div>
            <div>
              <div className="font-display text-lg font-bold leading-tight">SLSU CpE Academic OS</div>
              <div className="text-xs text-[var(--mute)]">Southern Leyte State University · V2.0</div>
            </div>
          </div>
          <button
            type="button"
            className="os-btn os-btn-ghost"
            onClick={onToggleTheme}
            aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            <span>{dark ? 'Light' : 'Dark'}</span>
          </button>
        </div>

        <div className="grid gap-6 md:grid-cols-12">
          <div className="os-hero flex flex-col justify-between p-7 md:col-span-6">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-white">
                <ShieldCheck className="h-3.5 w-3.5" /> BSCpE 80-Course Authoritative Tracker
              </div>
              <h1 className="mt-4 font-display text-3xl font-bold leading-tight text-white">
                Plan your degree, guard your GWA, and stay Honors-ready.
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-white/85">
                Track all 182 GWA-bearing units across Years 1–4 with a centralized grade engine,
                Latin Honors survival simulator, interactive prerequisite map, study analytics,
                student finance tracker, and live CpE AI tutor.
              </p>
            </div>
            <div className="mt-8 grid grid-cols-3 gap-3 border-t border-white/15 pt-5 text-white">
              <div>
                <div className="font-mono text-2xl font-bold tabular-nums">80</div>
                <div className="text-[11px] text-white/75">BSCpE Courses</div>
              </div>
              <div>
                <div className="font-mono text-2xl font-bold tabular-nums">182</div>
                <div className="text-[11px] text-white/75">GWA Units</div>
              </div>
              <div>
                <div className="font-mono text-2xl font-bold tabular-nums">20</div>
                <div className="text-[11px] text-white/75">CpE Drills</div>
              </div>
            </div>
          </div>

          <div className="os-card p-6 md:col-span-6">
            <div className="mb-5 flex gap-1 rounded-xl bg-[var(--surface-muted)] p-1">
              <button
                type="button"
                className={`flex-1 rounded-lg px-3 py-2 text-sm font-semibold transition ${
                  !isSignup ? 'bg-[var(--surface)] text-[var(--ink)] shadow-xs' : 'text-[var(--mute)]'
                }`}
                onClick={() => {
                  setMode('login');
                  setError('');
                }}
                disabled={!existing}
              >
                <span className="inline-flex items-center gap-1.5">
                  <Lock className="h-3.5 w-3.5" /> Unlock Vault
                </span>
              </button>
              <button
                type="button"
                className={`flex-1 rounded-lg px-3 py-2 text-sm font-semibold transition ${
                  isSignup ? 'bg-[var(--surface)] text-[var(--ink)] shadow-xs' : 'text-[var(--mute)]'
                }`}
                onClick={() => {
                  setMode('signup');
                  setError('');
                }}
              >
                <span className="inline-flex items-center gap-1.5">
                  <UserPlus className="h-3.5 w-3.5" /> {existing ? 'Replace Vault' : 'Create Local Vault'}
                </span>
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3.5">
              {isSignup && (
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--mute)]" htmlFor="auth-user">
                    Display name / username
                  </label>
                  <input
                    id="auth-user"
                    className="os-input"
                    value={user}
                    onChange={(e) => setUser(e.target.value)}
                    placeholder="e.g. Juan Dela Cruz"
                    required
                  />
                </div>
              )}
              {!isSignup && existing && (
                <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-muted)] px-3 py-2 text-xs text-[var(--mute)]">
                  Encrypted local vault found for <strong className="text-[var(--ink)]">{existing.user}</strong>
                </div>
              )}
              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--mute)]" htmlFor="auth-pass">
                  Password
                </label>
                <input
                  id="auth-pass"
                  type="password"
                  className="os-input"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={isSignup ? 'At least 6 characters' : 'Enter vault password'}
                  required
                />
              </div>
              {isSignup && (
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--mute)]" htmlFor="auth-confirm">
                    Confirm password
                  </label>
                  <input
                    id="auth-confirm"
                    type="password"
                    className="os-input"
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                    placeholder="Re-enter password"
                    required
                  />
                </div>
              )}
              {error && (
                <div className="rounded-xl bg-[var(--bad-soft)] px-3 py-2 text-xs font-semibold text-[var(--bad)]" role="alert">
                  {error}
                </div>
              )}
              <button type="submit" className="os-btn os-btn-primary w-full py-2.5" disabled={busy}>
                {busy ? 'Processing…' : isSignup ? 'Create Encrypted Local Account' : 'Unlock Academic OS'}
              </button>
            </form>

            <div className="my-5 flex items-center gap-3 text-xs text-[var(--mute)]">
              <div className="h-px flex-1 bg-[var(--line)]" />
              <span>or</span>
              <div className="h-px flex-1 bg-[var(--line)]" />
            </div>

            <button
              type="button"
              className="os-btn os-btn-ghost w-full py-2.5"
              onClick={onEnterGuest}
            >
              Continue in Guest Mode (Instant Local Access)
            </button>

            <p className="mt-4 text-[11px] leading-relaxed text-[var(--mute)]">
              <strong>Storage notice:</strong> Data stays strictly in this browser on this device
              (encrypted with AES-GCM / PBKDF2 in Account Mode). It is <em>not</em> cross-device cloud sync —
              export regular JSON backups in Settings.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
