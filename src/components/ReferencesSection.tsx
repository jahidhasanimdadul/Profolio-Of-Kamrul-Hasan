import { Phone } from 'lucide-react';
import { ReferenceItem } from '../types/portfolio';
import { SpotlightCard } from './SpotlightCard';

interface ReferencesSectionProps {
  references?: ReferenceItem[];
}

export function ReferencesSection({ references }: ReferencesSectionProps) {
  if (!references || references.length === 0) {
    return null;
  }

  return (
    <section id="references" className="relative py-12 sm:py-16 border-t border-indigo-200/50 dark:border-white/5">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-mono tracking-widest text-violet-600 dark:text-violet-400">
              VERIFIED CONTACTS
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#14122B] dark:text-white mt-1">
              Professional References
            </h2>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {references.map((ref, idx) => (
            <SpotlightCard key={ref.id} className="p-6 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-mono text-sky-600 dark:text-sky-400 tabular-nums">
                  REF 0{idx + 1}
                </span>
                <span className="rounded-full border border-teal-500/35 bg-teal-500/10 px-2.5 py-0.5 text-[10px] font-mono text-teal-700 dark:text-teal-300">
                  Verified
                </span>
              </div>
              <p className="font-display text-lg font-bold text-[#14122B] dark:text-white">
                {ref.name}
              </p>
              <p className="text-sm font-medium text-zinc-700 dark:text-zinc-200">
                {ref.title}
              </p>
              <p className="text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
                {ref.organization}
              </p>
              {ref.phone && (
                <div className="pt-2">
                  <a
                    href={`tel:${ref.phone.replace(/\s+/g, '')}`}
                    className="inline-flex items-center gap-1.5 text-xs font-mono text-violet-600 dark:text-violet-300 hover:underline tabular-nums"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    <span>{ref.phone}</span>
                  </a>
                </div>
              )}
            </SpotlightCard>
          ))}
        </div>
      </div>
    </section>
  );
}
