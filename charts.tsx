import { useId } from 'react';
import { motion } from 'framer-motion';
import type { Distribution } from '../types';
import { LETTER_GRADES } from '../lib/grading';

const uidSafe = (id: string) => id.replace(/:/g, '');

/* ---------------------------------------------------------------- Gauge */
export function Gauge({ value, max = 4, size = 160, label }: { value: number | null; max?: number; size?: number; label?: string }) {
  const id = uidSafe(useId());
  const r = 52, C = 2 * Math.PI * r;
  const p = value === null ? 0 : Math.max(0, Math.min(1, value / max));
  return (
    <svg width={size} height={size} viewBox="0 0 128 128" role="img" aria-label={label ?? 'GPA gauge'}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#60a5fa" /><stop offset="1" stopColor="#a78bfa" />
        </linearGradient>
      </defs>
      <circle cx="64" cy="64" r={r} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="10" />
      <motion.circle
        cx="64" cy="64" r={r} fill="none" stroke={`url(#${id})`} strokeWidth="10" strokeLinecap="round"
        strokeDasharray={C} transform="rotate(-90 64 64)"
        initial={{ strokeDashoffset: C }} animate={{ strokeDashoffset: C * (1 - p) }}
        transition={{ duration: 0.8, ease: 'easeOut' }}
        style={{ filter: 'drop-shadow(0 0 6px rgba(96,165,250,0.6))' }}
      />
    </svg>
  );
}

/* ---------------------------------------------------------------- Grade distribution */
export function GradeBars({ distribution }: { distribution: Distribution }) {
  const id = uidSafe(useId());
  const W = 600, H = 220, padB = 28, padT = 20, left = 10;
  const max = Math.max(1, ...LETTER_GRADES.map((g) => distribution[g]));
  const slot = (W - left * 2) / LETTER_GRADES.length;
  const total = LETTER_GRADES.reduce((s, g) => s + distribution[g], 0);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={`Grade distribution across ${total} subjects`}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#a78bfa" /><stop offset="1" stopColor="#3b82f6" />
        </linearGradient>
      </defs>
      <line x1={left} x2={W - left} y1={H - padB} y2={H - padB} stroke="rgba(255,255,255,0.15)" />
      {LETTER_GRADES.map((g, i) => {
        const n = distribution[g];
        const h = (n / max) * (H - padB - padT);
        const x = left + i * slot + slot * 0.18;
        const w = slot * 0.64;
        return (
          <g key={g}>
            <motion.rect
              x={x} width={w} rx="5" fill={g === 'F' ? '#fb7185' : `url(#${id})`} opacity={n ? 1 : 0.15}
              initial={{ y: H - padB, height: 0 }} animate={{ y: H - padB - Math.max(h, n ? 0 : 3), height: Math.max(h, n ? 0 : 3) }}
              transition={{ duration: 0.6, delay: i * 0.03 }}
            ><title>{`${g}: ${n} subject${n === 1 ? '' : 's'}`}</title></motion.rect>
            {n > 0 && <text x={x + w / 2} y={H - padB - h - 6} textAnchor="middle" fontSize="12" fontWeight="700" fill="#e2e8f0">{n}</text>}
            <text x={x + w / 2} y={H - 8} textAnchor="middle" fontSize="12" fill="#94a3b8">{g}</text>
          </g>
        );
      })}
    </svg>
  );
}

/* ---------------------------------------------------------------- Line chart */
export interface LinePoint { label: string; values: (number | null)[] }
const SERIES_COLORS = ['#60a5fa', '#a78bfa'];

export function LineChart({ points, names, max = 4 }: { points: LinePoint[]; names: string[]; max?: number }) {
  const W = 600, H = 240, padL = 34, padR = 16, padT = 16, padB = 30;
  const n = points.length;
  const x = (i: number) => (n === 1 ? (W + padL - padR) / 2 : padL + (i * (W - padL - padR)) / (n - 1));
  const y = (v: number) => padT + (1 - v / max) * (H - padT - padB);
  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={`${names.join(' and ')} across ${n} semesters`}>
        {[0, 1, 2, 3, 4].map((g) => (
          <g key={g}>
            <line x1={padL} x2={W - padR} y1={y(g)} y2={y(g)} stroke="rgba(255,255,255,0.08)" />
            <text x={padL - 8} y={y(g) + 4} textAnchor="end" fontSize="11" fill="#94a3b8">{g.toFixed(1)}</text>
          </g>
        ))}
        {names.map((name, s) => {
          const pts = points.map((p, i) => ({ v: p.values[s], i })).filter((p): p is { v: number; i: number } => p.v !== null);
          const d = pts.map((p, k) => `${k ? 'L' : 'M'}${x(p.i)},${y(p.v)}`).join(' ');
          return (
            <g key={name}>
              {pts.length > 1 && (
                <motion.path d={d} fill="none" stroke={SERIES_COLORS[s]} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
                  initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1, ease: 'easeOut' }}
                  style={{ filter: `drop-shadow(0 0 5px ${SERIES_COLORS[s]})` }} />
              )}
              {pts.map((p) => (
                <motion.circle key={p.i} cx={x(p.i)} cy={y(p.v)} r="4.5" fill="#0a1030" stroke={SERIES_COLORS[s]} strokeWidth="2.5"
                  initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.4 + p.i * 0.08 }}>
                  <title>{`${points[p.i].label} — ${name}: ${p.v.toFixed(2)}`}</title>
                </motion.circle>
              ))}
            </g>
          );
        })}
        {points.map((p, i) => (
          <text key={i} x={x(i)} y={H - 8} textAnchor="middle" fontSize="11" fill="#94a3b8">
            {p.label.length > 12 ? p.label.slice(0, 11) + '…' : p.label}
          </text>
        ))}
      </svg>
      <div className="mt-1 flex flex-wrap gap-4 text-xs text-slate-400">
        {names.map((name, s) => (
          <span key={name} className="inline-flex items-center gap-1.5">
            <span className="h-2 w-5 rounded-full" style={{ background: SERIES_COLORS[s] }} />{name}
          </span>
        ))}
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- Horizontal bars */
export interface HBarItem { label: string; value: number; display: string; note?: string; danger?: boolean }
export function HBars({ items, max = 4 }: { items: HBarItem[]; max?: number }) {
  return (
    <ul className="space-y-3">
      {items.map((it, i) => (
        <li key={it.label + i}>
          <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
            <span className="truncate text-slate-200">{it.label}</span>
            <span className="shrink-0 font-semibold text-white">
              {it.display}{it.note && <span className="ml-2 text-xs font-normal text-slate-400">{it.note}</span>}
            </span>
          </div>
          <div className="h-2.5 overflow-hidden rounded-full bg-white/10" role="presentation">
            <motion.div
              className={it.danger ? 'h-full rounded-full bg-rose-400' : 'h-full rounded-full bg-gradient-to-r from-electric-500 to-violet-500'}
              initial={{ width: 0 }} animate={{ width: `${Math.max(2, Math.min(100, (it.value / max) * 100))}%` }}
              transition={{ duration: 0.7, delay: i * 0.05, ease: 'easeOut' }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
