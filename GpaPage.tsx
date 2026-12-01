import { useEffect, useMemo, useState } from 'react';
import { Download, Pencil, Plus, Printer, RotateCcw, Save, Trash2, X } from 'lucide-react';
import { useApp } from '../store/AppContext';
import { GRADE_POINTS, LETTER_GRADES, f2, gradeRanges } from '../lib/grading';
import { exportPdf, printReport, type ReportData } from '../lib/report';
import { navigate } from '../lib/router';
import type { Course, CourseResult, LetterGrade } from '../types';
import { Alert, Button, ConfirmDialog, GlassCard, GradeBadge, Input, SectionTitle, Select, Tabs, cx } from '../components/ui';
import { Counter } from '../components/Counter';
import { Gauge, GradeBars, HBars } from '../components/charts';
import { AdvancedTools } from '../components/Tools';

function CourseRow({ course, result, mode, showErrors, index, onChange, onRemove, onBlurRow }: {
  course: Course; result: CourseResult; mode: 'absolute' | 'letter'; showErrors: boolean; index: number;
  onChange: (p: Partial<Course>) => void; onRemove: () => void; onBlurRow: () => void;
}) {
  const e = showErrors && result.status !== 'empty' ? result.errors : {};
  const n = index + 1;
  return (
    <li className="rounded-xl border border-white/10 bg-white/[0.03] p-3 transition hover:border-white/20" onBlur={onBlurRow}>
      <div className="grid grid-cols-2 items-start gap-3 md:grid-cols-12">
        <div className="col-span-2 md:col-span-4">
          <Input aria-label={`Subject ${n} name`} placeholder={`Subject ${n}`} maxLength={60} value={course.name} error={e.name}
            id={`name-${course.id}`} onChange={(ev) => onChange({ name: ev.target.value })} />
        </div>
        <div className="md:col-span-2">
          <Input aria-label={`Subject ${n} credit hours`} placeholder="Credits" inputMode="decimal" maxLength={5} value={course.credits}
            error={e.credits} id={`cr-${course.id}`} onChange={(ev) => onChange({ credits: ev.target.value })} />
        </div>
        <div className="md:col-span-2">
          {mode === 'absolute' ? (
            <Input aria-label={`Subject ${n} marks`} placeholder="Marks %" inputMode="decimal" maxLength={6} value={course.marks}
              error={e.marks} id={`mk-${course.id}`} onChange={(ev) => onChange({ marks: ev.target.value })} />
          ) : (
            <Select aria-label={`Subject ${n} letter grade`} id={`lt-${course.id}`} value={course.letter} error={e.letter}
              onChange={(ev) => onChange({ letter: ev.target.value as LetterGrade | '' })}>
              <option value="">Grade…</option>
              {LETTER_GRADES.map((g) => <option key={g} value={g}>{g}</option>)}
            </Select>
          )}
        </div>
        <div className="flex items-center gap-2 md:col-span-1 md:pt-1.5">
          <span className="text-[10px] uppercase tracking-wider text-slate-500 md:hidden">Grade</span>
          <GradeBadge grade={result.grade} />
        </div>
        <div className="flex items-center gap-2 md:col-span-2 md:pt-1.5">
          <span className="text-[10px] uppercase tracking-wider text-slate-500 md:hidden">Points</span>
          <span className="text-sm font-semibold tabular-nums text-white">{result.points === null ? '—' : result.points.toFixed(2)}</span>
        </div>
        <div className="col-span-2 flex justify-end md:col-span-1 md:pt-0.5">
          <button type="button" onClick={onRemove} aria-label={`Remove subject ${n}`}
            className="grid h-9 w-9 place-items-center rounded-lg text-slate-400 transition hover:bg-rose-500/15 hover:text-rose-300">
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>
    </li>
  );
}

export default function GpaPage() {
  const app = useApp();
  const { courses, mode, thresholds, current, editingId, semesters, semesterName, base, projected, baselineCheck } = app;

  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [showAll, setShowAll] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [msg, setMsg] = useState<{ tone: 'error' | 'success'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [resultsTab, setResultsTab] = useState<'subjects' | 'distribution'>('subjects');

  useEffect(() => { if (msg?.tone === 'success') { const t = window.setTimeout(() => setMsg(null), 6000); return () => window.clearTimeout(t); } }, [msg]);

  const editingName = semesters.find((s) => s.id === editingId)?.name;
  const defaultName = `Semester ${semesters.length + 1}`;
  const countOptions = Array.from({ length: Math.max(12, courses.length) }, (_, i) => i + 1);

  const report = (): ReportData => {
    const pc = baselineCheck.ok ? baselineCheck.credits : 0;
    return {
      generatedAt: new Date().toLocaleString(), semesterName: semesterName || editingName || 'Current semester', mode,
      gradingNote: mode === 'absolute'
        ? gradeRanges(thresholds).map((r) => `${r.grade} ${r.min}–${r.max}`).join(', ') + '. Marks rounded to the nearest whole number.'
        : 'Letter grades entered directly from instructor-awarded results.',
      rows: current.valid.map((r) => ({
        name: r.name, credits: String(r.credits), input: mode === 'absolute' ? `${r.marks}` : (r.grade as string),
        grade: r.grade as string, points: (r.points as number).toFixed(2), quality: ((r.credits as number) * (r.points as number)).toFixed(2),
      })),
      totalCredits: current.totalCredits, qualityPoints: current.qualityPoints, sgpa: current.sgpa,
      projectedCgpa: projected?.cgpa ?? null, prevCgpa: baselineCheck.ok && pc > 0 ? baselineCheck.cgpa : null, prevCredits: pc,
      semesters: app.records.map((r) => ({ name: r.name, credits: r.credits, sgpa: r.sgpa })),
      overallCgpa: app.overall.cgpa, overallCredits: app.overall.credits,
    };
  };

  const guard = (): boolean => {
    if (!current.valid.length) { setShowAll(true); setMsg({ tone: 'error', text: 'Enter at least one complete subject first.' }); return false; }
    return true;
  };
  const onPdf = async () => {
    if (!guard()) return;
    setBusy(true); setMsg(null);
    try { await exportPdf(report()); setMsg({ tone: 'success', text: 'PDF downloaded.' }); }
    catch { setMsg({ tone: 'error', text: 'Could not create the PDF. Please try again or use Print.' }); }
    finally { setBusy(false); }
  };
  const onPrint = () => {
    if (!guard()) return;
    try { printReport(report()); } catch (e) { setMsg({ tone: 'error', text: e instanceof Error ? e.message : 'Printing failed.' }); }
  };
  const onSave = () => {
    setShowAll(true);
    const res = app.saveSemester((semesterName.trim() || editingName || defaultName));
    setMsg(res.ok
      ? { tone: 'success', text: editingId ? 'Semester updated. The calculator has been cleared for your next entry.' : 'Semester saved to your record. The calculator has been cleared so it isn’t counted twice — use Edit on the CGPA page to reopen it.' }
      : { tone: 'error', text: res.error as string });
    if (res.ok) { setTouched({}); setShowAll(false); }
  };

  const contributions = useMemo(
    () => current.valid.map((r) => ({
      r, qp: (r.credits as number) * (r.points as number),
      share: current.qualityPoints > 0 ? (((r.credits as number) * (r.points as number)) / current.qualityPoints) * 100 : 0,
    })),
    [current],
  );

  return (
    <div className="space-y-8">
      <SectionTitle eyebrow="GPA Calculator" title="Calculate your semester GPA"
        text="Credit-hour-weighted: SGPA = Σ(credit hours × grade points) ÷ total credit hours. Results update as you type." />

      {editingId && (
        <Alert tone="info">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>Editing saved semester <strong>{editingName}</strong>. Saving will replace it; its grade boundaries were loaded too.</span>
            <Button variant="secondary" className="!px-3 !py-1.5" icon={<X className="h-4 w-4" />} onClick={() => { app.cancelEditing(); setMsg(null); }}>Cancel editing</Button>
          </div>
        </Alert>
      )}

      <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
        {/* ------------------------------------------------ entry */}
        <GlassCard className="p-4 sm:p-6">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
            <div className="flex flex-wrap items-end gap-3">
              <div>
                <span className="label" id="mode-label">Grading mode</span>
                <div role="radiogroup" aria-labelledby="mode-label" className="flex rounded-xl border border-white/10 bg-white/5 p-1">
                  {([['absolute', 'Marks → Grade'], ['letter', 'Letter grade']] as const).map(([m, label]) => (
                    <button key={m} type="button" role="radio" aria-checked={mode === m} onClick={() => app.setMode(m)}
                      className={cx('rounded-lg px-3 py-1.5 text-sm font-medium transition',
                        mode === m ? 'bg-gradient-to-r from-electric-500 to-violet-500 text-white' : 'text-slate-300 hover:bg-white/10')}>{label}</button>
                  ))}
                </div>
              </div>
              <div className="w-28">
                <Select id="count" label="Subjects" value={courses.length} onChange={(e) => app.setCourseCount(Number(e.target.value))}>
                  {countOptions.map((n) => <option key={n} value={n}>{n}</option>)}
                </Select>
              </div>
            </div>
            <Button icon={<Plus className="h-4 w-4" />} onClick={app.addCourse}>Add subject</Button>
          </div>

          {mode === 'absolute' && (
            <Alert tone="warn" className="mb-4">
              Default boundaries (A+ ≥ {thresholds['A+']}, A ≥ {thresholds.A}, …) are a starting point. FAST courses can use different grading schemes —
              verify them against your course outline, or{' '}
              <button type="button" className="font-semibold underline underline-offset-2" onClick={() => navigate('scale')}>edit the thresholds</button>.
            </Alert>
          )}

          <div className="mb-2 hidden grid-cols-12 gap-3 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500 md:grid">
            <span className="col-span-4">Subject name</span><span className="col-span-2">Credit hours</span>
            <span className="col-span-2">{mode === 'absolute' ? 'Marks (%)' : 'Grade awarded'}</span>
            <span className="col-span-1">Letter</span><span className="col-span-2">Grade points</span><span className="col-span-1 text-right">&nbsp;</span>
          </div>

          <ul className="space-y-2.5" aria-label="Subjects">
            {courses.map((c, i) => (
              <CourseRow key={c.id} course={c} result={current.results[i]} mode={mode} index={i}
                showErrors={showAll || !!touched[c.id]}
                onChange={(p) => app.updateCourse(c.id, p)} onRemove={() => app.removeCourse(c.id)}
                onBlurRow={() => setTouched((t) => (t[c.id] ? t : { ...t, [c.id]: true }))} />
            ))}
          </ul>

          {current.duplicates.length > 0 && (
            <Alert tone="warn" className="mt-4">Duplicate subject names: {current.duplicates.join(', ')}. Rename them if they are different courses.</Alert>
          )}
          {current.incompleteCount + current.invalidCount > 0 && (
            <Alert tone="warn" className="mt-4">
              {current.incompleteCount + current.invalidCount} subject{current.incompleteCount + current.invalidCount > 1 ? 's are' : ' is'} incomplete or invalid
              and {current.incompleteCount + current.invalidCount > 1 ? 'are' : 'is'} left out of the calculation.
            </Alert>
          )}
          {current.valid.length === 0 && current.incompleteCount + current.invalidCount === 0 && (
            <p className="mt-4 text-sm text-slate-500">Enter a subject name, credit hours and {mode === 'absolute' ? 'marks' : 'grade'} to see your SGPA.</p>
          )}

          {/* save / actions */}
          <div className="mt-6 border-t border-white/10 pt-5">
            <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
              <Input id="sem-name" label={editingId ? 'Semester name' : 'Save this semester as'} maxLength={40} value={semesterName}
                placeholder={editingName ?? defaultName} onChange={(e) => app.setSemesterName(e.target.value)} />
              <Button icon={<Save className="h-4 w-4" />} onClick={onSave}>{editingId ? 'Update semester' : 'Save semester'}</Button>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button variant="secondary" icon={<Download className="h-4 w-4" />} loading={busy} onClick={onPdf}>{busy ? 'Preparing PDF…' : 'Export PDF'}</Button>
              <Button variant="secondary" icon={<Printer className="h-4 w-4" />} onClick={onPrint}>Print</Button>
              <Button variant="danger" icon={<RotateCcw className="h-4 w-4" />} onClick={() => setConfirmReset(true)}>Reset</Button>
            </div>
            {msg && <Alert tone={msg.tone} className="mt-4">{msg.text}</Alert>}
          </div>
        </GlassCard>

        {/* ------------------------------------------------ summary */}
        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start" aria-label="Results">
          <GlassCard strong className="relative overflow-hidden p-6 text-center shadow-neon">
            <p className="label">Semester GPA</p>
            <div className="relative mx-auto grid w-40 place-items-center" aria-live="polite">
              <Gauge value={current.sgpa} label="SGPA gauge out of 4.00" />
              <div className="absolute text-center">
                <Counter value={current.sgpa} className="font-display text-4xl font-bold text-white" />
                <p className="text-xs text-slate-400">/ 4.00</p>
              </div>
            </div>
            <dl className="mt-5 grid grid-cols-3 gap-2 text-center">
              {[
                ['Credits', current.totalCredits.toString()],
                ['Quality pts', current.qualityPoints.toFixed(2)],
                ['Subjects', String(current.valid.length)],
              ].map(([k, v]) => (
                <div key={k} className="rounded-lg bg-white/5 px-1 py-2">
                  <dt className="text-[10px] uppercase tracking-wider text-slate-400">{k}</dt>
                  <dd className="text-base font-bold tabular-nums text-white">{v}</dd>
                </div>
              ))}
            </dl>
            {projected && (
              <p className="mt-4 rounded-lg border border-violet-400/30 bg-violet-500/10 px-3 py-2 text-xs text-violet-200">
                Projected CGPA with this semester: <strong className="text-sm text-white">{f2(projected.cgpa)}</strong>
                {base.credits === 0 && <span className="block text-violet-300/80">Add previous results on the CGPA page for a cumulative figure.</span>}
              </p>
            )}
          </GlassCard>

          {(current.best || current.worst) && (
            <GlassCard className="space-y-3 p-4 text-sm">
              {current.best && (
                <div className="flex items-center justify-between gap-3"><span className="text-slate-400">Best</span>
                  <span className="flex min-w-0 items-center gap-2"><span className="truncate text-slate-100">{current.best.name}</span><GradeBadge grade={current.best.grade} /></span></div>
              )}
              {current.worst && (
                <div className="flex items-center justify-between gap-3"><span className="text-slate-400">Lowest</span>
                  <span className="flex min-w-0 items-center gap-2"><span className="truncate text-slate-100">{current.worst.name}</span><GradeBadge grade={current.worst.grade} /></span></div>
              )}
            </GlassCard>
          )}
        </aside>
      </div>

      {/* ------------------------------------------------ analysis */}
      <GlassCard className="p-4 sm:p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-display text-xl font-semibold text-white">Performance analysis</h3>
          <Tabs tabs={[{ id: 'subjects', label: 'Subject-wise' }, { id: 'distribution', label: 'Grade distribution' }]} value={resultsTab} onChange={setResultsTab} />
        </div>
        {current.valid.length === 0 ? <p className="text-sm text-slate-500">Complete at least one subject to see your analysis.</p>
          : resultsTab === 'distribution' ? <GradeBars distribution={current.distribution} />
          : (
            <div className="grid gap-8 lg:grid-cols-2">
              <HBars items={current.valid.map((r) => ({ label: r.name, value: r.points as number, display: `${r.grade} · ${(r.points as number).toFixed(2)}`, danger: r.grade === 'F' }))} />
              <div className="overflow-x-auto">
                <table className="w-full min-w-[22rem] text-left text-sm">
                  <thead><tr className="text-[11px] uppercase tracking-wider text-slate-500">
                    <th className="pb-2 font-semibold">Subject</th><th className="pb-2 font-semibold">Cr</th><th className="pb-2 font-semibold">QP</th><th className="pb-2 text-right font-semibold">Share of QP</th>
                  </tr></thead>
                  <tbody className="divide-y divide-white/5">
                    {contributions.map(({ r, qp, share }) => (
                      <tr key={r.id}><td className="max-w-[10rem] truncate py-2 text-slate-200">{r.name}</td><td className="py-2 tabular-nums">{r.credits}</td>
                        <td className="py-2 tabular-nums">{qp.toFixed(2)}</td><td className="py-2 text-right tabular-nums text-slate-300">{share.toFixed(1)}%</td></tr>
                    ))}
                  </tbody>
                  <tfoot><tr className="border-t border-white/15 font-semibold text-white">
                    <td className="pt-2">Total</td><td className="pt-2 tabular-nums">{current.totalCredits}</td><td className="pt-2 tabular-nums">{current.qualityPoints.toFixed(2)}</td><td />
                  </tr></tfoot>
                </table>
              </div>
            </div>
          )}
      </GlassCard>

      <GlassCard className="p-4 sm:p-6">
        <h3 className="mb-5 flex items-center gap-2 font-display text-xl font-semibold text-white"><Pencil className="h-5 w-5 text-violet-400" /> Planning tools</h3>
        <AdvancedTools />
      </GlassCard>

      <ConfirmDialog open={confirmReset} title="Reset the calculator?" confirmLabel="Reset"
        message="This clears every subject in the calculator. Your saved semesters and previous CGPA are not affected."
        onCancel={() => setConfirmReset(false)}
        onConfirm={() => { app.resetCalculator(); setTouched({}); setShowAll(false); setMsg(null); setConfirmReset(false); }} />
    </div>
  );
}
