import { EXPENSE_CATEGORIES, localDateStr } from '../data/curriculum';
import { sum } from './academicEngine';
import type { ComputedCourse, ExpenseCategory, FinanceState, StudySession } from '../types';

export interface StudyAnalytics {
  todayMinutes: number;
  weekMinutes: number;
  monthMinutes: number;
  totalMinutes: number;
  sessionCount: number;
  streakDays: number;
  dailySeries: Array<{ date: string; label: string; minutes: number }>;
  monthlySeries: Array<{ month: string; label: string; minutes: number }>;
  bySubject: Array<{ courseCode: string; minutes: number; sharePct: number }>;
  correlationRows: Array<{
    courseCode: string;
    minutes: number;
    grade: number | null;
    isOpen: boolean;
  }>;
  observation: string;
}

function isoMonthKey(isoDate: string): string {
  return isoDate.slice(0, 7);
}

export function computeStudyAnalytics(
  sessions: StudySession[],
  courses: ComputedCourse[],
  refDate = new Date(),
): StudyAnalytics {
  const focusSessions = sessions.filter((s) => s.kind === 'Focus' || s.kind === 'Review');
  const todayStr = localDateStr(refDate);
  const currentMonth = todayStr.slice(0, 7);

  const dayOffsetStr = (daysAgo: number) => {
    const d = new Date(refDate);
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - daysAgo);
    return localDateStr(d);
  };

  const todayMinutes = sum(
    focusSessions.filter((s) => s.date === todayStr),
    (s) => s.durationMinutes,
  );

  const last7 = new Set(Array.from({ length: 7 }, (_, i) => dayOffsetStr(i)));
  const weekMinutes = sum(
    focusSessions.filter((s) => last7.has(s.date)),
    (s) => s.durationMinutes,
  );

  const monthMinutes = sum(
    focusSessions.filter((s) => s.date.startsWith(currentMonth)),
    (s) => s.durationMinutes,
  );

  const totalMinutes = sum(focusSessions, (s) => s.durationMinutes);

  // Streak: consecutive days ending today (or yesterday if today has none yet)
  const activeDates = new Set(focusSessions.filter((s) => s.durationMinutes > 0).map((s) => s.date));
  let streakDays = 0;
  let cursor = activeDates.has(todayStr) ? 0 : 1;
  while (activeDates.has(dayOffsetStr(cursor))) {
    streakDays += 1;
    cursor += 1;
  }

  // Last 14 days daily series
  const dailySeries = Array.from({ length: 14 }, (_, i) => {
    const d = new Date(refDate);
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - (13 - i));
    const date = localDateStr(d);
    const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    const minutes = sum(
      focusSessions.filter((s) => s.date === date),
      (s) => s.durationMinutes,
    );
    return { date, label, minutes };
  });

  // Last 6 months series
  const monthlySeries = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(refDate.getFullYear(), refDate.getMonth() - (5 - i), 1);
    const month = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const label = d.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
    const minutes = sum(
      focusSessions.filter((s) => isoMonthKey(s.date) === month),
      (s) => s.durationMinutes,
    );
    return { month, label, minutes };
  });

  // By subject
  const subjMap = new Map<string, number>();
  for (const s of focusSessions) {
    const key = s.courseCode || 'General';
    subjMap.set(key, (subjMap.get(key) || 0) + s.durationMinutes);
  }
  const bySubject = [...subjMap.entries()]
    .map(([courseCode, minutes]) => ({
      courseCode,
      minutes,
      sharePct: totalMinutes > 0 ? (minutes / totalMinutes) * 100 : 0,
    }))
    .sort((a, b) => b.minutes - a.minutes);

  const courseByCode = Object.fromEntries(courses.map((c) => [c.k, c]));
  const correlationRows = bySubject
    .filter((row) => row.courseCode in courseByCode)
    .map((row) => {
      const c = courseByCode[row.courseCode];
      return {
        courseCode: row.courseCode,
        minutes: row.minutes,
        grade: typeof c.g === 'number' ? c.g : null,
        isOpen: c.open,
      };
    });

  // Generate honest data-backed observation without claiming causation
  const prevMonthDate = new Date(refDate.getFullYear(), refDate.getMonth() - 1, 1);
  const prevMonth = `${prevMonthDate.getFullYear()}-${String(prevMonthDate.getMonth() + 1).padStart(2, '0')}`;
  const prevMonthMinutes = sum(
    focusSessions.filter((s) => isoMonthKey(s.date) === prevMonth),
    (s) => s.durationMinutes,
  );
  const gradedWithStudy = correlationRows.filter((r) => r.grade != null);
  let observation = 'Log more study sessions to compare subject focus time alongside grades. Note: observed patterns do not establish causation.';
  if (focusSessions.length > 0) {
    const top = bySubject[0];
    const parts = [
      `Top focus subject logged: ${top.courseCode} (${(top.minutes / 60).toFixed(1)} hrs, ${top.sharePct.toFixed(0)}% of logged time).`,
    ];
    if (prevMonthMinutes > 0) {
      const diff = monthMinutes - prevMonthMinutes;
      parts.push(
        `This month vs. last month: ${(monthMinutes / 60).toFixed(1)} hrs vs. ${(prevMonthMinutes / 60).toFixed(1)} hrs (${diff >= 0 ? '+' : ''}${(diff / 60).toFixed(1)} hrs).`,
      );
    }
    if (gradedWithStudy.length >= 2) {
      const sorted = [...gradedWithStudy].sort((a, b) => b.minutes - a.minutes);
      parts.push(
        `Among graded subjects with study logs, ${sorted[0].courseCode} has the most logged time (${(sorted[0].minutes / 60).toFixed(1)} hrs, grade ${sorted[0].grade?.toFixed(1)}). Correlation does not imply causation.`,
      );
    }
    observation = parts.join(' ');
  }

  return {
    todayMinutes,
    weekMinutes,
    monthMinutes,
    totalMinutes,
    sessionCount: focusSessions.length,
    streakDays,
    dailySeries,
    monthlySeries,
    bySubject,
    correlationRows,
    observation,
  };
}

export interface FinanceSummary {
  totalSpentAllTime: number;
  monthSpent: number;
  weekSpent: number;
  todaySpent: number;
  totalMonthlyBudget: number;
  remainingMonthlyBudget: number;
  monthlyVariance: number;
  effectiveMonthlyAllowance: number;
  categoryBreakdown: Array<{
    category: ExpenseCategory;
    spent: number;
    budget: number;
    variance: number;
    overBudget: boolean;
  }>;
  monthlyChart: Array<{ month: string; label: string; spent: number; budget: number }>;
  totalSavingsTarget: number;
  totalSaved: number;
  savingsProgressPct: number;
}

export function computeFinanceSummary(finance: FinanceState, refDate = new Date()): FinanceSummary {
  const todayStr = localDateStr(refDate);
  const currentMonth = todayStr.slice(0, 7);
  const last7 = new Set(
    Array.from({ length: 7 }, (_, i) => {
      const d = new Date(refDate);
      d.setHours(0, 0, 0, 0);
      d.setDate(d.getDate() - i);
      return localDateStr(d);
    }),
  );

  const expenses = Array.isArray(finance.expenses) ? finance.expenses : [];
  const totalSpentAllTime = sum(expenses, (e) => Number(e.amount) || 0);
  const todaySpent = sum(
    expenses.filter((e) => e.date === todayStr),
    (e) => Number(e.amount) || 0,
  );
  const weekSpent = sum(
    expenses.filter((e) => last7.has(e.date)),
    (e) => Number(e.amount) || 0,
  );
  const monthExpenses = expenses.filter((e) => e.date.startsWith(currentMonth));
  const monthSpent = sum(monthExpenses, (e) => Number(e.amount) || 0);

  const categoryBreakdown = EXPENSE_CATEGORIES.map((category) => {
    const spent = sum(
      monthExpenses.filter((e) => e.category === category),
      (e) => Number(e.amount) || 0,
    );
    const budget = Math.max(0, Number(finance.monthlyBudgets?.[category]) || 0);
    const variance = budget - spent;
    return {
      category,
      spent,
      budget,
      variance,
      overBudget: budget > 0 && spent > budget,
    };
  });

  const totalMonthlyBudget = sum(categoryBreakdown, (c) => c.budget);
  const effectiveMonthlyAllowance =
    finance.allowance.monthly > 0
      ? finance.allowance.monthly
      : finance.allowance.weekly > 0
        ? finance.allowance.weekly * 4
        : finance.allowance.daily * 30;

  const monthlyChart = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(refDate.getFullYear(), refDate.getMonth() - (5 - i), 1);
    const month = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const label = d.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
    const spent = sum(
      expenses.filter((e) => e.date.startsWith(month)),
      (e) => Number(e.amount) || 0,
    );
    return { month, label, spent, budget: totalMonthlyBudget };
  });

  const goals = Array.isArray(finance.savingsGoals) ? finance.savingsGoals : [];
  const totalSavingsTarget = sum(goals, (g) => Math.max(0, Number(g.targetAmount) || 0));
  const totalSaved = sum(goals, (g) => Math.max(0, Number(g.savedAmount) || 0));
  const savingsProgressPct = totalSavingsTarget > 0 ? Math.min(100, (totalSaved / totalSavingsTarget) * 100) : 0;

  return {
    totalSpentAllTime,
    monthSpent,
    weekSpent,
    todaySpent,
    totalMonthlyBudget,
    remainingMonthlyBudget: totalMonthlyBudget - monthSpent,
    monthlyVariance: totalMonthlyBudget > 0 ? totalMonthlyBudget - monthSpent : effectiveMonthlyAllowance - monthSpent,
    effectiveMonthlyAllowance,
    categoryBreakdown,
    monthlyChart,
    totalSavingsTarget,
    totalSaved,
    savingsProgressPct,
  };
}
