import { useMemo, useState } from 'react';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Layers,
  PackageCheck,
  Truck,
} from 'lucide-react';
import { motion } from 'motion/react';
import { ProjectItem } from '../types/portfolio';
import { SpotlightCard } from './SpotlightCard';

interface ProjectsSectionProps {
  projects: ProjectItem[];
  onSelectProject: (project: ProjectItem) => void;
}

const PREVIEW_THEMES = [
  'from-violet-600 via-fuchsia-600 to-indigo-700',
  'from-slate-900 via-indigo-950 to-violet-900',
  'from-sky-500 via-cyan-600 to-indigo-700',
  'from-indigo-600 via-violet-600 to-purple-700',
];

export function ProjectsSection({ projects, onSelectProject }: ProjectsSectionProps) {
  const [startIndex, setStartIndex] = useState(0);

  const visibleProjects = useMemo(() => {
    if (projects.length <= 4) {
      if (projects.length <= 1) return projects;
      const rotated: ProjectItem[] = [];
      for (let i = 0; i < projects.length; i += 1) {
        rotated.push(projects[(startIndex + i) % projects.length]);
      }
      return rotated;
    }
    const slice: ProjectItem[] = [];
    for (let i = 0; i < 4; i += 1) {
      slice.push(projects[(startIndex + i) % projects.length]);
    }
    return slice;
  }, [projects, startIndex]);

  const handlePrev = () => {
    if (projects.length === 0) return;
    setStartIndex((prev) => (prev - 1 + projects.length) % projects.length);
  };

  const handleNext = () => {
    if (projects.length === 0) return;
    setStartIndex((prev) => (prev + 1) % projects.length);
  };

  const getMiniGraphic = (project: ProjectItem, idx: number) => {
    const gradient = PREVIEW_THEMES[idx % PREVIEW_THEMES.length];
    const lower = project.category.toLowerCase();
    const Icon = lower.includes('erp')
      ? ClipboardCheck
      : lower.includes('material')
        ? Truck
        : lower.includes('inventory')
          ? PackageCheck
          : Layers;

    return (
      <div
        className={`relative h-36 sm:h-40 w-full overflow-hidden rounded-xl bg-gradient-to-br ${gradient} p-3.5 flex flex-col justify-between text-white shadow-inner`}
      >
        <div
          aria-hidden="true"
          className="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-white/15 blur-xl"
        />
        <div className="relative z-10 flex items-center justify-between gap-2">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-white/15 backdrop-blur-sm">
            <Icon className="w-4 h-4 text-white" />
          </span>
          <span className="rounded-full bg-black/25 px-2 py-0.5 text-[10px] font-mono text-white/90 tabular-nums">
            {project.year}
          </span>
        </div>

        {/* Mini Dashboard Preview Bars */}
        <div className="relative z-10 rounded-lg bg-black/25 backdrop-blur-sm border border-white/15 p-2.5 space-y-1.5">
          <div className="flex items-center justify-between text-[10px] font-mono text-white/80">
            <span className="truncate">{project.client}</span>
            <span>Active</span>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            <div className="h-1.5 rounded-full bg-white/80" />
            <div className="h-1.5 rounded-full bg-white/45" />
            <div className="h-1.5 rounded-full bg-sky-300/80" />
          </div>
        </div>
      </div>
    );
  };

  return (
    <section id="projects" className="relative py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Header + Circular < > Navigation Buttons matching screenshot */}
        <div className="flex items-center justify-between gap-4">
          <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#14122B] dark:text-white">
            My Operational{' '}
            <span className="bg-gradient-to-r from-violet-600 to-sky-500 dark:from-violet-400 dark:to-sky-400 bg-clip-text text-transparent">
              Projects
            </span>
          </h2>

          {projects.length > 1 && (
            <div className="no-print flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={handlePrev}
                aria-label="Previous project"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-indigo-200 dark:border-white/15 bg-white/85 dark:bg-[#110F26] text-zinc-700 dark:text-zinc-200 hover:border-violet-500 hover:text-violet-600 dark:hover:text-violet-400 transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleNext}
                aria-label="Next project"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-indigo-200 dark:border-white/15 bg-white/85 dark:bg-[#110F26] text-zinc-700 dark:text-zinc-200 hover:border-violet-500 hover:text-violet-600 dark:hover:text-violet-400 transition-colors"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        {/* 4-Card Carousel Grid matching screenshot */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {visibleProjects.map((project, idx) => (
            <motion.div
              key={project.id}
              layout
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              whileHover={{ y: -4 }}
              transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            >
              <SpotlightCard className="h-full p-3.5 hover:border-violet-500/45 dark:hover:border-violet-400/45 transition-colors">
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => onSelectProject(project)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectProject(project);
                    }
                  }}
                  className="group flex flex-col justify-between h-full text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-violet-500 rounded-xl"
                >
                  {project.imageUrl ? (
                    <div className="h-36 sm:h-40 w-full overflow-hidden rounded-xl bg-zinc-900">
                      <img
                        src={project.imageUrl}
                        alt={project.title}
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    </div>
                  ) : (
                    getMiniGraphic(project, idx)
                  )}

                  <div className="flex items-center justify-between gap-3 pt-4 px-1 pb-1">
                    <div className="min-w-0">
                      <h3 className="font-display text-base font-bold text-[#14122B] dark:text-white truncate group-hover:text-violet-600 dark:group-hover:text-violet-300 transition-colors">
                        {project.title}
                      </h3>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate mt-0.5">
                        {project.category}
                      </p>
                    </div>

                    <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-indigo-200 dark:border-white/15 bg-indigo-50/70 dark:bg-white/[0.04] text-zinc-700 dark:text-zinc-200 group-hover:bg-violet-600 group-hover:border-violet-600 group-hover:text-white transition-colors">
                      <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              </SpotlightCard>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
