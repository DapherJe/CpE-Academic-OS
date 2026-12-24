import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createDemoState, localDateStr } from '../data/curriculum';
import { computeSummary } from './academicEngine';
import { computeFinanceSummary, computeStudyAnalytics } from './studyAndFinance';

describe('Study Center 2.0 & Student Finance Calculations', () => {
  it('computes daily, weekly, monthly study minutes, streak, and honest observation', () => {
    const ref = new Date('2026-12-23T10:00:00');
    const today = localDateStr(ref);
    const yesterday = localDateStr(new Date('2026-12-22T10:00:00'));
    const lastMonth = '2026-11-15';

    const state = createDemoState();
    state.studySessions = [
      { id: '1', courseCode: 'CPE 222', date: today, startedAt: ref.toISOString(), durationMinutes: 60, kind: 'Focus' },
      { id: '2', courseCode: 'EE 211', date: yesterday, startedAt: ref.toISOString(), durationMinutes: 45, kind: 'Focus' },
      { id: '3', courseCode: 'Math 111', date: lastMonth, startedAt: ref.toISOString(), durationMinutes: 120, kind: 'Focus' },
      { id: '4', courseCode: 'CPE 222', date: today, startedAt: ref.toISOString(), durationMinutes: 10, kind: 'Short Break' },
    ];
    const summary = computeSummary(state, ref);
    const analytics = computeStudyAnalytics(state.studySessions, summary.courses, ref);

    assert.equal(analytics.todayMinutes, 60);
    assert.equal(analytics.weekMinutes, 105);
    assert.equal(analytics.monthMinutes, 105);
    assert.equal(analytics.totalMinutes, 225);
    assert.equal(analytics.streakDays, 2);
    assert.equal(analytics.dailySeries.length, 14);
    assert.equal(analytics.monthlySeries.length, 6);
    assert.ok(analytics.observation.includes('CPE 222') || analytics.observation.includes('Math 111'));
    assert.ok(analytics.observation.toLowerCase().includes('causation'));
  });

  it('computes monthly finance spending, budget variance, and savings goal progress', () => {
    const ref = new Date('2026-12-23T10:00:00');
    const state = createDemoState();
    state.finance = {
      currency: 'PHP',
      allowance: { daily: 200, weekly: 1000, monthly: 4500 },
      monthlyBudgets: {
        'School expenses': 500,
        'Project expenses': 1000,
        Transportation: 600,
        Food: 1500,
        'Academic materials': 400,
        Other: 500,
      },
      expenses: [
        { id: 'e1', date: '2026-12-23', category: 'Food', description: 'Lunch', amount: 150 },
        { id: 'e2', date: '2026-12-20', category: 'Project expenses', description: 'Arduino', amount: 1200 },
        { id: 'e3', date: '2026-11-10', category: 'Food', description: 'Old lunch', amount: 300 },
      ],
      savingsGoals: [
        { id: 'g1', name: 'Laptop', kind: 'Laptop', targetAmount: 40000, savedAmount: 10000 },
      ],
    };

    const finSum = computeFinanceSummary(state.finance, ref);
    assert.equal(finSum.todaySpent, 150);
    assert.equal(finSum.monthSpent, 1350);
    assert.equal(finSum.totalSpentAllTime, 1650);
    assert.equal(finSum.totalMonthlyBudget, 4500);
    assert.equal(finSum.remainingMonthlyBudget, 3150);
    assert.equal(finSum.categoryBreakdown.find((c) => c.category === 'Project expenses')?.overBudget, true);
    assert.equal(finSum.savingsProgressPct, 25);
  });
});
