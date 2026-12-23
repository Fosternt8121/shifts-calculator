import { useEffect, useRef, useState } from 'react';
import { formatNumber } from '../logic/dates';
import { prefersReducedMotion } from '../hooks/useHaptic';

interface AnimatedNumberProps {
  value: number;
  duration?: number;
  className?: string;
}

/** Плавно «докручивает» число до нового значения */
export function AnimatedNumber({ value, duration = 600, className }: AnimatedNumberProps) {
  const [display, setDisplay] = useState(value);
  const displayRef = useRef(value);
  const rafRef = useRef(0);

  useEffect(() => {
    const from = displayRef.current;
    if (prefersReducedMotion() || Math.abs(from - value) < 0.5) {
      displayRef.current = value;
      setDisplay(value);
      return;
    }

    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const next = from + (value - from) * eased;
      displayRef.current = next;
      setDisplay(next);
      if (t < 1) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        displayRef.current = value;
        setDisplay(value);
      }
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [value, duration]);

  return <span className={className}>{formatNumber(display)}</span>;
}
