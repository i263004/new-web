import type {
  Aggregate,
  Baseline,
  Course,
  CourseErrors,
  CourseResult,
  Distribution,
  GradingMode,
  LetterGrade,
  SemesterStats,
  ThresholdGrade,
  Thresholds,
} from '../types';

export const LETTER_GRADES: LetterGrade[] = ['A+', 'A', 'A-', 'B+', 'B', 'B-', 'C+', 'C', 'C-', 'D+', 'D', 'F'];
export const THRESHOLD_GRADES: ThresholdGrade[] = LETTER_GRADES.filter(
  (g): g is ThresholdGrade => g !== 'F',
);

export const GRADE_POINTS: Record<LetterGrade, number> = {
  'A+': 4.0, A: 4.0, 'A-': 3.67,
  'B+': 3.33, B: 3.0, 'B-': 2.67,
  'C+': 2.33, C: 2.0, 'C-': 1.67,
  'D+': 1.33, D: 1.0, F: 0.0,
};

export const DEFAULT_THRESHOLDS: Thresholds = {
  'A+': 90, A: 86, 'A-': 82,
  'B+': 78, B: 74, 'B-': 70,
  'C+': 66, C: 62, 'C-': 58,
  'D+': 54, D: 50,
};

export const MAX_CREDITS = 6;
export const MAX_PRIOR_CREDITS = 250;

export const emptyDistribution = (): Distribution =>
  LETTER_GRADES.reduce((acc, g) => ({ ...acc, [g]: 0 }), {} as Distribution);

export function parseNum(s: string): number | null {
  const t = s.trim();
  if (t === '') return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}

/* ------------------------------------------------------------------ thresholds */

export function validateThresholds(t: Thresholds): string | null {
  for (const g of THRESHOLD_GRADES) {
    const v = t[g];
    if (typeof v !== 'number' || !Number.isInteger(v) || v < 1 || v > 100) {
      return `${g} minimum must be a whole number between 1 and 100.`;
    }
  }
  for (let i = 1; i < THRESHOLD_GRADES.length; i++) {
    const hi = THRESHOLD_GRADES[i - 1];
    const lo = THRESHOLD_GRADES[i];
    if (t[lo] >= t[hi]) return `${lo} minimum (${t[lo]}) must be lower than ${hi} minimum (${t[hi]}).`;
  }
  return null;
}

/** Marks are rounded to the nearest whole number before a grade is assigned. */
export function gradeFromMarks(marks: number, t: Thresholds): LetterGrade {
  const rounded = Math.round(marks);
  for (const g of THRESHOLD_GRADES) if (rounded >= t[g]) return g;
  return 'F';
}

/** Inclusive [min, max] percentage range of every grade for display. */
export function gradeRanges(t: Thresholds): { grade: LetterGrade; min: number; max: number }[] {
  return LETTER_GRADES.map((g, i) => {
    const min = g === 'F' ? 0 : t[g as ThresholdGrade];
    const max = i === 0 ? 100 : t[LETTER_GRADES[i - 1] as ThresholdGrade] - 1;
    return { grade: g, min, max };
  });
}

/* ------------------------------------------------------------------ courses */

export function evaluateCourse(c: Course, mode: GradingMode, t: Thresholds): CourseResult {
  const name = c.name.trim();
  const creditsRaw = c.credits.trim();
  const marksRaw = c.marks.trim();
  const gradeInputEmpty = mode === 'absolute' ? marksRaw === '' : c.letter === '';

  const base: CourseResult = {
    id: c.id, name, credits: null, marks: null, grade: null, points: null, status: 'empty', errors: {},
  };
  if (!name && creditsRaw === '' && gradeInputEmpty) return base;

  const errors: CourseErrors = {};
  let hardInvalid = false;

  if (!name) errors.name = 'Enter a subject name.';

  const credits = parseNum(creditsRaw);
  if (creditsRaw === '') errors.credits = 'Enter credit hours.';
  else if (credits === null) { errors.credits = 'Enter a valid number.'; hardInvalid = true; }
  else if (credits < 0) { errors.credits = 'Cannot be negative.'; hardInvalid = true; }
  else if (credits === 0) { errors.credits = 'Must be above 0.'; hardInvalid = true; }
  else if (credits > MAX_CREDITS) { errors.credits = `Max ${MAX_CREDITS} credit hours.`; hardInvalid = true; }

  let marks: number | null = null;
  if (mode === 'absolute') {
    marks = parseNum(marksRaw);
    if (marksRaw === '') errors.marks = 'Enter marks.';
    else if (marks === null) { errors.marks = 'Enter a valid number.'; hardInvalid = true; }
    else if (marks < 0 || marks > 100) { errors.marks = 'Marks must be 0–100.'; hardInvalid = true; }
  } else if (c.letter === '') {
    errors.letter = 'Select a grade.';
  }

  const ok = Object.keys(errors).length === 0;
  let grade: LetterGrade | null = null;
  if (ok) grade = mode === 'absolute' ? gradeFromMarks(marks as number, t) : (c.letter as LetterGrade);

  return {
    ...base,
    credits: ok ? credits : null,
    marks: mode === 'absolute' ? marks : null,
    grade,
    points: grade ? GRADE_POINTS[grade] : null,
    status: ok ? 'valid' : hardInvalid ? 'invalid' : 'incomplete',
    errors,
  };
}

export function computeSemester(courses: Course[], mode: GradingMode, t: Thresholds): SemesterStats {
  const results = courses.map((c) => evaluateCourse(c, mode, t));
  const valid = results.filter((r) => r.status === 'valid');
  const totalCredits = valid.reduce((s, r) => s + (r.credits as number), 0);
  const qualityPoints = valid.reduce((s, r) => s + (r.credits as number) * (r.points as number), 0);

  const distribution = emptyDistribution();
  valid.forEach((r) => { distribution[r.grade as LetterGrade] += 1; });

  const ranked = [...valid].sort(
    (a, b) => (b.points as number) - (a.points as number) || (b.marks ?? 0) - (a.marks ?? 0),
  );

  const seen = new Map<string, number>();
  results.forEach((r) => {
    if (r.name) seen.set(r.name.toLowerCase(), (seen.get(r.name.toLowerCase()) ?? 0) + 1);
  });
  const duplicates = [...seen.entries()].filter(([, n]) => n > 1).map(([k]) => k);

  return {
    results,
    valid,
    totalCredits,
    qualityPoints,
    sgpa: totalCredits > 0 ? qualityPoints / totalCredits : null,
    best: ranked[0] ?? null,
    worst: ranked.length > 1 ? ranked[ranked.length - 1] : null,
    distribution,
    incompleteCount: results.filter((r) => r.status === 'incomplete').length,
    invalidCount: results.filter((r) => r.status === 'invalid').length,
    duplicates,
  };
}

/* ------------------------------------------------------------------ cumulative */

export interface BaselineCheck {
  cgpa: number;
  credits: number;
  errors: { cgpa?: string; credits?: string };
  ok: boolean;
}

export function checkBaseline(b: Baseline): BaselineCheck {
  const errors: BaselineCheck['errors'] = {};
  const cRaw = b.cgpa.trim();
  const crRaw = b.credits.trim();
  const cgpa = parseNum(cRaw);
  const credits = parseNum(crRaw);

  if (cRaw !== '') {
    if (cgpa === null) errors.cgpa = 'Enter a valid number.';
    else if (cgpa < 0 || cgpa > 4) errors.cgpa = 'CGPA must be between 0.00 and 4.00.';
  }
  if (crRaw !== '') {
    if (credits === null) errors.credits = 'Enter a valid number.';
    else if (credits < 0) errors.credits = 'Cannot be negative.';
    else if (credits > MAX_PRIOR_CREDITS) errors.credits = `Must be ${MAX_PRIOR_CREDITS} or fewer.`;
  }
  if (!errors.credits && !errors.cgpa) {
    if (cRaw !== '' && crRaw === '') errors.credits = 'Enter your completed credit hours.';
    else if (cRaw === '' && credits !== null && credits > 0) errors.cgpa = 'Enter your previous CGPA.';
    else if (cRaw !== '' && credits === 0 && (cgpa as number) > 0) {
      errors.credits = 'Credit hours must be above 0 when a CGPA is entered.';
    }
  }
  const ok = !errors.cgpa && !errors.credits;
  return { cgpa: ok ? cgpa ?? 0 : 0, credits: ok ? credits ?? 0 : 0, errors, ok };
}

export const makeAggregate = (credits: number, qualityPoints: number): Aggregate => ({
  credits,
  qualityPoints,
  cgpa: credits > 0 ? qualityPoints / credits : null,
});

/** New CGPA = (prevCGPA × prevCredits + current quality points) / (prevCredits + current credits). */
export function combineCgpa(prevCgpa: number, prevCredits: number, qp: number, credits: number): number | null {
  const total = prevCredits + credits;
  return total > 0 ? (prevCgpa * prevCredits + qp) / total : null;
}

/* ------------------------------------------------------------------ target / required */

export type TargetStatus = 'already' | 'achievable' | 'impossible';

export function requiredSgpa(cgpa: number, credits: number, target: number, nextCredits: number) {
  const required = (target * (credits + nextCredits) - cgpa * credits) / nextCredits;
  const status: TargetStatus = required <= 1e-9 ? 'already' : required > 4 + 1e-9 ? 'impossible' : 'achievable';
  return { required, status, maxCgpa: (cgpa * credits + 4 * nextCredits) / (credits + nextCredits) };
}

/** Lowest letter grade whose grade points meet the need (A is preferred over A+ at 4.00). */
export function minGradeForPoints(needed: number): LetterGrade | null {
  if (needed <= 1e-9) return 'F';
  for (const g of [...LETTER_GRADES].reverse()) if (GRADE_POINTS[g] + 1e-9 >= needed) return g;
  return null;
}

export const minMarksFor = (g: LetterGrade, t: Thresholds): number => (g === 'F' ? 0 : t[g as ThresholdGrade]);

/** Grade needed in one course to reach a target SGPA, given the other courses. */
export function requiredGradeForSgpa(
  otherQualityPoints: number, otherCredits: number, courseCredits: number, targetSgpa: number,
) {
  const neededPoints = (targetSgpa * (otherCredits + courseCredits) - otherQualityPoints) / courseCredits;
  return { neededPoints, grade: minGradeForPoints(neededPoints) };
}

/** Score needed in remaining assessments to finish on a target percentage. */
export function requiredOnRemaining(earned: number, remainingWeight: number, targetPercent: number) {
  const needed = targetPercent - earned;
  const percentOfRemaining = (needed / remainingWeight) * 100;
  return {
    needed,
    percentOfRemaining,
    status: needed <= 0 ? ('already' as const) : percentOfRemaining > 100 + 1e-9 ? ('impossible' as const) : ('achievable' as const),
  };
}

export const f2 = (n: number | null | undefined): string => (n === null || n === undefined ? '—' : n.toFixed(2));
