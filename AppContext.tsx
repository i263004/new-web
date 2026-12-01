import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type {
  Aggregate, Baseline, Course, GradingMode, PersistedState, SavedSemester, SemesterRecord, SemesterStats, Thresholds,
} from '../types';
import {
  DEFAULT_THRESHOLDS, checkBaseline, combineCgpa, computeSemester, emptyDistribution, makeAggregate, validateThresholds,
  type BaselineCheck,
} from '../lib/grading';
import { clearStorage, loadState, saveState } from '../lib/storage';

const uid = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2) + Date.now().toString(36);

export const blankCourse = (): Course => ({ id: uid(), name: '', credits: '', marks: '', letter: '' });
const blankCourses = (n: number) => Array.from({ length: n }, blankCourse);

const initial = (): PersistedState => {
  const loaded = loadState();
  if (loaded) {
    return { ...loaded, courses: loaded.courses.length ? loaded.courses : blankCourses(5) };
  }
  return {
    mode: 'absolute', thresholds: { ...DEFAULT_THRESHOLDS }, courses: blankCourses(5),
    baseline: { cgpa: '', credits: '' }, semesters: [], semesterName: '', editingId: null, stash: null,
  };
};

export interface ActionResult { ok: boolean; error?: string }

export interface AppApi extends PersistedState {
  current: SemesterStats;
  records: SemesterRecord[];
  baselineCheck: BaselineCheck;
  base: Aggregate;
  overall: Aggregate;
  projected: Aggregate | null;
  storageOk: boolean;
  setMode: (m: GradingMode) => void;
  applyThresholds: (t: Thresholds) => ActionResult;
  resetThresholds: () => void;
  addCourse: () => void;
  removeCourse: (id: string) => void;
  updateCourse: (id: string, patch: Partial<Course>) => void;
  setCourseCount: (n: number) => void;
  resetCalculator: () => void;
  setBaseline: (b: Baseline) => void;
  setSemesterName: (n: string) => void;
  saveSemester: (name: string) => ActionResult;
  startEditing: (id: string) => ActionResult;
  cancelEditing: () => void;
  deleteSemester: (id: string) => void;
  upsertSummary: (id: string | null, name: string, sgpa: string, credits: string) => ActionResult;
  clearAll: () => void;
}

const Ctx = createContext<AppApi | null>(null);

export function useApp(): AppApi {
  const v = useContext(Ctx);
  if (!v) throw new Error('useApp must be used inside <AppProvider>');
  return v;
}

function resolve(s: SavedSemester): SemesterRecord {
  if (s.kind === 'summary') {
    const credits = s.summaryCredits ?? 0;
    return {
      id: s.id, name: s.name, savedAt: s.savedAt, kind: 'summary', sgpa: s.summarySgpa ?? null, credits,
      qualityPoints: (s.summarySgpa ?? 0) * credits, courseCount: 0, distribution: emptyDistribution(),
    };
  }
  const stats = computeSemester(s.courses ?? [], s.mode ?? 'absolute', s.thresholds ?? DEFAULT_THRESHOLDS);
  return {
    id: s.id, name: s.name, savedAt: s.savedAt, kind: 'courses', sgpa: stats.sgpa, credits: stats.totalCredits,
    qualityPoints: stats.qualityPoints, courseCount: stats.valid.length, distribution: stats.distribution, stats,
  };
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<PersistedState>(initial);
  const [storageOk, setStorageOk] = useState(true);

  useEffect(() => { setStorageOk(saveState(state)); }, [state]);

  const patch = useCallback((p: Partial<PersistedState>) => setState((s) => ({ ...s, ...p })), []);

  const current = useMemo(() => computeSemester(state.courses, state.mode, state.thresholds), [state.courses, state.mode, state.thresholds]);
  const records = useMemo(() => state.semesters.map(resolve), [state.semesters]);
  const baselineCheck = useMemo(() => checkBaseline(state.baseline), [state.baseline]);

  const sum = (rs: SemesterRecord[]) =>
    makeAggregate(
      baselineCheck.credits + rs.reduce((a, r) => a + r.credits, 0),
      baselineCheck.cgpa * baselineCheck.credits + rs.reduce((a, r) => a + r.qualityPoints, 0),
    );

  const overall = useMemo(() => sum(records), [records, baselineCheck]); // eslint-disable-line react-hooks/exhaustive-deps
  const base = useMemo(
    () => sum(records.filter((r) => r.id !== state.editingId)),
    [records, baselineCheck, state.editingId], // eslint-disable-line react-hooks/exhaustive-deps
  );
  const projected = useMemo<Aggregate | null>(() => {
    if (!current.valid.length) return null;
    const credits = base.credits + current.totalCredits;
    const qp = base.qualityPoints + current.qualityPoints;
    return { credits, qualityPoints: qp, cgpa: combineCgpa(base.cgpa ?? 0, base.credits, current.qualityPoints, current.totalCredits) };
  }, [base, current]);

  const api: AppApi = {
    ...state, current, records, baselineCheck, base, overall, projected, storageOk,

    setMode: (mode) => patch({ mode }),

    applyThresholds: (t) => {
      const err = validateThresholds(t);
      if (err) return { ok: false, error: err };
      patch({ thresholds: { ...t } });
      return { ok: true };
    },
    resetThresholds: () => patch({ thresholds: { ...DEFAULT_THRESHOLDS } }),

    addCourse: () => setState((s) => ({ ...s, courses: [...s.courses, blankCourse()] })),
    removeCourse: (id) =>
      setState((s) => {
        const next = s.courses.filter((c) => c.id !== id);
        return { ...s, courses: next.length ? next : blankCourses(1) };
      }),
    updateCourse: (id, p) => setState((s) => ({ ...s, courses: s.courses.map((c) => (c.id === id ? { ...c, ...p } : c)) })),
    setCourseCount: (n) =>
      setState((s) => {
        const target = Math.max(1, Math.min(60, Math.floor(n)));
        if (target === s.courses.length) return s;
        if (target > s.courses.length) return { ...s, courses: [...s.courses, ...blankCourses(target - s.courses.length)] };
        return { ...s, courses: s.courses.slice(0, target) };
      }),
    resetCalculator: () => patch({ courses: blankCourses(5), semesterName: '' }),

    setBaseline: (baseline) => patch({ baseline }),
    setSemesterName: (semesterName) => patch({ semesterName }),

    saveSemester: (rawName) => {
      const name = rawName.trim();
      if (!name) return { ok: false, error: 'Give this semester a name.' };
      if (name.length > 40) return { ok: false, error: 'Semester name must be 40 characters or fewer.' };
      if (state.semesters.some((s) => s.id !== state.editingId && s.name.toLowerCase() === name.toLowerCase())) {
        return { ok: false, error: `A saved semester named “${name}” already exists.` };
      }
      if (!current.valid.length) return { ok: false, error: 'Add at least one complete subject before saving.' };
      if (current.incompleteCount + current.invalidCount > 0) {
        return { ok: false, error: 'Fix or remove incomplete / invalid subjects before saving.' };
      }
      if (current.duplicates.length) {
        return { ok: false, error: `Duplicate subject names: ${current.duplicates.join(', ')}. Rename or remove them.` };
      }
      const keep = state.courses.filter((c, i) => current.results[i].status === 'valid');
      const existing = state.semesters.find((s) => s.id === state.editingId);
      const saved: SavedSemester = {
        id: existing?.id ?? uid(), name, savedAt: existing?.savedAt ?? Date.now(), kind: 'courses',
        courses: keep, mode: state.mode, thresholds: { ...state.thresholds },
      };
      setState((s) => ({
        ...s,
        semesters: existing ? s.semesters.map((x) => (x.id === existing.id ? saved : x)) : [...s.semesters, saved],
        courses: blankCourses(5), semesterName: '', editingId: null, stash: null,
        ...(s.stash && existing ? { mode: s.stash.mode, thresholds: s.stash.thresholds } : {}),
      }));
      return { ok: true };
    },

    startEditing: (id) => {
      const sem = state.semesters.find((s) => s.id === id);
      if (!sem || sem.kind !== 'courses') return { ok: false, error: 'This semester has no course records to edit.' };
      setState((s) => ({
        ...s,
        stash: s.editingId ? s.stash : { mode: s.mode, thresholds: s.thresholds, courses: s.courses, semesterName: s.semesterName },
        editingId: id, mode: sem.mode ?? 'absolute', thresholds: { ...(sem.thresholds ?? DEFAULT_THRESHOLDS) },
        courses: (sem.courses ?? []).map((c) => ({ ...c, id: uid() })), semesterName: sem.name,
      }));
      return { ok: true };
    },
    cancelEditing: () =>
      setState((s) => ({
        ...s, editingId: null, stash: null,
        ...(s.stash ?? { mode: s.mode, thresholds: s.thresholds, courses: blankCourses(5), semesterName: '' }),
      })),
    deleteSemester: (id) =>
      setState((s) => {
        const wasEditing = s.editingId === id;
        return {
          ...s, semesters: s.semesters.filter((x) => x.id !== id),
          ...(wasEditing ? { editingId: null, stash: null, ...(s.stash ?? {}) } : {}),
        };
      }),

    upsertSummary: (id, rawName, sgpaRaw, creditsRaw) => {
      const name = rawName.trim();
      const sgpa = Number(sgpaRaw), credits = Number(creditsRaw);
      if (!name) return { ok: false, error: 'Enter a semester name.' };
      if (name.length > 40) return { ok: false, error: 'Semester name must be 40 characters or fewer.' };
      if (sgpaRaw.trim() === '' || !Number.isFinite(sgpa) || sgpa < 0 || sgpa > 4) return { ok: false, error: 'SGPA must be between 0.00 and 4.00.' };
      if (creditsRaw.trim() === '' || !Number.isFinite(credits) || credits <= 0) return { ok: false, error: 'Credit hours must be above 0.' };
      if (credits > 40) return { ok: false, error: 'Credit hours for one semester must be 40 or fewer.' };
      if (state.semesters.some((s) => s.id !== id && s.name.toLowerCase() === name.toLowerCase())) {
        return { ok: false, error: `A saved semester named “${name}” already exists.` };
      }
      const entry: SavedSemester = {
        id: id ?? uid(), name, savedAt: Date.now(), kind: 'summary', summarySgpa: sgpa, summaryCredits: credits,
      };
      setState((s) => ({
        ...s, semesters: id ? s.semesters.map((x) => (x.id === id ? { ...entry, savedAt: x.savedAt } : x)) : [...s.semesters, entry],
      }));
      return { ok: true };
    },

    clearAll: () => {
      clearStorage();
      setState({
        mode: 'absolute', thresholds: { ...DEFAULT_THRESHOLDS }, courses: blankCourses(5),
        baseline: { cgpa: '', credits: '' }, semesters: [], semesterName: '', editingId: null, stash: null,
      });
    },
  };

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}
