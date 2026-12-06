// Numbers that smoothly count up/down to their new value (e.g. PKR 0 → PKR 45,000).
// Uses requestAnimationFrame; skipped when the user prefers reduced motion.
import { useEffect, useRef, useState } from 'react';
import { formatPKR } from '../lib/format';

const reduceMotion = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export function useCountUp(target: number, duration = 800) {
  const [value, setValue] = useState(reduceMotion() ? target : 0);
  const from = useRef(value);

  useEffect(() => {
    if (reduceMotion() || !Number.isFinite(target)) {
      setValue(target);
      from.current = target;
      return;
    }
    const start = performance.now();
    const begin = from.current;
    let frame = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const v = begin + (target - begin) * eased;
      setValue(v);
      from.current = v;
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    // Safety net: some browsers pause animation frames (battery saver, hidden
    // tabs). Always land on the exact value shortly after the animation time.
    const done = setTimeout(() => {
      cancelAnimationFrame(frame);
      setValue(target);
      from.current = target;
    }, duration + 150);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(done);
    };
  }, [target, duration]);

  return value;
}

/** PKR amount that animates. The final value is always exact. */
export function AnimatedPKR({ value, className }: { value: number; className?: string }) {
  const v = useCountUp(value);
  // Show whole rupees while moving, the exact amount once finished.
  const shown = Math.abs(v - value) < 0.005 ? value : Math.round(v);
  return <span className={className}>{formatPKR(shown)}</span>;
}

/** Percentage that animates, e.g. 0% → 62.5%. */
export function AnimatedPct({ value, digits = 1, className }: { value: number; digits?: number; className?: string }) {
  const v = useCountUp(value);
  return <span className={className}>{v.toFixed(digits)}%</span>;
}
