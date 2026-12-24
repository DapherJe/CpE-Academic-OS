import React, { useState } from 'react';
import { PiggyBank, Plus, Trash2, Wallet } from 'lucide-react';
import { EXPENSE_CATEGORIES, getAllCourses, localDateStr } from '../data/curriculum';
import { computeFinanceSummary } from '../lib/studyAndFinance';
import { SimpleBarChart } from './Charts';
import type { AppState, ExpenseCategory, FinanceState, SavingsGoal } from '../types';

interface FinanceViewProps {
  state: AppState;
  onUpdateFinance: (finance: FinanceState) => void;
}

export function FinanceView({ state, onUpdateFinance }: FinanceViewProps) {
  const fin = state.finance;
  const summary = computeFinanceSummary(fin);
  const courses = getAllCourses(state);
  const money = (v: number) => `₱${v.toLocaleString('en-PH', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;

  const [expDate, setExpDate] = useState(localDateStr());
  const [expCat, setExpCat] = useState<ExpenseCategory>('Food');
  const [expDesc, setExpDesc] = useState('');
  const [expAmt, setExpAmt] = useState('');
  const [expCourse, setExpCourse] = useState('');
  const [expMethod, setExpMethod] = useState<'Cash' | 'GCash' | 'Bank' | 'Other'>('Cash');

  const [goalName, setGoalName] = useState('');
  const [goalKind, setGoalKind] = useState<SavingsGoal['kind']>('Hardware Project');
  const [goalTarget, setGoalTarget] = useState('');
  const [goalSaved, setGoalSaved] = useState('0');

  const addExpense = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(expAmt);
    if (!Number.isFinite(amt) || amt <= 0) return;
    onUpdateFinance({
      ...fin,
      expenses: [
        {
          id: `exp-${Date.now()}`,
          date: expDate,
          category: expCat,
          description: expDesc.trim() || expCat,
          amount: amt,
          courseCode: expCourse || undefined,
          paymentMethod: expMethod,
        },
        ...fin.expenses,
      ],
    });
    setExpDesc('');
    setExpAmt('');
  };

  const addGoal = (e: React.FormEvent) => {
    e.preventDefault();
    const target = Number(goalTarget);
    if (!goalName.trim() || !Number.isFinite(target) || target <= 0) return;
    onUpdateFinance({
      ...fin,
      savingsGoals: [
        ...fin.savingsGoals,
        {
          id: `sg-${Date.now()}`,
          name: goalName.trim(),
          kind: goalKind,
          targetAmount: target,
          savedAmount: Math.max(0, Number(goalSaved) || 0),
        },
      ],
    });
    setGoalName('');
    setGoalTarget('');
    setGoalSaved('0');
  };

  const adjustGoalSaved = (id: string, delta: number) => {
    onUpdateFinance({
      ...fin,
      savingsGoals: fin.savingsGoals.map((g) =>
        g.id === id ? { ...g, savedAmount: Math.max(0, Math.min(g.targetAmount * 1.5, g.savedAmount + delta)) } : g,
      ),
    });
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-bold text-[var(--ink)]">Student Finance Tracker</h1>
        <p className="text-sm text-[var(--mute)]">
          Private local budget, allowances, project expenses, and hardware/laptop savings — completely independent from academic grades.
        </p>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="os-card p-3.5">
          <div className="text-[11px] font-semibold text-[var(--mute)]">Spent This Month</div>
          <div className="mt-1 font-mono text-2xl font-bold tabular-nums">{money(summary.monthSpent)}</div>
          <div className="text-[11px] text-[var(--mute)]">Today: {money(summary.todaySpent)} · 7d: {money(summary.weekSpent)}</div>
        </div>
        <div className="os-card p-3.5">
          <div className="text-[11px] font-semibold text-[var(--mute)]">Monthly Budget</div>
          <div className="mt-1 font-mono text-2xl font-bold tabular-nums">{money(summary.totalMonthlyBudget)}</div>
          <div className={`text-[11px] font-semibold ${summary.monthlyVariance < 0 ? 'text-[var(--bad)]' : 'text-[var(--ok)]'}`}>
            {summary.monthlyVariance < 0
              ? `Over by ${money(Math.abs(summary.monthlyVariance))}`
              : `Remaining: ${money(summary.monthlyVariance)}`}
          </div>
        </div>
        <div className="os-card p-3.5">
          <div className="text-[11px] font-semibold text-[var(--mute)]">Allowance (Monthly eq.)</div>
          <div className="mt-1 font-mono text-2xl font-bold text-[var(--pine)] tabular-nums">
            {money(summary.effectiveMonthlyAllowance)}
          </div>
          <div className="text-[11px] text-[var(--mute)]">Daily {money(fin.allowance.daily)} · Weekly {money(fin.allowance.weekly)}</div>
        </div>
        <div className="os-card p-3.5">
          <div className="text-[11px] font-semibold text-[var(--mute)]">Savings Goals</div>
          <div className="mt-1 font-mono text-2xl font-bold text-[var(--gold)] tabular-nums">
            {summary.savingsProgressPct.toFixed(0)}%
          </div>
          <div className="text-[11px] text-[var(--mute)]">{money(summary.totalSaved)} / {money(summary.totalSavingsTarget)}</div>
        </div>
      </div>

      {/* Allowances + Monthly Chart */}
      <div className="grid gap-5 lg:grid-cols-12">
        <section className="os-card p-5 lg:col-span-5">
          <h2 className="mb-3 flex items-center gap-1.5 text-base font-bold">
            <Wallet className="h-4 w-4 text-[var(--pine)]" /> Allowances &amp; Category Budgets
          </h2>
          <div className="grid grid-cols-3 gap-2">
            {(['daily', 'weekly', 'monthly'] as const).map((k) => (
              <div key={k}>
                <label className="mb-1 block text-[10px] font-semibold uppercase text-[var(--mute)]">{k}</label>
                <input
                  type="number"
                  min="0"
                  className="os-input font-mono text-xs tabular-nums"
                  value={fin.allowance[k]}
                  onChange={(e) =>
                    onUpdateFinance({
                      ...fin,
                      allowance: { ...fin.allowance, [k]: Math.max(0, Number(e.target.value) || 0) },
                    })
                  }
                />
              </div>
            ))}
          </div>

          <div className="mt-4 space-y-2.5 border-t border-[var(--line)] pt-4">
            <div className="text-xs font-bold text-[var(--mute)]">Monthly Budget vs. Actual</div>
            {summary.categoryBreakdown.map((row) => {
              const pct = row.budget > 0 ? Math.min(100, (row.spent / row.budget) * 100) : row.spent > 0 ? 100 : 0;
              return (
                <div key={row.category} className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="truncate font-semibold text-[var(--ink)]">{row.category}</span>
                    <div className="flex items-center gap-2">
                      <span className={`font-mono text-[11px] tabular-nums ${row.overBudget ? 'font-bold text-[var(--bad)]' : 'text-[var(--mute)]'}`}>
                        {money(row.spent)} /
                      </span>
                      <input
                        type="number"
                        min="0"
                        aria-label={`Monthly budget for ${row.category}`}
                        className="w-20 rounded border border-[var(--line)] bg-[var(--surface)] px-1.5 py-0.5 text-right font-mono text-[11px] tabular-nums"
                        value={fin.monthlyBudgets[row.category]}
                        onChange={(e) =>
                          onUpdateFinance({
                            ...fin,
                            monthlyBudgets: {
                              ...fin.monthlyBudgets,
                              [row.category]: Math.max(0, Number(e.target.value) || 0),
                            },
                          })
                        }
                      />
                    </div>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--surface-muted)]">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: row.overBudget ? 'var(--bad)' : 'var(--pine)',
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="os-card p-5 lg:col-span-7">
          <h2 className="mb-1 text-base font-bold">Monthly Spending Chart (6 Months)</h2>
          <p className="mb-3 text-xs text-[var(--mute)]">Bars show actual monthly spending against configured monthly budget.</p>
          <SimpleBarChart
            data={summary.monthlyChart.map((m) => ({
              label: m.label,
              value: m.spent,
              secondaryValue: m.budget || undefined,
              tooltip: `${m.label}: Spent ${money(m.spent)}${m.budget ? ` / Budget ${money(m.budget)}` : ''}`,
            }))}
            barColor="var(--pine)"
            emptyText="Add expenses below to see your monthly spending chart."
          />
          <div className="mt-2 flex items-center gap-4 text-[11px] text-[var(--mute)]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-[var(--pine)]" /> Actual Spent
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm border border-[var(--line)] bg-[var(--surface-muted)]" /> Monthly Budget
            </span>
          </div>

          <div className="mt-5 border-t border-[var(--line)] pt-4">
            <h3 className="mb-2.5 flex items-center gap-1.5 text-sm font-bold">
              <PiggyBank className="h-4 w-4 text-[var(--gold)]" /> Savings Goals (Laptop, Hardware Projects)
            </h3>
            <form onSubmit={addGoal} className="mb-3 grid gap-2 sm:grid-cols-2">
              <input className="os-input" placeholder="Goal name (e.g. Oscilloscope)" value={goalName} onChange={(e) => setGoalName(e.target.value)} required />
              <select className="os-input" value={goalKind} onChange={(e) => setGoalKind(e.target.value as SavingsGoal['kind'])}>
                <option value="Laptop">Laptop</option>
                <option value="Hardware Project">Hardware Project</option>
                <option value="Tuition / Fees">Tuition / Fees</option>
                <option value="Books / Tools">Books / Tools</option>
                <option value="Emergency">Emergency</option>
                <option value="Other">Other</option>
              </select>
              <div className="grid grid-cols-2 gap-2">
                <input type="number" min="1" className="os-input font-mono text-xs" placeholder="Target (₱)" value={goalTarget} onChange={(e) => setGoalTarget(e.target.value)} required />
                <input type="number" min="0" className="os-input font-mono text-xs" placeholder="Saved (₱)" value={goalSaved} onChange={(e) => setGoalSaved(e.target.value)} />
              </div>
              <button type="submit" className="os-btn os-btn-primary">
                <Plus className="h-4 w-4" /> Add Savings Goal
              </button>
            </form>
            <div className="space-y-2.5">
              {fin.savingsGoals.length === 0 ? (
                <p className="text-xs text-[var(--mute)]">No savings goals yet. Track laptop upgrades or thesis/hardware prototype budgets.</p>
              ) : (
                fin.savingsGoals.map((g) => {
                  const pct = g.targetAmount > 0 ? Math.min(100, (g.savedAmount / g.targetAmount) * 100) : 0;
                  return (
                    <div key={g.id} className="os-card-flat p-3">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div>
                          <span className="font-bold text-[var(--ink)]">{g.name}</span>
                          <span className="ml-2 os-badge bg-[var(--surface)] text-[var(--mute)]">{g.kind}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono font-semibold tabular-nums">
                            {money(g.savedAmount)} / {money(g.targetAmount)} ({pct.toFixed(0)}%)
                          </span>
                          <button type="button" className="os-btn os-btn-soft px-2 py-0.5 text-[11px]" onClick={() => adjustGoalSaved(g.id, 500)}>
                            +₱500
                          </button>
                          <button
                            type="button"
                            className="text-[var(--mute)] hover:text-[var(--bad)]"
                            onClick={() =>
                              onUpdateFinance({
                                ...fin,
                                savingsGoals: fin.savingsGoals.filter((x) => x.id !== g.id),
                              })
                            }
                            aria-label={`Delete savings goal ${g.name}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                      <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[var(--surface)]">
                        <div className="h-full rounded-full bg-[var(--gold)]" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </section>
      </div>

      {/* Add Expense & Expense History */}
      <section className="os-card p-5">
        <h2 className="mb-3 text-base font-bold">Expense Log</h2>
        <form onSubmit={addExpense} className="mb-4 grid gap-2.5 sm:grid-cols-12">
          <input type="date" className="os-input font-mono sm:col-span-2" value={expDate} onChange={(e) => setExpDate(e.target.value)} required />
          <select className="os-input sm:col-span-2" value={expCat} onChange={(e) => setExpCat(e.target.value as ExpenseCategory)}>
            {EXPENSE_CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <input className="os-input sm:col-span-3" placeholder="Description (e.g. Soldering iron)" value={expDesc} onChange={(e) => setExpDesc(e.target.value)} required />
          <input type="number" step="0.01" min="0.01" className="os-input font-mono sm:col-span-1" placeholder="₱" value={expAmt} onChange={(e) => setExpAmt(e.target.value)} required />
          <select className="os-input sm:col-span-2" value={expCourse} onChange={(e) => setExpCourse(e.target.value)}>
            <option value="">No course tag</option>
            {courses.map((c) => (
              <option key={c.k} value={c.k}>{c.k}</option>
            ))}
          </select>
          <select className="os-input sm:col-span-1" value={expMethod} onChange={(e) => setExpMethod(e.target.value as typeof expMethod)}>
            <option value="Cash">Cash</option>
            <option value="GCash">GCash</option>
            <option value="Bank">Bank</option>
            <option value="Other">Other</option>
          </select>
          <button type="submit" className="os-btn os-btn-primary sm:col-span-1">Add</button>
        </form>

        {fin.expenses.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[var(--line)] p-6 text-center text-sm text-[var(--mute)]">
            No expenses logged yet. Track daily commute, lab supplies, and project parts privately here.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] text-sm">
              <thead>
                <tr className="border-b border-[var(--line)] text-left text-[11px] font-semibold uppercase text-[var(--mute)]">
                  <th className="py-2 pr-3">Date</th>
                  <th className="py-2 pr-3">Category</th>
                  <th className="py-2 pr-3">Description</th>
                  <th className="py-2 pr-3">Method</th>
                  <th className="py-2 pr-3 text-right">Amount</th>
                  <th className="py-2 text-right"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--line)]">
                {fin.expenses.map((ex) => (
                  <tr key={ex.id}>
                    <td className="py-2 pr-3 font-mono text-xs text-[var(--mute)]">{ex.date}</td>
                    <td className="py-2 pr-3 text-xs font-medium">{ex.category}</td>
                    <td className="py-2 pr-3 text-xs">
                      {ex.description}
                      {ex.courseCode && <span className="ml-1.5 font-mono text-[10px] text-[var(--pine)]">({ex.courseCode})</span>}
                    </td>
                    <td className="py-2 pr-3 text-xs text-[var(--mute)]">{ex.paymentMethod || 'Cash'}</td>
                    <td className="py-2 pr-3 text-right font-mono text-xs font-bold tabular-nums">{money(ex.amount)}</td>
                    <td className="py-2 text-right">
                      <button
                        type="button"
                        className="text-[var(--mute)] hover:text-[var(--bad)]"
                        onClick={() =>
                          onUpdateFinance({
                            ...fin,
                            expenses: fin.expenses.filter((x) => x.id !== ex.id),
                          })
                        }
                        aria-label={`Delete expense ${ex.description}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
