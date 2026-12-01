import { Component, lazy, Suspense, useEffect, useState, type ReactNode } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { AlertTriangle, Loader2 } from 'lucide-react';
import { Navbar } from './components/Navbar';
import { useRoute } from './lib/router';
import { useApp } from './store/AppContext';
import { Alert } from './components/ui';

const Background3D = lazy(() => import('./components/Background3D'));
const HomePage = lazy(() => import('./pages/HomePage'));
const GpaPage = lazy(() => import('./pages/GpaPage'));
const CgpaPage = lazy(() => import('./pages/CgpaPage'));
const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const ScalePage = lazy(() => import('./pages/ScalePage'));
const AboutPage = lazy(() => import('./pages/AboutPage'));

const PAGES = { home: HomePage, gpa: GpaPage, cgpa: CgpaPage, dashboard: DashboardPage, scale: ScalePage, about: AboutPage };

/** Keeps a crash in the decorative 3D layer from taking the calculator down. */
class Isolate extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { /* decorative layer only; the app keeps working without it */ }
  render() { return this.state.failed ? null : this.props.children; }
}

function webglAvailable(): boolean {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch { return false; }
}

function PageLoader() {
  return (
    <div className="grid min-h-[50vh] place-items-center" role="status" aria-live="polite">
      <div className="flex items-center gap-3 text-slate-300"><Loader2 className="h-5 w-5 animate-spin text-electric-400" /> Loading…</div>
    </div>
  );
}

export default function App() {
  const route = useRoute();
  const reduce = useReducedMotion() ?? false;
  const { storageOk } = useApp();
  const [gl] = useState(webglAvailable);
  const [showBg, setShowBg] = useState(false);

  // Mount the 3D layer after first paint so the calculator is interactive immediately.
  useEffect(() => {
    const id = window.setTimeout(() => setShowBg(true), 300);
    return () => window.clearTimeout(id);
  }, []);

  const Page = PAGES[route];

  return (
    <div className="relative min-h-screen">
      {gl && showBg && (
        <Isolate><Suspense fallback={null}><Background3D reducedMotion={reduce} /></Suspense></Isolate>
      )}
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[70] focus:rounded-lg focus:bg-navy-900 focus:px-4 focus:py-2">
        Skip to content
      </a>
      <Navbar route={route} />
      {!storageOk && (
        <div className="mx-auto max-w-7xl px-4 pt-4 sm:px-6">
          <Alert tone="warn">
            <span className="inline-flex items-center gap-1.5 font-medium"><AlertTriangle className="h-3.5 w-3.5" /> Your browser is blocking local storage.</span>{' '}
            Your records work in this tab but won’t be saved after you close it.
          </Alert>
        </div>
      )}
      <main id="main" className="mx-auto max-w-7xl px-4 pb-20 pt-8 sm:px-6">
        <AnimatePresence mode="wait">
          <motion.div
            key={route}
            initial={reduce ? false : { opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={reduce ? undefined : { opacity: 0, y: -8 }}
            transition={{ duration: 0.25 }}
          >
            <Suspense fallback={<PageLoader />}><Page /></Suspense>
          </motion.div>
        </AnimatePresence>
      </main>
      <footer className="border-t border-white/10 py-6 text-center text-xs text-slate-500 print:hidden">
        FAST GPA PRO is an independent, unofficial tool and is not affiliated with FAST-NUCES. Always verify grades with your course outline and the official transcript.
      </footer>
    </div>
  );
}
