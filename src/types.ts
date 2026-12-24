export type TermKey =
  | 'Y1 Sem 1'
  | 'Y1 Sem 2'
  | 'Y1 Summer'
  | 'Y2 Sem 1'
  | 'Y2 Sem 2'
  | 'Y2 Summer'
  | 'Y3 Sem 1'
  | 'Y3 Sem 2'
  | 'Y4 Sem 1'
  | 'Y4 Sem 2';

export type CourseCategory = 'GE' | 'Math' | 'Major' | 'Basic' | 'Non-GWA';

export type AnalyticsCategory =
  | 'Mathematics'
  | 'Programming'
  | 'Computer Engineering'
  | 'General Education'
  | 'Science'
  | 'Laboratory';

export type TrackKey =
  | 'Programming'
  | 'Math'
  | 'Hardware'
  | 'Science'
  | 'GE & Languages'
  | 'PE'
  | 'Engineering & Research'
  | '';

export type Feeling = 'Confident' | 'Okay' | 'Struggling';

export interface Course {
  t: TermKey;
  k: string;
  n: string;
  cat: CourseCategory;
  cu: number;
  r: TrackKey;
  isCustom?: boolean;
}

export type ScoreField = 'ma' | 'me' | 'fa' | 'fe';

export interface ScoreLedgerItem {
  f: ScoreField;
  n: string;
  e: number;
  t: number;
}

export interface RetakeEntry {
  g: number;
  term?: string;
  note?: string;
}

export interface CourseRecord {
  ma?: string;
  me?: string;
  fa?: string;
  fe?: string;
  tw?: string;
  mg?: string;
  fg?: string;
  o?: string;
  incDate?: string;
  items?: ScoreLedgerItem[];
  tries?: RetakeEntry[];
  instructor?: string;
  room?: string;
  section?: string;
  note?: string;
}

export interface CustomScaleRow {
  minPct: number;
  midtermGrade: number;
  finalGrade: number;
}

export interface Subtask {
  n: string;
  d: boolean;
}

export interface TaskItem {
  id: number | string;
  k: string;
  n: string;
  d: string;
  time?: string;
  done: boolean;
  p: 'High' | 'Medium' | 'Low';
  c: string;
  note?: string;
  link?: string;
  rep?: boolean;
  subs: Subtask[];
}

export interface ScheduleSlot {
  id: string;
  courseCode: string;
  type: 'Lecture' | 'Laboratory' | 'Recitation' | 'Seminar';
  day: 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat' | 'Sun';
  startTime: string;
  endTime: string;
  room: string;
  instructor: string;
  section: string;
}

export interface StudySession {
  id: string;
  courseCode: string;
  date: string;
  startedAt: string;
  durationMinutes: number;
  kind: 'Focus' | 'Short Break' | 'Long Break' | 'Review';
  notes?: string;
}

export interface StudyGoals {
  dailyMinutes: number;
  weeklyMinutes: number;
  monthlyMinutes?: number;
  focusMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
}

export interface ScholarshipDoc {
  id: string;
  label: string;
  done: boolean;
}

export interface Scholarship {
  id: string;
  name: string;
  provider: string;
  requirements: string;
  minGwa: string;
  deadline: string;
  applicationStatus: 'Planning' | 'Submitted' | 'Awarded' | 'Waitlisted' | 'Declined';
  renewalStatus: 'Pending' | 'Renewed' | 'At Risk' | 'N/A';
  notes: string;
  documents: ScholarshipDoc[];
}

export interface Milestone {
  id: string;
  title: string;
  targetDate: string;
  done: boolean;
  note?: string;
}

export interface HonorsRule {
  name: 'Summa Cum Laude' | 'Magna Cum Laude' | 'Cum Laude' | string;
  maxGwa: number;
}

export interface HonorsConfig {
  rules: HonorsRule[];
  disqualifyOnFive: boolean;
  disqualifyOnPastFive: boolean;
  disqualifyOnMisconduct: boolean;
  provisionalThresholdPct: number;
  notes: string;
}

export interface NotificationPrefs {
  examLeadDays: number;
  deadlineLeadDays: number;
  lowGradeThreshold: number;
  scholarshipLeadDays: number;
  enableLowGradeAlerts: boolean;
  enableHonorsRiskAlerts: boolean;
  enablePrerequisiteAlerts: boolean;
  enableScholarshipAlerts: boolean;
  enableMilestoneAlerts: boolean;
}

export interface NotificationHistoryEntry {
  id: string;
  title: string;
  body: string;
  category: string;
  severity: 'info' | 'warn' | 'bad' | 'ok';
  timestamp: string;
  action?: 'read' | 'dismissed' | 'restored';
}

export interface NotificationState {
  readIds: string[];
  dismissedIds: string[];
  history: NotificationHistoryEntry[];
}

export interface BackupSnapshot {
  id: string;
  label: string;
  createdAt: string;
  kind?: 'manual' | 'auto' | 'pre-restore';
  summary?: {
    gradedCount: number;
    earnedUnits: number;
    gwa: number | null;
  };
  data: string;
}

export interface StudentProfile {
  fullName?: string;
  studentId?: string;
  yearLevel?: string;
  section?: string;
  campus?: string;
  email?: string;
  adviser?: string;
}

export interface DeansListEntry {
  regularLoad?: boolean;
  noMisconduct?: boolean;
  annexB?: boolean;
  annexC?: boolean;
  note?: string;
}

export type ExpenseCategory =
  | 'School expenses'
  | 'Project expenses'
  | 'Transportation'
  | 'Food'
  | 'Academic materials'
  | 'Other';

export interface FinanceExpense {
  id: string;
  date: string;
  category: ExpenseCategory;
  description: string;
  amount: number;
  courseCode?: string;
  paymentMethod?: 'Cash' | 'GCash' | 'Bank' | 'Other';
}

export interface SavingsGoal {
  id: string;
  name: string;
  kind: 'Laptop' | 'Hardware Project' | 'Tuition / Fees' | 'Books / Tools' | 'Emergency' | 'Other';
  targetAmount: number;
  savedAmount: number;
  targetDate?: string;
  note?: string;
}

export interface FinanceAllowance {
  daily: number;
  weekly: number;
  monthly: number;
}

export interface FinanceState {
  currency: string;
  allowance: FinanceAllowance;
  monthlyBudgets: Record<ExpenseCategory, number>;
  expenses: FinanceExpense[];
  savingsGoals: SavingsGoal[];
}

export interface AiChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  topic: string;
  mode: string;
  timestamp: string;
}

export interface AppState {
  schemaVersion: number;
  s: Record<string, CourseRecord>;
  customCourses: Course[];
  goal: string;
  mis: boolean;
  tr: boolean;
  dl: Record<string, DeansListEntry>;
  pick: Record<string, string>;
  feel: Record<string, Feeling>;
  tasks: TaskItem[];
  hi: Record<string, number>;
  xp: number;
  method: 'grade' | 'pct';
  customScale?: CustomScaleRow[];
  currentCourses: string[];
  difficulty: Record<string, number>;
  simGrades: Record<string, string>;
  honorsConfig: HonorsConfig;
  corequisites: Record<string, string[]>;
  schedule: ScheduleSlot[];
  academicYears: Record<string, string>;
  studySessions: StudySession[];
  studyGoals: StudyGoals;
  scholarships: Scholarship[];
  notificationPrefs: NotificationPrefs;
  notificationState: NotificationState;
  milestones: Milestone[];
  profile: StudentProfile;
  backups: BackupSnapshot[];
  finance: FinanceState;
  aiHistory: AiChatMessage[];
  isDemoData: boolean;
  lastModified?: string;
}

export interface ComputedCourse extends Course {
  s: CourseRecord;
  m: number | null;
  f: number | null;
  avg: number | null;
  g: number | string;
  u: number;
  past: number;
  mg: number | string;
  fg: number | string;
  open: boolean;
  pass: boolean;
  fail: boolean;
  isLab: boolean;
  analyticsCategory: AnalyticsCategory;
  yearLevel: string;
  semesterLabel: string;
  hasLedgerOverride: Record<ScoreField, boolean>;
  hasSavedTarget: boolean;
  hasSavedSimulation: boolean;
}

export interface AcademicSummary {
  courses: ComputedCourse[];
  totalUnits: number;
  gradedUnits: number;
  earnedUnits: number;
  remainingUnits: number;
  qualityPoints: number;
  gwa: number | null;
  passedCount: number;
  failedCount: number;
  openCount: number;
  completionPct: number;
  provisional: boolean;
  incCount: number;
  lapsedIncCount: number;
}

export interface IntegrityIssue {
  severity: 'error' | 'warn' | 'info';
  code: string;
  category: 'Curriculum' | 'Grades' | 'Prerequisites' | 'Schedule & Tasks' | 'Finance' | 'Storage';
  message: string;
  recommendation: string;
  courseCode?: string;
}

export interface AlertItem {
  id: string;
  severity: 'bad' | 'warn' | 'info' | 'ok';
  category: 'Deadline' | 'Exam' | 'Grade Risk' | 'Honors' | 'Prerequisites' | 'INC Lapse' | 'Scholarship' | 'Milestone';
  title: string;
  body: string;
  targetRoute: RouteId;
  courseCode?: string;
}

export type RouteId =
  | 'dashboard'
  | 'grades'
  | 'honors'
  | 'analytics'
  | 'curriculum'
  | 'schedule'
  | 'study'
  | 'finance'
  | 'assistant'
  | 'history'
  | 'scholarships'
  | 'notifications'
  | 'arcade'
  | 'settings';
