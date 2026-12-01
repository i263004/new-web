import { useEffect, useState } from 'react';
import { animate, useMotionValue, useReducedMotion } from 'framer-motion';

/** Animated numeric counter. Shows an em dash for null values. */
export function Counter({ value, decimals = 2, className }: { value: number | null; decimals?: number; className?: string }) {
  const reduce = useReducedMotion();
  const mv = useMotionValue(0);
  const [text, setText] = useState(value === null ? '—' : reduce ? value.toFixed(decimals) : (0).toFixed(decimals));

  useEffect(() => {
    if (value === null) { setText('—'); return; }
    if (reduce) { setText(value.toFixed(decimals)); return; }
    const controls = animate(mv, value, { duration: 0.6, ease: 'easeOut' });
    const off = mv.on('change', (v) => setText(v.toFixed(decimals)));
    return () => { controls.stop(); off(); };
  }, [value, decimals, reduce, mv]);

  return <span className={className} aria-label={value === null ? 'not available' : value.toFixed(decimals)}>{text}</span>;
}
