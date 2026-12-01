import { useState } from 'react';
import { BookOpenCheck, Calculator, Pencil, Plus, Trash2, X } from 'lucide-react';
import { useApp } from '../store/AppContext';
import { f2 } from '../lib/grading';
import { navigate } from '../lib/router';
import { Alert, Button, ConfirmDialog, GlassCard, Input, SectionTitle } from '../components/ui';
import { Counter } from '../components/Counter';

export default function CgpaPage() {
  const app = useApp();
  const { baseline, baselineCheck, records, current, base, projected, editingId } = app;

  const [touched, setTouched] = useState(false);
  const [includeCurrent, setIncludeCurrent] = useState(true);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [clearOpen, setClearOpen] = useState(false);
  const [note, setNote] = useState<{ tone: 'error' | 'success'; text: string } | null>(null);

  // quick-add form for a previous semester (by totals)
  const [sId, setSId] = useState<string | null>(null);
  const [sName, setSName] = useState('');
  const [sSgpa, setSSgpa] = useState('');
  const [sCredits, setSCredits] = useState('');
  const [sErr, setSErr] = useState<string | null>(null);

  const showB = touched || baseline.cgpa !== '' || baseline.credits !== '';
  const prevCgpa = base.cgpa;
  const newCgpa = includeCurrent && projected ? projected.cgpa : base.cgpa;
  const delta = includeCurrent && projected && prevCgpa !== null && projected.cgpa !== null ? projected.cgpa - prevCgpa : null;

  const submitSummary = () => {
    const res = app.upsertSummary(sId, sName, sSgpa, sCredits);
    if (!res.ok) { setSErr(res.error as string); return; }
    setSId(null); setSName(''); setSSgpa(''); setSCredits(''); setSErr(null);
    setNote({ tone: 'success', text: sId ? 'Semester updated.' : 'Semester added to your record.' });
  };
  const editRecord = (id: string) => {
    const rec = records.find((r) => r.id === id);
    if (!rec) return;
    if (rec.kind === 'summary') {
      setSId(id); setSName(rec.name); setSSgpa(String(rec.sgpa ?? '')); setSCredits(String(rec.credits)); setSErr(null);
      document.getElementById('summary-form')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } else {
      const res = app.startEditing(id);
      if (res.ok) navigate('gpa'); else setNote({ tone: 'error', text: res.error as string });
    }
  };

  return (
    <div className="space-y-8">
      <SectionTitle eyebrow="CGPA Calculator" title="Track your cumulative GPA"
        text="CGPA = (previous CGPA × previous credits + current quality points) ÷ (previous credits + current credits). Semester GPAs are never averaged directly." />

      <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
        <div className="space-y-6">
          {/* ---------------- baseline */}
          <GlassCard className="p-4 sm:p-6">
            <h3 className="mb-1 font-display text-lg font-semibold text-white">1 · Previous academic record</h3>
            <p className="mb-4 text-sm text-slate-400">Enter your CGPA and completed credit hours before the semesters listed below. Leave blank if you’re starting fresh.</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <Input id="b-cgpa" label="Previous CGPA" inputMode="decimal" placeholder="e.g. 3.25" value={baseline.cgpa}
                onChange={(e) => app.setBaseline({ ...baseline, cgpa: e.target.value })} onBlur={() => setTouched(true)}
                error={showB ? baselineCheck.errors.cgpa : undefined} />
              <Input id="b-credits" label="Completed credit hours" inputMode="decimal" placeholder="e.g. 60" value={baseline.credits}
                onChange={(e) => app.setBaseline({ ...baseline, credits: e.target.value })} onBlur={() => setTouched(true)}
                error={showB ? baselineCheck.errors.credits : undefined} />
            </div>
          </GlassCard>

          {/* ---------------- records */}
          <GlassCard className="p-4 sm:p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-lg font-semibold text-white">2 · Semester-by-semester record</h3>
                <p className="text-sm text-slate-400">Course-level records give the most accurate cumulative results.</p>
              </div>
              <Button icon={<Calculator className="h-4 w-4" />} onClick={() => navigate('gpa')}>Add semester with courses</Button>
            </div>

            {note && <Alert tone={note.tone} className="mb-4">{note.text}</Alert>}

            {records.length === 0 ? (
              <p className="rounded-xl border border-dashed border-white/15 p-6 text-center text-sm text-slate-500">
                No saved semesters yet. Calculate one on the GPA page and press “Save semester”, or add a past semester’s totals below.
              </p>
            ) : (
              <ul className="space-y-2.5">
                {records.map((r) => (
                  <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-3">
                    <div className="min-w-0">
                      <p className="truncate font-medium text-white">{r.name}{r.id === editingId && <span className="ml-2 rounded bg-violet-500/20 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-violet-200">editing</span>}</p>
                      <p className="text-xs text-slate-400">
                        {r.kind === 'courses' ? `${r.courseCount} course${r.courseCount === 1 ? '' : 's'}` : 'Summary entry'} · {r.credits} credit hrs · {r.qualityPoints.toFixed(2)} QP
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      <span className="mr-2 rounded-lg bg-gradient-to-r from-electric-500/20 to-violet-500/20 px-3 py-1 font-display text-lg font-bold text-white">{f2(r.sgpa)}</span>
                      <button type="button" aria-label={`Edit ${r.name}`} onClick={() => editRecord(r.id)} className="grid h-9 w-9 place-items-center rounded-lg text-slate-300 hover:bg-white/10"><Pencil className="h-4 w-4" /></button>
                      <button type="button" aria-label={`Delete ${r.name}`} onClick={() => setDeleteId(r.id)} className="grid h-9 w-9 place-items-center rounded-lg text-slate-400 hover:bg-rose-500/15 hover:text-rose-300"><Trash2 className="h-4 w-4" /></button>
                    </div>
                  </li>
                ))}
              </ul>
            )}

            <div id="summary-form" className="mt-6 rounded-xl border border-white/10 bg-white/[0.03] p-4">
              <h4 className="mb-1 flex items-center gap-2 text-sm font-semibold text-white"><BookOpenCheck className="h-4 w-4 text-electric-400" />{sId ? 'Edit semester totals' : 'Quick-add a past semester by totals'}</h4>
              <p className="mb-3 text-xs text-slate-400">Uses SGPA × credits as quality points, so it stays correctly weighted in your CGPA.</p>
              <div className="grid gap-3 sm:grid-cols-3">
                <Input id="s-name" label="Semester name" maxLength={40} placeholder="e.g. Fall 2024" value={sName} onChange={(e) => setSName(e.target.value)} />
                <Input id="s-sgpa" label="SGPA" inputMode="decimal" placeholder="e.g. 3.40" value={sSgpa} onChange={(e) => setSSgpa(e.target.value)} />
                <Input id="s-credits" label="Credit hours" inputMode="decimal" placeholder="e.g. 17" value={sCredits} onChange={(e) => setSCredits(e.target.value)} />
              </div>
              {sErr && <Alert tone="error" className="mt-3">{sErr}</Alert>}
              <div className="mt-3 flex gap-2">
                <Button icon={<Plus className="h-4 w-4" />} onClick={submitSummary}>{sId ? 'Update semester' : 'Add semester'}</Button>
                {sId && <Button variant="secondary" icon={<X className="h-4 w-4" />} onClick={() => { setSId(null); setSName(''); setSSgpa(''); setSCredits(''); setSErr(null); }}>Cancel</Button>}
              </div>
            </div>
          </GlassCard>

          <div className="flex justify-end">
            <Button variant="danger" icon={<Trash2 className="h-4 w-4" />} onClick={() => setClearOpen(true)}>Clear all saved data</Button>
          </div>
        </div>

        {/* ---------------- result */}
        <aside className="lg:sticky lg:top-24 lg:self-start" aria-label="Cumulative result">
          <GlassCard strong className="p-6 shadow-neon">
            <p className="label">{includeCurrent && projected ? 'New CGPA' : 'Overall CGPA'}</p>
            <div aria-live="polite"><Counter value={newCgpa} className="font-display text-6xl font-bold text-gradient" /></div>
            {delta !== null && (
              <p className={`mt-1 text-sm font-medium ${delta >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>
                {delta >= 0 ? '▲' : '▼'} {Math.abs(delta).toFixed(2)} vs. before this semester
              </p>
            )}

            <dl className="mt-5 space-y-2 text-sm">
              <div className="flex justify-between"><dt className="text-slate-400">Before current semester</dt><dd className="font-semibold tabular-nums text-white">{f2(prevCgpa)}</dd></div>
              <div className="flex justify-between"><dt className="text-slate-400">Credits before</dt><dd className="tabular-nums text-white">{base.credits}</dd></div>
              <div className="flex justify-between"><dt className="text-slate-400">Calculator SGPA</dt><dd className="tabular-nums text-white">{f2(current.sgpa)}</dd></div>
              <div className="flex justify-between"><dt className="text-slate-400">Calculator credits</dt><dd className="tabular-nums text-white">{current.totalCredits}</dd></div>
              <div className="flex justify-between border-t border-white/10 pt-2"><dt className="text-slate-300">Total credits</dt>
                <dd className="font-semibold tabular-nums text-white">{includeCurrent && projected ? projected.credits : base.credits}</dd></div>
            </dl>

            <label className="mt-5 flex cursor-pointer items-start gap-2.5 text-sm text-slate-300">
              <input type="checkbox" className="mt-0.5 h-4 w-4 accent-violet-500" checked={includeCurrent} onChange={(e) => setIncludeCurrent(e.target.checked)} />
              Include the semester currently in the GPA calculator
            </label>

            {!baselineCheck.ok && <Alert tone="warn" className="mt-4">Your previous record has errors, so it’s treated as empty until fixed.</Alert>}
            {base.credits === 0 && current.valid.length === 0 && <p className="mt-4 text-xs text-slate-500">Add a previous record or a semester to see your CGPA.</p>}

            {projected && base.credits + current.totalCredits > 0 && (
              <p className="mt-4 break-words rounded-lg bg-white/5 p-3 text-xs leading-relaxed text-slate-400">
                ({(base.cgpa ?? 0).toFixed(2)} × {base.credits} + {current.qualityPoints.toFixed(2)}) ÷ ({base.credits} + {current.totalCredits}) = <strong className="text-slate-200">{f2(projected.cgpa)}</strong>
              </p>
            )}
          </GlassCard>
        </aside>
      </div>

      <ConfirmDialog open={deleteId !== null} title="Delete this semester?" confirmLabel="Delete"
        message="It will be removed from your cumulative record. This cannot be undone."
        onCancel={() => setDeleteId(null)} onConfirm={() => { if (deleteId) app.deleteSemester(deleteId); setDeleteId(null); setNote({ tone: 'success', text: 'Semester deleted.' }); }} />
      <ConfirmDialog open={clearOpen} title="Clear all saved data?" confirmLabel="Clear everything"
        message="This deletes your previous record, every saved semester, custom grade boundaries and the calculator contents from this browser."
        onCancel={() => setClearOpen(false)} onConfirm={() => { app.clearAll(); setClearOpen(false); setNote(null); setTouched(false); }} />
    </div>
  );
}
