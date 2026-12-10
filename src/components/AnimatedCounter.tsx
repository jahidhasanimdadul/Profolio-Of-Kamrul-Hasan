import { useEffect, useRef, useState } from 'react';
import { animate, useInView } from 'motion/react';

interface AnimatedCounterProps {
  value: string;
}

/**
 * Animates the leading numeric portion of a metric string (e.g. "8+ Years" -> 0..8 -> "8+ Years")
 * on viewport entry while preserving non-numeric labels cleanly.
 */
export function AnimatedCounter({ value }: AnimatedCounterProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.5 });

  const match = value.match(/^([^\d]*)(\d+(?:\.\d+)?)(.*)$/);
  const prefix = match?.[1] ?? '';
  const targetNum = match ? Number(match[2]) : null;
  const suffix = match?.[3] ?? '';
  const decimals = match?.[2]?.includes('.') ? match[2].split('.')[1].length : 0;

  const [display, setDisplay] = useState<string>(value);

  useEffect(() => {
    if (!inView || targetNum === null || Number.isNaN(targetNum)) {
      setDisplay(value);
      return;
    }

    const controls = animate(0, targetNum, {
      duration: 0.9,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (latest) => {
        const formatted = decimals > 0 ? latest.toFixed(decimals) : Math.round(latest).toString();
        setDisplay(`${prefix}${formatted}${suffix}`);
      },
      onComplete: () => {
        setDisplay(value);
      },
    });

    return () => controls.stop();
  }, [inView, targetNum, prefix, suffix, decimals, value]);

  return (
    <span ref={ref} className="tabular-nums">
      {display}
    </span>
  );
}
