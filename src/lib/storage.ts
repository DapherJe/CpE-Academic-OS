import {
  AUTHORITATIVE_COURSES,
  DEFAULT_HONORS_CONFIG,
  EXPENSE_CATEGORIES,
  PREREQS,
  STORAGE_KEYS,
  buildCourseMap,
  createDefaultFinance,
  createDefaultState,
  getAllCourses,
  localDateStr,
} from '../data/curriculum';
import {
  computeSummary,
  detectPrereqConflicts,
  getUnspecifiedPrereqCount,
  isNum,
  isValidGradeString,
  isValidNumericGrade,
} from './academicEngine';
import type {
  AppState,
  BackupSnapshot,
  Course,
  ExpenseCategory,
  IntegrityIssue,
  ScoreLedgerItem,
} from '../types';

export function safeUrl(url: unknown): string {
  if (typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:' ? parsed.toString() : '';
  } catch {
    return '';
  }
}

export function cleanText(value: unknown, maxLen = 500): string {
  return String(value ?? '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLen);
}

export function checkStorageHealth(): { available: boolean; error?: string; estimatedBytes?: number } {
  try {
    const testKey = '__slsu_storage_probe__';
    localStorage.setItem(testKey, '1');
    localStorage.removeItem(testKey);
    let total = 0;
    for (let i = 0; i < localStorage.length; i += 1) {
      const k = localStorage.key(i);
      if (k) total += (k.length + (localStorage.getItem(k)?.length || 0)) * 2;
    }
    return { available: true, estimatedBytes: total };
  } catch (err) {
    return {
      available: false,
      error: err instanceof Error ? err.message : 'Browser localStorage is unavailable or blocked.',
    };
  }
}

/**
 * Strictly sanitizes and upgrades v1 or v2 AppState while preserving legacy records.
 * Invalid grade strings in `pick` and `simGrades` are dropped so they can never cause NaN,
 * whereas invalid values in `s[code]` are preserved as strings so the Data Integrity Checker
 * can flag them honestly without silently destroying user data.
 */
export function sanitizeState(raw: unknown): AppState {
  const base = createDefaultState();
  if (!raw || typeof raw !== 'object') return base;
  const input = raw as Record<string, unknown>;

  const customCourses: Course[] = [];
  if (Array.isArray(input.customCourses)) {
    for (const c of input.customCourses) {
      if (!c || typeof c !== 'object') continue;
      const obj = c as Record<string, unknown>;
      const k = cleanText(obj.k, 32);
      const n = cleanText(obj.n, 160);
      if (!k || !n) continue;
      customCourses.push({
        t: (cleanText(obj.t, 32) || 'Y1 Sem 1') as Course['t'],
        k,
        n,
        cat: (cleanText(obj.cat, 16) || 'Major') as Course['cat'],
        cu: Math.max(0, Math.min(12, Number(obj.cu) || 0)),
        r: cleanText(obj.r, 40) as Course['r'],
        isCustom: true,
      });
    }
  }

  const courseMap = buildCourseMap({ customCourses });

  const s: AppState['s'] = {};
  if (input.s && typeof input.s === 'object') {
    for (const [code, recRaw] of Object.entries(input.s as Record<string, unknown>)) {
      if (!recRaw || typeof recRaw !== 'object') continue;
      const r = recRaw as Record<string, unknown>;
      const items: ScoreLedgerItem[] = [];
      if (Array.isArray(r.items)) {
        for (const it of r.items) {
          if (!it || typeof it !== 'object') continue;
          const item = it as Record<string, unknown>;
          if (!['ma', 'me', 'fa', 'fe'].includes(String(item.f))) continue;
          items.push({
            f: item.f as ScoreLedgerItem['f'],
            n: cleanText(item.n, 120),
            e: Number.isFinite(Number(item.e)) ? Number(item.e) : 0,
            t: Number.isFinite(Number(item.t)) ? Number(item.t) : 0,
          });
        }
      }
      const tries = Array.isArray(r.tries)
        ? r.tries
            .filter((t): t is Record<string, unknown> => Boolean(t && typeof t === 'object'))
            .map((t) => ({
              g: Number.isFinite(Number(t.g)) ? Number(t.g) : 5.0,
              term: cleanText(t.term, 40),
              note: cleanText(t.note, 200),
            }))
        : [];
      s[cleanText(code, 40)] = {
        ma: r.ma != null ? cleanText(r.ma, 20) : '',
        me: r.me != null ? cleanText(r.me, 20) : '',
        fa: r.fa != null ? cleanText(r.fa, 20) : '',
        fe: r.fe != null ? cleanText(r.fe, 20) : '',
        tw: r.tw != null ? cleanText(r.tw, 10) : '',
        mg: r.mg != null ? cleanText(r.mg, 20) : '',
        fg: r.fg != null ? cleanText(r.fg, 20) : '',
        o: r.o != null ? cleanText(r.o, 20) : '',
        incDate: r.incDate ? cleanText(r.incDate, 20) : '',
        items,
        tries,
        instructor: cleanText(r.instructor, 100),
        room: cleanText(r.room, 60),
        section: cleanText(r.section, 40),
        note: cleanText(r.note, 500),
      };
    }
  }

  // Strictly validate target grades (pick) to 1.0–3.0 numeric only
  const pick: Record<string, string> = {};
  if (input.pick && typeof input.pick === 'object') {
    for (const [k, v] of Object.entries(input.pick as Record<string, unknown>)) {
      if (isValidNumericGrade(v, 3.0)) {
        pick[cleanText(k, 40)] = Number(v).toFixed(1);
      }
    }
  }

  // Strictly validate simulated grades (simGrades) to 1.0–5.0 numeric only
  const simGrades: Record<string, string> = {};
  if (input.simGrades && typeof input.simGrades === 'object') {
    for (const [k, v] of Object.entries(input.simGrades as Record<string, unknown>)) {
      if (isValidNumericGrade(v, 5.0)) {
        simGrades[cleanText(k, 40)] = Number(v).toFixed(1);
      }
    }
  }

  const rawHonors = input.honorsConfig as Partial<AppState['honorsConfig']> | undefined;
  const honorsConfig =
    rawHonors && Array.isArray(rawHonors.rules) && rawHonors.rules.length > 0
      ? {
          rules: rawHonors.rules
            .filter((r) => r && r.name && Number.isFinite(Number(r.maxGwa)))
            .map((r) => ({
              name: cleanText(r.name, 60),
              maxGwa: Math.max(1.0, Math.min(3.0, Number(r.maxGwa))),
            })),
          disqualifyOnFive: rawHonors.disqualifyOnFive !== false,
          disqualifyOnPastFive: rawHonors.disqualifyOnPastFive !== false,
          disqualifyOnMisconduct: rawHonors.disqualifyOnMisconduct !== false,
          provisionalThresholdPct: Math.max(10, Math.min(100, Number(rawHonors.provisionalThresholdPct) || 80)),
          notes: cleanText(rawHonors.notes, 400),
        }
      : JSON.parse(JSON.stringify(DEFAULT_HONORS_CONFIG));

  const rawFinance = input.finance as Partial<AppState['finance']> | undefined;
  const defaultFinance = createDefaultFinance();
  const finance: AppState['finance'] = rawFinance
    ? {
        currency: cleanText(rawFinance.currency, 8) || 'PHP',
        allowance: {
          daily: Math.max(0, Number(rawFinance.allowance?.daily) || 0),
          weekly: Math.max(0, Number(rawFinance.allowance?.weekly) || 0),
          monthly: Math.max(0, Number(rawFinance.allowance?.monthly) || 0),
        },
        monthlyBudgets: Object.fromEntries(
          EXPENSE_CATEGORIES.map((cat) => [
            cat,
            Math.max(0, Number(rawFinance.monthlyBudgets?.[cat as ExpenseCategory]) || 0),
          ]),
        ) as Record<ExpenseCategory, number>,
        expenses: Array.isArray(rawFinance.expenses)
          ? rawFinance.expenses
              .filter((e) => e && typeof e === 'object' && Number.isFinite(Number(e.amount)))
              .map((e) => ({
                id: cleanText(e.id, 60) || `exp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                date: cleanText(e.date, 20) || localDateStr(),
                category: EXPENSE_CATEGORIES.includes(e.category) ? e.category : 'Other',
                description: cleanText(e.description, 160),
                amount: Math.max(0, Number(e.amount)),
                courseCode: e.courseCode ? cleanText(e.courseCode, 40) : '',
                paymentMethod: (['Cash', 'GCash', 'Bank', 'Other'].includes(String(e.paymentMethod))
                  ? e.paymentMethod
                  : 'Cash') as 'Cash' | 'GCash' | 'Bank' | 'Other',
              }))
          : [],
        savingsGoals: Array.isArray(rawFinance.savingsGoals)
          ? rawFinance.savingsGoals
              .filter((g) => g && typeof g === 'object' && g.name)
              .map((g) => ({
                id: cleanText(g.id, 60) || `sg-${Date.now()}`,
                name: cleanText(g.name, 120),
                kind: (['Laptop', 'Hardware Project', 'Tuition / Fees', 'Books / Tools', 'Emergency', 'Other'].includes(
                  String(g.kind),
                )
                  ? g.kind
                  : 'Other') as AppState['finance']['savingsGoals'][number]['kind'],
                targetAmount: Math.max(0, Number(g.targetAmount) || 0),
                savedAmount: Math.max(0, Number(g.savedAmount) || 0),
                targetDate: g.targetDate ? cleanText(g.targetDate, 20) : '',
                note: cleanText(g.note, 240),
              }))
          : [],
      }
    : defaultFinance;

  const rawNotifState = input.notificationState as Partial<AppState['notificationState']> | undefined;
  const rawPrefs = input.notificationPrefs as Partial<AppState['notificationPrefs']> | undefined;
  const rawStudyGoals = input.studyGoals as Partial<AppState['studyGoals']> | undefined;

  return {
    ...base,
    schemaVersion: 2,
    s,
    customCourses,
    goal: cleanText(input.goal, 60) || 'Cum Laude',
    mis: Boolean(input.mis),
    tr: Boolean(input.tr),
    dl: input.dl && typeof input.dl === 'object' ? (input.dl as AppState['dl']) : {},
    pick,
    feel: input.feel && typeof input.feel === 'object' ? { ...base.feel, ...(input.feel as AppState['feel']) } : base.feel,
    tasks: Array.isArray(input.tasks)
      ? input.tasks.map((t) => ({
          ...(t as AppState['tasks'][number]),
          k: cleanText((t as { k?: unknown }).k, 40),
          n: cleanText((t as { n?: unknown }).n, 200),
          note: cleanText((t as { note?: unknown }).note, 500),
          link: safeUrl((t as { link?: unknown }).link),
          subs: Array.isArray((t as { subs?: unknown }).subs)
            ? ((t as { subs: Array<{ n?: unknown; d?: unknown }> }).subs).map((st) => ({
                n: cleanText(st.n, 160),
                d: Boolean(st.d),
              }))
            : [],
        }))
      : [],
    hi: input.hi && typeof input.hi === 'object' ? (input.hi as Record<string, number>) : {},
    xp: Math.max(0, Number(input.xp) || 0),
    method: input.method === 'pct' ? 'pct' : 'grade',
    customScale: Array.isArray(input.customScale) ? (input.customScale as AppState['customScale']) : undefined,
    currentCourses: Array.isArray(input.currentCourses)
      ? [...new Set(input.currentCourses.map((c) => cleanText(c, 40)).filter((c) => c in courseMap))]
      : [],
    difficulty: input.difficulty && typeof input.difficulty === 'object' ? (input.difficulty as Record<string, number>) : {},
    simGrades,
    honorsConfig,
    corequisites: input.corequisites && typeof input.corequisites === 'object' ? (input.corequisites as Record<string, string[]>) : {},
    schedule: Array.isArray(input.schedule) ? (input.schedule as AppState['schedule']) : [],
    academicYears: input.academicYears && typeof input.academicYears === 'object' ? (input.academicYears as Record<string, string>) : {},
    studySessions: Array.isArray(input.studySessions) ? (input.studySessions as AppState['studySessions']) : [],
    studyGoals: {
      dailyMinutes: Math.max(15, Number(rawStudyGoals?.dailyMinutes) || 120),
      weeklyMinutes: Math.max(30, Number(rawStudyGoals?.weeklyMinutes) || 840),
      monthlyMinutes: Math.max(60, Number(rawStudyGoals?.monthlyMinutes) || 3600),
      focusMinutes: Math.max(5, Math.min(120, Number(rawStudyGoals?.focusMinutes) || 25)),
      shortBreakMinutes: Math.max(1, Math.min(30, Number(rawStudyGoals?.shortBreakMinutes) || 5)),
      longBreakMinutes: Math.max(5, Math.min(60, Number(rawStudyGoals?.longBreakMinutes) || 15)),
    },
    scholarships: Array.isArray(input.scholarships) ? (input.scholarships as AppState['scholarships']) : [],
    notificationPrefs: {
      ...base.notificationPrefs,
      ...(rawPrefs || {}),
    },
    notificationState: {
      readIds: Array.isArray(rawNotifState?.readIds) ? rawNotifState.readIds.slice(-300) : [],
      dismissedIds: Array.isArray(rawNotifState?.dismissedIds) ? rawNotifState.dismissedIds.slice(-300) : [],
      history: Array.isArray(rawNotifState?.history) ? rawNotifState.history.slice(-150) : [],
    },
    milestones: Array.isArray(input.milestones) ? (input.milestones as AppState['milestones']) : [],
    profile: input.profile && typeof input.profile === 'object' ? (input.profile as AppState['profile']) : {},
    backups: Array.isArray(input.backups) ? (input.backups as BackupSnapshot[]).slice(0, 15) : [],
    finance,
    aiHistory: Array.isArray(input.aiHistory) ? (input.aiHistory as AppState['aiHistory']).slice(-40) : [],
    isDemoData: Boolean(input.isDemoData),
    lastModified: cleanText(input.lastModified, 40) || new Date().toISOString(),
  };
}

// ---------------------------------------------------------------------------
// Comprehensive Academic Data Integrity Checker
// ---------------------------------------------------------------------------

export function runIntegrityAudit(state: AppState): {
  issues: IntegrityIssue[];
  stats: {
    authoritativeCourses: number;
    customCourses: number;
    totalGwaUnits: number;
    gradedCourses: number;
    unspecifiedPrereqCourses: number;
    errorCount: number;
    warnCount: number;
    infoCount: number;
  };
} {
  const issues: IntegrityIssue[] = [];
  const allCourses = getAllCourses(state);
  const courseMap = buildCourseMap(state);
  const summary = computeSummary(state);

  // 1. Duplicate course codes across authoritative + custom curriculum
  const codeCounts = new Map<string, number>();
  for (const c of allCourses) {
    codeCounts.set(c.k, (codeCounts.get(c.k) || 0) + 1);
  }
  for (const [code, count] of codeCounts.entries()) {
    if (count > 1) {
      issues.push({
        severity: 'error',
        code: 'DUP_COURSE_CODE',
        category: 'Curriculum',
        courseCode: code,
        message: `Duplicate course code "${code}" appears ${count} times.`,
        recommendation: 'Rename or remove the duplicate custom subject entry so GWA unit totals are not double-counted.',
      });
    }
  }

  // 2. Missing subject metadata
  for (const c of allCourses) {
    if (!c.n.trim() || !c.t.trim() || !c.cat) {
      issues.push({
        severity: 'error',
        code: 'MISSING_META',
        category: 'Curriculum',
        courseCode: c.k,
        message: `Course "${c.k}" is missing a title, term, or category.`,
        recommendation: 'Review the subject entry and restore its complete metadata.',
      });
    }
    if (c.cat !== 'Non-GWA' && (c.cu <= 0 || c.cu > 12)) {
      issues.push({
        severity: 'warn',
        code: 'UNUSUAL_UNITS',
        category: 'Curriculum',
        courseCode: c.k,
        message: `Course "${c.k}" has unusual unit weight (${c.cu}).`,
        recommendation: 'Confirm the official unit count from the SLSU BSCpE prospectus.',
      });
    }
  }

  // 3. Authoritative unit total check (expected 182 non-Non-GWA units across 80 courses)
  const officialUnits = AUTHORITATIVE_COURSES.filter((c) => c.cat !== 'Non-GWA').reduce((acc, c) => acc + c.cu, 0);
  if (AUTHORITATIVE_COURSES.length !== 80 || officialUnits !== 182) {
    issues.push({
      severity: 'warn',
      code: 'UNIT_TOTAL_MISMATCH',
      category: 'Curriculum',
      message: `Authoritative curriculum count/units (${AUTHORITATIVE_COURSES.length} courses, ${officialUnits} units) differs from the baseline (80 courses, 182 units).`,
      recommendation: 'Verify curriculum definitions against the official SLSU prospectus.',
    });
  }

  // 4. Unknown grade keys in state.s
  for (const code of Object.keys(state.s)) {
    if (!(code in courseMap)) {
      issues.push({
        severity: 'warn',
        code: 'UNKNOWN_GRADE_KEY',
        category: 'Grades',
        courseCode: code,
        message: `Saved academic record "${code}" does not match any course in the current curriculum.`,
        recommendation: 'Record is preserved safely. Add it as a custom course or export a backup before cleaning up.',
      });
    }
  }

  // 5. Invalid grade formats & out-of-range scores
  for (const [code, rec] of Object.entries(state.s)) {
    if (rec.o && !isValidGradeString(rec.o)) {
      issues.push({
        severity: 'error',
        code: 'INVALID_FINAL_GRADE',
        category: 'Grades',
        courseCode: code,
        message: `${code}: final grade "${rec.o}" is not a recognized SLSU grade format.`,
        recommendation: 'Replace with a valid grade (1.0–3.0, 5.0, INC, DR, INP, S, or U).',
      });
    }
    if (rec.mg && !isValidGradeString(rec.mg)) {
      issues.push({
        severity: 'error',
        code: 'INVALID_MIDTERM_GRADE',
        category: 'Grades',
        courseCode: code,
        message: `${code}: midterm grade "${rec.mg}" is not a recognized grade format.`,
        recommendation: 'Update midterm grade to a valid value or clear it to calculate from percentages.',
      });
    }
    if (rec.fg && !isValidGradeString(rec.fg)) {
      issues.push({
        severity: 'error',
        code: 'INVALID_FINAL_TERM_GRADE',
        category: 'Grades',
        courseCode: code,
        message: `${code}: final-term grade "${rec.fg}" is not a recognized grade format.`,
        recommendation: 'Update final-term grade to a valid value or clear it to calculate from percentages.',
      });
    }
    for (const field of ['ma', 'me', 'fa', 'fe'] as const) {
      const val = rec[field];
      if (val && (!isNum(val) || Number(val) < 0 || Number(val) > 100)) {
        issues.push({
          severity: 'warn',
          code: 'SCORE_OUT_OF_RANGE',
          category: 'Grades',
          courseCode: code,
          message: `${code}: ${field.toUpperCase()} score "${val}" is outside the 0–100% range.`,
          recommendation: 'Confirm the percentage score in the Course Modal.',
        });
      }
    }
    if (rec.items && rec.items.length > 0) {
      const badItems = rec.items.filter((it) => it.t <= 0 || it.e < 0);
      if (badItems.length > 0) {
        issues.push({
          severity: 'warn',
          code: 'LEDGER_INVALID_ITEM',
          category: 'Grades',
          courseCode: code,
          message: `${code}: ${badItems.length} score ledger item(s) have zero/negative total or negative earned score.`,
          recommendation: 'Inspect the Score Ledger tab inside this course.',
        });
      }
    }
  }

  // 6. Prerequisite integrity: broken refs, unspecified numeric counts, & taken-without-prereq warnings
  let unspecifiedPrereqCourses = 0;
  for (const [code, val] of Object.entries(PREREQS)) {
    if (typeof val === 'number') {
      unspecifiedPrereqCourses += 1;
      issues.push({
        severity: 'info',
        code: 'UNSPECIFIED_PREREQ',
        category: 'Prerequisites',
        courseCode: code,
        message: `${code} lists ${val} prerequisite(s) in the source prospectus without specific course codes.`,
        recommendation: 'Confirm exact prerequisite course codes with your SLSU prospectus/adviser. The app will not fabricate them.',
      });
    } else if (Array.isArray(val)) {
      for (const req of val) {
        if (!(req in courseMap)) {
          issues.push({
            severity: 'error',
            code: 'BROKEN_PREREQ_REF',
            category: 'Prerequisites',
            courseCode: code,
            message: `${code} references unknown prerequisite "${req}".`,
            recommendation: 'Check the curriculum map and update prerequisites manually if your prospectus changed.',
          });
        }
      }
    }
  }

  const conflicts = detectPrereqConflicts(state, summary);
  for (const conf of conflicts) {
    issues.push({
      severity: 'warn',
      code: 'PREREQ_SEQUENCE',
      category: 'Prerequisites',
      courseCode: conf.courseCode,
      message: `${conf.courseCode} is marked ${conf.context}, while prerequisite(s) ${conf.missingPrereqs.join(', ')} are not recorded as passed.`,
      recommendation: 'Record the passed prerequisite grade or verify waiver/crediting status.',
    });
  }

  // 7. Inconsistent semester assignments (custom courses or currentCourses with completed grades)
  for (const code of state.currentCourses) {
    const c = summary.courses.find((x) => x.k === code);
    if (c && (c.pass || c.fail)) {
      issues.push({
        severity: 'info',
        code: 'ENROLLED_ALREADY_GRADED',
        category: 'Schedule & Tasks',
        courseCode: code,
        message: `${code} is marked as Currently Taking but already has a final grade (${c.g}).`,
        recommendation: 'Uncheck "Currently Taking" if the semester has concluded.',
      });
    }
  }

  // 8. Duplicate schedule slots
  const slotSeen = new Map<string, number>();
  for (const sl of state.schedule) {
    const key = `${sl.day}|${sl.startTime}|${sl.endTime}`;
    slotSeen.set(key, (slotSeen.get(key) || 0) + 1);
  }
  for (const [key, count] of slotSeen.entries()) {
    if (count > 1) {
      issues.push({
        severity: 'warn',
        code: 'DUP_SCHEDULE_SLOT',
        category: 'Schedule & Tasks',
        message: `Overlapping/duplicate timetable slot detected (${key.replace(/\|/g, ' ')} appears ${count} times).`,
        recommendation: 'Review your weekly timetable for class conflicts.',
      });
    }
  }

  // 9. Duplicate tasks
  const taskSeen = new Map<string, number>();
  for (const t of state.tasks) {
    const key = `${t.k}|${t.n.toLowerCase().trim()}|${t.d}`;
    taskSeen.set(key, (taskSeen.get(key) || 0) + 1);
  }
  for (const [key, count] of taskSeen.entries()) {
    if (count > 1) {
      const [code, name, date] = key.split('|');
      issues.push({
        severity: 'warn',
        code: 'DUP_TASK',
        category: 'Schedule & Tasks',
        courseCode: code,
        message: `Potentially duplicated task: "${name}" (${code}, ${date}) appears ${count} times.`,
        recommendation: 'Inspect Exams & Deadlines and remove only if accidental.',
      });
    }
  }

  // 10. Finance anomalies
  const expSeen = new Map<string, number>();
  for (const e of state.finance.expenses) {
    const key = `${e.date}|${e.category}|${e.amount}|${e.description.toLowerCase().trim()}`;
    expSeen.set(key, (expSeen.get(key) || 0) + 1);
    if (e.amount <= 0) {
      issues.push({
        severity: 'info',
        code: 'ZERO_EXPENSE',
        category: 'Finance',
        message: `Expense "${e.description || e.category}" on ${e.date} has an amount of ${e.amount}.`,
        recommendation: 'Verify or remove zero-value expense rows.',
      });
    }
  }
  for (const [key, count] of expSeen.entries()) {
    if (count > 1) {
      const [date, cat, amt] = key.split('|');
      issues.push({
        severity: 'info',
        code: 'DUP_EXPENSE',
        category: 'Finance',
        message: `Possible duplicate expense on ${date} (${cat}, ${amt}) appears ${count} times.`,
        recommendation: 'Confirm whether this was two separate purchases.',
      });
    }
  }

  // 11. Storage health check
  const storageHealth = checkStorageHealth();
  if (!storageHealth.available) {
    issues.push({
      severity: 'error',
      code: 'STORAGE_UNAVAILABLE',
      category: 'Storage',
      message: `Browser localStorage unavailable: ${storageHealth.error || 'access denied'}.`,
      recommendation: 'Export a JSON backup manually before closing this tab.',
    });
  }

  return {
    issues,
    stats: {
      authoritativeCourses: AUTHORITATIVE_COURSES.length,
      customCourses: state.customCourses.length,
      totalGwaUnits: summary.totalUnits,
      gradedCourses: summary.courses.filter((c) => c.u > 0).length,
      unspecifiedPrereqCourses,
      errorCount: issues.filter((i) => i.severity === 'error').length,
      warnCount: issues.filter((i) => i.severity === 'warn').length,
      infoCount: issues.filter((i) => i.severity === 'info').length,
    },
  };
}

// ---------------------------------------------------------------------------
// Local Backup Snapshots (Manual + Auto)
// ---------------------------------------------------------------------------

export function createBackupSnapshot(
  state: AppState,
  label: string,
  kind: BackupSnapshot['kind'] = 'manual',
): BackupSnapshot {
  const summary = computeSummary(state);
  const { backups: _omit, ...payload } = state;
  return {
    id: `bk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    label,
    createdAt: new Date().toISOString(),
    kind,
    summary: {
      gradedCount: summary.courses.filter((c) => c.u > 0).length,
      earnedUnits: summary.earnedUnits,
      gwa: summary.gwa,
    },
    data: JSON.stringify(payload),
  };
}

export function restoreFromBackupSnapshot(
  currentState: AppState,
  snapshot: BackupSnapshot,
): { ok: true; state: AppState } | { ok: false; error: string } {
  try {
    const parsed = JSON.parse(snapshot.data);
    const sanitized = sanitizeState(parsed);
    const preRestore = createBackupSnapshot(currentState, 'Safety copy before restore', 'pre-restore');
    sanitized.backups = [preRestore, ...currentState.backups].slice(0, 15);
    sanitized.lastModified = new Date().toISOString();
    return { ok: true, state: sanitized };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Backup snapshot is corrupted and could not be restored.',
    };
  }
}

// ---------------------------------------------------------------------------
// CSV Export / Validated Import Preview & ICS Export
// ---------------------------------------------------------------------------

function csvCell(val: unknown): string {
  const s = String(val ?? '');
  // Guard against spreadsheet formula injection
  const guarded = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return `"${guarded.replace(/"/g, '""')}"`;
}

export function exportGradesCsv(state: AppState): string {
  const summary = computeSummary(state);
  const headers = ['Term', 'Code', 'Title', 'Category', 'Units', 'Midterm Grade', 'Final Term Grade', 'Final Grade', 'Status'];
  const rows = summary.courses.map((c) => [
    c.t,
    c.k,
    c.n,
    c.cat,
    c.cu,
    c.mg === '' ? '' : String(c.mg),
    c.fg === '' ? '' : String(c.fg),
    c.g === '' ? '' : String(c.g),
    c.pass ? 'Passed' : c.fail ? 'Failed' : state.currentCourses.includes(c.k) ? 'Ongoing' : 'Pending',
  ]);
  return [headers.map(csvCell).join(','), ...rows.map((r) => r.map(csvCell).join(','))].join('\r\n');
}

function parseCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      out.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  out.push(cur.trim());
  return out;
}

export interface CsvImportRowPreview {
  rowNum: number;
  code: string;
  finalGrade: string;
  midtermGrade: string;
  finalTermGrade: string;
  status: 'new' | 'overwrite' | 'duplicate' | 'invalid' | 'unknown' | 'blank';
  note?: string;
}

export interface CsvImportPreview {
  ok: boolean;
  error?: string;
  rows: CsvImportRowPreview[];
  validCount: number;
  overwriteCount: number;
  duplicateCount: number;
  errorCount: number;
  apply: () => AppState;
}

export function previewCsvImport(csvText: string, state: AppState): CsvImportPreview {
  const lines = csvText.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n').filter((l) => l.trim().length > 0);
  if (lines.length < 2) {
    return {
      ok: false,
      error: 'CSV file must contain a header row and at least one data row.',
      rows: [],
      validCount: 0,
      overwriteCount: 0,
      duplicateCount: 0,
      errorCount: 0,
      apply: () => state,
    };
  }
  const headers = parseCsvLine(lines[0]).map((h) => h.toLowerCase());
  const codeIdx = headers.findIndex((h) => h.includes('code'));
  const finalIdx = headers.findIndex((h) => h === 'final grade' || h === 'grade' || h === 'final');
  const mgIdx = headers.findIndex((h) => h.includes('midterm'));
  const fgIdx = headers.findIndex((h) => h.includes('final term') || h.includes('finalterm'));

  if (codeIdx < 0 || finalIdx < 0) {
    return {
      ok: false,
      error: 'CSV header must include at least "Code" and "Final Grade" columns.',
      rows: [],
      validCount: 0,
      overwriteCount: 0,
      duplicateCount: 0,
      errorCount: 0,
      apply: () => state,
    };
  }

  const courseMap = buildCourseMap(state);
  const seenCodes = new Set<string>();
  const rows: CsvImportRowPreview[] = [];

  for (let i = 1; i < lines.length; i += 1) {
    const cols = parseCsvLine(lines[i]);
    const code = (cols[codeIdx] || '').replace(/^'/, '').trim();
    const finalGrade = (cols[finalIdx] || '').replace(/^'/, '').trim();
    const midtermGrade = mgIdx >= 0 ? (cols[mgIdx] || '').replace(/^'/, '').trim() : '';
    const finalTermGrade = fgIdx >= 0 ? (cols[fgIdx] || '').replace(/^'/, '').trim() : '';

    if (!code) {
      rows.push({ rowNum: i + 1, code: '(blank)', finalGrade, midtermGrade, finalTermGrade, status: 'blank', note: 'Missing course code.' });
      continue;
    }
    if (!(code in courseMap)) {
      rows.push({ rowNum: i + 1, code, finalGrade, midtermGrade, finalTermGrade, status: 'unknown', note: 'Course code not found in curriculum.' });
      continue;
    }
    if (seenCodes.has(code)) {
      rows.push({ rowNum: i + 1, code, finalGrade, midtermGrade, finalTermGrade, status: 'duplicate', note: 'Duplicate course code within CSV file.' });
      continue;
    }
    seenCodes.add(code);
    if (!finalGrade && !midtermGrade && !finalTermGrade) {
      rows.push({ rowNum: i + 1, code, finalGrade, midtermGrade, finalTermGrade, status: 'blank', note: 'No grade values present.' });
      continue;
    }
    if (!isValidGradeString(finalGrade) || !isValidGradeString(midtermGrade) || !isValidGradeString(finalTermGrade)) {
      rows.push({ rowNum: i + 1, code, finalGrade, midtermGrade, finalTermGrade, status: 'invalid', note: 'Contains unrecognized grade format.' });
      continue;
    }
    const existing = state.s[code];
    const hasExisting = Boolean(existing?.o || existing?.mg || existing?.fg);
    rows.push({
      rowNum: i + 1,
      code,
      finalGrade,
      midtermGrade,
      finalTermGrade,
      status: hasExisting ? 'overwrite' : 'new',
      note: hasExisting ? `Existing record: ${existing?.o || existing?.mg || existing?.fg}` : 'Ready to import',
    });
  }

  const validRows = rows.filter((r) => r.status === 'new' || r.status === 'overwrite');
  return {
    ok: true,
    rows,
    validCount: validRows.length,
    overwriteCount: rows.filter((r) => r.status === 'overwrite').length,
    duplicateCount: rows.filter((r) => r.status === 'duplicate').length,
    errorCount: rows.filter((r) => r.status === 'invalid' || r.status === 'unknown').length,
    apply: () => {
      const nextRecords = { ...state.s };
      for (const r of validRows) {
        const current = nextRecords[r.code] ? { ...nextRecords[r.code] } : {};
        if (r.finalGrade) current.o = cleanText(r.finalGrade, 20);
        if (r.midtermGrade) current.mg = cleanText(r.midtermGrade, 20);
        if (r.finalTermGrade) current.fg = cleanText(r.finalTermGrade, 20);
        nextRecords[r.code] = current;
      }
      const preBackup = createBackupSnapshot(state, 'Before CSV import', 'pre-restore');
      return {
        ...state,
        s: nextRecords,
        backups: [preBackup, ...state.backups].slice(0, 15),
        lastModified: new Date().toISOString(),
      };
    },
  };
}

export function exportCalendarIcs(state: AppState): string {
  const esc = (v: unknown) => String(v ?? '').replace(/[\\;,]/g, '\\$&').replace(/\r?\n/g, '\\n');
  const stamp = new Date().toISOString().replace(/[-:]|\.\d+/g, '');
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//SLSU CpE Academic OS//EN',
  ];
  for (const t of state.tasks) {
    if (t.done || !t.d) continue;
    lines.push('BEGIN:VEVENT');
    lines.push(`UID:${t.id}@slsu-cpe`);
    lines.push(`DTSTAMP:${stamp}`);
    lines.push(`DTSTART;VALUE=DATE:${t.d.replace(/-/g, '')}`);
    lines.push(`SUMMARY:${esc(`${t.k}: ${t.n}`)}`);
    lines.push(`DESCRIPTION:${esc(t.note || '')}`);
    if (t.rep) lines.push('RRULE:FREQ=WEEKLY');
    lines.push('END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

export function triggerDownload(filename: string, content: string, mime = 'text/plain;charset=utf-8'): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Generates a self-contained printable/offline HTML transcript & academic summary report.
 */
export function exportOfflineHtmlReport(state: AppState): string {
  const summary = computeSummary(state);
  const escHtml = (s: unknown) =>
    String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  const rows = summary.courses
    .map(
      (c) => `<tr>
        <td>${escHtml(c.t)}</td>
        <td><strong>${escHtml(c.k)}</strong></td>
        <td>${escHtml(c.n)}</td>
        <td style="text-align:right">${c.cu}</td>
        <td style="text-align:right">${c.mg === '' ? '—' : escHtml(c.mg)}</td>
        <td style="text-align:right">${c.fg === '' ? '—' : escHtml(c.fg)}</td>
        <td style="text-align:right"><strong>${c.g === '' ? '—' : escHtml(typeof c.g === 'number' ? c.g.toFixed(1) : c.g)}</strong></td>
      </tr>`,
    )
    .join('');

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>SLSU CpE Academic OS — Offline Academic Report</title>
<style>
body{font-family:system-ui,-apple-system,sans-serif;max-width:960px;margin:24px auto;padding:0 16px;color:#14241d}
h1{margin:0 0 4px;color:#10523b}
.meta{color:#53655c;font-size:13px;margin-bottom:20px}
.kpis{display:flex;gap:16px;flex-wrap:wrap;margin-bottom:20px}
.kpi{border:1px solid #d4dfd6;border-radius:10px;padding:12px 16px;min-width:140px}
table{width:100%;border-collapse:collapse;font-size:13px}
th,td{border-bottom:1px solid #d4dfd6;padding:7px 8px;text-align:left}
th{background:#eaf0eb}
.note{margin-top:24px;font-size:12px;color:#53655c}
</style>
</head>
<body>
<h1>SLSU CpE Academic OS — Unofficial Academic Report</h1>
<div class="meta">Southern Leyte State University · BS in Computer Engineering · Generated ${escHtml(new Date().toLocaleString())}${state.profile.fullName ? ` · Student: ${escHtml(state.profile.fullName)}` : ''}</div>
<div class="kpis">
  <div class="kpi"><div style="font-size:11px;color:#53655c">Cumulative GWA</div><div style="font-size:22px;font-weight:700">${summary.gwa == null ? '—' : summary.gwa.toFixed(3)}</div></div>
  <div class="kpi"><div style="font-size:11px;color:#53655c">Units Earned</div><div style="font-size:22px;font-weight:700">${summary.earnedUnits} / ${summary.totalUnits}</div></div>
  <div class="kpi"><div style="font-size:11px;color:#53655c">Completion</div><div style="font-size:22px;font-weight:700">${summary.completionPct.toFixed(1)}%</div></div>
</div>
<table>
  <thead><tr><th>Term</th><th>Code</th><th>Title</th><th style="text-align:right">Units</th><th style="text-align:right">Midterm</th><th style="text-align:right">Final Term</th><th style="text-align:right">Final</th></tr></thead>
  <tbody>${rows}</tbody>
</table>
<p class="note">Unofficial student-generated record. Confirm official grades, units, and Latin Honors eligibility with the SLSU Registrar.</p>
</body>
</html>`;
}

// ---------------------------------------------------------------------------
// Local Encrypted Account & Guest Storage (Web Crypto AES-GCM / PBKDF2)
// ---------------------------------------------------------------------------

interface StoredAccount {
  user: string;
  salt: string;
  iv: string;
  cipher: string;
  kdfIterations: number;
  createdAt: string;
}

const b64 = (buf: ArrayBuffer | Uint8Array): string =>
  btoa(String.fromCharCode(...new Uint8Array(buf instanceof ArrayBuffer ? buf : buf.buffer)));

const unb64 = (str: string): Uint8Array =>
  Uint8Array.from(atob(str), (c) => c.charCodeAt(0));

async function deriveKey(password: string, saltBytes: Uint8Array, iterations = 200_000): Promise<CryptoKey> {
  const baseKey = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveKey'],
  );
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: saltBytes as BufferSource, iterations, hash: 'SHA-256' },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}

export function getStoredAccount(): StoredAccount | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.accounts);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredAccount;
    return parsed?.salt && parsed?.iv && parsed?.cipher ? parsed : null;
  } catch {
    return null;
  }
}

export async function createEncryptedAccount(
  username: string,
  password: string,
  initialState?: AppState,
): Promise<{ ok: true; state: AppState; key: CryptoKey; salt: string } | { ok: false; error: string }> {
  if (!username.trim()) return { ok: false, error: 'Please enter a username or display name.' };
  if (password.length < 6) return { ok: false, error: 'Use a password with at least 6 characters.' };
  if (typeof crypto === 'undefined' || !crypto.subtle) {
    return { ok: false, error: 'Web Crypto API is unavailable in this browser context. Use Guest Mode instead.' };
  }
  try {
    let seed = initialState;
    if (!seed) {
      // Preserve & migrate legacy v1 data if present
      const legacy = localStorage.getItem(STORAGE_KEYS.legacy);
      seed = legacy ? sanitizeState(JSON.parse(legacy)) : createDefaultState();
    }
    const saltBytes = crypto.getRandomValues(new Uint8Array(16));
    const key = await deriveKey(password, saltBytes, 200_000);
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const encoded = new TextEncoder().encode(JSON.stringify(seed));
    const cipherBuf = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, encoded);
    const saltStr = b64(saltBytes);
    const record: StoredAccount = {
      user: cleanText(username, 80),
      salt: saltStr,
      iv: b64(iv),
      cipher: b64(cipherBuf),
      kdfIterations: 200_000,
      createdAt: new Date().toISOString(),
    };
    localStorage.setItem(STORAGE_KEYS.accounts, JSON.stringify(record));
    return { ok: true, state: seed, key, salt: saltStr };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Could not create encrypted local account.',
    };
  }
}

export async function unlockEncryptedAccount(
  password: string,
): Promise<{ ok: true; state: AppState; user: string; key: CryptoKey; salt: string } | { ok: false; error: string }> {
  const acc = getStoredAccount();
  if (!acc) return { ok: false, error: 'No encrypted local account found on this device.' };
  try {
    const saltBytes = unb64(acc.salt);
    const key = await deriveKey(password, saltBytes, acc.kdfIterations || 200_000);
    const plainBuf = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: unb64(acc.iv) as BufferSource },
      key,
      unb64(acc.cipher) as BufferSource,
    );
    const parsed = JSON.parse(new TextDecoder().decode(plainBuf));
    return { ok: true, state: sanitizeState(parsed), user: acc.user, key, salt: acc.salt };
  } catch {
    return { ok: false, error: 'Incorrect password or unreadable account data.' };
  }
}

export async function saveEncryptedAccountState(
  user: string,
  key: CryptoKey,
  salt: string,
  state: AppState,
): Promise<{ ok: boolean; error?: string }> {
  try {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const encoded = new TextEncoder().encode(JSON.stringify(state));
    const cipherBuf = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, encoded);
    const record: StoredAccount = {
      user,
      salt,
      iv: b64(iv),
      cipher: b64(cipherBuf),
      kdfIterations: 200_000,
      createdAt: getStoredAccount()?.createdAt || new Date().toISOString(),
    };
    localStorage.setItem(STORAGE_KEYS.accounts, JSON.stringify(record));
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Failed to save encrypted state (storage quota may be full).',
    };
  }
}

export function loadGuestState(): { state: AppState; warning?: string } {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.guest);
    if (raw) {
      return { state: sanitizeState(JSON.parse(raw)) };
    }
    const legacy = localStorage.getItem(STORAGE_KEYS.legacy);
    if (legacy) {
      return { state: sanitizeState(JSON.parse(legacy)), warning: 'Migrated legacy v1 data into V2.0 format.' };
    }
    return { state: createDefaultState() };
  } catch {
    return {
      state: createDefaultState(),
      warning: 'Stored guest data could not be parsed cleanly. Loaded a fresh workspace without deleting your existing browser storage.',
    };
  }
}

export function saveGuestState(state: AppState): { ok: boolean; error?: string } {
  try {
    localStorage.setItem(STORAGE_KEYS.guest, JSON.stringify(state));
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Browser storage failed (quota full or disabled). Export a backup.',
    };
  }
}
