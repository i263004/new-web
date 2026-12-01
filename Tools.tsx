import { useMemo, useState } from 'react';
import { RotateCcw, Target } from 'lucide-react';
import { useApp } from '../store/AppContext';
import {
  GRADE_POINTS, LETTER_GRADES, combineCgpa, computeSemester, f2, minMarksFor, parseNum, requiredGradeForSgpa,
  requiredOnRemaining, requiredSgpa,
} from '../lib/grading';
import type { LetterGrade } from '../types';
import { Alert, Button, GradeBadge, Input, Select, Tabs } from './ui';

/* ------------------------------------------------------------------ What-if */
function WhatIf() {
  const { courses, current, mode, thresholds, base } = useApp();
  const [overrides, setOverrides] = useState<Record<string, string>>({});

  const validIds = current.valid.map((v) => v.id);
  const hypo = useMemo(() => {
    const list = courses.filter((c) => validIds.includes(c.id)).map((c) => {
      const o = overrides[c.id];
      if (o === undefined) return c;
      return mode === 'absolute' ? { ...c, marks: o } : { ...c, letter: o as LetterGrade };
    });
    return computeSemester(list, mode, thresholds);
  }, [courses, overrides, mode, thresholds, validIds.join('|')]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!current.valid.length) return <Alert>Add at least one complete subject in the calculator to run what-if scenarios.</Alert>;

  const baseCgpa = base.cgpa ?? 0;
  const cgpaActual = combineCgpa(baseCgpa, base.credits, current.qualityPoints, current.totalCredits);
  const cgpaHypo = combineCgpa(baseCgpa, base.credits, hypo.qualityPoints, hypo.totalCredits);
  const dS = (hypo.sgpa ?? 0) - (current.sgpa ?? 0);
  const dC = (cgpaHypo ?? 0) - (cgpaActual ?? 0);
  const fmtD = (d: number) => `${d >= 0 ? '+' : ''}${d.toFixed(2)}`;

  return (
    <div className="space-y-5">
      <p className="text-sm text-slate-400">Change a mark or grade below to see how it would move your SGPA and CGPA. Nothing here changes your real entries.</p>
      <ul className="grid gap-3 md:grid-cols-2">
        {current.valid.map((r) => {
          const src = courses.find((c) => c.id === r.id)!;
          const o = overrides[r.id];
          return (
            <li key={r.id} className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="truncate text-sm font-medium text-slate-100">{r.name} <span className="text-xs text-slate-500">· {r.credits} cr</span></span>
                <GradeBadge grade={hypo.results.find((x) => x.id === r.id)?.grade ?? r.grade} />
              </div>
              {mode === 'absolute' ? (
                <label className="flex items-center gap-3 text-xs text-slate-400">
                  <input
                    type="range" min={0} max={100} step={1} aria-label={`What-if marks for ${r.name}`}
                    value={Math.round(Number(o ?? src.marks))} className="h-1.5 flex-1 accent-violet-500"
                    onChange={(e) => setOverrides((p) => ({ ...p, [r.id]: e.target.value }))}
                  />
                  <span className="w-10 text-right text-sm font-semibold text-white">{Math.round(Number(o ?? src.marks))}</span>
                </label>
              ) : (
                <Select aria-label={`What-if grade for ${r.name}`} value={o ?? src.letter}
                  onChange={(e) => setOverrides((p) => ({ ...p, [r.id]: e.target.value }))}>
                  {LETTER_GRADES.map((g) => <option key={g} value={g}>{g} ({GRADE_POINTS[g].toFixed(2)})</option>)}
                </Select>
              )}
            </li>
          );
        })}
      </ul>
      <div className="grid gap-3 sm:grid-cols-2">
        {[
          { label: 'SGPA', a: current.sgpa, b: hypo.sgpa, d: dS },
          { label: 'Projected CGPA', a: cgpaActual, b: cgpaHypo, d: dC },
        ].map((m) => (
          <div key={m.label} className="rounded-xl border border-white/10 bg-white/[0.04] p-4">
            <p className="label">{m.label}</p>
            <p className="font-display text-3xl font-bold text-white">{f2(m.b)}</p>
            <p className="mt-1 text-xs text-slate-400">
              Actual {f2(m.a)} ·{' '}
              <span className={m.d > 0.004 ? 'text-emerald-300' : m.d < -0.004 ? 'text-rose-300' : 'text-slate-400'}>{fmtD(m.d)}</span>
            </p>
          </div>
        ))}
      </div>
      <Button variant="secondary" icon={<RotateCcw className="h-4 w-4" />} onClick={() => setOverrides({})} disabled={!Object.keys(overrides).length}>
        Reset scenario
      </Button>
    </div>
  );
}

/* ------------------------------------------------------------------ Target CGPA */
function TargetGpa() {
  const { base, current } = useApp();
  const [cgpa, setCgpa] = useState('');
  const [credits, setCredits] = useState('');
  const [target, setTarget] = useState('');
  const [next, setNext] = useState('');
  const [touched, setTouched] = useState(false);

  const nCgpa = parseNum(cgpa), nCredits = parseNum(credits), nTarget = parseNum(target), nNext = parseNum(next);
  const err = {
    cgpa: cgpa.trim() === '' ? 'Required.' : nCgpa === null || nCgpa < 0 || nCgpa > 4 ? 'Must be 0.00–4.00.' : undefined,
    credits: credits.trim() === '' ? 'Required.' : nCredits === null || nCredits < 0 ? 'Must be 0 or more.' : undefined,
    target: target.trim() === '' ? 'Required.' : nTarget === null || nTarget < 0 || nTarget > 4 ? 'Must be 0.00–4.00.' : undefined,
    next: next.trim() === '' ? 'Required.' : nNext === null || nNext <= 0 ? 'Must be above 0.' : undefined,
  };
  const valid = !err.cgpa && !err.credits && !err.target && !err.next;
  const res = valid ? requiredSgpa(nCgpa as number, nCredits as number, nTarget as number, nNext as number) : null;

  const prefill = () => {
    if (base.cgpa !== null) setCgpa(base.cgpa.toFixed(2));
    setCredits(String(base.credits));
    if (current.totalCredits > 0) setNext(String(current.totalCredits));
  };
  const show = (k: keyof typeof err) => (touched ? err[k] : undefined);

  return (
    <div className="space-y-5">
      <p className="text-sm text-slate-400">Find the SGPA you need next semester to reach a target CGPA.</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <Input id="t-cgpa" label="Current CGPA" inputMode="decimal" value={cgpa} onChange={(e) => setCgpa(e.target.value)} error={show('cgpa')} placeholder="e.g. 3.10" />
        <Input id="t-credits" label="Completed credit hours" inputMode="decimal" value={credits} onChange={(e) => setCredits(e.target.value)} error={show('credits')} placeholder="e.g. 60" />
        <Input id="t-target" label="Target CGPA" inputMode="decimal" value={target} onChange={(e) => setTarget(e.target.value)} error={show('target')} placeholder="e.g. 3.30" />
        <Input id="t-next" label="Next semester credit hours" inputMode="decimal" value={next} onChange={(e) => setNext(e.target.value)} error={show('next')} placeholder="e.g. 15" />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" onClick={prefill}>Use my saved record</Button>
        <Button icon={<Target className="h-4 w-4" />} onClick={() => setTouched(true)}>Calculate</Button>
      </div>
      {touched && !valid && <Alert tone="error">Fix the highlighted fields to calculate.</Alert>}
      {touched && res && (
        res.status === 'impossible' ? (
          <Alert tone="error">
            A {nTarget!.toFixed(2)} CGPA isn’t reachable in one semester of {nNext} credits — it needs an SGPA of {res.required.toFixed(2)}, above 4.00.
            The best you could reach is <strong>{res.maxCgpa.toFixed(2)}</strong>. Spread the goal over more semesters.
          </Alert>
        ) : res.status === 'already' ? (
          <Alert tone="success">You’re already at or above that target — even a 0.00 SGPA next semester keeps your CGPA at {nTarget!.toFixed(2)} or higher.</Alert>
        ) : (
          <Alert tone="success">
            You need an SGPA of <strong>{res.required.toFixed(2)}</strong> over {nNext} credit hours — roughly a <strong>{
              LETTER_GRADES.slice().reverse().find((g) => GRADE_POINTS[g] + 1e-9 >= res.required) ?? 'A'
            }</strong> average — to reach a {nTarget!.toFixed(2)} CGPA.
          </Alert>
        )
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ Required marks */
function RequiredMarks() {
  const { current, thresholds, mode } = useApp();
  const [sub, setSub] = useState<'grade' | 'remaining'>('grade');

  // A) grade needed in one course
  const [courseId, setCourseId] = useState('');
  const [targetSgpa, setTargetSgpa] = useState('');
  const chosen = current.valid.find((v) => v.id === courseId) ?? null;
  const tS = parseNum(targetSgpa);
  const sErr = targetSgpa.trim() === '' ? undefined : tS === null || tS < 0 || tS > 4 ? 'Must be 0.00–4.00.' : undefined;
  let gradeRes: ReturnType<typeof requiredGradeForSgpa> | null = null;
  if (chosen && tS !== null && !sErr) {
    const others = current.valid.filter((v) => v.id !== chosen.id);
    gradeRes = requiredGradeForSgpa(
      others.reduce((s, v) => s + (v.credits as number) * (v.points as number), 0),
      others.reduce((s, v) => s + (v.credits as number), 0),
      chosen.credits as number, tS,
    );
  }

  // B) marks needed in remaining assessments
  const [earned, setEarned] = useState('');
  const [done, setDone] = useState('');
  const [remaining, setRemaining] = useState('');
  const [goal, setGoal] = useState<LetterGrade>('A-');
  const nE = parseNum(earned), nD = parseNum(done), nR = parseNum(remaining);
  const rErr = {
    earned: earned.trim() === '' ? undefined : nE === null || nE < 0 ? 'Enter a number ≥ 0.' : nD !== null && nE > nD ? 'Cannot exceed completed weight.' : undefined,
    done: done.trim() === '' ? undefined : nD === null || nD < 0 || nD > 100 ? 'Must be 0–100.' : undefined,
    remaining: remaining.trim() === '' ? undefined : nR === null || nR <= 0 || nR > 100 ? 'Must be above 0 and at most 100.' : nD !== null && nD + nR > 100 ? 'Completed + remaining exceeds 100.' : undefined,
  };
  const rValid = nE !== null && nD !== null && nR !== null && !rErr.earned && !rErr.done && !rErr.remaining;
  const target = minMarksFor(goal, thresholds);
  const rem = rValid ? requiredOnRemaining(nE as number, nR as number, target) : null;

  return (
    <div className="space-y-5">
      <Tabs tabs={[{ id: 'grade', label: 'Grade needed in a course' }, { id: 'remaining', label: 'Marks needed in finals' }]} value={sub} onChange={setSub} />
      {sub === 'grade' ? (
        <div className="space-y-4">
          <p className="text-sm text-slate-400">Pick a course and a target SGPA. We use your other completed entries to find the lowest grade you need.</p>
          {current.valid.length === 0 ? <Alert>Add at least one complete subject first.</Alert> : (
            <div className="grid gap-3 sm:grid-cols-2">
              <Select id="rq-course" label="Course" value={courseId} onChange={(e) => setCourseId(e.target.value)}>
                <option value="">Select a course…</option>
                {current.valid.map((v) => <option key={v.id} value={v.id}>{v.name} ({v.credits} cr)</option>)}
              </Select>
              <Input id="rq-sgpa" label="Target SGPA" inputMode="decimal" value={targetSgpa} onChange={(e) => setTargetSgpa(e.target.value)} error={sErr} placeholder="e.g. 3.50" />
            </div>
          )}
          {gradeRes && chosen && (
            gradeRes.grade === null ? (
              <Alert tone="error">Even a 4.00 in {chosen.name} can’t lift your SGPA to {tS!.toFixed(2)} — you’d need {gradeRes.neededPoints.toFixed(2)} grade points.</Alert>
            ) : (
              <Alert tone="success">
                You need at least a <strong>{gradeRes.grade}</strong> in {chosen.name}
                {mode === 'absolute' && gradeRes.grade !== 'F' ? <> — about <strong>{minMarksFor(gradeRes.grade, thresholds)}%</strong> under your current boundaries</> : null}.
              </Alert>
            )
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <p className="text-sm text-slate-400">Enter what you’ve scored so far and what’s left (weights out of 100) to see what you need in the remaining assessments.</p>
          <div className="grid gap-3 sm:grid-cols-3">
            <Input id="rm-earned" label="Marks earned so far" inputMode="decimal" value={earned} onChange={(e) => setEarned(e.target.value)} error={rErr.earned} placeholder="e.g. 52" />
            <Input id="rm-done" label="Weight completed" inputMode="decimal" value={done} onChange={(e) => setDone(e.target.value)} error={rErr.done} placeholder="e.g. 60" />
            <Input id="rm-rem" label="Weight remaining" inputMode="decimal" value={remaining} onChange={(e) => setRemaining(e.target.value)} error={rErr.remaining} placeholder="e.g. 40" />
          </div>
          <Select id="rm-goal" label="Target grade" value={goal} onChange={(e) => setGoal(e.target.value as LetterGrade)}>
            {LETTER_GRADES.filter((g) => g !== 'F').map((g) => <option key={g} value={g}>{g} (≥ {minMarksFor(g, thresholds)}%)</option>)}
          </Select>
          {rem && (
            rem.status === 'impossible' ? (
              <Alert tone="error">A {goal} isn’t reachable: you’d need {rem.needed.toFixed(1)} of the remaining {nR} marks ({rem.percentOfRemaining.toFixed(0)}%).</Alert>
            ) : rem.status === 'already' ? (
              <Alert tone="success">You already have enough marks for a {goal} (needs {target}%).</Alert>
            ) : (
              <Alert tone="success">Score at least <strong>{rem.needed.toFixed(1)}</strong> of the remaining {nR} marks (<strong>{rem.percentOfRemaining.toFixed(1)}%</strong>) to finish on {target}% and earn a {goal}.</Alert>
            )
          )}
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ Wrapper */
export function AdvancedTools() {
  const [tab, setTab] = useState<'whatif' | 'target' | 'required'>('whatif');
  return (
    <div className="space-y-5">
      <Tabs
        tabs={[{ id: 'whatif', label: 'What-if simulator' }, { id: 'target', label: 'Target GPA' }, { id: 'required', label: 'Required marks' }]}
        value={tab} onChange={setTab}
      />
      {tab === 'whatif' && <WhatIf />}
      {tab === 'target' && <TargetGpa />}
      {tab === 'required' && <RequiredMarks />}
    </div>
  );
}
