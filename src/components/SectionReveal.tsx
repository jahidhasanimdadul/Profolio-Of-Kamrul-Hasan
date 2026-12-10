import { ReactNode, useRef } from 'react';
import { motion, useReducedMotion, useScroll, useSpring, useTransform } from 'motion/react';

export type SectionAccent = 'violet' | 'sky' | 'indigo';

interface SectionRevealProps {
  children: ReactNode;
  isActive?: boolean;
  showDivider?: boolean;
  accent?: SectionAccent;
}

const AURA_STYLES: Record<SectionAccent, string> = {
  violet: 'from-violet-500/12 via-indigo-500/6 to-transparent',
  sky: 'from-sky-500/12 via-indigo-500/6 to-transparent',
  indigo: 'from-indigo-500/12 via-violet-500/6 to-transparent',
};

const DIVIDER_ACTIVE_STYLES: Record<SectionAccent, string> = {
  violet: 'from-transparent via-violet-500/80 to-transparent',
  sky: 'from-transparent via-sky-400/80 to-transparent',
  indigo: 'from-transparent via-indigo-400/80 to-transparent',
};

export function SectionReveal({
  children,
  isActive = false,
  showDivider = true,
  accent = 'violet',
}: SectionRevealProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const shouldReduceMotion = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start 0.98', 'start 0.7'],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 170,
    damping: 26,
    mass: 0.35,
  });

  const y = useTransform(smoothProgress, [0, 1], [28, 0]);
  const scale = useTransform(smoothProgress, [0, 1], [0.985, 1]);
  const opacity = useTransform(smoothProgress, [0, 1], [0.3, 1]);

  return (
    <div ref={containerRef} className="relative overflow-x-clip">
      {/* Subtle Ambient Aura Synced With Active Header Section */}
      <motion.div
        aria-hidden="true"
        initial={false}
        animate={{ opacity: isActive ? 1 : 0 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className={`pointer-events-none absolute inset-x-0 top-0 mx-auto h-64 max-w-5xl rounded-full bg-gradient-to-b ${AURA_STYLES[accent]} blur-3xl`}
      />

      {showDivider && (
        <div aria-hidden="true" className="relative mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="h-px w-full bg-indigo-200/40 dark:bg-white/[0.06]" />
          <motion.div
            initial={false}
            animate={{
              scaleX: isActive ? 1 : 0,
              opacity: isActive ? 1 : 0,
            }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className={`absolute inset-x-4 sm:inset-x-6 lg:inset-x-8 top-0 h-[1.5px] origin-center rounded-full bg-gradient-to-r ${DIVIDER_ACTIVE_STYLES[accent]}`}
          />
        </div>
      )}

      <motion.div
        style={shouldReduceMotion ? undefined : { y, scale, opacity }}
      >
        {children}
      </motion.div>
    </div>
  );
}
