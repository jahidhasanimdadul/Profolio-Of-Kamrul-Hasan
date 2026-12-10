import { useMemo, useState } from 'react';
import {
  ChevronDown,
  ClipboardCheck,
  Database,
  FileSpreadsheet,
  GraduationCap,
  Layers,
  PackageCheck,
  Search,
  Users,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  CertificationItem,
  EducationItem,
  PersonalDetails,
  SkillGroup,
  SkillMeter,
} from '../types/portfolio';
import { SpotlightCard } from './SpotlightCard';

interface SkillsEducationSectionProps {
  skillMeters: SkillMeter[];
  skills: SkillGroup[];
  education: EducationItem[];
  certifications: CertificationItem[];
  languages?: string[];
  qualities?: string[];
  personalInfo?: PersonalDetails;
}

export function SkillsEducationSection({
  skillMeters,
  skills,
  education,
  certifications,
  languages,
  qualities,
  personalInfo,
}: SkillsEducationSectionProps) {
  const [skillQuery, setSkillQuery] = useState('');
  const [showPersonal, setShowPersonal] = useState(false);

  const filteredMeters = useMemo(() => {
    const q = skillQuery.trim().toLowerCase();
    if (!q) return skillMeters;
    return skillMeters.filter(
      (m) => m.name.toLowerCase().includes(q) || m.category.toLowerCase().includes(q)
    );
  }, [skillMeters, skillQuery]);

  const filteredGroups = useMemo(() => {
    const q = skillQuery.trim().toLowerCase();
    if (!q) return skills;
    return skills
      .map((group) => {
        if (group.category.toLowerCase().includes(q)) return group;
        const matchingItems = group.items.filter((item) => item.toLowerCase().includes(q));
        if (matchingItems.length > 0) return { ...group, items: matchingItems };
        return null;
      })
      .filter((g): g is SkillGroup => g !== null);
  }, [skills, skillQuery]);

  const getMeterVisual = (name: string, index: number) => {
    const lower = name.toLowerCase();
    const styles = [
      { bg: 'bg-sky-500/15 border-sky-400/30', icon: <PackageCheck className="w-5 h-5 text-sky-500 dark:text-sky-400" /> },
      { bg: 'bg-violet-500/15 border-violet-400/30', icon: <Database className="w-5 h-5 text-violet-600 dark:text-violet-400" /> },
      { bg: 'bg-indigo-500/15 border-indigo-400/30', icon: <Layers className="w-5 h-5 text-indigo-600 dark:text-indigo-400" /> },
      { bg: 'bg-emerald-500/15 border-emerald-400/30', icon: <FileSpreadsheet className="w-5 h-5 text-emerald-600 dark:text-emerald-400" /> },
      { bg: 'bg-amber-500/15 border-amber-400/30', icon: <ClipboardCheck className="w-5 h-5 text-amber-600 dark:text-amber-400" /> },
      { bg: 'bg-fuchsia-500/15 border-fuchsia-400/30', icon: <Users className="w-5 h-5 text-fuchsia-600 dark:text-fuchsia-400" /> },
    ];
    if (lower.includes('erp') || lower.includes('grn')) return styles[1];
    if (lower.includes('fifo') || lower.includes('lot')) return styles[2];
    if (lower.includes('excel') || lower.includes('office')) return styles[3];
    if (lower.includes('audit') || lower.includes('reconcil')) return styles[4];
    if (lower.includes('lead') || lower.includes('coordinat')) return styles[5];
    return styles[index % styles.length];
  };

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-16 sm:py-24 space-y-16">
      {/* EXPERTISE: Skills & Capabilities Matching Screenshot */}
      <section id="skills" className="space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-2">
            <p className="text-xs font-mono tracking-widest text-sky-600 dark:text-sky-400">
              EXPERTISE
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#14122B] dark:text-white">
              Skills &amp;{' '}
              <span className="bg-gradient-to-r from-violet-600 to-sky-500 dark:from-violet-400 dark:to-sky-400 bg-clip-text text-transparent">
                Capabilities
              </span>
            </h2>
          </div>

          <div className="no-print relative w-full sm:w-60">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-zinc-400" />
            <input
              type="text"
              value={skillQuery}
              onChange={(e) => setSkillQuery(e.target.value)}
              placeholder="Filter skills (e.g. ERP, FIFO)..."
              aria-label="Filter skills"
              className="w-full min-h-[40px] rounded-full border border-indigo-200/80 dark:border-white/15 bg-white/85 dark:bg-[#110F26]/90 pl-9 pr-8 py-1.5 text-xs text-[#14122B] dark:text-zinc-100 placeholder:text-zinc-400 focus:border-violet-500 focus:outline-none"
            />
            {skillQuery && (
              <button
                type="button"
                onClick={() => setSkillQuery('')}
                aria-label="Clear filter"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Percentage Skill Meter Cards Grid */}
        {filteredMeters.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            {filteredMeters.map((meter, idx) => {
              const clamped = Math.max(0, Math.min(100, Number(meter.level) || 0));
              const visual = getMeterVisual(meter.name, idx);

              return (
                <motion.div
                  key={meter.id}
                  initial={{ opacity: 0, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.3, delay: idx * 0.04 }}
                >
                  <SpotlightCard className="p-4 sm:p-5 h-full hover:border-violet-500/40 dark:hover:border-violet-400/40 transition-colors">
                    <div className="flex items-center gap-3.5">
                      <span
                        className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${visual.bg}`}
                      >
                        {visual.icon}
                      </span>
                      <div className="min-w-0 flex-1 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="font-display text-sm sm:text-[15px] font-bold text-[#14122B] dark:text-white truncate">
                            {meter.name}
                          </h3>
                        </div>
                        <div className="flex items-center gap-3">
                          <div className="h-2 flex-1 rounded-full bg-indigo-100 dark:bg-white/10 overflow-hidden">
                            <motion.div
                              initial={{ scaleX: 0 }}
                              whileInView={{ scaleX: clamped / 100 }}
                              viewport={{ once: true, amount: 0.3 }}
                              transition={{ duration: 0.7, delay: 0.1 + idx * 0.05, ease: [0.16, 1, 0.3, 1] }}
                              className="h-full w-full origin-left rounded-full bg-gradient-to-r from-violet-600 via-indigo-500 to-sky-400"
                            />
                          </div>
                          <span className="text-xs font-mono font-semibold text-zinc-600 dark:text-zinc-300 tabular-nums shrink-0">
                            {clamped}%
                          </span>
                        </div>
                      </div>
                    </div>
                  </SpotlightCard>
                </motion.div>
              );
            })}
          </div>
        )}

        {/* Categorized Discipline Breakdown + Languages + Qualities */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          {filteredGroups.map((group) => (
            <SpotlightCard key={group.id} className="p-5 space-y-3">
              <h3 className="font-display text-sm font-bold text-[#14122B] dark:text-white pb-2.5 border-b border-indigo-200/60 dark:border-white/10">
                {group.category}
              </h3>
              <ul className="space-y-1.5">
                {group.items.map((item, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2 text-xs leading-relaxed text-zinc-600 dark:text-zinc-300"
                  >
                    <span
                      aria-hidden="true"
                      className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-violet-500 dark:bg-sky-400"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </SpotlightCard>
          ))}
        </div>

        {(languages?.length || qualities?.length) && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {languages && languages.length > 0 && (
              <SpotlightCard className="p-5 sm:p-6">
                <h3 className="font-display text-base font-bold text-[#14122B] dark:text-white pb-2.5 border-b border-indigo-200/60 dark:border-white/10">
                  Languages
                </h3>
                <p className="mt-3 text-sm text-zinc-600 dark:text-zinc-300">
                  {languages.join(' · ')}
                </p>
              </SpotlightCard>
            )}

            {qualities && qualities.length > 0 && (
              <SpotlightCard className="p-5 sm:p-6">
                <h3 className="font-display text-base font-bold text-[#14122B] dark:text-white pb-2.5 border-b border-indigo-200/60 dark:border-white/10">
                  Key Qualities
                </h3>
                <ul className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {qualities.map((q, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2 text-xs sm:text-sm text-zinc-600 dark:text-zinc-300"
                    >
                      <span
                        aria-hidden="true"
                        className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-gradient-to-r from-violet-500 to-sky-400"
                      />
                      <span>{q}</span>
                    </li>
                  ))}
                </ul>
              </SpotlightCard>
            )}
          </div>
        )}
      </section>

      {/* EDUCATION & CERTIFICATIONS */}
      <section id="education" className="space-y-6">
        <div className="space-y-2">
          <p className="text-xs font-mono tracking-widest text-violet-600 dark:text-violet-400">
            ACADEMIC BACKGROUND
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#14122B] dark:text-white">
            Education &amp;{' '}
            <span className="bg-gradient-to-r from-violet-600 to-sky-500 dark:from-violet-400 dark:to-sky-400 bg-clip-text text-transparent">
              Credentials
            </span>
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {education.map((edu, idx) => (
            <motion.div
              key={edu.id}
              initial={{ opacity: 0.4, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: false, amount: 0.15 }}
              transition={{ duration: 0.3, delay: idx * 0.05 }}
            >
              <SpotlightCard className="p-5 sm:p-6 h-full flex items-start gap-4">
                <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-violet-500/25 bg-violet-500/15">
                  <GraduationCap className="w-5 h-5 text-violet-600 dark:text-violet-300" />
                </span>
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-sky-600 dark:text-sky-400 tabular-nums">
                    <span>{edu.period}</span>
                    {edu.location && (
                      <span className="text-zinc-500 dark:text-zinc-400">{edu.location}</span>
                    )}
                  </div>
                  <h3 className="font-display text-base sm:text-lg font-bold text-[#14122B] dark:text-white">
                    {edu.degree}
                  </h3>
                  <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
                    {edu.institution}
                  </p>
                  {edu.honors && (
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
                      {edu.honors}
                    </p>
                  )}
                </div>
              </SpotlightCard>
            </motion.div>
          ))}
        </div>

        {certifications.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {certifications.map((cert) => (
              <SpotlightCard key={cert.id} className="p-4 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#14122B] dark:text-white truncate">
                    {cert.title}
                  </p>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
                    {cert.issuer}
                  </p>
                </div>
                <span className="text-xs font-mono text-sky-600 dark:text-sky-400 tabular-nums shrink-0">
                  {cert.year}
                </span>
              </SpotlightCard>
            ))}
          </div>
        )}
      </section>

      {/* Collapsible Personal Particulars */}
      {personalInfo && (
        <SpotlightCard className="overflow-hidden">
          <button
            type="button"
            onClick={() => setShowPersonal((prev) => !prev)}
            aria-expanded={showPersonal}
            className="w-full flex items-center justify-between gap-4 px-6 py-5 text-left hover:bg-indigo-50/60 dark:hover:bg-white/[0.03] transition-colors focus-visible:outline-2 focus-visible:outline-violet-500"
          >
            <div>
              <h3 className="font-display text-base sm:text-lg font-bold text-[#14122B] dark:text-white">
                Personal Particulars &amp; Permanent Address
              </h3>
              <p className="text-xs font-mono text-zinc-500 dark:text-zinc-400 mt-0.5">
                {personalInfo.nationality} · DOB {personalInfo.dateOfBirth} · Blood Group{' '}
                {personalInfo.bloodGroup}
              </p>
            </div>
            <ChevronDown
              className={`w-5 h-5 text-violet-600 dark:text-violet-400 transition-transform duration-200 shrink-0 ${
                showPersonal ? 'rotate-180' : ''
              }`}
            />
          </button>

          <AnimatePresence initial={false}>
            {showPersonal && (
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                className="px-6 pb-6 pt-5 border-t border-indigo-200/60 dark:border-white/10"
              >
                <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-4 text-sm">
                  <div>
                    <dt className="text-xs font-mono text-zinc-500 dark:text-zinc-400">
                      Father’s Name
                    </dt>
                    <dd className="mt-1 font-medium text-[#14122B] dark:text-white">
                      {personalInfo.fatherName}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-mono text-zinc-500 dark:text-zinc-400">
                      Mother’s Name
                    </dt>
                    <dd className="mt-1 font-medium text-[#14122B] dark:text-white">
                      {personalInfo.motherName}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-mono text-zinc-500 dark:text-zinc-400">
                      Date of Birth
                    </dt>
                    <dd className="mt-1 font-medium text-[#14122B] dark:text-white tabular-nums">
                      {personalInfo.dateOfBirth}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-mono text-zinc-500 dark:text-zinc-400">
                      Nationality &amp; Blood Group
                    </dt>
                    <dd className="mt-1 font-medium text-[#14122B] dark:text-white">
                      {personalInfo.nationality} · {personalInfo.bloodGroup}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-mono text-zinc-500 dark:text-zinc-400">
                      Marital Status &amp; Religion
                    </dt>
                    <dd className="mt-1 font-medium text-[#14122B] dark:text-white">
                      {personalInfo.maritalStatus} · {personalInfo.religion}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-mono text-zinc-500 dark:text-zinc-400">Height</dt>
                    <dd className="mt-1 font-medium text-[#14122B] dark:text-white tabular-nums">
                      {personalInfo.height}
                    </dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="text-xs font-mono text-zinc-500 dark:text-zinc-400">
                      Present &amp; Permanent Address
                    </dt>
                    <dd className="mt-1 font-medium text-[#14122B] dark:text-white">
                      {personalInfo.presentAddress}
                    </dd>
                  </div>
                </dl>
              </motion.div>
            )}
          </AnimatePresence>
        </SpotlightCard>
      )}
    </div>
  );
}
