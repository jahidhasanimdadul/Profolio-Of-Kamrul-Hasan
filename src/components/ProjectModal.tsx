import { useEffect, useState } from 'react';
import { ArrowUpRight, X } from 'lucide-react';
import { ProjectItem } from '../types/portfolio';

interface ProjectModalProps {
  project: ProjectItem | null;
  onClose: () => void;
}

export function ProjectModal({ project, onClose }: ProjectModalProps) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [project]);

  useEffect(() => {
    if (!project) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [project, onClose]);

  if (!project) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="project-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/75 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl border border-indigo-200/80 dark:border-violet-500/25 bg-white dark:bg-[#110F26] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 px-6 py-4 border-b border-indigo-200/70 dark:border-white/10 bg-white/95 dark:bg-[#110F26]/95 backdrop-blur-sm">
          <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-sky-600 dark:text-sky-400 tabular-nums">
            <span>{project.category}</span>
            <span aria-hidden="true">·</span>
            <span>{project.year}</span>
            <span aria-hidden="true">·</span>
            <span>{project.role}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close case study"
            className="inline-flex items-center justify-center w-9 h-9 rounded-full border border-indigo-200 dark:border-white/15 text-zinc-700 dark:text-zinc-200 hover:border-violet-500 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {project.imageUrl && !imgFailed && (
          <div className="aspect-[16/9] w-full overflow-hidden border-b border-indigo-200/70 dark:border-white/10 bg-zinc-900">
            <img
              src={project.imageUrl}
              alt={`${project.title} preview`}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="h-full w-full object-cover"
            />
          </div>
        )}

        <div className="p-6 sm:p-8 space-y-6">
          <div>
            <h2
              id="project-modal-title"
              className="font-display text-2xl sm:text-3xl font-bold text-[#14122B] dark:text-white"
            >
              {project.title}
            </h2>
            <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
              Organization: {project.client}
            </p>
          </div>

          <p className="text-[15px] leading-relaxed text-zinc-700 dark:text-zinc-300">
            {project.summary}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-5 border-t border-indigo-200/70 dark:border-white/10">
            <div>
              <h3 className="text-xs font-mono text-violet-600 dark:text-violet-400 mb-1.5">
                OPERATIONAL OUTCOME
              </h3>
              <p className="text-sm font-medium text-[#14122B] dark:text-white">
                {project.outcome}
              </p>
            </div>
            <div>
              <h3 className="text-xs font-mono text-violet-600 dark:text-violet-400 mb-1.5">
                SYSTEMS &amp; CONTROLS
              </h3>
              <p className="text-sm font-mono text-zinc-700 dark:text-zinc-300">
                {project.stack.join(' · ')}
              </p>
            </div>
          </div>

          {(project.liveUrl || project.repoUrl) && (
            <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-indigo-200/70 dark:border-white/10">
              {project.liveUrl && (
                <a
                  href={project.liveUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 min-h-[42px] px-5 py-2 rounded-full bg-gradient-to-r from-violet-600 to-indigo-600 text-sm font-semibold text-white"
                >
                  <span>Visit Project</span>
                  <ArrowUpRight className="w-4 h-4" />
                </a>
              )}
              {project.repoUrl && (
                <a
                  href={project.repoUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 min-h-[42px] px-5 py-2 rounded-full border border-indigo-200 dark:border-white/15 text-sm font-semibold text-[#14122B] dark:text-white"
                >
                  <span>Source / Reference</span>
                  <ArrowUpRight className="w-4 h-4" />
                </a>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
