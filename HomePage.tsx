import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, BarChart3, Calculator, FileDown, Layers, Sparkles, Target } from 'lucide-react';
import { useApp } from '../store/AppContext';
import { navigate } from '../lib/router';
import { Button, GlassCard } from '../components/ui';
import { Counter } from '../components/Counter';

const FEATURES = [
  { icon: Calculator, title: 'Credit-weighted SGPA', text: 'Exact Σ(credits × points) ÷ credits — never a naive average — updating as you type.' },
  { icon: Layers, title: 'Accurate CGPA', text: 'Combine previous records and semesters by quality points, with full semester history.' },
  { icon: Sparkles, title: 'Two grading modes', text: 'Enter marks and let boundaries decide, or pick the letter grade your instructor awarded.' },
  { icon: Target, title: 'Plan ahead', text: 'What-if simulator, target GPA, and required-marks calculators for the semester ahead.' },
  { icon: BarChart3, title: 'Live dashboard', text: 'Animated charts for performance, grade distribution and semester comparison.' },
  { icon: FileDown, title: 'Export & print', text: 'Download a clean PDF report or print it, with all data saved privately in your browser.' },
];

export default function HomePage() {
  const { overall, current } = useApp();
  const reduce = useReducedMotion();
  const fade = (i: number) => (reduce ? {} : { initial: { opacity: 0, y: 18 }, animate: { opacity: 1, y: 0 }, transition: { delay: 0.08 * i, duration: 0.5 } });

  return (
    <div className="space-y-24">
      <section className="flex min-h-[70vh] flex-col items-center justify-center py-10 text-center">
        <motion.span {...fade(0)} className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-1.5 text-xs font-medium text-electric-300 backdrop-blur">
          <Sparkles className="h-3.5 w-3.5" aria-hidden /> Built for FAST-NUCES undergraduates
        </motion.span>
        <motion.h1 {...fade(1)} className="max-w-4xl font-display text-4xl font-bold leading-[1.05] tracking-tight text-white sm:text-6xl lg:text-7xl">
          Your Academic Performance, <span className="text-gradient">Perfectly Calculated.</span>
        </motion.h1>
        <motion.p {...fade(2)} className="mt-6 max-w-xl text-lg text-slate-300">Calculate your FAST-NUCES GPA and CGPA with precision.</motion.p>
        <motion.div {...fade(3)} className="mt-9 flex flex-wrap justify-center gap-3">
          <Button className="px-6 py-3 text-base" icon={<Calculator className="h-5 w-5" />} onClick={() => navigate('gpa')}>Calculate GPA</Button>
          <Button variant="secondary" className="px-6 py-3 text-base" icon={<ArrowRight className="h-5 w-5" />}
            onClick={() => document.getElementById('features')?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' })}>Explore Features</Button>
        </motion.div>

        <motion.dl {...fade(4)} className="mt-14 grid w-full max-w-2xl grid-cols-3 gap-3">
          {[
            { k: 'Overall CGPA', v: overall.cgpa, d: 2 },
            { k: 'Credit hours', v: overall.credits, d: 0 },
            { k: 'Current SGPA', v: current.sgpa, d: 2 },
          ].map((s) => (
            <GlassCard key={s.k} className="px-3 py-4">
              <dt className="text-[11px] uppercase tracking-wider text-slate-400">{s.k}</dt>
              <dd><Counter value={s.v} decimals={s.d} className="font-display text-3xl font-bold text-white" /></dd>
            </GlassCard>
          ))}
        </motion.dl>
      </section>

      <section id="features" className="scroll-mt-24">
        <div className="mb-8 text-center">
          <p className="mb-1 text-xs font-semibold uppercase tracking-[0.2em] text-electric-400">Features</p>
          <h2 className="font-display text-3xl font-semibold text-white">Everything a transcript needs</h2>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f, i) => (
            <motion.div key={f.title} initial={reduce ? false : { opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-40px' }} transition={{ delay: (i % 3) * 0.06 }}>
              <GlassCard className="h-full p-6 transition duration-200 hover:-translate-y-1 hover:border-violet-400/40 hover:shadow-neon">
                <span className="mb-4 grid h-11 w-11 place-items-center rounded-xl bg-gradient-to-br from-electric-500/30 to-violet-500/30 text-electric-300"><f.icon className="h-5 w-5" aria-hidden /></span>
                <h3 className="font-display text-lg font-semibold text-white">{f.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">{f.text}</p>
              </GlassCard>
            </motion.div>
          ))}
        </div>
      </section>
    </div>
  );
}
