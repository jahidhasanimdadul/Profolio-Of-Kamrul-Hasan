import { useEffect, useState } from 'react';
import { ArrowRight, User } from 'lucide-react';
import { motion } from 'motion/react';
import { KeyMetric, ProfileInfo } from '../types/portfolio';
import { AnimatedCounter } from './AnimatedCounter';
import { SpotlightCard } from './SpotlightCard';
import { scrollToSection } from '../utils/scrollNav';

interface AboutSectionProps {
  profile: ProfileInfo;
  metrics: KeyMetric[];
}

export function AboutSection({ profile, metrics }: AboutSectionProps) {
  const [imgError, setImgError] = useState(false);
  const imageSrc = profile.aboutImageUrl || profile.portraitUrl;

  useEffect(() => {
    setImgError(false);
  }, [imageSrc]);

  const words = (profile.aboutHeadline || 'Turning Supply Chains Into Reliable Flow').split(' ');
  const splitIndex = Math.max(1, words.length - 2);
  const firstHalf = words.slice(0, splitIndex).join(' ');
  const secondHalf = words.slice(splitIndex).join(' ');

  return (
    <section id="about" className="relative py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          {/* Left Circular Glowing Portrait */}
          <motion.div
            initial={{ opacity: 0, x: -14 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-5 flex justify-center"
          >
            <div className="relative flex items-center justify-center">
              <div
                aria-hidden="true"
                className="absolute inset-0 rounded-full bg-gradient-to-tr from-violet-600/40 via-indigo-500/30 to-sky-400/30 blur-2xl"
              />
              <div className="relative h-60 w-60 sm:h-72 sm:w-72 overflow-hidden rounded-full border-4 border-white/80 dark:border-violet-400/30 bg-[#13102A] shadow-[0_0_55px_rgba(109,40,217,0.32)]">
                {!imgError && imageSrc ? (
                  <img
                    src={imageSrc}
                    alt={`${profile.name} profile`}
                    referrerPolicy="no-referrer"
                    loading="lazy"
                    decoding="async"
                    onError={() => setImgError(true)}
                    className="h-full w-full object-cover object-top"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center">
                    <User className="w-16 h-16 text-violet-300" />
                  </div>
                )}
              </div>
            </div>
          </motion.div>

          {/* Right About Text + 3 Metric Cards + Let's Talk CTA */}
          <motion.div
            initial={{ opacity: 0, x: 14 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-7 space-y-6"
          >
            <div className="space-y-2">
              <p className="text-xs font-mono tracking-widest text-violet-600 dark:text-violet-400">
                {profile.aboutKicker || 'ABOUT ME'}
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#14122B] dark:text-white text-balance">
                {firstHalf}{' '}
                <span className="bg-gradient-to-r from-violet-600 to-sky-500 dark:from-violet-400 dark:to-sky-400 bg-clip-text text-transparent">
                  {secondHalf}
                </span>
              </h2>
            </div>

            <p className="text-[15px] sm:text-base leading-relaxed text-zinc-600 dark:text-zinc-300">
              {profile.aboutBio || profile.bio}
            </p>

            {/* 3 Stat Cards matching screenshot */}
            <div className="grid grid-cols-3 gap-3 sm:gap-4 pt-1">
              {metrics.slice(0, 3).map((metric) => (
                <SpotlightCard key={metric.id} className="p-4 text-center">
                  <p className="font-display text-xl sm:text-2xl font-bold text-[#14122B] dark:text-white tabular-nums">
                    <AnimatedCounter value={metric.value} />
                  </p>
                  <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400 truncate">
                    {metric.label}
                  </p>
                </SpotlightCard>
              ))}
            </div>

            <div className="no-print pt-2">
              <motion.a
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.98 }}
                href="#contact"
                onClick={(e) => {
                  e.preventDefault();
                  scrollToSection('#contact');
                }}
                className="inline-flex items-center gap-2 min-h-[44px] rounded-full bg-gradient-to-r from-violet-600 to-indigo-600 px-6 py-2.5 text-sm font-semibold text-white shadow-lg shadow-violet-600/25 hover:from-violet-500 hover:to-indigo-500 transition-all"
              >
                <span>Let’s Talk</span>
                <ArrowRight className="w-4 h-4" />
              </motion.a>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
