import assert from 'node:assert/strict';
import {
  DEFAULT_THRESHOLDS, GRADE_POINTS, LETTER_GRADES, checkBaseline, combineCgpa, computeSemester, evaluateCourse,
  gradeFromMarks, gradeRanges, makeAggregate, minGradeForPoints, requiredGradeForSgpa, requiredOnRemaining,
  requiredSgpa, validateThresholds,
} from '../src/lib/grading';
import type { Course, Thresholds } from '../src/types';

let passed = 0;
const t = (name: string, fn: () => void) => { fn(); passed++; console.log('  ok  ' + name); };
const close = (a: number, b: number, eps = 1e-9) => assert.ok(Math.abs(a - b) < eps, `${a} !~ ${b}`);
const c = (name: string, credits: string, marks: string, letter: Course['letter'] = ''): Course =>
  ({ id: name || Math.random().toString(), name, credits, marks, letter });

const T = DEFAULT_THRESHOLDS;

t('grade point table', () => {
  assert.equal(GRADE_POINTS['A+'], 4); assert.equal(GRADE_POINTS['A-'], 3.67); assert.equal(GRADE_POINTS['D+'], 1.33);
  assert.equal(GRADE_POINTS.F, 0); assert.equal(LETTER_GRADES.length, 12);
});

t('every boundary maps to the specified letter', () => {
  const cases: [number, string][] = [
    [100, 'A+'], [90, 'A+'], [89, 'A'], [86, 'A'], [85, 'A-'], [82, 'A-'], [81, 'B+'], [78, 'B+'],
    [77, 'B'], [74, 'B'], [73, 'B-'], [70, 'B-'], [69, 'C+'], [66, 'C+'], [65, 'C'], [62, 'C'],
    [61, 'C-'], [58, 'C-'], [57, 'D+'], [54, 'D+'], [53, 'D'], [50, 'D'], [49, 'F'], [0, 'F'],
  ];
  for (const [m, g] of cases) assert.equal(gradeFromMarks(m, T), g, `${m} -> ${g}`);
});

t('marks are rounded to nearest integer first', () => {
  assert.equal(gradeFromMarks(89.5, T), 'A+');
  assert.equal(gradeFromMarks(89.4, T), 'A');
  assert.equal(gradeFromMarks(49.5, T), 'D');
  assert.equal(gradeFromMarks(49.49, T), 'F');
});

t('SGPA is credit weighted, not a simple average', () => {
  const s = computeSemester([c('Calc', '4', '95'), c('Lab', '1', '40'), c('PF', '3', '75')], 'absolute', T);
  // 4*4.00 + 1*0 + 3*3.00(B at 75) = 25 ; credits 8
  close(s.qualityPoints, 25); close(s.totalCredits, 8); close(s.sgpa as number, 25 / 8);
  assert.notEqual(Math.round((s.sgpa as number) * 100), Math.round(((4 + 0 + 3) / 3) * 100));
});

t('letter-grade mode', () => {
  const s = computeSemester([c('A', '3', '', 'A'), c('B', '3', '', 'B-')], 'letter', T);
  close(s.sgpa as number, (3 * 4 + 3 * 2.67) / 6);
});

t('validation: empty / invalid / incomplete rows', () => {
  assert.equal(evaluateCourse(c('', '', ''), 'absolute', T).status, 'empty');
  assert.equal(evaluateCourse(c('X', '', '80'), 'absolute', T).status, 'incomplete');
  const neg = evaluateCourse(c('X', '-3', '80'), 'absolute', T);
  assert.equal(neg.status, 'invalid'); assert.ok(neg.errors.credits);
  assert.equal(evaluateCourse(c('X', '0', '80'), 'absolute', T).status, 'invalid');
  assert.equal(evaluateCourse(c('X', '3', '101'), 'absolute', T).status, 'invalid');
  assert.equal(evaluateCourse(c('X', '3', '-1'), 'absolute', T).status, 'invalid');
  assert.equal(evaluateCourse(c('X', '3', 'abc'), 'absolute', T).status, 'invalid');
  assert.equal(evaluateCourse(c('', '3', '80'), 'absolute', T).status, 'incomplete');
  assert.equal(evaluateCourse(c('X', '3', '', ''), 'letter', T).status, 'incomplete');
  assert.equal(evaluateCourse(c('X', '3', '80'), 'absolute', T).status, 'valid');
});

t('zero total credits gives null SGPA, invalid rows are excluded', () => {
  const s = computeSemester([c('X', '0', '80'), c('', '', '')], 'absolute', T);
  assert.equal(s.sgpa, null); assert.equal(s.invalidCount, 1);
});

t('duplicate subject names are detected (case-insensitive)', () => {
  const s = computeSemester([c('Physics', '3', '80'), c('physics', '3', '70')], 'absolute', T);
  assert.deepEqual(s.duplicates, ['physics']);
});

t('best and worst subjects', () => {
  const s = computeSemester([c('A', '3', '95'), c('B', '3', '75'), c('C', '3', '60')], 'absolute', T);
  assert.equal(s.best?.name, 'A'); assert.equal(s.worst?.name, 'C');
});

t('CGPA formula uses quality points, not averaged semester GPAs', () => {
  close(combineCgpa(3.2, 60, 54, 15) as number, (3.2 * 60 + 54) / 75);
  assert.equal(combineCgpa(0, 0, 0, 0), null);
  const agg = makeAggregate(60 + 15, 3.2 * 60 + 54);
  close(agg.cgpa as number, 3.28);
});

t('baseline validation', () => {
  assert.equal(checkBaseline({ cgpa: '', credits: '' }).ok, true);
  assert.equal(checkBaseline({ cgpa: '4.5', credits: '30' }).ok, false);
  assert.equal(checkBaseline({ cgpa: '-1', credits: '30' }).ok, false);
  assert.equal(checkBaseline({ cgpa: '3.2', credits: '' }).ok, false);
  assert.equal(checkBaseline({ cgpa: '', credits: '30' }).ok, false);
  assert.equal(checkBaseline({ cgpa: '3.2', credits: '-5' }).ok, false);
  assert.equal(checkBaseline({ cgpa: 'x', credits: '30' }).ok, false);
  const ok = checkBaseline({ cgpa: '3.2', credits: '60' });
  assert.equal(ok.ok, true); close(ok.cgpa, 3.2); close(ok.credits, 60);
});

t('target CGPA calculator', () => {
  const r = requiredSgpa(3.0, 60, 3.2, 15);
  close(r.required, 4.0, 1e-6); assert.equal(r.status, 'achievable');
  assert.equal(requiredSgpa(3.0, 60, 3.9, 15).status, 'impossible');
  close(requiredSgpa(3.5, 60, 3.0, 15).required, 1.0, 1e-9);
  assert.equal(requiredSgpa(3.5, 60, 3.0, 15).status, 'achievable');
  assert.equal(requiredSgpa(3.5, 60, 2.5, 15).status, 'already');
  close(requiredSgpa(3.0, 60, 3.2, 15).maxCgpa, (3 * 60 + 60) / 75);
});

t('required grade / marks', () => {
  assert.equal(minGradeForPoints(4.0), 'A');
  assert.equal(minGradeForPoints(3.5), 'A-');
  assert.equal(minGradeForPoints(2.0), 'C');
  assert.equal(minGradeForPoints(4.2), null);
  assert.equal(minGradeForPoints(0), 'F');
  // others: 6 credits @ 3.0 = 18 QP ; course 3 cr ; target 3.5 -> need (3.5*9-18)/3 = 4.5 -> impossible
  assert.equal(requiredGradeForSgpa(18, 6, 3, 3.5).grade, null);
  // target 3.0 -> need 3.0 -> B
  assert.equal(requiredGradeForSgpa(18, 6, 3, 3.0).grade, 'B');
});

t('required marks in remaining assessment', () => {
  const imp = requiredOnRemaining(38, 40, 86);
  assert.equal(imp.status, 'impossible'); close(imp.percentOfRemaining, 120);
  const ok = requiredOnRemaining(50, 40, 86);
  assert.equal(ok.status, 'achievable'); close(ok.percentOfRemaining, 90);
  assert.equal(requiredOnRemaining(90, 10, 86).status, 'already');
});

t('threshold validation and custom thresholds', () => {
  assert.equal(validateThresholds(T), null);
  assert.ok(validateThresholds({ ...T, A: 95 }));
  assert.ok(validateThresholds({ ...T, D: 0 }));
  assert.ok(validateThresholds({ ...T, B: 74.5 }));
  const custom: Thresholds = { ...T, 'A+': 85, A: 80 };
  assert.equal(gradeFromMarks(86, custom), 'A+');
  assert.equal(gradeFromMarks(84, custom), 'A');
  const ranges = gradeRanges(T);
  assert.deepEqual([ranges[0].min, ranges[0].max, ranges[1].min, ranges[1].max], [90, 100, 86, 89]);
  assert.deepEqual([ranges[11].min, ranges[11].max], [0, 49]);
});

console.log(`\n${passed} test groups passed`);
