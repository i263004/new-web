import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { GraduationCap, Menu, X } from 'lucide-react';
import { hrefFor, type Route } from '../lib/router';
import { cx } from './ui';

const LINKS: { route: Route; label: string }[] = [
  { route: 'home', label: 'Home' },
  { route: 'gpa', label: 'GPA Calculator' },
  { route: 'cgpa', label: 'CGPA Calculator' },
  { route: 'dashboard', label: 'Dashboard' },
  { route: 'scale', label: 'Grade Scale' },
  { route: 'about', label: 'About' },
];

export function Navbar({ route }: { route: Route }) {
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [route]);

  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-navy-950/70 backdrop-blur-xl print:hidden">
      <nav className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6" aria-label="Main">
        <a href={hrefFor('home')} className="flex items-center gap-2.5" aria-label="FAST GPA PRO home">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-electric-500 to-violet-500 shadow-glow">
            <GraduationCap className="h-5 w-5 text-white" aria-hidden />
          </span>
          <span className="font-display text-lg font-bold tracking-tight text-white">
            FAST GPA <span className="text-gradient">PRO</span>
          </span>
        </a>

        <ul className="hidden items-center gap-1 lg:flex">
          {LINKS.map((l) => (
            <li key={l.route}>
              <a
                href={hrefFor(l.route)} aria-current={route === l.route ? 'page' : undefined}
                className={cx('relative rounded-lg px-3 py-2 text-sm font-medium transition',
                  route === l.route ? 'text-white' : 'text-slate-400 hover:text-white')}
              >
                {route === l.route && (
                  <motion.span layoutId="nav-pill" className="absolute inset-0 -z-10 rounded-lg border border-white/10 bg-white/10" />
                )}
                {l.label}
              </a>
            </li>
          ))}
        </ul>

        <button
          type="button" className="grid h-10 w-10 place-items-center rounded-lg text-slate-200 hover:bg-white/10 lg:hidden"
          aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} aria-controls="mobile-menu" onClick={() => setOpen((o) => !o)}
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </nav>

      <AnimatePresence>
        {open && (
          <motion.ul
            id="mobile-menu" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden border-t border-white/10 bg-navy-950/95 px-4 lg:hidden"
          >
            {LINKS.map((l) => (
              <li key={l.route}>
                <a href={hrefFor(l.route)} aria-current={route === l.route ? 'page' : undefined}
                  className={cx('block rounded-lg px-3 py-3 text-sm font-medium', route === l.route ? 'bg-white/10 text-white' : 'text-slate-300')}>
                  {l.label}
                </a>
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </header>
  );
}
