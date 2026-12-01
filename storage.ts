import type { Baseline, Course, GradingMode, LetterGrade, PersistedState, SavedSemester, Stash, Thresholds } from '../types';
import { DEFAULT_THRESHOLDS, LETTER_GRADES, validateThresholds } from './grading';

const KEY = 'fast-gpa-pro:v1';

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const str = (x: unknown, max = 80): string => (typeof x === 'string' ? x.slice(0, max) : '');

function sanitizeCourse(x: unknown): Course | null {
  if (!isObj(x)) return null;
  const letter = LETTER_GRADES.includes(x.letter as LetterGrade) ? (x.letter as LetterGrade) : '';
  return {
    id: str(x.id, 64) || Math.random().toString(36).slice(2),
    name: str(x.name, 60), credits: str(x.credits, 8), marks: str(x.marks, 8), letter,
  };
}
const sanitizeCourses = (x: unknown): Course[] =>
  Array.isArray(x) ? x.map(sanitizeCourse).filter((c): c is Course => c !== null).slice(0, 60) : [];

function sanitizeThresholds(x: unknown): Thresholds {
  if (!isObj(x)) return { ...DEFAULT_THRESHOLDS };
  const t = { ...DEFAULT_THRESHOLDS };
  for (const k of Object.keys(t) as (keyof Thresholds)[]) if (typeof x[k] === 'number') t[k] = x[k] as number;
  return validateThresholds(t) === null ? t : { ...DEFAULT_THRESHOLDS };
}

const sanitizeMode = (x: unknown): GradingMode => (x === 'letter' ? 'letter' : 'absolute');

function sanitizeSemester(x: unknown): SavedSemester | null {
  if (!isObj(x)) return null;
  const kind = x.kind === 'summary' ? 'summary' : 'courses';
  const base = { id: str(x.id, 64), name: str(x.name, 40), savedAt: typeof x.savedAt === 'number' ? x.savedAt : Date.now() };
  if (!base.id || !base.name) return null;
  if (kind === 'summary') {
    const sg = x.summarySgpa, cr = x.summaryCredits;
    if (typeof sg !== 'number' || typeof cr !== 'number' || sg < 0 || sg > 4 || cr <= 0) return null;
    return { ...base, kind, summarySgpa: sg, summaryCredits: cr };
  }
  const courses = sanitizeCourses(x.courses);
  if (!courses.length) return null;
  return { ...base, kind, courses, mode: sanitizeMode(x.mode), thresholds: sanitizeThresholds(x.thresholds) };
}

function sanitizeStash(x: unknown): Stash | null {
  if (!isObj(x)) return null;
  return {
    mode: sanitizeMode(x.mode), thresholds: sanitizeThresholds(x.thresholds),
    courses: sanitizeCourses(x.courses), semesterName: str(x.semesterName, 40),
  };
}

export function loadState(): PersistedState | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const p: unknown = JSON.parse(raw);
    if (!isObj(p)) return null;
    const b = isObj(p.baseline) ? p.baseline : {};
    const baseline: Baseline = { cgpa: str(b.cgpa, 8), credits: str(b.credits, 8) };
    const semesters = Array.isArray(p.semesters)
      ? p.semesters.map(sanitizeSemester).filter((s): s is SavedSemester => s !== null)
      : [];
    const editingId = typeof p.editingId === 'string' && semesters.some((s) => s.id === p.editingId) ? p.editingId : null;
    return {
      mode: sanitizeMode(p.mode),
      thresholds: sanitizeThresholds(p.thresholds),
      courses: sanitizeCourses(p.courses),
      baseline, semesters,
      semesterName: str(p.semesterName, 40),
      editingId,
      stash: editingId ? sanitizeStash(p.stash) : null,
    };
  } catch {
    return null;
  }
}

/** Returns false when storage is unavailable or full so the UI can warn the user. */
export function saveState(s: PersistedState): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
    return true;
  } catch {
    return false;
  }
}

export function clearStorage(): void {
  try { localStorage.removeItem(KEY); } catch { /* ignore */ }
}
