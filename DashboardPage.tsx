import { useMemo } from 'react';
import { BookMarked, GraduationCap, Layers, TrendingUp } from 'lucide-react';
import { useApp } from '../store/AppContext';
import { emptyDistribution, f2, LETTER_GRADES } from '../lib/grading';
import { navigate } from '../lib/router';
import { Button, GlassCard, SectionTitle } from '../components/ui';
import { Counter } from '../components/Counter';
import { GradeBars, HBars, LineChart, type LinePoint } from '../components/charts';

export default function DashboardPage() {
  const { current, overall, records, baselineCheck } = useApp();

  const totalSubjects = useMemo(
    () => records.reduce((s, r) => s + r.courseCount, 0) + current.valid.length,
    [records, current.valid.length],
  );

  const distribution = useMemo(() => {
    const d = emptyDistribution();
    LETTER_GRADES.forEach((g) => { d[g] = current.distribution[g] + records.reduce((s, r) => s + r.distribution[g], 0); });
    return d;
  }, [records, current.distribution]);

  const trend = useMemo<LinePoint[]>(() => {
    let credits = baselineCheck.credits;
    let qp = baselineCheck.cgpa * baselineCheck.credits;
    return records.map((r) => {
      credits += r.credits; qp += r.qualityPoints;
      return { label: r.name, values: [r.sgpa, credits > 0 ? qp / credits : null] };
    });
  }, [records, baselineCheck]);

  const stats = [
    { icon: TrendingUp, label: 'Current SGPA', value: current.sgpa, decimals: 2, hint: 'Calculator semester' },
    { icon: GraduationCap, label: 'Overall CGPA', value: overall.cgpa, decimals: 2, hint: 'Saved semesters + previous record' },
    { icon: Layers, label: 'Completed credit hours', value: overall.credits, decimals: 0, hint: 'Excludes the unsaved calculator' },
    { icon: BookMarked, label: 'Total subjects', value: totalSubjects, decimals: 0, hint: 'Saved + in calculator' },
  ];
  const hasData = records.length > 0 || current.valid.length > 0 || overall.credits > 0;

  return (
    <div className="space-y-8">
      <SectionTitle eyebrow="Dashboard" title="Your academic overview" text="Everything below updates live from the calculator and your saved semesters." />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => (
          <GlassCard key={s.label} className="p-5 transition duration-200 hover:-translate-y-0.5 hover:border-electric-400/40 hover:shadow-glow">
            <s.icon className="mb-3 h-5 w-5 text-electric-400" aria-hidden />
            <p className="label !mb-0">{s.label}</p>
            <Counter value={s.value} decimals={s.decimals} className="font-display text-4xl font-bold text-white" />
            <p className="mt-1 text-xs text-slate-500">{s.hint}</p>
          </GlassCard>
        ))}
      </div>

      {!hasData && (
        <GlassCard className="p-8 text-center">
          <p className="text-slate-300">No data yet. Calculate a semester and save it to see your charts.</p>
          <Button className="mt-4" onClick={() => navigate('gpa')}>Open GPA Calculator</Button>
        </GlassCard>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <GlassCard className="p-5 sm:p-6">
          <h3 className="mb-4 font-display text-lg font-semibold text-white">Academic performance</h3>
          {trend.length ? <LineChart points={trend} names={['SGPA', 'Cumulative CGPA']} />
            : <p className="text-sm text-slate-500">Save at least one semester to see your SGPA and CGPA trend.</p>}
        </GlassCard>

        <GlassCard className="p-5 sm:p-6">
          <h3 className="mb-4 font-display text-lg font-semibold text-white">Grade distribution</h3>
          {totalSubjects ? <GradeBars distribution={distribution} /> : <p className="text-sm text-slate-500">Course-level grades appear here once you’ve entered subjects.</p>}
        </GlassCard>

        <GlassCard className="p-5 sm:p-6">
          <h3 className="mb-4 font-display text-lg font-semibold text-white">Semester comparison</h3>
          {records.length ? (
            <HBars items={records.map((r) => ({ label: r.name, value: r.sgpa ?? 0, display: f2(r.sgpa), note: `${r.credits} cr` }))} />
          ) : <p className="text-sm text-slate-500">Saved semesters are compared here.</p>}
        </GlassCard>

        <GlassCard className="p-5 sm:p-6">
          <h3 className="mb-4 font-display text-lg font-semibold text-white">Current semester by subject</h3>
          {current.valid.length ? (
            <HBars items={current.valid.map((r) => ({ label: r.name, value: r.points as number, display: `${r.grade}`, note: `${(r.points as number).toFixed(2)} pts`, danger: r.grade === 'F' }))} />
          ) : <p className="text-sm text-slate-500">Enter subjects in the GPA calculator to see them here.</p>}
        </GlassCard>
      </div>
    </div>
  );
}
