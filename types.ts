export type LetterGrade =
  | 'A+' | 'A' | 'A-'
  | 'B+' | 'B' | 'B-'
  | 'C+' | 'C' | 'C-'
  | 'D+' | 'D' | 'F';

export type ThresholdGrade = Exclude<LetterGrade, 'F'>;
export type Thresholds = Record<ThresholdGrade, number>;
export type GradingMode = 'absolute' | 'letter';
export type Distribution = Record<LetterGrade, number>;

/** Raw, user-editable course row. Numbers are kept as strings so typing feels natural. */
export interface Course {
  id: string;
  name: string;
  credits: string;
  marks: string;
  letter: LetterGrade | '';
}

export type CourseStatus = 'empty' | 'incomplete' | 'invalid' | 'valid';

export interface CourseErrors {
  name?: string;
  credits?: string;
  marks?: string;
  letter?: string;
}

export interface CourseResult {
  id: string;
  name: string;
  credits: number | null;
  marks: number | null;
  grade: LetterGrade | null;
  points: number | null;
  status: CourseStatus;
  errors: CourseErrors;
}

export interface SemesterStats {
  results: CourseResult[];
  valid: CourseResult[];
  totalCredits: number;
  qualityPoints: number;
  sgpa: number | null;
  best: CourseResult | null;
  worst: CourseResult | null;
  distribution: Distribution;
  incompleteCount: number;
  invalidCount: number;
  duplicates: string[];
}

export interface Baseline {
  cgpa: string;
  credits: string;
}

export interface Aggregate {
  credits: number;
  qualityPoints: number;
  cgpa: number | null;
}

export interface SavedSemester {
  id: string;
  name: string;
  savedAt: number;
  kind: 'courses' | 'summary';
  courses?: Course[];
  mode?: GradingMode;
  thresholds?: Thresholds;
  summarySgpa?: number;
  summaryCredits?: number;
}

export interface SemesterRecord {
  id: string;
  name: string;
  savedAt: number;
  kind: 'courses' | 'summary';
  sgpa: number | null;
  credits: number;
  qualityPoints: number;
  courseCount: number;
  distribution: Distribution;
  stats?: SemesterStats;
}

export interface Stash {
  mode: GradingMode;
  thresholds: Thresholds;
  courses: Course[];
  semesterName: string;
}

export interface PersistedState {
  mode: GradingMode;
  thresholds: Thresholds;
  courses: Course[];
  baseline: Baseline;
  semesters: SavedSemester[];
  semesterName: string;
  editingId: string | null;
  stash: Stash | null;
}
