import type {
  AppState,
  Course,
  ExpenseCategory,
  FinanceState,
  HonorsConfig,
  TermKey,
  TrackKey,
} from '../types';

export const AUTHORITATIVE_COURSES: Course[] = [
  // Y1 Sem 1
  { t: 'Y1 Sem 1', k: 'GE-Sci 101', n: 'Science, Technology and Society', cat: 'GE', cu: 3, r: 'GE & Languages' },
  { t: 'Y1 Sem 1', k: 'GE-Mat 101', n: 'Mathematics for the Modern World', cat: 'GE', cu: 3, r: 'Math' },
  { t: 'Y1 Sem 1', k: 'Math 111', n: 'Calculus 1 (Differential Calculus)', cat: 'Math', cu: 3, r: 'Math' },
  { t: 'Y1 Sem 1', k: 'CPE 111', n: 'Computer Engineering as a Discipline', cat: 'Major', cu: 1, r: 'Engineering & Research' },
  { t: 'Y1 Sem 1', k: 'CPE 112L', n: 'Programming Logic and Design', cat: 'Major', cu: 2, r: 'Programming' },
  { t: 'Y1 Sem 1', k: 'Chem 111', n: 'Chemistry for Engineers', cat: 'Major', cu: 3, r: 'Science' },
  { t: 'Y1 Sem 1', k: 'Chem 111L', n: 'Chemistry for Engineers (Lab)', cat: 'Major', cu: 1, r: 'Science' },
  { t: 'Y1 Sem 1', k: 'PE 1', n: 'PATHFit 1: Movement Competency', cat: 'Basic', cu: 2, r: 'PE' },
  { t: 'Y1 Sem 1', k: 'NSTP 111', n: 'ROTC 1 / CWTS 1', cat: 'Non-GWA', cu: 0, r: '' },
  // Y1 Sem 2
  { t: 'Y1 Sem 2', k: 'GE-SS 101', n: 'Understanding the Self', cat: 'GE', cu: 3, r: 'GE & Languages' },
  { t: 'Y1 Sem 2', k: 'GE-Eng 101', n: 'Speech and Oral Communication', cat: 'GE', cu: 3, r: 'GE & Languages' },
  { t: 'Y1 Sem 2', k: 'CPE 121', n: 'Discrete Mathematics', cat: 'Major', cu: 3, r: 'Math' },
  { t: 'Y1 Sem 2', k: 'Math 122', n: 'Calculus 2 (Integral Calculus)', cat: 'Math', cu: 3, r: 'Math' },
  { t: 'Y1 Sem 2', k: 'Phys 121', n: 'Physics for Engineers', cat: 'Major', cu: 3, r: 'Science' },
  { t: 'Y1 Sem 2', k: 'Phys 121L', n: 'Physics for Engineers (Lab)', cat: 'Major', cu: 1, r: 'Science' },
  { t: 'Y1 Sem 2', k: 'CPE 122L', n: 'Object Oriented Programming', cat: 'Major', cu: 2, r: 'Programming' },
  { t: 'Y1 Sem 2', k: 'PE 2', n: 'PATHFit 2: Fitness Training', cat: 'Basic', cu: 2, r: 'PE' },
  { t: 'Y1 Sem 2', k: 'NSTP 122', n: 'ROTC 2 / CWTS 2', cat: 'Non-GWA', cu: 0, r: '' },
  // Y1 Summer
  { t: 'Y1 Summer', k: 'Math 100', n: 'Pre-Calculus', cat: 'Math', cu: 3, r: 'Math' },
  { t: 'Y1 Summer', k: 'Math 101', n: 'Basic Calculus', cat: 'Math', cu: 3, r: 'Math' },
  // Y2 Sem 1
  { t: 'Y2 Sem 1', k: 'GE-Eng 201', n: 'Purposive Communication', cat: 'GE', cu: 3, r: 'GE & Languages' },
  { t: 'Y2 Sem 1', k: 'GE-SS 201', n: 'The Contemporary World', cat: 'GE', cu: 3, r: 'GE & Languages' },
  { t: 'Y2 Sem 1', k: 'GE-SS 203', n: 'The Life and Works of Rizal', cat: 'GE', cu: 3, r: 'GE & Languages' },
  { t: 'Y2 Sem 1', k: 'ES 211', n: 'Engineering Economics', cat: 'Major', cu: 3, r: 'Engineering & Research' },
  { t: 'Y2 Sem 1', k: 'ES 214L', n: 'Computer Aided Drafting', cat: 'Major', cu: 1, r: 'Engineering & Research' },
  { t: 'Y2 Sem 1', k: 'Math 213', n: 'Differential Equations', cat: 'Math', cu: 3, r: 'Math' },
  { t: 'Y2 Sem 1', k: 'Math 224', n: 'Engineering Data Analysis', cat: 'Math', cu: 3, r: 'Math' },
  { t: 'Y2 Sem 1', k: 'CPE 211L', n: 'Data Structures and Algorithms', cat: 'Major', cu: 2, r: 'Programming' },
  { t: 'Y2 Sem 1', k: 'EE 211', n: 'Fundamentals of Electrical Circuits', cat: 'Major', cu: 3, r: 'Hardware' },
  { t: 'Y2 Sem 1', k: 'EE 211L', n: 'Fundamentals of Electrical Circuits (Lab)', cat: 'Major', cu: 1, r: 'Hardware' },
  { t: 'Y2 Sem 1', k: 'PE 3', n: 'PATHFit 3: Dances', cat: 'Basic', cu: 2, r: 'PE' },
  { t: 'Y2 Sem 1', k: 'MS 31', n: 'Advanced ROTC 1', cat: 'Non-GWA', cu: 0, r: '' },
  // Y2 Sem 2
  { t: 'Y2 Sem 2', k: 'GE-SS 202', n: 'Art Appreciation', cat: 'GE', cu: 3, r: 'GE & Languages' },
  { t: 'Y2 Sem 2', k: 'IC-FL 202', n: 'Foreign Language', cat: 'GE', cu: 3, r: 'GE & Languages' },
  { t: 'Y2 Sem 2', k: 'CPE 221', n: 'Numerical Methods', cat: 'Major', cu: 3, r: 'Math' },
  { t: 'Y2 Sem 2', k: 'CPE 222', n: 'Software Design', cat: 'Major', cu: 3, r: 'Programming' },
  { t: 'Y2 Sem 2', k: 'CPE 222L', n: 'Software Design (Lab)', cat: 'Major', cu: 1, r: 'Programming' },
  { t: 'Y2 Sem 2', k: 'EE 212', n: 'Fundamentals of Electronic Circuits', cat: 'Major', cu: 3, r: 'Hardware' },
  { t: 'Y2 Sem 2', k: 'EE 212L', n: 'Fundamentals of Electronic Circuits (Lab)', cat: 'Major', cu: 1, r: 'Hardware' },
  { t: 'Y2 Sem 2', k: 'CPE 223', n: 'Operating Systems', cat: 'Major', cu: 3, r: 'Programming' },
  { t: 'Y2 Sem 2', k: 'CPE 224', n: 'Assembly Language', cat: 'Major', cu: 3, r: 'Programming' },
  { t: 'Y2 Sem 2', k: 'CPE 224L', n: 'Assembly Language (Lab)', cat: 'Major', cu: 1, r: 'Programming' },
  { t: 'Y2 Sem 2', k: 'PE 4', n: 'PATHFit 4: Sports', cat: 'Basic', cu: 2, r: 'PE' },
  // Y2 Summer
  { t: 'Y2 Summer', k: 'CPE 231', n: 'Logic Circuits and Design', cat: 'Major', cu: 3, r: 'Hardware' },
  { t: 'Y2 Summer', k: 'CPE 231L', n: 'Logic Circuits and Design (Lab)', cat: 'Major', cu: 1, r: 'Hardware' },
  { t: 'Y2 Summer', k: 'CPE 232', n: 'Data and Digital Communication', cat: 'Major', cu: 3, r: 'Hardware' },
  // Y3 Sem 1
  { t: 'Y3 Sem 1', k: 'CPE 311', n: 'Feedback and Control Systems', cat: 'Major', cu: 3, r: 'Math' },
  { t: 'Y3 Sem 1', k: 'CPE 312', n: 'Fundamentals of Mixed Signals and Sensors', cat: 'Major', cu: 3, r: 'Hardware' },
  { t: 'Y3 Sem 1', k: 'CPE 313L', n: 'Computer Engineering Drafting and Design', cat: 'Major', cu: 1, r: 'Engineering & Research' },
  { t: 'Y3 Sem 1', k: 'CPE 314', n: 'Elective 1: Software Development 1', cat: 'Major', cu: 3, r: 'Programming' },
  { t: 'Y3 Sem 1', k: 'CPE 314L', n: 'Elective 1: Software Development 1 (Lab)', cat: 'Major', cu: 1, r: 'Programming' },
  { t: 'Y3 Sem 1', k: 'CPE 315', n: 'Microprocessors', cat: 'Major', cu: 3, r: 'Hardware' },
  { t: 'Y3 Sem 1', k: 'CPE 315L', n: 'Microprocessors (Lab)', cat: 'Major', cu: 1, r: 'Hardware' },
  { t: 'Y3 Sem 1', k: 'CPE 316L', n: 'Introduction to HDL', cat: 'Major', cu: 1, r: 'Hardware' },
  { t: 'Y3 Sem 1', k: 'CPE 317', n: 'Methods of Research', cat: 'Major', cu: 2, r: 'Engineering & Research' },
  { t: 'Y3 Sem 1', k: 'CPE 318', n: 'Basic Occupational Health and Safety', cat: 'Major', cu: 3, r: 'Engineering & Research' },
  { t: 'Y3 Sem 1', k: 'GE-SS 102', n: 'Ethics', cat: 'GE', cu: 3, r: 'GE & Languages' },
  { t: 'Y3 Sem 1', k: 'Elective 1', n: 'Environmental Science', cat: 'GE', cu: 3, r: 'GE & Languages' },
  // Y3 Sem 2
  { t: 'Y3 Sem 2', k: 'CPE 321', n: 'Computer Network and Security', cat: 'Major', cu: 3, r: 'Hardware' },
  { t: 'Y3 Sem 2', k: 'CPE 321L', n: 'Computer Network and Security (Lab)', cat: 'Major', cu: 1, r: 'Hardware' },
  { t: 'Y3 Sem 2', k: 'CPE 322', n: 'Computer Architecture and Organization', cat: 'Major', cu: 3, r: 'Hardware' },
  { t: 'Y3 Sem 2', k: 'CPE 322L', n: 'Computer Architecture and Organization (Lab)', cat: 'Major', cu: 1, r: 'Hardware' },
  { t: 'Y3 Sem 2', k: 'CPE 323', n: 'Elective 2: Software Development 2', cat: 'Major', cu: 3, r: 'Programming' },
  { t: 'Y3 Sem 2', k: 'CPE 323L', n: 'Elective 2: Software Development 2 (Lab)', cat: 'Major', cu: 1, r: 'Programming' },
  { t: 'Y3 Sem 2', k: 'CPE 324L', n: 'Thesis 1', cat: 'Major', cu: 1, r: 'Engineering & Research' },
  { t: 'Y3 Sem 2', k: 'CPE 325', n: 'CpE Laws and Professional Practice', cat: 'Major', cu: 2, r: 'Engineering & Research' },
  { t: 'Y3 Sem 2', k: 'ES 311', n: 'Technopreneurship', cat: 'Major', cu: 3, r: 'Engineering & Research' },
  { t: 'Y3 Sem 2', k: 'CPE 415', n: 'Digital Signal Processing', cat: 'Major', cu: 3, r: 'Hardware' },
  { t: 'Y3 Sem 2', k: 'CPE 415L', n: 'Digital Signal Processing (Lab)', cat: 'Major', cu: 1, r: 'Hardware' },
  { t: 'Y3 Sem 2', k: 'Elective 2', n: 'Living in the IT Era', cat: 'GE', cu: 3, r: 'GE & Languages' },
  // Y4 Sem 1
  { t: 'Y4 Sem 1', k: 'GE-SS 104', n: 'Readings in Philippine History', cat: 'GE', cu: 3, r: 'GE & Languages' },
  { t: 'Y4 Sem 1', k: 'CPE 411', n: 'Elective 3: Software Development 3', cat: 'Major', cu: 3, r: 'Programming' },
  { t: 'Y4 Sem 1', k: 'CPE 411L', n: 'Elective 3: Software Development 3 (Lab)', cat: 'Major', cu: 1, r: 'Programming' },
  { t: 'Y4 Sem 1', k: 'CPE 412L', n: 'Seminars/Colloquia', cat: 'Major', cu: 1, r: 'Engineering & Research' },
  { t: 'Y4 Sem 1', k: 'CPE 413', n: 'Embedded Systems', cat: 'Major', cu: 3, r: 'Hardware' },
  { t: 'Y4 Sem 1', k: 'CPE 413L', n: 'Embedded Systems (Lab)', cat: 'Major', cu: 1, r: 'Hardware' },
  { t: 'Y4 Sem 1', k: 'CPE 414L', n: 'Thesis 2', cat: 'Major', cu: 2, r: 'Engineering & Research' },
  { t: 'Y4 Sem 1', k: 'CPE 416', n: 'Emerging Technology in CpE', cat: 'Major', cu: 3, r: 'Engineering & Research' },
  { t: 'Y4 Sem 1', k: 'Elective 3', n: 'Gender and Society', cat: 'GE', cu: 3, r: 'GE & Languages' },
  // Y4 Sem 2
  { t: 'Y4 Sem 2', k: 'CPE 422', n: 'On-the-Job Training', cat: 'Major', cu: 6, r: 'Engineering & Research' },
];

export const COURSE_MAP: Record<string, Course> = Object.fromEntries(
  AUTHORITATIVE_COURSES.map((c) => [c.k, c]),
);

export const TRACKS: Array<[Exclude<TrackKey, ''>, string]> = [
  ['Programming', 'Logic, OOP, data structures, OS, software dev'],
  ['Math', 'Calculus, discrete, numerical, controls'],
  ['Hardware', 'Circuits, logic, networks, microprocessors'],
  ['Science', 'Chemistry and Physics'],
  ['GE & Languages', 'General education and electives'],
  ['PE', 'PATHFit 1–4'],
  ['Engineering & Research', 'Thesis, OJT, economics, safety, laws'],
];

/**
 * Prerequisite mapping preserved verbatim from the uploaded SLSU prospectus file.
 * Numeric values indicate the number of prerequisite subjects referenced in the
 * source prospectus whose specific course codes were unspecified.
 */
export const PREREQS: Record<string, string[] | number> = {
  'CPE 121': ['Math 111'],
  'Math 122': ['Math 111'],
  'Phys 121': ['Math 111'],
  'Phys 121L': ['Math 111'],
  'CPE 122L': ['CPE 112L'],
  'PE 2': ['PE 1'],
  'NSTP 122': ['NSTP 111'],
  'Math 213': ['Math 122'],
  'Math 224': 2,
  'CPE 211L': ['CPE 122L'],
  'EE 211': ['Phys 121'],
  'EE 211L': ['Phys 121L'],
  'PE 3': 2,
  'CPE 221': ['Math 213'],
  'CPE 222': ['CPE 211L'],
  'CPE 222L': ['CPE 211L'],
  'EE 212': ['EE 211'],
  'EE 212L': ['EE 211L'],
  'CPE 223': ['CPE 211L'],
  'CPE 224': ['CPE 121'],
  'CPE 224L': ['CPE 121'],
  'PE 4': 3,
  'CPE 231': ['EE 212'],
  'CPE 231L': ['EE 212L'],
  'CPE 232': 2,
  'CPE 311': 2,
  'CPE 312': ['EE 212'],
  'CPE 313L': ['EE 212'],
  'CPE 315': ['CPE 231'],
  'CPE 315L': ['CPE 231L'],
  'CPE 316L': 2,
  'CPE 317': 3,
  'CPE 321': ['CPE 232'],
  'CPE 321L': ['CPE 232'],
  'CPE 322': ['CPE 315'],
  'CPE 322L': ['CPE 315'],
  'CPE 323': ['CPE 314'],
  'CPE 323L': ['CPE 314L'],
  'CPE 324L': 2,
  'CPE 415': ['CPE 311'],
  'CPE 415L': ['CPE 311'],
  'CPE 411': ['CPE 323'],
  'CPE 411L': ['CPE 323L'],
  'CPE 413': ['CPE 315'],
  'CPE 413L': ['CPE 315L'],
  'CPE 414L': ['CPE 324L'],
};

export const TERMS: TermKey[] = [...new Set(AUTHORITATIVE_COURSES.map((c) => c.t))];

export const VALID_GRADES = [
  '1.0', '1.1', '1.2', '1.3', '1.4', '1.5', '1.6', '1.7', '1.8', '1.9', '2.0',
  '2.1', '2.2', '2.3', '2.4', '2.5', '2.6', '2.7', '2.8', '2.9', '3.0',
  '5.0', 'INC', 'INC (Lapsed)', 'DR', 'INP', 'S', 'U',
] as const;

export const NUMERIC_GRADES = VALID_GRADES.slice(0, 21);

export const LEDGER_LABELS = {
  ma: 'Midterm task',
  me: 'Midterm exam',
  fa: 'Final task',
  fe: 'Final exam',
} as const;

export const TASK_CATEGORIES = ['Quiz', 'Lab', 'Project', 'Exam', 'Thesis', 'Assignment', 'Other'] as const;
export const PRIORITIES = ['High', 'Medium', 'Low'] as const;
export const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'School expenses',
  'Project expenses',
  'Transportation',
  'Food',
  'Academic materials',
  'Other',
];

export const ANALYTICS_CATEGORIES = [
  'Mathematics',
  'Programming',
  'Computer Engineering',
  'General Education',
  'Science',
  'Laboratory',
] as const;

export const DEFAULT_HONORS_CONFIG: HonorsConfig = {
  rules: [
    { name: 'Summa Cum Laude', maxGwa: 1.2 },
    { name: 'Magna Cum Laude', maxGwa: 1.4 },
    { name: 'Cum Laude', maxGwa: 1.6 },
  ],
  disqualifyOnFive: true,
  disqualifyOnPastFive: true,
  disqualifyOnMisconduct: true,
  provisionalThresholdPct: 80,
  notes: 'Confirm official Latin Honors eligibility, residency, and minimum load rules with the SLSU Registrar.',
};

export const STORAGE_KEYS = {
  legacy: 'slsu-cpe-v1',
  accounts: 'slsu-acc-v1',
  guest: 'slsu-guest-v1',
  theme: 'slsu-theme',
} as const;

export const AI_TOPICS = [
  'C & C++ Programming',
  'Calculus',
  'Differential Equations',
  'Digital Logic',
  'Computer Architecture',
  'Electronics & Circuits',
  'Embedded Systems',
  'Engineering Mathematics',
  'General CpE Study Help',
] as const;

export const AI_MODES = [
  'Concept explanation',
  'Practice problems',
  'Programming assistance',
  'Step-by-step tutorial',
  'Quiz generation',
  'Study recommendations',
] as const;

export function createDefaultFinance(): FinanceState {
  return {
    currency: 'PHP',
    allowance: {
      daily: 0,
      weekly: 0,
      monthly: 0,
    },
    monthlyBudgets: {
      'School expenses': 0,
      'Project expenses': 0,
      Transportation: 0,
      Food: 0,
      'Academic materials': 0,
      Other: 0,
    },
    expenses: [],
    savingsGoals: [],
  };
}

export function createDefaultState(): AppState {
  return {
    schemaVersion: 2,
    s: {},
    customCourses: [],
    goal: 'Cum Laude',
    mis: false,
    tr: false,
    dl: {},
    pick: {},
    feel: {
      Programming: 'Okay',
      Math: 'Okay',
      Hardware: 'Okay',
      Science: 'Okay',
      'GE & Languages': 'Okay',
      PE: 'Okay',
      'Engineering & Research': 'Okay',
    },
    tasks: [],
    hi: {},
    xp: 0,
    method: 'grade',
    currentCourses: [],
    difficulty: {},
    simGrades: {},
    honorsConfig: JSON.parse(JSON.stringify(DEFAULT_HONORS_CONFIG)) as HonorsConfig,
    corequisites: {},
    schedule: [],
    academicYears: {},
    studySessions: [],
    studyGoals: {
      dailyMinutes: 120,
      weeklyMinutes: 840,
      monthlyMinutes: 3600,
      focusMinutes: 25,
      shortBreakMinutes: 5,
      longBreakMinutes: 15,
    },
    scholarships: [],
    notificationPrefs: {
      examLeadDays: 7,
      deadlineLeadDays: 3,
      lowGradeThreshold: 2.5,
      scholarshipLeadDays: 14,
      enableLowGradeAlerts: true,
      enableHonorsRiskAlerts: true,
      enablePrerequisiteAlerts: true,
      enableScholarshipAlerts: true,
      enableMilestoneAlerts: true,
    },
    notificationState: {
      readIds: [],
      dismissedIds: [],
      history: [],
    },
    milestones: [],
    profile: {},
    backups: [],
    finance: createDefaultFinance(),
    aiHistory: [],
    isDemoData: false,
    lastModified: new Date().toISOString(),
  };
}

export function getAllCourses(state?: Pick<AppState, 'customCourses'>): Course[] {
  const custom = Array.isArray(state?.customCourses) ? state.customCourses : [];
  return [...AUTHORITATIVE_COURSES, ...custom];
}

export function buildCourseMap(state?: Pick<AppState, 'customCourses'>): Record<string, Course> {
  const list = getAllCourses(state);
  return Object.fromEntries(list.map((c) => [c.k, c]));
}

export function localDateStr(date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export function createDemoState(): AppState {
  const base = createDefaultState();
  const offset = (days: number) => {
    const d = new Date();
    d.setDate(d.getDate() + days);
    return localDateStr(d);
  };
  return {
    ...base,
    isDemoData: true,
    s: {
      'GE-Sci 101': { o: '1.3' },
      'GE-Mat 101': { o: '1.5' },
      'Math 111': { ma: '91', me: '88', fa: '92', fe: '89', o: '' },
      'CPE 111': { o: '1.2' },
      'CPE 112L': {
        o: '1.1',
        items: [
          { f: 'ma', n: 'Lab 1: Flowcharts', e: 48, t: 50 },
          { f: 'me', n: 'Midterm Practical', e: 92, t: 100 },
        ],
      },
      'Chem 111': { o: '1.8' },
      'Chem 111L': { o: '1.5' },
      'PE 1': { o: '1.2' },
      'NSTP 111': { o: 'S' },
      'GE-SS 101': { o: '1.4' },
      'GE-Eng 101': { o: '1.3' },
      'CPE 121': { o: '1.6' },
      'Math 122': { o: '1.7' },
      'Phys 121': { o: '1.9' },
      'Phys 121L': { o: '1.5' },
      'CPE 122L': { o: '1.2' },
      'PE 2': { o: '1.1' },
      'NSTP 122': { o: 'S' },
      'Math 100': { o: '1.4' },
      'Math 101': { o: '1.5' },
      'GE-Eng 201': { o: '1.3' },
      'GE-SS 201': { o: '1.4' },
      'GE-SS 203': { o: '1.5' },
      'ES 211': { o: '1.6' },
      'ES 214L': { o: '1.3' },
      'Math 213': { o: '1.8' },
      'Math 224': { o: '1.7' },
      'CPE 211L': { o: '1.2' },
      'EE 211': { o: '2.1' },
      'EE 211L': { o: '1.6' },
      'PE 3': { o: '1.2' },
    },
    currentCourses: ['CPE 221', 'CPE 222', 'CPE 222L', 'EE 212', 'EE 212L', 'CPE 223', 'CPE 224', 'CPE 224L'],
    tasks: [
      {
        id: 1001,
        k: 'CPE 222',
        n: 'Software Design Architecture Midterm Exam',
        d: offset(4),
        time: '09:00',
        done: false,
        p: 'High',
        c: 'Exam',
        note: 'Chapters 1–4, UML diagrams and SOLID principles.',
        link: '',
        rep: false,
        subs: [
          { n: 'Review class & sequence diagrams', d: true },
          { n: 'Practice design pattern prompts', d: false },
        ],
      },
      {
        id: 1002,
        k: 'EE 212L',
        n: 'Diode Clipper Lab Report',
        d: offset(2),
        time: '17:00',
        done: false,
        p: 'High',
        c: 'Lab',
        note: 'Include oscilloscope waveform screenshots.',
        link: '',
        rep: false,
        subs: [],
      },
      {
        id: 1003,
        k: 'CPE 224L',
        n: '8086 String Reversal Exercise',
        d: offset(9),
        time: '23:59',
        done: false,
        p: 'Medium',
        c: 'Project',
        note: 'Test in EMU8086 before submitting.',
        link: '',
        rep: false,
        subs: [],
      },
    ],
    schedule: [
      { id: 'ds1', courseCode: 'CPE 222', type: 'Lecture', day: 'Mon', startTime: '08:00', endTime: '09:30', room: 'CpE 201', instructor: 'Engr. Santos', section: 'BSCpE-2A' },
      { id: 'ds2', courseCode: 'EE 212', type: 'Lecture', day: 'Mon', startTime: '10:00', endTime: '11:30', room: 'ECE 104', instructor: 'Engr. Reyes', section: 'BSCpE-2A' },
      { id: 'ds3', courseCode: 'CPE 222L', type: 'Laboratory', day: 'Tue', startTime: '13:00', endTime: '16:00', room: 'CompLab 2', instructor: 'Engr. Santos', section: 'BSCpE-2A' },
      { id: 'ds4', courseCode: 'CPE 223', type: 'Lecture', day: 'Wed', startTime: '09:00', endTime: '10:30', room: 'CpE 202', instructor: 'Engr. Lim', section: 'BSCpE-2A' },
      { id: 'ds5', courseCode: 'EE 212L', type: 'Laboratory', day: 'Thu', startTime: '13:00', endTime: '16:00', room: 'ElecLab 1', instructor: 'Engr. Reyes', section: 'BSCpE-2A' },
      { id: 'ds6', courseCode: 'CPE 224', type: 'Lecture', day: 'Fri', startTime: '10:00', endTime: '11:30', room: 'CpE 203', instructor: 'Engr. Cruz', section: 'BSCpE-2A' },
    ],
    studySessions: [
      { id: 'ss1', courseCode: 'CPE 222', date: offset(-3), startedAt: new Date().toISOString(), durationMinutes: 50, kind: 'Focus' },
      { id: 'ss2', courseCode: 'EE 212', date: offset(-2), startedAt: new Date().toISOString(), durationMinutes: 75, kind: 'Focus' },
      { id: 'ss3', courseCode: 'CPE 221', date: offset(-1), startedAt: new Date().toISOString(), durationMinutes: 45, kind: 'Focus' },
      { id: 'ss4', courseCode: 'CPE 224', date: offset(0), startedAt: new Date().toISOString(), durationMinutes: 25, kind: 'Focus' },
      { id: 'ss5', courseCode: 'EE 211', date: offset(-4), startedAt: new Date().toISOString(), durationMinutes: 60, kind: 'Focus' },
      { id: 'ss6', courseCode: 'CPE 222', date: offset(-10), startedAt: new Date().toISOString(), durationMinutes: 90, kind: 'Focus' },
      { id: 'ss7', courseCode: 'Math 213', date: offset(-18), startedAt: new Date().toISOString(), durationMinutes: 60, kind: 'Focus' },
    ],
    scholarships: [
      {
        id: 'sch-sample-1',
        name: 'Sample Academic Merit Tracker',
        provider: 'Enter your official scholarship provider',
        requirements: 'Replace with your official scholarship guidelines.',
        minGwa: '1.75',
        deadline: offset(12),
        applicationStatus: 'Planning',
        renewalStatus: 'Pending',
        notes: 'Sample entry for preview only — edit or delete freely.',
        documents: [
          { id: 'd1', label: 'Certified True Copy of Grades', done: false },
          { id: 'd2', label: 'Certificate of Registration', done: true },
        ],
      },
    ],
    milestones: [
      { id: 'm1', title: 'Complete 2nd Year Summer Prerequisites', targetDate: offset(90), done: false },
    ],
    academicYears: {
      'Y1 Sem 1': '2024-2025',
      'Y1 Sem 2': '2024-2025',
      'Y1 Summer': '2024-2025',
      'Y2 Sem 1': '2025-2026',
      'Y2 Sem 2': '2025-2026',
    },
    finance: {
      currency: 'PHP',
      allowance: { daily: 250, weekly: 1250, monthly: 5000 },
      monthlyBudgets: {
        'School expenses': 1000,
        'Project expenses': 1200,
        Transportation: 800,
        Food: 2000,
        'Academic materials': 500,
        Other: 400,
      },
      expenses: [
        { id: 'exp-1', date: offset(-1), category: 'Food', description: 'Campus lunch & snacks', amount: 145, paymentMethod: 'Cash' },
        { id: 'exp-2', date: offset(-2), category: 'Transportation', description: 'Commute round-trip', amount: 70, paymentMethod: 'Cash' },
        { id: 'exp-3', date: offset(-3), category: 'Project expenses', description: 'Breadboard jumper wires & 1N4007 diodes', amount: 320, courseCode: 'EE 212L', paymentMethod: 'Cash' },
        { id: 'exp-4', date: offset(-5), category: 'Academic materials', description: 'Lab manual photocopying', amount: 185, courseCode: 'CPE 222L', paymentMethod: 'GCash' },
        { id: 'exp-5', date: offset(-12), category: 'School expenses', description: 'Org membership & lab locker fee', amount: 450, paymentMethod: 'Cash' },
      ],
      savingsGoals: [
        { id: 'sg-1', name: 'Laptop Upgrade Fund', kind: 'Laptop', targetAmount: 42000, savedAmount: 14500, targetDate: offset(240), note: 'Target: 16GB RAM for CAD, Vivado & Docker.' },
        { id: 'sg-2', name: 'Microcontroller & Sensor Kit', kind: 'Hardware Project', targetAmount: 4500, savedAmount: 2100, targetDate: offset(60), note: 'ESP32, logic analyzer & breadboard kit.' },
      ],
    },
  };
}
