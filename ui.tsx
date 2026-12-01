import {
  forwardRef, useEffect, useRef, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode,
  type SelectHTMLAttributes,
} from 'react';
import { AlertTriangle, CheckCircle2, Info, Loader2, XCircle } from 'lucide-react';
import type { LetterGrade } from '../types';

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');

/* ---------------------------------------------------------------- Button */
type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';
interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  loading?: boolean;
  icon?: ReactNode;
}
const VARIANTS: Record<Variant, string> = {
  primary: 'bg-gradient-to-r from-electric-500 to-violet-500 text-white shadow-glow hover:brightness-110',
  secondary: 'border border-white/15 bg-white/5 text-slate-100 hover:border-electric-400/50 hover:bg-white/10',
  ghost: 'text-slate-300 hover:bg-white/10 hover:text-white',
  danger: 'border border-rose-400/40 bg-rose-500/10 text-rose-200 hover:bg-rose-500/20',
};
export function Button({ variant = 'primary', loading, icon, className, children, disabled, ...rest }: ButtonProps) {
  return (
    <button
      type="button"
      {...rest}
      disabled={disabled || loading}
      className={cx(
        'inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition duration-200',
        'active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50',
        VARIANTS[variant], className,
      )}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : icon}
      {children}
    </button>
  );
}

/* ---------------------------------------------------------------- Cards */
export function GlassCard({ className, children, strong }: { className?: string; children: ReactNode; strong?: boolean }) {
  return <div className={cx(strong ? 'glass-strong' : 'glass', className)}>{children}</div>;
}

export function SectionTitle({ eyebrow, title, text }: { eyebrow?: string; title: string; text?: string }) {
  return (
    <div className="mb-6">
      {eyebrow && <p className="mb-1 text-xs font-semibold uppercase tracking-[0.2em] text-electric-400">{eyebrow}</p>}
      <h2 className="font-display text-2xl font-semibold text-white sm:text-3xl">{title}</h2>
      {text && <p className="mt-2 max-w-2xl text-sm text-slate-400">{text}</p>}
    </div>
  );
}

/* ---------------------------------------------------------------- Inputs */
interface FieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
}
export const Input = forwardRef<HTMLInputElement, FieldProps>(function Input({ label, error, hint, id, className, ...rest }, ref) {
  const fid = id ?? rest.name ?? undefined;
  return (
    <div>
      {label && <label htmlFor={fid} className="label">{label}</label>}
      <input
        ref={ref} id={fid} {...rest}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${fid}-err` : hint ? `${fid}-hint` : undefined}
        className={cx('field', className)}
      />
      {error ? <p id={`${fid}-err`} className="mt-1 text-xs text-rose-300">{error}</p>
        : hint ? <p id={`${fid}-hint`} className="mt-1 text-xs text-slate-500">{hint}</p> : null}
    </div>
  );
});

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> { label?: string; error?: string }
export function Select({ label, error, id, className, children, ...rest }: SelectProps) {
  return (
    <div>
      {label && <label htmlFor={id} className="label">{label}</label>}
      <select id={id} {...rest} aria-invalid={error ? true : undefined} className={cx('field', className)}>{children}</select>
      {error && <p className="mt-1 text-xs text-rose-300">{error}</p>}
    </div>
  );
}

/* ---------------------------------------------------------------- Alert */
const TONES = {
  info: ['border-electric-400/30 bg-electric-500/10 text-electric-300', Info],
  warn: ['border-amber-400/30 bg-amber-500/10 text-amber-200', AlertTriangle],
  error: ['border-rose-400/30 bg-rose-500/10 text-rose-200', XCircle],
  success: ['border-emerald-400/30 bg-emerald-500/10 text-emerald-200', CheckCircle2],
} as const;
export function Alert({ tone = 'info', children, className }: { tone?: keyof typeof TONES; children: ReactNode; className?: string }) {
  const [cls, Icon] = TONES[tone];
  return (
    <div role={tone === 'error' || tone === 'warn' ? 'alert' : 'status'} className={cx('flex gap-2.5 rounded-xl border px-3.5 py-2.5 text-sm', cls, className)}>
      <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
      <div className="min-w-0">{children}</div>
    </div>
  );
}

/* ---------------------------------------------------------------- Tabs */
export function Tabs<T extends string>({ tabs, value, onChange }: { tabs: { id: T; label: string }[]; value: T; onChange: (t: T) => void }) {
  return (
    <div role="tablist" className="flex flex-wrap gap-1 rounded-xl border border-white/10 bg-white/5 p-1">
      {tabs.map((t) => (
        <button
          key={t.id} type="button" role="tab" aria-selected={value === t.id} onClick={() => onChange(t.id)}
          className={cx('rounded-lg px-3.5 py-1.5 text-sm font-medium transition',
            value === t.id ? 'bg-gradient-to-r from-electric-500 to-violet-500 text-white shadow-glow' : 'text-slate-300 hover:bg-white/10')}
        >{t.label}</button>
      ))}
    </div>
  );
}

/* ---------------------------------------------------------------- Confirm dialog */
export function ConfirmDialog({ open, title, message, confirmLabel, onConfirm, onCancel }: {
  open: boolean; title: string; message: string; confirmLabel: string; onConfirm: () => void; onCancel: () => void;
}) {
  const cancelRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    cancelRef.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onCancel(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onCancel]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm" onClick={onCancel}>
      <div role="alertdialog" aria-modal="true" aria-labelledby="dlg-title" aria-describedby="dlg-msg"
        className="glass-strong w-full max-w-sm p-6" onClick={(e) => e.stopPropagation()}>
        <h3 id="dlg-title" className="font-display text-lg font-semibold text-white">{title}</h3>
        <p id="dlg-msg" className="mt-2 text-sm text-slate-300">{message}</p>
        <div className="mt-5 flex justify-end gap-2">
          <button
            ref={cancelRef} type="button" onClick={onCancel}
            className="inline-flex items-center justify-center rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-semibold text-slate-100 transition hover:bg-white/10"
          >Cancel</button>
          <Button variant="danger" onClick={onConfirm}>{confirmLabel}</Button>
        </div>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- Grade badge */
export const gradeTone = (g: LetterGrade | null): string => {
  if (!g) return 'bg-white/5 text-slate-500 border-white/10';
  if (g === 'F') return 'bg-rose-500/15 text-rose-300 border-rose-400/30';
  if (g[0] === 'A') return 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30';
  if (g[0] === 'B') return 'bg-sky-500/15 text-sky-300 border-sky-400/30';
  if (g[0] === 'C') return 'bg-amber-500/15 text-amber-300 border-amber-400/30';
  return 'bg-orange-500/15 text-orange-300 border-orange-400/30';
};
export function GradeBadge({ grade }: { grade: LetterGrade | null }) {
  return (
    <span className={cx('inline-flex min-w-[2.5rem] justify-center rounded-md border px-2 py-0.5 text-sm font-bold', gradeTone(grade))}>
      {grade ?? '—'}
    </span>
  );
}
