import {
  DEFAULT_HONORS_CONFIG,
  PREREQS,
  TERMS,
  VALID_GRADES,
  buildCourseMap,
  getAllCourses,
  localDateStr,
} from '../data/curriculum';
import type {
  AcademicSummary,
  AlertItem,
  AnalyticsCategory,
  AppState,
  ComputedCourse,
  Course,
  CourseRecord,
  HonorsConfig,
  HonorsRule,
  ScoreField,
  TermKey,
} from '../types';

export const hasVal = (v: unknown): v is string | number => v !== '' && v != null;
export const isNum = (v: unknown): boolean => hasVal(v) && !Number.isNaN(Number(v)) && Number.isFinite(Number(v));
export const clamp = (val: number, min: number, max: number): number => Math.max(min, Math.min(max, val));
export const sum = <T,>(arr: T[], fn: (item: T) => number): number => arr.reduce((acc, item) => acc + fn(item), 0);

export const fmtNum = (val: number | null | undefined, digits = 3): string =>
  val == null || Number.isNaN(val) || !Number.isFinite(val) ? '—' : val.toFixed(digits);

export const fmtGrade = (val: number | string | null | undefined): string =>
  isNum(val) ? Number(val).toFixed(1) : val ? String(val) : '—';

export function isValidGradeString(raw: unknown): boolean {
  if (raw === '' || raw == null) return true;
  const s = String(raw).trim();
  return (VALID_GRADES as readonly string[]).includes(s);
}

export function isValidNumericGrade(raw: unknown, max = 5.0): boolean {
  if (raw === '' || raw == null) return false;
  if (!isNum(raw)) return false;
  const n = Number(raw);
  return n >= 1.0 && n <= max;
}

export function daysUntil(isoDate: string, ref?: Date): number {
  const today = ref ? new Date(ref) : new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(`${isoDate}T00:00:00`);
  return Math.round((target.getTime() - today.getTime()) / 86_400_000);
}

export function relativeDueLabel(isoDate: string, ref?: Date): string {
  const d = daysUntil(isoDate, ref);
  if (d < 0) return `${-d} day${-d === 1 ? '' : 's'} overdue`;
  if (d === 0) return 'Due today';
  if (d === 1) return 'Due tomorrow';
  return `${d} days left`;
}

export function daysUntilIncLapse(incDate: string, ref?: Date): number {
  const lapse = new Date(`${incDate}T00:00:00`);
  lapse.setFullYear(lapse.getFullYear() + 1);
  const today = ref ? new Date(ref) : new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round((lapse.getTime() - today.getTime()) / 86_400_000);
}

/**
 * Converts a percentage score (0–100) to the SLSU 1.0–5.0 grade scale,
 * honoring custom scale overrides if configured in Settings.
 */
export function pctToGrade(
  pct: number,
  isMidterm = false,
  state?: Pick<AppState, 'customScale'>,
): number {
  const floored = Math.floor(pct + 1e-4);
  if (state?.customScale && state.customScale.length > 0) {
    const match = [...state.customScale]
      .sort((a, b) => b.minPct - a.minPct)
      .find((row) => floored >= row.minPct);
    if (match) return isMidterm ? match.midtermGrade : match.finalGrade;
    return 5;
  }
  if (floored >= 98) return 1.0;
  if (floored >= 96) return 1.1;
  if (floored >= 93) return 1.2;
  const passFloor = isMidterm ? 70 : 75;
  if (floored >= passFloor) {
    return Number(((105 - floored) / 10).toFixed(1));
  }
  return 5.0;
}

/**
 * Combines midterm and final term grades using half-point rounding
 * consistent with SLSU transmutation rules (> 3.0 lapses to 5.0).
 */
export function combineTermGrades(mg: unknown, fg: unknown): number | '' {
  if (!isNum(mg) || !isNum(fg)) return '';
  const combined = Math.floor((Number(mg) + Number(fg)) * 5 + 0.5 + 1e-9) / 10;
  return combined > 3.0 ? 5.0 : combined;
}

/**
 * Returns the minimum final-term percentage (75–100) needed to reach `targetFinalGrade`,
 * or `101` when mathematically unreachable.
 */
export function requiredFinalTermPct(
  midtermGrade: number,
  targetFinalGrade: number,
  state?: Pick<AppState, 'customScale'>,
): number {
  for (let pct = 75; pct <= 100; pct += 1) {
    const g = combineTermGrades(midtermGrade, pctToGrade(pct, false, state));
    if (typeof g === 'number' && g <= targetFinalGrade) return pct;
  }
  return 101;
}

export function getLedgerValue(
  rec: CourseRecord,
  field: ScoreField,
): { value: string | number | undefined; fromLedger: boolean } {
  const entries = (rec.items || []).filter((item) => item.f === field);
  if (entries.length > 0) {
    const total = sum(entries, (e) => e.t);
    const earned = sum(entries, (e) => e.e);
    return {
      value: total > 0 ? (100 * earned) / total : 0,
      fromLedger: true,
    };
  }
  return { value: rec[field], fromLedger: false };
}

export function deriveAnalyticsCategory(course: Course): AnalyticsCategory {
  if (course.k.endsWith('L')) return 'Laboratory';
  if (course.r === 'Math' || course.cat === 'Math') return 'Mathematics';
  if (course.r === 'Programming') return 'Programming';
  if (course.r === 'Science') return 'Science';
  if (
    course.cat === 'GE' ||
    course.r === 'GE & Languages' ||
    course.r === 'PE' ||
    course.cat === 'Non-GWA'
  ) {
    return 'General Education';
  }
  return 'Computer Engineering';
}

export function deriveYearLevel(term: string): string {
  const m = term.match(/^Y(\d)/);
  return m ? `Year ${m[1]}` : 'Other';
}

export function deriveSemesterLabel(term: string): string {
  if (/Summer/i.test(term)) return 'Summer';
  if (/Sem 1/i.test(term)) return '1st Semester';
  if (/Sem 2/i.test(term)) return '2nd Semester';
  return term;
}

export function computeCourse(course: Course, state: AppState, refDate?: Date): ComputedCourse {
  const rec = state.s[course.k] || {};
  const taskWeight = isNum(rec.tw) ? clamp(Number(rec.tw), 0, 100) / 100 : 0.6;

  const maInfo = getLedgerValue(rec, 'ma');
  const meInfo = getLedgerValue(rec, 'me');
  const faInfo = getLedgerValue(rec, 'fa');
  const feInfo = getLedgerValue(rec, 'fe');

  const weighted = (a: string | number | undefined, b: string | number | undefined): number | null =>
    isNum(a) && isNum(b) ? Number(a) * taskWeight + Number(b) * (1 - taskWeight) : null;

  const m = weighted(maInfo.value, meInfo.value);
  const f = weighted(faInfo.value, feInfo.value);
  const avg = m != null && f != null ? (m + f) / 2 : null;

  const mg = hasVal(rec.mg) ? rec.mg : m != null ? pctToGrade(m, true, state) : '';
  const fg = hasVal(rec.fg) ? rec.fg : f != null ? pctToGrade(f, false, state) : '';

  let finalGrade: number | string = hasVal(rec.o)
    ? rec.o
    : avg != null && state.method === 'pct'
      ? pctToGrade(avg, false, state)
      : combineTermGrades(mg, fg);

  if (finalGrade === 'INC (Lapsed)' || (finalGrade === 'INC' && rec.incDate && daysUntilIncLapse(rec.incDate, refDate) < 0)) {
    finalGrade = 5.0;
  } else if (isNum(finalGrade)) {
    finalGrade = Number(finalGrade);
  }

  const isNumericFinal = typeof finalGrade === 'number' && Number.isFinite(finalGrade);
  const countedUnits = isNumericFinal && course.cat !== 'Non-GWA' ? course.cu : 0;

  return {
    ...course,
    s: rec,
    m,
    f,
    avg,
    g: finalGrade,
    u: countedUnits,
    past: (rec.tries || []).filter((t) => Number(t.g) === 5).length,
    mg,
    fg,
    open: !isNumericFinal && finalGrade !== 'S',
    pass: finalGrade === 'S' || (typeof finalGrade === 'number' && Number.isFinite(finalGrade) && finalGrade <= 3.0),
    fail: typeof finalGrade === 'number' && Number.isFinite(finalGrade) && finalGrade > 3.0,
    isLab: course.k.endsWith('L'),
    analyticsCategory: deriveAnalyticsCategory(course),
    yearLevel: deriveYearLevel(course.t),
    semesterLabel: deriveSemesterLabel(course.t),
    hasLedgerOverride: {
      ma: maInfo.fromLedger,
      me: meInfo.fromLedger,
      fa: faInfo.fromLedger,
      fe: feInfo.fromLedger,
    },
    hasSavedTarget: isValidNumericGrade(state.pick?.[course.k], 3.0),
    hasSavedSimulation: isValidNumericGrade(state.simGrades?.[course.k], 5.0),
  };
}

export function computeSummary(state: AppState, refDate?: Date): AcademicSummary {
  const allCourses = getAllCourses(state);
  const courses = allCourses.map((c) => computeCourse(c, state, refDate));
  const totalUnits = sum(courses, (c) => (c.cat === 'Non-GWA' ? 0 : c.cu));
  const gradedUnits = sum(courses, (c) => c.u);
  const earnedUnits = sum(courses, (c) => (c.pass && c.cat !== 'Non-GWA' ? c.cu : 0));
  const qualityPoints = sum(courses, (c) => (c.u > 0 && typeof c.g === 'number' ? c.g * c.u : 0));
  const gwa = gradedUnits > 0 ? qualityPoints / gradedUnits : null;
  const passedCount = courses.filter((c) => c.pass).length;
  const failedCount = courses.filter((c) => c.fail).length;
  const openCount = courses.filter((c) => c.open).length;
  const completionPct = totalUnits > 0 ? (earnedUnits / totalUnits) * 100 : 0;
  const incCount = courses.filter((c) => c.g === 'INC').length;
  const lapsedIncCount = courses.filter(
    (c) => c.s.o === 'INC (Lapsed)' || (c.s.o === 'INC' && c.s.incDate && daysUntilIncLapse(c.s.incDate, refDate) < 0),
  ).length;
  const cfg = getHonorsConfig(state);
  const provisional = completionPct < cfg.provisionalThresholdPct;

  return {
    courses,
    totalUnits,
    gradedUnits,
    earnedUnits,
    remainingUnits: Math.max(0, totalUnits - earnedUnits),
    qualityPoints,
    gwa,
    passedCount,
    failedCount,
    openCount,
    completionPct,
    provisional,
    incCount,
    lapsedIncCount,
  };
}

export function getHonorsConfig(state?: Partial<AppState>): HonorsConfig {
  return state?.honorsConfig?.rules?.length ? state.honorsConfig : DEFAULT_HONORS_CONFIG;
}

export function getHonorsRules(state?: Partial<AppState>): HonorsRule[] {
  return [...getHonorsConfig(state).rules].sort((a, b) => a.maxGwa - b.maxGwa);
}

export function getDisqualificationReasons(state: AppState, summary: AcademicSummary): string[] {
  const cfg = getHonorsConfig(state);
  const reasons: string[] = [];
  if (cfg.disqualifyOnFive && summary.courses.some((c) => c.fail)) {
    reasons.push('Has a failing grade (5.0 or lapsed INC)');
  }
  if (cfg.disqualifyOnPastFive && summary.courses.some((c) => c.past > 0)) {
    reasons.push('Has a previous failing attempt recorded under Retakes');
  }
  if (cfg.disqualifyOnMisconduct && state.mis) {
    reasons.push('Disciplinary / misconduct flag is turned on');
  }
  return reasons;
}

export function isDisqualified(state: AppState, summary: AcademicSummary): boolean {
  return getDisqualificationReasons(state, summary).length > 0;
}

export function getStanding(gwa: number | null, state: AppState, summary: AcademicSummary): string {
  if (gwa == null) return 'No graded units yet';
  if (isDisqualified(state, summary)) return 'Disqualified';
  const match = getHonorsRules(state).find((r) => gwa <= r.maxGwa);
  if (match) return match.name;
  return gwa <= 3.0 ? 'Good standing' : 'At risk';
}

export interface HonorsRequirementResult {
  rule: HonorsRule;
  status: 'achievable' | 'impossible' | 'disqualified' | 'met' | 'missed';
  requiredAvg: number | null;
  remainingUnits: number;
  maxPossibleGwa: number | null;
  bestPossibleIfAllOne: number | null;
}

export function computeHonorsRequirement(
  rule: HonorsRule,
  state: AppState,
  summary: AcademicSummary,
): HonorsRequirementResult {
  const remaining = sum(summary.courses.filter((c) => c.open && c.cat !== 'Non-GWA'), (c) => c.cu);
  const bestPossibleIfAllOne =
    summary.gradedUnits + remaining > 0
      ? (summary.qualityPoints + 1.0 * remaining) / (summary.gradedUnits + remaining)
      : null;

  if (isDisqualified(state, summary)) {
    return {
      rule,
      status: 'disqualified',
      requiredAvg: null,
      remainingUnits: remaining,
      maxPossibleGwa: bestPossibleIfAllOne,
      bestPossibleIfAllOne,
    };
  }

  if (remaining === 0) {
    const met = summary.gwa != null && summary.gwa <= rule.maxGwa;
    return {
      rule,
      status: met ? 'met' : 'missed',
      requiredAvg: null,
      remainingUnits: 0,
      maxPossibleGwa: summary.gwa,
      bestPossibleIfAllOne: summary.gwa,
    };
  }

  const reqAvg = (rule.maxGwa * (summary.gradedUnits + remaining) - summary.qualityPoints) / remaining;
  if (reqAvg < 1.0 - 1e-9) {
    return {
      rule,
      status: 'impossible',
      requiredAvg: reqAvg,
      remainingUnits: remaining,
      maxPossibleGwa: bestPossibleIfAllOne,
      bestPossibleIfAllOne,
    };
  }

  return {
    rule,
    status: 'achievable',
    requiredAvg: Math.min(3.0, Math.max(1.0, reqAvg)),
    remainingUnits: remaining,
    maxPossibleGwa: bestPossibleIfAllOne,
    bestPossibleIfAllOne,
  };
}

/**
 * Independent target planner calculation — reads `state.pick` without ever altering `state.s`.
 */
export function computeSubjectPlan(state: AppState, summary: AcademicSummary) {
  const open = summary.courses.filter((c) => c.open && c.cat !== 'Non-GWA');
  const planned = open.map((c) => {
    const raw = state.pick?.[c.k];
    const valid = isValidNumericGrade(raw, 3.0);
    const targetGrade = valid ? Number(raw) : null;
    return { course: c, targetGrade, valid };
  });
  const lockedUnits = sum(planned.filter((p) => p.targetGrade != null), (p) => p.course.cu);
  const lockedQuality = sum(
    planned.filter((p) => p.targetGrade != null),
    (p) => (p.targetGrade as number) * p.course.cu,
  );
  const unassigned = planned.filter((p) => p.targetGrade == null);
  const unassignedUnits = sum(unassigned, (p) => p.course.cu);
  const totalGradedAfter = summary.gradedUnits + lockedUnits + unassignedUnits;
  const targetRule =
    getHonorsRules(state).find((r) => r.name === state.goal) || getHonorsRules(state)[getHonorsRules(state).length - 1];
  const requiredOnUnassigned =
    unassignedUnits > 0
      ? (targetRule.maxGwa * totalGradedAfter - summary.qualityPoints - lockedQuality) / unassignedUnits
      : null;
  const projectedWithTargets =
    unassignedUnits === 0 && totalGradedAfter > 0
      ? (summary.qualityPoints + lockedQuality) / totalGradedAfter
      : requiredOnUnassigned != null && requiredOnUnassigned >= 1.0
        ? (summary.qualityPoints + lockedQuality + Math.min(3.0, requiredOnUnassigned) * unassignedUnits) / totalGradedAfter
        : null;

  return {
    targetRule,
    planned,
    lockedUnits,
    lockedQuality,
    unassignedUnits,
    requiredOnUnassigned,
    projectedWithTargets,
  };
}

/**
 * Hypothetical grade simulator — reads `state.simGrades` strictly read-only.
 */
export function computeSimulation(state: AppState, summary: AcademicSummary) {
  const open = summary.courses.filter((c) => c.open && c.cat !== 'Non-GWA');
  let simUnits = 0;
  let simQuality = 0;
  const rows = open.map((c) => {
    const raw = state.simGrades?.[c.k];
    const hasSim = isValidNumericGrade(raw, 5.0);
    const simGrade = hasSim ? Number(raw) : null;
    if (simGrade != null) {
      simUnits += c.cu;
      simQuality += simGrade * c.cu;
    }
    const singleDelta =
      simGrade != null && summary.gwa != null && summary.gradedUnits + c.cu > 0
        ? (summary.qualityPoints + simGrade * c.cu) / (summary.gradedUnits + c.cu) - summary.gwa
        : null;
    return {
      course: c,
      simGrade,
      singleDelta,
      triggersFail: simGrade != null && simGrade > 3.0,
    };
  });

  const combinedUnits = summary.gradedUnits + simUnits;
  const combinedQuality = summary.qualityPoints + simQuality;
  const simulatedGwa = combinedUnits > 0 ? combinedQuality / combinedUnits : null;
  const deltaFromCurrent = simulatedGwa != null && summary.gwa != null ? simulatedGwa - summary.gwa : null;
  const anySimFail = rows.some((r) => r.triggersFail);

  return {
    rows,
    simUnits,
    simQuality,
    simulatedGwa,
    deltaFromCurrent,
    anySimFail,
    simulatedStanding: anySimFail
      ? 'Would disqualify (5.0 simulated)'
      : getStanding(simulatedGwa, state, summary),
  };
}

export interface ForecastScenario {
  id: 'best' | 'target' | 'conservative';
  label: string;
  assumedGrade: number;
  projectedCumulativeGwa: number | null;
  projectedNextTermGwa: number | null;
  standing: string;
  assumption: string;
}

/**
 * Generates Best-case, Target-case, and Conservative-case cumulative and next-semester
 * projections with explicit documented assumptions.
 */
export function computeForecastScenarios(state: AppState, summary: AcademicSummary): ForecastScenario[] {
  const openCourses = summary.courses.filter((c) => c.open && c.cat !== 'Non-GWA');
  const openUnits = sum(openCourses, (c) => c.cu);

  // Determine next active term courses (currentCourses if set, else earliest term with open courses)
  const enrolled = openCourses.filter((c) => state.currentCourses.includes(c.k));
  const nextTermKey = enrolled.length > 0 ? enrolled[0].t : openCourses[0]?.t;
  const nextTermCourses = enrolled.length > 0
    ? enrolled
    : nextTermKey
      ? openCourses.filter((c) => c.t === nextTermKey)
      : [];
  const nextTermUnits = sum(nextTermCourses, (c) => c.cu);

  const recentGraded = summary.courses.filter((c) => c.u > 0 && typeof c.g === 'number');
  const baseline = summary.gwa ?? 1.75;

  // Compute historical dispersion for conservative margin
  const avgDev =
    recentGraded.length > 1
      ? Math.sqrt(
          sum(recentGraded, (c) => ((c.g as number) - baseline) ** 2) / recentGraded.length,
        )
      : 0.25;

  const targetRule =
    getHonorsRules(state).find((r) => r.name === state.goal) || getHonorsRules(state)[getHonorsRules(state).length - 1];

  // Best-case: 1.0–1.15 based on realistic ceiling (1.1 if user already has grades > 1.2 else 1.05)
  const bestAssumed = Number(clamp(Math.min(baseline - Math.max(0.2, avgDev), 1.15), 1.0, 1.3).toFixed(2));
  // Target-case: required average for selected honors goal clamped to [1.0, 3.0], or current GWA if none left
  const reqObj = computeHonorsRequirement(targetRule, state, summary);
  const targetAssumed =
    reqObj.requiredAvg != null
      ? clamp(reqObj.requiredAvg, 1.0, 3.0)
      : clamp(baseline, 1.0, 3.0);
  // Conservative-case: baseline + max(0.2, avgDev)
  const conservativeAssumed = Number(clamp(baseline + Math.max(0.2, avgDev * 0.8), 1.25, 3.0).toFixed(2));

  const projectCumulative = (assumed: number) =>
    summary.gradedUnits + openUnits > 0
      ? (summary.qualityPoints + assumed * openUnits) / (summary.gradedUnits + openUnits)
      : null;

  const makeScenario = (
    id: ForecastScenario['id'],
    label: string,
    assumed: number,
    assumption: string,
  ): ForecastScenario => {
    const cum = projectCumulative(assumed);
    return {
      id,
      label,
      assumedGrade: Number(assumed.toFixed(2)),
      projectedCumulativeGwa: cum,
      projectedNextTermGwa: nextTermUnits > 0 ? assumed : null,
      standing: getStanding(cum, state, summary),
      assumption,
    };
  };

  return [
    makeScenario(
      'best',
      'Best-case',
      bestAssumed,
      `Assumes an average of ${bestAssumed.toFixed(2)} across ${openUnits} remaining unit(s), reflecting your strong upper range (${avgDev.toFixed(2)} historical spread).`,
    ),
    makeScenario(
      'target',
      'Target-case',
      targetAssumed,
      reqObj.status === 'impossible'
        ? `${state.goal} (≤ ${targetRule.maxGwa.toFixed(2)}) is mathematically unreachable even with 1.00; showing ${targetAssumed.toFixed(2)} baseline target.`
        : `Assumes ${targetAssumed.toFixed(3)} average across remaining units to hit ${state.goal} (≤ ${targetRule.maxGwa.toFixed(2)}).`,
    ),
    makeScenario(
      'conservative',
      'Conservative-case',
      conservativeAssumed,
      `Assumes a cautious ${conservativeAssumed.toFixed(2)} average (+${Math.max(0.2, avgDev * 0.8).toFixed(2)} buffer above current GWA) to account for harder upper-year engineering loads.`,
    ),
  ];
}

// ---------------------------------------------------------------------------
// Prerequisites & Curriculum Dependency Map
// ---------------------------------------------------------------------------

export function getCoursePrereqs(code: string): string[] {
  const entry = PREREQS[code];
  return Array.isArray(entry) ? entry : [];
}

export function getUnspecifiedPrereqCount(code: string): number {
  const entry = PREREQS[code];
  return typeof entry === 'number' ? entry : 0;
}

export function getDependentCourses(code: string): string[] {
  return Object.entries(PREREQS)
    .filter(([, val]) => Array.isArray(val) && val.includes(code))
    .map(([target]) => target);
}

export function getCorequisites(code: string, state: AppState): string[] {
  return state.corequisites?.[code] || [];
}

export type CourseStatus = 'completed' | 'failed' | 'ongoing' | 'prereq_pending' | 'upcoming';

export function getCourseStatus(
  course: ComputedCourse,
  summary: AcademicSummary,
  state: AppState,
): CourseStatus {
  if (course.fail) return 'failed';
  if (course.pass) return 'completed';
  if (state.currentCourses.includes(course.k)) return 'ongoing';
  const prereqs = getCoursePrereqs(course.k);
  if (prereqs.some((p) => !summary.courses.find((c) => c.k === p)?.pass)) {
    return 'prereq_pending';
  }
  return 'upcoming';
}

export function detectPrereqConflicts(
  state: AppState,
  summary: AcademicSummary,
): Array<{ courseCode: string; missingPrereqs: string[]; context: 'enrolled' | 'completed' }> {
  const byCode = Object.fromEntries(summary.courses.map((c) => [c.k, c]));
  const conflicts: Array<{ courseCode: string; missingPrereqs: string[]; context: 'enrolled' | 'completed' }> = [];
  for (const c of summary.courses) {
    const prereqs = getCoursePrereqs(c.k);
    if (prereqs.length === 0) continue;
    const missing = prereqs.filter((p) => !byCode[p]?.pass);
    if (missing.length === 0) continue;
    if (state.currentCourses.includes(c.k)) {
      conflicts.push({ courseCode: c.k, missingPrereqs: missing, context: 'enrolled' });
    } else if (c.pass) {
      conflicts.push({ courseCode: c.k, missingPrereqs: missing, context: 'completed' });
    }
  }
  return conflicts;
}

// ---------------------------------------------------------------------------
// Term Stats, Analytics & Academic Intelligence Insights
// ---------------------------------------------------------------------------

export interface TermStat {
  term: TermKey;
  academicYear: string;
  courses: ComputedCourse[];
  totalUnits: number;
  gradedUnits: number;
  earnedUnits: number;
  gwa: number | null;
  cumGwa: number | null;
}

export function computeTermStats(state: AppState, summary: AcademicSummary): TermStat[] {
  let runU = 0;
  let runQ = 0;
  return TERMS.map((term) => {
    const list = summary.courses.filter((c) => c.t === term);
    const totalUnits = sum(list, (c) => (c.cat === 'Non-GWA' ? 0 : c.cu));
    const gradedUnits = sum(list, (c) => c.u);
    const earnedUnits = sum(list, (c) => (c.pass && c.cat !== 'Non-GWA' ? c.cu : 0));
    const q = sum(list, (c) => (c.u > 0 && typeof c.g === 'number' ? c.g * c.u : 0));
    const gwa = gradedUnits > 0 ? q / gradedUnits : null;
    runU += gradedUnits;
    runQ += q;
    return {
      term,
      academicYear: state.academicYears?.[term] || '',
      courses: list,
      totalUnits,
      gradedUnits,
      earnedUnits,
      gwa,
      cumGwa: runU > 0 ? runQ / runU : null,
    };
  });
}

export interface AcademicInsights {
  strongest: ComputedCourse[];
  weakest: ComputedCourse[];
  belowTarget: ComputedCourse[];
  highInfluence: Array<{ course: ComputedCourse; influencePts: number }>;
  improvingTrend: string | null;
  decliningTrend: string | null;
  termDeltas: Array<{ from: string; to: string; delta: number }>;
}

export function computeInsights(state: AppState, summary: AcademicSummary): AcademicInsights {
  const graded = summary.courses.filter((c) => c.u > 0 && typeof c.g === 'number');
  const strongest = [...graded].sort((a, b) => (a.g as number) - (b.g as number)).slice(0, 5);
  const weakest = [...graded].sort((a, b) => (b.g as number) - (a.g as number)).slice(0, 5);

  const threshold = state.notificationPrefs?.lowGradeThreshold ?? 2.5;
  const targetRule = getHonorsRules(state).find((r) => r.name === state.goal);
  const targetCut = targetRule ? Math.max(targetRule.maxGwa, threshold - 0.3) : threshold;
  const belowTarget = graded
    .filter((c) => (c.g as number) > targetCut)
    .sort((a, b) => (b.g as number) - (a.g as number));

  // Influence = unit weight relative to total graded units × deviation from target (1.5)
  const highInfluence = [...summary.courses]
    .filter((c) => c.cat !== 'Non-GWA' && c.cu > 0)
    .map((c) => {
      const denom = Math.max(summary.gradedUnits, 1);
      const dev = typeof c.g === 'number' ? Math.abs(c.g - (summary.gwa ?? 1.5)) + 0.15 : 0.35;
      return {
        course: c,
        influencePts: (c.cu / denom) * dev,
      };
    })
    .sort((a, b) => b.influencePts - a.influencePts)
    .slice(0, 6);

  const termsWithGwa = computeTermStats(state, summary).filter((t) => t.gwa != null);
  const termDeltas: Array<{ from: string; to: string; delta: number }> = [];
  for (let i = 1; i < termsWithGwa.length; i += 1) {
    termDeltas.push({
      from: termsWithGwa[i - 1].term,
      to: termsWithGwa[i].term,
      delta: (termsWithGwa[i].gwa as number) - (termsWithGwa[i - 1].gwa as number),
    });
  }
  const latestDelta = termDeltas[termDeltas.length - 1];
  const improvingTrend =
    latestDelta && latestDelta.delta < -0.04
      ? `${latestDelta.from} → ${latestDelta.to}: GWA improved by ${Math.abs(latestDelta.delta).toFixed(3)}`
      : null;
  const decliningTrend =
    latestDelta && latestDelta.delta > 0.04
      ? `${latestDelta.from} → ${latestDelta.to}: GWA slipped by +${latestDelta.delta.toFixed(3)}`
      : null;

  return {
    strongest,
    weakest,
    belowTarget,
    highInfluence,
    improvingTrend,
    decliningTrend,
    termDeltas,
  };
}

export interface AnalyticsFilter {
  year?: string;
  semester?: string;
  category?: string;
  type?: 'all' | 'lecture' | 'lab';
}

export function computeFilteredAnalytics(summary: AcademicSummary, filter: AnalyticsFilter) {
  const filtered = summary.courses.filter((c) => {
    if (filter.year && filter.year !== 'all' && c.yearLevel !== filter.year) return false;
    if (filter.semester && filter.semester !== 'all' && c.semesterLabel !== filter.semester) return false;
    if (filter.category && filter.category !== 'all' && c.analyticsCategory !== filter.category) return false;
    if (filter.type === 'lecture' && c.isLab) return false;
    if (filter.type === 'lab' && !c.isLab) return false;
    return true;
  });

  const graded = filtered.filter((c) => c.u > 0 && typeof c.g === 'number');
  const units = sum(graded, (c) => c.u);
  const gwa = units > 0 ? sum(graded, (c) => (c.g as number) * c.u) / units : null;

  const byCategory: Array<{ category: string; gwa: number; units: number; count: number }> = [];
  const catSet = [...new Set(filtered.map((c) => c.analyticsCategory))];
  for (const cat of catSet) {
    const items = graded.filter((c) => c.analyticsCategory === cat);
    const cu = sum(items, (c) => c.u);
    if (cu > 0) {
      byCategory.push({
        category: cat,
        units: cu,
        count: items.length,
        gwa: sum(items, (c) => (c.g as number) * c.u) / cu,
      });
    }
  }
  byCategory.sort((a, b) => a.gwa - b.gwa);

  const byTrack: Array<{ track: string; gwa: number; units: number; count: number }> = [];
  const trackSet = [...new Set(filtered.map((c) => c.r).filter(Boolean))];
  for (const tr of trackSet) {
    const items = graded.filter((c) => c.r === tr);
    const cu = sum(items, (c) => c.u);
    if (cu > 0) {
      byTrack.push({
        track: tr,
        units: cu,
        count: items.length,
        gwa: sum(items, (c) => (c.g as number) * c.u) / cu,
      });
    }
  }
  byTrack.sort((a, b) => a.gwa - b.gwa);

  return { filtered, graded, units, gwa, byCategory, byTrack };
}

// ---------------------------------------------------------------------------
// Alerts & Notifications Engine
// ---------------------------------------------------------------------------

export function computeAlerts(state: AppState, summary: AcademicSummary, refDate?: Date): AlertItem[] {
  const prefs = state.notificationPrefs;
  const alerts: AlertItem[] = [];

  // 1. Deadlines & Exams
  for (const task of state.tasks) {
    if (task.done || !task.d) continue;
    const d = daysUntil(task.d, refDate);
    const isExam = task.c === 'Exam';
    const lead = isExam ? prefs.examLeadDays : prefs.deadlineLeadDays;
    if (d <= lead) {
      alerts.push({
        id: `task-${task.id}-${d < 0 ? 'od' : d}`,
        severity: d < 0 ? 'bad' : d <= 1 ? 'bad' : 'warn',
        category: isExam ? 'Exam' : 'Deadline',
        title: `${task.k}: ${task.n}`,
        body: `${relativeDueLabel(task.d, refDate)}${task.time ? ` · ${task.time}` : ''}${task.p ? ` · ${task.p} priority` : ''}`,
        targetRoute: 'schedule',
        courseCode: task.k,
      });
    }
  }

  // 2. INC lapses
  for (const c of summary.courses) {
    if (c.s.o === 'INC' && c.s.incDate) {
      const rem = daysUntilIncLapse(c.s.incDate, refDate);
      if (rem <= 60) {
        alerts.push({
          id: `inc-${c.k}-${rem < 0 ? 'lapsed' : 'soon'}`,
          severity: rem < 0 ? 'bad' : 'warn',
          category: 'INC Lapse',
          title: rem < 0 ? `${c.k} INC has lapsed` : `${c.k} INC lapsing in ${rem} day(s)`,
          body: rem < 0
            ? 'Treated as 5.0 in GWA calculations. Confirm completion status with the Registrar.'
            : `Complete remaining requirements before the 1-year lapse window from ${c.s.incDate}.`,
          targetRoute: 'grades',
          courseCode: c.k,
        });
      }
    }
  }

  // 3. Low grade alerts
  if (prefs.enableLowGradeAlerts) {
    for (const c of summary.courses) {
      if (typeof c.g === 'number' && c.g >= prefs.lowGradeThreshold && c.g <= 3.0) {
        alerts.push({
          id: `low-${c.k}-${c.g}`,
          severity: c.g >= 2.7 ? 'warn' : 'info',
          category: 'Grade Risk',
          title: `${c.k} grade (${c.g.toFixed(1)}) above risk threshold`,
          body: `${c.n} is at or below your ${prefs.lowGradeThreshold.toFixed(1)} alert threshold.`,
          targetRoute: 'analytics',
          courseCode: c.k,
        });
      }
    }
  }

  // 4. Honors risk alerts
  if (prefs.enableHonorsRiskAlerts && summary.gwa != null) {
    const goalRule = getHonorsRules(state).find((r) => r.name === state.goal);
    if (goalRule) {
      const req = computeHonorsRequirement(goalRule, state, summary);
      if (req.status === 'impossible') {
        alerts.push({
          id: `honors-impossible-${state.goal}`,
          severity: 'bad',
          category: 'Honors',
          title: `${state.goal} target mathematically unreachable`,
          body: `Even earning 1.0 in all ${req.remainingUnits} remaining units yields ${fmtNum(req.bestPossibleIfAllOne)} (cutoff ≤ ${goalRule.maxGwa.toFixed(2)}).`,
          targetRoute: 'honors',
        });
      } else if (req.status === 'disqualified') {
        alerts.push({
          id: `honors-disq-${state.goal}`,
          severity: 'bad',
          category: 'Honors',
          title: 'Latin Honors disqualification flag active',
          body: getDisqualificationReasons(state, summary).join(' • '),
          targetRoute: 'honors',
        });
      } else if (summary.gwa > goalRule.maxGwa) {
        alerts.push({
          id: `honors-behind-${state.goal}`,
          severity: 'warn',
          category: 'Honors',
          title: `GWA (${fmtNum(summary.gwa)}) above ${state.goal} cutoff`,
          body: `Requires ${fmtNum(req.requiredAvg, 2)} average across ${req.remainingUnits} remaining units to recover ≤ ${goalRule.maxGwa.toFixed(2)}.`,
          targetRoute: 'honors',
        });
      }
    }
  }

  // 5. Prerequisite warnings
  if (prefs.enablePrerequisiteAlerts) {
    const conflicts = detectPrereqConflicts(state, summary);
    for (const conf of conflicts) {
      alerts.push({
        id: `prereq-${conf.courseCode}-${conf.context}`,
        severity: conf.context === 'enrolled' ? 'warn' : 'info',
        category: 'Prerequisites',
        title: `${conf.courseCode}: missing prerequisite record`,
        body: `Marked as ${conf.context}, but prerequisite(s) not passed: ${conf.missingPrereqs.join(', ')}.`,
        targetRoute: 'curriculum',
        courseCode: conf.courseCode,
      });
    }
  }

  // 6. Scholarship renewals
  if (prefs.enableScholarshipAlerts) {
    for (const sch of state.scholarships) {
      if (!sch.deadline) continue;
      const d = daysUntil(sch.deadline, refDate);
      if (d <= prefs.scholarshipLeadDays) {
        alerts.push({
          id: `sch-${sch.id}-${d < 0 ? 'od' : d}`,
          severity: d < 0 ? 'bad' : 'warn',
          category: 'Scholarship',
          title: `${sch.name} deadline`,
          body: `${relativeDueLabel(sch.deadline, refDate)} · Status: ${sch.applicationStatus} / ${sch.renewalStatus}`,
          targetRoute: 'scholarships',
        });
      }
    }
  }

  // 7. Milestones
  if (prefs.enableMilestoneAlerts) {
    for (const m of state.milestones) {
      if (m.done || !m.targetDate) continue;
      const d = daysUntil(m.targetDate, refDate);
      if (d <= 14) {
        alerts.push({
          id: `ms-${m.id}`,
          severity: d < 0 ? 'warn' : 'info',
          category: 'Milestone',
          title: `Milestone: ${m.title}`,
          body: relativeDueLabel(m.targetDate, refDate),
          targetRoute: 'curriculum',
        });
      }
    }
  }

  const order = { bad: 0, warn: 1, info: 2, ok: 3 };
  return alerts.sort((a, b) => order[a.severity] - order[b.severity]);
}

// ---------------------------------------------------------------------------
// Dean's List Helper
// ---------------------------------------------------------------------------

export function computeDeansList(state: AppState, summary: AcademicSummary) {
  return TERMS.map((term) => {
    const courses = summary.courses.filter((c) => c.t === term && c.cat !== 'Non-GWA');
    const gradedUnits = sum(courses, (c) => c.u);
    const totalUnits = sum(courses, (c) => c.cu);
    const q = sum(courses, (c) => (c.u > 0 && typeof c.g === 'number' ? c.g * c.u : 0));
    const gwa = gradedUnits > 0 ? q / gradedUnits : null;
    const hasFail = courses.some((c) => c.fail);
    const hasInc = courses.some((c) => c.g === 'INC');
    const entry = state.dl?.[term] || {};
    const regularLoad = entry.regularLoad ?? totalUnits >= 18;
    const noMisconduct = entry.noMisconduct ?? !state.mis;
    const meetsGwa = gwa != null && gwa <= 1.75;
    const eligible =
      gradedUnits >= 18 && meetsGwa && !hasFail && !hasInc && regularLoad && noMisconduct;
    return {
      term,
      totalUnits,
      gradedUnits,
      gwa,
      hasFail,
      hasInc,
      regularLoad,
      noMisconduct,
      meetsGwa,
      eligible,
      entry,
    };
  }).filter((t) => t.gradedUnits > 0 || t.entry.annexB || t.entry.annexC);
}

// ---------------------------------------------------------------------------
// Transparent Calculation Explanations
// ---------------------------------------------------------------------------

export function explainCourseCalculation(course: ComputedCourse, state: AppState): string[] {
  const lines: string[] = [];
  const tw = isNum(course.s.tw) ? clamp(Number(course.s.tw), 0, 100) : 60;
  const ew = 100 - tw;
  lines.push(`Method: ${state.method === 'pct' ? 'Averaged Term Percentage' : 'Transmuted Term Grades (default SLSU method)'}`);
  lines.push(`Weight split: ${tw}% Task/Lab/Quiz · ${ew}% Major Exam`);
  if (course.m != null) {
    lines.push(
      `Midterm % = ${course.m.toFixed(2)}% → Midterm Grade = ${fmtGrade(course.mg)}${course.s.mg ? ' (manual override)' : ''}`,
    );
  }
  if (course.f != null) {
    lines.push(
      `Final % = ${course.f.toFixed(2)}% → Final Grade = ${fmtGrade(course.fg)}${course.s.fg ? ' (manual override)' : ''}`,
    );
  }
  if (hasVal(course.s.o)) {
    lines.push(`Final Recorded Grade = ${course.s.o} (direct override in Actual Record)`);
  } else if (state.method === 'pct' && course.avg != null) {
    lines.push(`Final = pctToGrade((${course.m!.toFixed(2)} + ${course.f!.toFixed(2)}) / 2 = ${course.avg.toFixed(2)}%) = ${fmtGrade(course.g)}`);
  } else if (isNum(course.mg) && isNum(course.fg)) {
    const raw = (Number(course.mg) + Number(course.fg)) / 2;
    lines.push(`Final = round((${Number(course.mg).toFixed(1)} + ${Number(course.fg).toFixed(1)}) / 2 = ${raw.toFixed(2)}) → ${fmtGrade(course.g)}`);
  }
  if (course.cat === 'Non-GWA') {
    lines.push('Excluded from GWA calculation (Non-GWA course).');
  } else if (course.u > 0 && typeof course.g === 'number') {
    lines.push(`GWA contribution = ${course.g.toFixed(1)} × ${course.cu} unit(s) = ${(course.g * course.cu).toFixed(2)} quality points`);
  }
  return lines;
}

export function explainGwaCalculation(summary: AcademicSummary): string {
  if (summary.gradedUnits === 0) {
    return 'No numeric graded GWA-bearing units recorded yet. GWA = Σ(Grade × Units) ÷ Σ(Graded Units).';
  }
  return `GWA = Σ(Grade × Units) ÷ Σ(Graded Units) = ${summary.qualityPoints.toFixed(3)} ÷ ${summary.gradedUnits} = ${fmtNum(summary.gwa)} (${summary.earnedUnits}/${summary.totalUnits} units earned, Non-GWA excluded).`;
}

export { buildCourseMap, localDateStr };
