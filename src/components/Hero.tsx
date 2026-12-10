import { useEffect, useState } from 'react';
import {
  ClipboardList,
  Download,
  Github,
  Layers,
  Linkedin,
  Mail,
  PackageCheck,
  Phone,
  Truck,
  User,
} from 'lucide-react';
import { motion } from 'motion/react';
import { ProfileInfo } from '../types/portfolio';
import { getNormalizedCvUrl, triggerCvDownload } from '../utils/downloadCv';
import { scrollToSection } from '../utils/scrollNav';

interface HeroProps {
  profile: ProfileInfo;
  isActive?: boolean;
}

export function Hero({ profile, isActive = true }: HeroProps) {
  const [imgError, setImgError] = useState(false);
  const cvUrl = getNormalizedCvUrl(profile.originalPdfUrl);

  useEffect(() => {
    setImgError(false);
  }, [profile.portraitUrl]);

  return (
    <section
      id="top"
      className="relative overflow-hidden pt-12 sm:pt-16 pb-16 sm:pb-24"
    >
      {/* Atmospheric Radial Glows */}
      <motion.div
        aria-hidden="true"
        animate={{ opacity: isActive ? 1 : 0.45 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="pointer-events-none absolute -top-24 -left-24 h-[420px] w-[420px] rounded-full bg-violet-600/20 dark:bg-violet-600/25 blur-[130px]"
      />
      <motion.div
        aria-hidden="true"
        animate={{ opacity: isActive ? 1 : 0.45 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="pointer-events-none absolute top-10 right-0 h-[480px] w-[480px] rounded-full bg-indigo-500/20 dark:bg-indigo-600/25 blur-[140px]"
      />

      <div className="relative mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          {/* Left Column: Social Icons, Greeting, Gradient Name, Role & CTAs */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-6 space-y-6"
          >
            {/* Circular Contact / Social Icon Strip */}
            <div className="no-print flex flex-wrap items-center gap-3">
              <a
                href={`mailto:${profile.email}`}
                aria-label="Send email"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-indigo-200 dark:border-white/15 bg-white/80 dark:bg-white/[0.05] text-zinc-700 dark:text-zinc-200 hover:border-violet-500 hover:text-violet-600 dark:hover:text-violet-400 transition-colors"
              >
                <Mail className="w-4 h-4" />
              </a>
              {profile.phone && (
                <a
                  href={`tel:${profile.phone.replace(/\s+/g, '')}`}
                  aria-label="Call phone"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-indigo-200 dark:border-white/15 bg-white/80 dark:bg-white/[0.05] text-zinc-700 dark:text-zinc-200 hover:border-violet-500 hover:text-violet-600 dark:hover:text-violet-400 transition-colors"
                >
                  <Phone className="w-4 h-4" />
                </a>
              )}
              {profile.linkedin && (
                <a
                  href={profile.linkedin}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="LinkedIn profile"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-indigo-200 dark:border-white/15 bg-white/80 dark:bg-white/[0.05] text-zinc-700 dark:text-zinc-200 hover:border-violet-500 hover:text-violet-600 dark:hover:text-violet-400 transition-colors"
                >
                  <Linkedin className="w-4 h-4" />
                </a>
              )}
              {profile.github && (
                <a
                  href={profile.github}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="GitHub profile"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-indigo-200 dark:border-white/15 bg-white/80 dark:bg-white/[0.05] text-zinc-700 dark:text-zinc-200 hover:border-violet-500 hover:text-violet-600 dark:hover:text-violet-400 transition-colors"
                >
                  <Github className="w-4 h-4" />
                </a>
              )}
              {profile.twitter && (
                <a
                  href={profile.twitter}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Social X / Twitter profile"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-indigo-200 dark:border-white/15 bg-white/80 dark:bg-white/[0.05] text-zinc-700 dark:text-zinc-200 hover:border-violet-500 hover:text-violet-600 dark:hover:text-violet-400 transition-colors text-xs font-mono font-bold"
                >
                  X
                </a>
              )}
            </div>

            <div className="space-y-3">
              <p className="font-display text-2xl sm:text-3xl font-bold text-[#14122B] dark:text-white">
                {profile.greeting || "Hi, I'm"}
              </p>

              <h1 className="font-display text-[clamp(2.6rem,5.2vw,4.35rem)] font-extrabold leading-[1.04] tracking-tight bg-gradient-to-r from-violet-600 via-indigo-500 to-sky-500 dark:from-violet-400 dark:via-indigo-300 dark:to-sky-400 bg-clip-text text-transparent">
                {profile.name}
              </h1>

              <p className="text-lg sm:text-xl font-semibold text-zinc-800 dark:text-zinc-200">
                {profile.role}
              </p>
            </div>

            <p className="max-w-lg text-[15px] sm:text-base leading-relaxed text-zinc-600 dark:text-zinc-300">
              {profile.bio}
            </p>

            {/* Primary Pill CTA Buttons */}
            <div className="no-print flex flex-wrap items-center gap-4 pt-2">
              {cvUrl ? (
                <motion.a
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.98 }}
                  href={cvUrl}
                  download="Kamrul_Hasan_CV.pdf"
                  target={cvUrl.startsWith('data:') ? undefined : '_blank'}
                  rel={cvUrl.startsWith('data:') ? undefined : 'noreferrer'}
                  onClick={(e) => triggerCvDownload(e, cvUrl, 'Kamrul_Hasan_CV.pdf')}
                  className="inline-flex items-center justify-center gap-2 min-h-[46px] rounded-full bg-gradient-to-r from-violet-600 to-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-600/25 hover:from-violet-500 hover:to-indigo-500 transition-all whitespace-nowrap shrink-0"
                >
                  <Download className="w-4 h-4" />
                  <span>Download CV</span>
                </motion.a>
              ) : (
                <motion.a
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.98 }}
                  href="#projects"
                  onClick={(e) => {
                    e.preventDefault();
                    scrollToSection('#projects');
                  }}
                  className="inline-flex items-center justify-center gap-2 min-h-[46px] rounded-full bg-gradient-to-r from-violet-600 to-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-600/25 whitespace-nowrap shrink-0"
                >
                  <span>View Projects</span>
                </motion.a>
              )}

              <motion.a
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.98 }}
                href="#contact"
                onClick={(e) => {
                  e.preventDefault();
                  scrollToSection('#contact');
                }}
                className="inline-flex items-center justify-center gap-2 min-h-[46px] rounded-full border border-indigo-200 dark:border-violet-400/35 bg-white/80 dark:bg-white/[0.04] px-6 py-3 text-sm font-semibold text-[#14122B] dark:text-white hover:border-violet-500 transition-colors whitespace-nowrap shrink-0"
              >
                <Mail className="w-4 h-4 text-violet-600 dark:text-violet-400" />
                <span>Hire Me</span>
              </motion.a>
            </div>
          </motion.div>

          {/* Right Column: Glowing Circular Character / Executive Showcase with Floating Icons */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-6 flex items-center justify-center py-6"
          >
            <div className="relative flex items-center justify-center w-72 h-72 sm:w-88 sm:h-88">
              {/* Glowing Violet Backdrop Aura */}
              <div
                aria-hidden="true"
                className="absolute inset-2 rounded-full bg-gradient-to-tr from-violet-600/45 via-indigo-500/35 to-sky-400/35 blur-2xl"
              />

              {/* Circular Studio Portrait Container */}
              <div className="relative z-10 h-60 w-60 sm:h-72 sm:w-72 overflow-hidden rounded-full border-4 border-white/80 dark:border-violet-400/35 bg-gradient-to-b from-violet-950/60 to-[#0B091D] shadow-[0_0_60px_rgba(124,58,237,0.35)]">
                {!imgError && profile.portraitUrl ? (
                  <img
                    src={profile.portraitUrl}
                    alt={`Portrait of ${profile.name}`}
                    referrerPolicy="no-referrer"
                    loading="eager"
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

              {/* Floating Domain Icon Tiles */}
              <motion.div
                aria-hidden="true"
                animate={{ y: [0, -8, 0] }}
                transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
                className="no-print absolute top-4 left-2 sm:left-4 z-20 flex h-12 w-12 items-center justify-center rounded-2xl border border-indigo-200 dark:border-violet-400/30 bg-white/90 dark:bg-[#191538]/90 shadow-lg backdrop-blur-md"
              >
                <PackageCheck className="w-5 h-5 text-violet-600 dark:text-violet-300" />
              </motion.div>

              <motion.div
                aria-hidden="true"
                animate={{ y: [0, 8, 0] }}
                transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
                className="no-print absolute top-6 right-0 sm:right-2 z-20 flex h-12 w-12 items-center justify-center rounded-2xl border border-indigo-200 dark:border-sky-400/30 bg-white/90 dark:bg-[#191538]/90 shadow-lg backdrop-blur-md"
              >
                <ClipboardList className="w-5 h-5 text-sky-600 dark:text-sky-300" />
              </motion.div>

              <motion.div
                aria-hidden="true"
                animate={{ y: [0, -7, 0] }}
                transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
                className="no-print absolute bottom-6 right-2 sm:right-4 z-20 flex h-12 w-12 items-center justify-center rounded-2xl border border-indigo-200 dark:border-indigo-400/30 bg-white/90 dark:bg-[#191538]/90 shadow-lg backdrop-blur-md"
              >
                <Truck className="w-5 h-5 text-indigo-600 dark:text-indigo-300" />
              </motion.div>

              <motion.div
                aria-hidden="true"
                animate={{ y: [0, 6, 0] }}
                transition={{ duration: 4.2, repeat: Infinity, ease: 'easeInOut' }}
                className="no-print absolute bottom-8 left-0 sm:left-2 z-20 flex h-11 w-11 items-center justify-center rounded-2xl border border-indigo-200 dark:border-violet-400/30 bg-white/90 dark:bg-[#191538]/90 shadow-lg backdrop-blur-md"
              >
                <Layers className="w-5 h-5 text-violet-600 dark:text-violet-300" />
              </motion.div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
