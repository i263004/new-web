import { Calculator, Lock, ShieldCheck, Sigma } from 'lucide-react';
import { GlassCard, SectionTitle } from '../components/ui';

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <SectionTitle eyebrow="About" title="Built for FAST-NUCES undergraduates"
        text="FAST GPA PRO is a precise, private GPA and CGPA calculator that follows the credit-weighted method." />

      <GlassCard className="space-y-3 p-6">
        <h3 className="flex items-center gap-2 font-display text-lg font-semibold text-white"><Sigma className="h-5 w-5 text-electric-400" /> How the numbers work</h3>
        <ul className="space-y-2 text-sm text-slate-300">
          <li><strong className="text-white">SGPA</strong> = Σ(credit hours × grade points) ÷ total credit hours. It is never a simple average of grade points.</li>
          <li><strong className="text-white">CGPA</strong> = (previous CGPA × previous credits + current quality points) ÷ (previous credits + current credits). Semester GPAs are never averaged directly.</li>
          <li><strong className="text-white">Marks → grade</strong>: the final percentage is rounded to the nearest whole number, then matched to the boundaries on the Grade Scale page.</li>
        </ul>
      </GlassCard>

      <div className="grid gap-4 sm:grid-cols-2">
        <GlassCard className="p-6">
          <h3 className="mb-2 flex items-center gap-2 font-display text-lg font-semibold text-white"><Lock className="h-5 w-5 text-violet-400" /> Your data stays with you</h3>
          <p className="text-sm text-slate-300">Everything is stored in your browser’s local storage. Nothing is sent to a server, and clearing site data removes it.</p>
        </GlassCard>
        <GlassCard className="p-6">
          <h3 className="mb-2 flex items-center gap-2 font-display text-lg font-semibold text-white"><ShieldCheck className="h-5 w-5 text-emerald-400" /> Unofficial tool</h3>
          <p className="text-sm text-slate-300">This is an independent estimator, not affiliated with FAST-NUCES. Grading can differ by course and campus — confirm with your course outline and official transcript.</p>
        </GlassCard>
      </div>

      <GlassCard className="p-6">
        <h3 className="mb-2 flex items-center gap-2 font-display text-lg font-semibold text-white"><Calculator className="h-5 w-5 text-electric-400" /> Not covered</h3>
        <p className="text-sm text-slate-300">Course repeats and grade-improvement policies, withdrawals, and pass/fail courses aren’t modelled. Enter the final letter grades or marks that count towards your record.</p>
      </GlassCard>
    </div>
  );
}
