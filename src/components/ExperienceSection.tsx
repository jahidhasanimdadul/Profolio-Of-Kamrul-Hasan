import { useEffect, useState } from 'react';
import {
  Award,
  Briefcase,
  Building2,
  Calendar,
  ChevronDown,
  ShieldCheck,
  User,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { ExperienceItem, TestimonialItem } from '../types/portfolio';
import { SpotlightCard } from './SpotlightCard';

interface ExperienceSectionProps {
  experience: ExperienceItem[];
  achievementImageUrl?: string;
  testimonial?: TestimonialItem;
}

export function ExperienceSection({
  experience,
  achievementImageUrl,
  testimonial,
}: ExperienceSectionProps) {
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    if (experience[0]) initial[experience[0].id] = true;
    return initial;
  });
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [achievementImageUrl]);

  const toggleItem = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const getRoleIcon = (idx: number) => {
    if (idx === 0) return <Award className="w-5 h-5 text-violet-600 dark:text-violet-300" />;
    if (idx === 1) return <Briefcase className="w-5 h-5 text-sky-600 dark:text-sky-300" />;
    return <Building2 className="w-5 h-5 text-indigo-600 dark:text-indigo-300" />;
  };

  const getIconBg = (idx: number) => {
    if (idx === 0) return 'bg-violet-500/15 border-violet-500/25';
    if (idx === 1) return 'bg-sky-500/15 border-sky-500/25';
    return 'bg-indigo-500/15 border-indigo-500/25';
  };

  return (
    <section id="experience" className="relative py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 space-y-16">
        {/* Top Two-Column Showcase Matching Reference Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          {/* Left: Kicker, Heading & Stacked Career Cards */}
          <div className="lg:col-span-7 space-y-6">
            <div className="space-y-2">
              <p className="text-xs font-mono tracking-widest text-sky-600 dark:text-sky-400">
                ACHIEVEMENTS &amp; CAREER
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#14122B] dark:text-white text-balance">
                Experience &amp;{' '}
                <span className="bg-gradient-to-r from-violet-600 to-sky-500 dark:from-violet-400 dark:to-sky-400 bg-clip-text text-transparent">
                  Progression
                </span>
              </h2>
            </div>

            <div className="space-y-4">
              {experience.map((item, idx) => {
                const isOpen = Boolean(expandedIds[item.id]);
                const badge = item.badgeText || (idx === 0 ? 'Current' : 'Verified');

                return (
                  <motion.div
                    key={item.id}
                    initial={{ opacity: 0, y: 12 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{ duration: 0.35, delay: idx * 0.06, ease: [0.16, 1, 0.3, 1] }}
                  >
                    <SpotlightCard className="p-4 sm:p-5 hover:border-violet-500/40 dark:hover:border-violet-400/40 transition-colors">
                      <button
                        type="button"
                        onClick={() => toggleItem(item.id)}
                        aria-expanded={isOpen}
                        className="w-full text-left flex items-center justify-between gap-4 focus-visible:outline-2 focus-visible:outline-violet-500 rounded-xl"
                      >
                        <div className="flex items-center gap-3.5 min-w-0">
                          <span
                            className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${getIconBg(
                              idx
                            )}`}
                          >
                            {getRoleIcon(idx)}
                          </span>
                          <div className="min-w-0">
                            <h3 className="font-display text-base sm:text-lg font-bold text-[#14122B] dark:text-white truncate">
                              {item.role}
                            </h3>
                            <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 truncate">
                              {item.company}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                          <span className="hidden sm:inline-flex items-center gap-1.5 text-xs font-mono text-zinc-500 dark:text-zinc-400 tabular-nums">
                            <Calendar className="w-3.5 h-3.5 text-violet-500 dark:text-violet-400" />
                            <span>{item.period}</span>
                          </span>

                          <span className="inline-flex items-center rounded-full border border-teal-500/40 bg-teal-500/10 px-2.5 py-0.5 text-[11px] font-mono font-medium text-teal-700 dark:text-teal-300">
                            {badge}
                          </span>

                          <ChevronDown
                            className={`no-print w-4 h-4 text-zinc-400 transition-transform duration-200 ${
                              isOpen ? 'rotate-180 text-violet-500' : ''
                            }`}
                          />
                        </div>
                      </button>

                      <AnimatePresence initial={false}>
                        {isOpen && (
                          <motion.div
                            key="details"
                            initial={{ opacity: 0, y: -4 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -4 }}
                            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                            className="mt-4 pt-4 border-t border-indigo-200/60 dark:border-white/10 space-y-3"
                          >
                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono text-zinc-500 dark:text-zinc-400">
                              <span className="sm:hidden">{item.period}</span>
                              <span>
                                {item.location} · {item.employmentType}
                              </span>
                            </div>

                            {item.summary && (
                              <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-300">
                                {item.summary}
                              </p>
                            )}

                            {item.highlights.length > 0 && (
                              <ul className="space-y-2 pt-1">
                                {item.highlights.map((bullet, bIdx) => (
                                  <li
                                    key={bIdx}
                                    className="flex items-start gap-2.5 text-xs sm:text-sm leading-relaxed text-zinc-700 dark:text-zinc-300"
                                  >
                                    <span
                                      aria-hidden="true"
                                      className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-gradient-to-r from-violet-500 to-sky-400"
                                    />
                                    <span>{bullet}</span>
                                  </li>
                                ))}
                              </ul>
                            )}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </SpotlightCard>
                  </motion.div>
                );
              })}
            </div>
          </div>

          {/* Right: Glowing Circular Achievement Portrait or Supply Chain Emblem */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-5 flex justify-center"
          >
            <div className="relative flex items-center justify-center w-72 h-72 sm:w-80 sm:h-80">
              <div
                aria-hidden="true"
                className="absolute inset-2 rounded-full bg-gradient-to-tr from-violet-600/45 via-indigo-500/35 to-sky-400/35 blur-2xl"
              />

              {achievementImageUrl && !imgError ? (
                <div className="relative z-10 h-60 w-60 sm:h-72 sm:w-72 overflow-hidden rounded-full border-4 border-white/80 dark:border-violet-400/35 bg-[#120F2B] shadow-[0_0_55px_rgba(124,58,237,0.32)]">
                  <img
                    src={achievementImageUrl}
                    alt="Career milestones and achievements"
                    referrerPolicy="no-referrer"
                    loading="lazy"
                    decoding="async"
                    onError={() => setImgError(true)}
                    className="h-full w-full object-cover object-top"
                  />
                </div>
              ) : (
                <div className="relative z-10 h-60 w-60 sm:h-72 sm:w-72 rounded-full border-4 border-white/80 dark:border-violet-400/30 bg-gradient-to-br from-[#1C1746] via-[#13102E] to-[#0B091D] shadow-[0_0_55px_rgba(109,40,217,0.35)] flex flex-col items-center justify-center p-6 text-center">
                  <div className="inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 to-sky-500 text-white shadow-lg shadow-violet-600/30 mb-4">
                    <ShieldCheck className="w-8 h-8" />
                  </div>
                  <p className="font-display text-lg font-bold text-white">
                    {experience.length} Career Stages
                  </p>
                  <p className="mt-1 text-xs font-mono text-sky-300">
                    2017 — Present · Zero Audit Gaps
                  </p>
                  <div className="mt-4 flex flex-wrap justify-center gap-1.5">
                    <span className="rounded-full border border-white/15 bg-white/10 px-2.5 py-0.5 text-[10px] font-mono text-violet-200">
                      Store &amp; ERP
                    </span>
                    <span className="rounded-full border border-white/15 bg-white/10 px-2.5 py-0.5 text-[10px] font-mono text-sky-200">
                      FIFO Control
                    </span>
                  </div>
                </div>
              )}

              {/* Subtle floating highlight pill */}
              <motion.div
                aria-hidden="true"
                animate={{ y: [0, -6, 0] }}
                transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
                className="no-print absolute bottom-3 right-2 z-20 flex items-center gap-2 rounded-2xl border border-indigo-200 dark:border-violet-400/30 bg-white/95 dark:bg-[#191538]/95 px-3.5 py-2 shadow-lg backdrop-blur-md"
              >
                <User className="w-4 h-4 text-violet-600 dark:text-violet-300" />
                <span className="text-xs font-semibold text-[#14122B] dark:text-white">
                  3 Promotions
                </span>
              </motion.div>
            </div>
          </motion.div>
        </div>

        {/* Optional Testimonial */}
        {testimonial?.quote && (
          <SpotlightCard className="p-6 sm:p-8">
            <blockquote>
              <p className="text-base sm:text-lg leading-relaxed text-zinc-800 dark:text-zinc-200 max-w-4xl">
                “{testimonial.quote}”
              </p>
              <footer className="mt-4 flex flex-wrap items-center gap-x-2 text-sm text-zinc-600 dark:text-zinc-400">
                <span className="font-semibold text-[#14122B] dark:text-white">
                  {testimonial.author}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {testimonial.role}, {testimonial.company}
                </span>
              </footer>
            </blockquote>
          </SpotlightCard>
        )}
      </div>
    </section>
  );
}
