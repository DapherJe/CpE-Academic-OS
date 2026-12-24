import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { AUTHORITATIVE_COURSES, createDefaultState, createDemoState } from '../data/curriculum';
import {
  combineTermGrades,
  computeCourse,
  computeForecastScenarios,
  computeHonorsRequirement,
  computeSimulation,
  computeSubjectPlan,
  computeSummary,
  detectPrereqConflicts,
  getHonorsRules,
  pctToGrade,
  requiredFinalTermPct,
} from './academicEngine';
import { exportGradesCsv, previewCsvImport, runIntegrityAudit, sanitizeState } from './storage';

describe('Authoritative BSCpE Curriculum & Grade Calculation Engine', () => {
  it('preserves all 80 authoritative courses and 182 GWA-bearing units', () => {
    assert.equal(AUTHORITATIVE_COURSES.length, 80);
    const state = createDefaultState();
    const summary = computeSummary(state);
    assert.equal(summary.totalUnits, 182);
    assert.equal(summary.earnedUnits, 0);
    assert.equal(summary.gwa, null);
  });

  it('converts percentages using SLSU scale and combines term grades accurately', () => {
    assert.equal(pctToGrade(99), 1.0);
    assert.equal(pctToGrade(96), 1.1);
    assert.equal(pctToGrade(93), 1.2);
    assert.equal(pctToGrade(92), 1.3);
    assert.equal(pctToGrade(75), 3.0);
    assert.equal(pctToGrade(74), 5.0);
    assert.equal(pctToGrade(70, true), 3.5);
    assert.equal(pctToGrade(69, true), 5.0);

    assert.equal(combineTermGrades(1.5, 1.5), 1.5);
    assert.equal(combineTermGrades(1.2, 1.3), 1.3);
    assert.equal(combineTermGrades(3.0, 3.2), 5.0);
    assert.equal(requiredFinalTermPct(1.5, 1.5) <= 100, true);
    assert.equal(requiredFinalTermPct(5.0, 1.5), 101);
  });

  it('computes score ledger overrides and flags them honestly', () => {
    const state = createDefaultState();
    state.s['Math 111'] = {
      ma: '70',
      me: '90',
      fa: '90',
      fe: '90',
      items: [{ f: 'ma', n: 'Quiz 1', e: 45, t: 50 }],
    };
    const course = computeCourse(AUTHORITATIVE_COURSES.find((c) => c.k === 'Math 111')!, state);
    assert.equal(course.hasLedgerOverride.ma, true);
    assert.equal(course.hasLedgerOverride.me, false);
    assert.equal(course.m, 90); // 90*0.6 + 90*0.4
  });

  it('updates GWA correctly when changing one grade, multiple grades, extremes, blanks, and custom units', () => {
    const state = createDefaultState();
    // Single grade
    state.s['Math 111'] = { o: '1.5' };
    let sum = computeSummary(state);
    assert.equal(sum.gradedUnits, 3);
    assert.equal(sum.gwa, 1.5);

    // Multiple grades (3u @ 1.0 + 3u @ 2.0 = 1.5)
    state.s['GE-Sci 101'] = { o: '1.0' };
    state.s['Math 111'] = { o: '2.0' };
    sum = computeSummary(state);
    assert.equal(sum.gradedUnits, 6);
    assert.equal(sum.gwa, 1.5);

    // Blank grade excluded
    state.s['Math 111'] = { o: '' };
    sum = computeSummary(state);
    assert.equal(sum.gradedUnits, 3);
    assert.equal(sum.gwa, 1.0);

    // Highest failing grade 5.0
    state.s['Chem 111'] = { o: '5.0' };
    sum = computeSummary(state);
    assert.equal(sum.failedCount, 1);
    assert.equal(sum.earnedUnits, 3);
    assert.equal(sum.gradedUnits, 6);
    assert.equal(sum.gwa, 3.0);

    // Adding & removing custom subject
    state.customCourses.push({
      t: 'Y4 Sem 2',
      k: 'CPE 499',
      n: 'Special Topics',
      cat: 'Major',
      cu: 4,
      r: 'Programming',
      isCustom: true,
    });
    sum = computeSummary(state);
    assert.equal(sum.totalUnits, 186);

    state.customCourses = [];
    sum = computeSummary(state);
    assert.equal(sum.totalUnits, 182);
  });

  it('strictly separates actual grades, simulated grades, and target grades', () => {
    const state = createDefaultState();
    state.s['Math 111'] = { o: '1.5' };
    state.simGrades = { 'Math 122': '1.0', 'Math 111': '5.0' }; // already-graded Math 111 must be ignored
    state.pick = { 'CPE 121': '1.2' };

    const sum = computeSummary(state);
    assert.equal(sum.gwa, 1.5);
    assert.equal(state.s['Math 111'].o, '1.5');

    const sim = computeSimulation(state, sum);
    assert.equal(sim.simUnits, 3); // only open Math 122 counted
    assert.equal(sim.simulatedGwa, 1.25);
    assert.equal(sim.anySimFail, false);

    const plan = computeSubjectPlan(state, sum);
    assert.equal(plan.lockedUnits, 3);
    assert.equal(sum.gwa, 1.5); // never mutates actual GWA
  });

  it('identifies mathematically impossible Latin Honors targets and computes 3 forecast scenarios', () => {
    const state = createDefaultState();
    // Fill 150 units with 2.0 -> even 1.0 in remaining 32u cannot reach Summa (1.2)
    let filled = 0;
    for (const c of AUTHORITATIVE_COURSES) {
      if (c.cat !== 'Non-GWA' && filled < 150) {
        state.s[c.k] = { o: '2.0' };
        filled += c.cu;
      }
    }
    const sum = computeSummary(state);
    const summa = getHonorsRules(state).find((r) => r.name === 'Summa Cum Laude')!;
    const req = computeHonorsRequirement(summa, state, sum);
    assert.equal(req.status, 'impossible');
    assert.ok(req.bestPossibleIfAllOne != null && req.bestPossibleIfAllOne > 1.2);

    const scenarios = computeForecastScenarios(state, sum);
    assert.equal(scenarios.length, 3);
    assert.deepEqual(scenarios.map((s) => s.id), ['best', 'target', 'conservative']);
  });

  it('sanitizes invalid pick/simGrades while preserving invalid actual grades for Integrity Audit', () => {
    const dirty = {
      s: { 'Math 111': { o: '9.9' }, 'UNKNOWN 101': { o: '1.5' } },
      pick: { 'CPE 121': 'invalid', 'Math 122': '1.2' },
      simGrades: { 'CPE 222': '99', 'CPE 223': '1.5' },
      customCourses: [
        { t: 'Y1 Sem 1', k: 'Math 111', n: 'Duplicate Calc', cat: 'Math', cu: 3, r: 'Math' },
      ],
      tasks: [
        { id: 1, k: 'CPE 222', n: 'Midterm', d: '2026-05-01', done: false, p: 'High', c: 'Exam', subs: [] },
        { id: 2, k: 'CPE 222', n: 'Midterm', d: '2026-05-01', done: false, p: 'High', c: 'Exam', subs: [] },
      ],
    };
    const sanitized = sanitizeState(dirty);
    assert.equal(sanitized.pick['CPE 121'], undefined);
    assert.equal(sanitized.pick['Math 122'], '1.2');
    assert.equal(sanitized.simGrades['CPE 222'], undefined);
    assert.equal(sanitized.simGrades['CPE 223'], '1.5');
    // Invalid actual grade preserved for user visibility
    assert.equal(sanitized.s['Math 111'].o, '9.9');

    const audit = runIntegrityAudit(sanitized);
    assert.ok(audit.issues.some((i) => i.code === 'DUP_COURSE_CODE'));
    assert.ok(audit.issues.some((i) => i.code === 'INVALID_FINAL_GRADE'));
    assert.ok(audit.issues.some((i) => i.code === 'UNKNOWN_GRADE_KEY'));
    assert.ok(audit.issues.some((i) => i.code === 'UNSPECIFIED_PREREQ'));
    assert.ok(audit.issues.some((i) => i.code === 'DUP_TASK'));
  });

  it('detects prerequisite sequence conflicts and validates CSV imports', () => {
    const demo = createDemoState();
    // Mark Math 122 as currently taking after Math 111 not explicitly overridden (Math 111 passes via scores)
    const sum = computeSummary(demo);
    assert.equal(detectPrereqConflicts(demo, sum).length, 0);

    const csvOut = exportGradesCsv(demo);
    assert.ok(csvOut.includes('Math 111'));

    const importCsv = [
      'Code,Final Grade,Midterm Grade,Final Term Grade',
      'Math 111,1.3,1.2,1.4',
      'Math 111,1.5,,',
      'FAKE 999,1.0,,',
      'CPE 222,INVALID,,',
      'CPE 223,1.5,,',
    ].join('\n');
    const preview = previewCsvImport(importCsv, demo);
    assert.equal(preview.ok, true);
    assert.equal(preview.validCount, 2);
    assert.equal(preview.duplicateCount, 1);
    assert.equal(preview.errorCount, 2);
  });
});
