import { useEffect, useState } from 'react';
import { RotateCcw, Save } from 'lucide-react';
import { useApp } from '../store/AppContext';
import { DEFAULT_THRESHOLDS, GRADE_POINTS, THRESHOLD_GRADES, gradeRanges, parseNum, validateThresholds } from '../lib/grading';
import type { Thresholds } from '../types';
import { Alert, Button, GlassCard, GradeBadge, Input, SectionTitle } from '../components/ui';

export default function ScalePage() {
  const { thresholds, applyThresholds, resetThresholds } = useApp();
  const [draft, setDraft] = useState<Record<string, string>>(() => toDraft(thresholds));
  const [msg, setMsg] = useState<{ tone: 'error' | 'success'; text: string } | null>(null);

  useEffect(() => setDraft(toDraft(thresholds)), [thresholds]);

  const dirty = THRESHOLD_GRADES.some((g) => draft[g] !== String(thresholds[g]));
  const isDefault = THRESHOLD_GRADES.every((g) => thresholds[g] === DEFAULT_THRESHOLDS[g]);

  const apply = () => {
    const next = {} as Thresholds;
    for (const g of THRESHOLD_GRADES) {
      const n = parseNum(draft[g] ?? '');
      if (n === null) { setMsg({ tone: 'error', text: `${g} minimum must be a number.` }); return; }
      next[g] = n;
    }
    const err = validateThresholds(next);
    if (err) { setMsg({ tone: 'error', text: err }); return; }
    const r = applyThresholds(next);
    setMsg(r.ok ? { tone: 'success', text: 'Grade boundaries updated. All calculations now use them.' } : { tone: 'error', text: r.error as string });
  };

  const ranges = gradeRanges(thresholds);

  return (
    <div className="space-y-8">
      <SectionTitle eyebrow="Grade Scale" title="Grade points & percentage boundaries"
        text="Grade points are fixed. Percentage boundaries are editable and apply to ‘Marks → Grade’ mode." />

      <Alert tone="warn">
        FAST courses may use different grading schemes (for example relative grading). The defaults here are a starting point —
        <strong> verify them against the relevant course outline</strong> before relying on a result.
      </Alert>

      <div className="grid gap-6 lg:grid-cols-2">
        <GlassCard className="p-5 sm:p-6">
          <h3 className="mb-4 font-display text-lg font-semibold text-white">Current scale</h3>
          <table className="w-full text-left text-sm">
            <thead><tr className="text-[11px] uppercase tracking-wider text-slate-500">
              <th className="pb-2 font-semibold">Grade</th><th className="pb-2 font-semibold">Percentage</th><th className="pb-2 text-right font-semibold">Points</th>
            </tr></thead>
            <tbody className="divide-y divide-white/5">
              {ranges.map((r) => (
                <tr key={r.grade} className="transition hover:bg-white/5">
                  <td className="py-2"><GradeBadge grade={r.grade} /></td>
                  <td className="py-2 tabular-nums text-slate-200">{r.min === r.max ? r.min : `${r.min} – ${r.max}`}</td>
                  <td className="py-2 text-right font-semibold tabular-nums text-white">{GRADE_POINTS[r.grade].toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-3 text-xs text-slate-500">Final percentages are rounded to the nearest whole number before a grade is assigned.</p>
        </GlassCard>

        <GlassCard className="p-5 sm:p-6" >
          <h3 className="mb-1 font-display text-lg font-semibold text-white">Edit boundaries</h3>
          <p className="mb-4 text-sm text-slate-400">Enter the minimum whole-number percentage for each grade. Each must be lower than the one above it. F covers everything below D.</p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {THRESHOLD_GRADES.map((g) => (
              <Input key={g} id={`th-${g}`} label={`${g} min %`} inputMode="numeric" maxLength={3} value={draft[g] ?? ''}
                onChange={(e) => { setDraft((d) => ({ ...d, [g]: e.target.value })); setMsg(null); }} />
            ))}
          </div>
          {msg && <Alert tone={msg.tone} className="mt-4">{msg.text}</Alert>}
          <div className="mt-5 flex flex-wrap gap-2">
            <Button icon={<Save className="h-4 w-4" />} onClick={apply} disabled={!dirty}>Apply boundaries</Button>
            <Button variant="secondary" icon={<RotateCcw className="h-4 w-4" />} disabled={isDefault && !dirty}
              onClick={() => { resetThresholds(); setMsg({ tone: 'success', text: 'Restored the default boundaries.' }); }}>Restore defaults</Button>
          </div>
        </GlassCard>
      </div>
    </div>
  );
}

function toDraft(t: Thresholds): Record<string, string> {
  return Object.fromEntries(THRESHOLD_GRADES.map((g) => [g, String(t[g])]));
}
