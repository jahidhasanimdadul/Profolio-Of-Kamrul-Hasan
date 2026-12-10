import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { ArrowUp } from 'lucide-react';
import { AnimatePresence, MotionConfig, motion, useScroll } from 'motion/react';
import { DEFAULT_PORTFOLIO } from './data/defaultPortfolio';
import {
  OperationType,
  VisitorDeviceType,
  db,
  handleFirestoreError,
  recordPortfolioVisit,
  removeVisitorPresence,
  upsertVisitorPresence,
} from './firebase';
import { PortfolioData, ProjectItem } from './types/portfolio';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Navbar } from './components/Navbar';
import { Hero } from './components/Hero';
import { AboutSection } from './components/AboutSection';
import { ExperienceSection } from './components/ExperienceSection';
import { SkillsEducationSection } from './components/SkillsEducationSection';
import { ProjectsSection } from './components/ProjectsSection';
import { ContactSection } from './components/ContactSection';
import { ReferencesSection } from './components/ReferencesSection';
import { SectionReveal } from './components/SectionReveal';
import { Footer } from './components/Footer';
import { scrollToSection, subscribeScrollNavigation } from './utils/scrollNav';

const SECTION_ORDER = [
  '#top',
  '#about',
  '#experience',
  '#skills',
  '#education',
  '#projects',
  '#contact',
  '#references',
] as const;

function mapSectionToNavHref(sectionHref: string): string {
  if (sectionHref === '#education') return '#skills';
  if (sectionHref === '#references') return '#contact';
  return sectionHref;
}

const ProjectModal = lazy(() =>
  import('./components/ProjectModal').then((m) => ({ default: m.ProjectModal }))
);
const AdminPanel = lazy(() =>
  import('./components/AdminPanel').then((m) => ({ default: m.AdminPanel }))
);

const STORAGE_KEY_THEME = 'portfolio_theme_v3';

declare global {
  interface Window {
    __IS_BLOGGER_THEME__?: boolean;
    __DEFAULT_PORTFOLIO_OVERRIDE__?: Partial<PortfolioData>;
    __BLOGGER_PORTRAIT_DATA_URI__?: string;
    __BLOGGER_ABOUT_PORTRAIT_DATA_URI__?: string;
    __BLOGGER_ACHIEVEMENT_PORTRAIT_DATA_URI__?: string;
    __BLOGGER_DEFAULT_PDF_DATA_URI__?: string;
  }
}

function isBloggerHost(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    Boolean(window.__IS_BLOGGER_THEME__) ||
    window.location.hostname.toLowerCase().endsWith('.blogspot.com')
  );
}

function isAdminLocation(): boolean {
  if (typeof window === 'undefined') return false;
  const path = window.location.pathname.replace(/\/+$/, '');
  const hash = window.location.hash;
  const search = new URLSearchParams(window.location.search);
  return (
    path === '/admin' ||
    hash.startsWith('#/admin') ||
    hash === '#admin' ||
    search.get('admin') === '1'
  );
}

function getInitialTheme(): 'light' | 'dark' {
  if (typeof window === 'undefined') return 'dark';
  try {
    const saved = localStorage.getItem(STORAGE_KEY_THEME);
    if (saved === 'light' || saved === 'dark') return saved;
    return 'dark';
  } catch {
    return 'dark';
  }
}

function detectDeviceType(): VisitorDeviceType {
  if (typeof window === 'undefined') return 'desktop';
  const w = window.innerWidth;
  if (w < 640) return 'mobile';
  if (w < 1024) return 'tablet';
  return 'desktop';
}

function getSessionPresenceId(): string {
  try {
    const existing = sessionStorage.getItem('portfolio_presence_sid_v1');
    if (existing && /^[a-zA-Z0-9_-]{8,64}$/.test(existing)) return existing;
    const created =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `v_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
    sessionStorage.setItem('portfolio_presence_sid_v1', created);
    return created;
  } catch {
    return `v_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  }
}

const LEGACY_PORTRAIT_PATH = '/src/assets/images/kamrul_hasan_portrait.jpg';

function normalizeUrlForHost(url: string | undefined, fallbackIfLocal: string): string {
  if (!url || url === LEGACY_PORTRAIT_PATH) return fallbackIfLocal;
  if (isBloggerHost() && url.startsWith('/')) {
    return fallbackIfLocal;
  }
  return url;
}

function mergeWithDefaults(incoming: Partial<PortfolioData>): PortfolioData {
  const baseOverride =
    typeof window !== 'undefined' && window.__DEFAULT_PORTFOLIO_OVERRIDE__
      ? window.__DEFAULT_PORTFOLIO_OVERRIDE__
      : undefined;
  const base: PortfolioData = baseOverride
    ? {
        ...DEFAULT_PORTFOLIO,
        ...baseOverride,
        profile: { ...DEFAULT_PORTFOLIO.profile, ...(baseOverride.profile || {}) },
      }
    : DEFAULT_PORTFOLIO;

  const embeddedHeroPortrait =
    typeof window !== 'undefined' && window.__BLOGGER_PORTRAIT_DATA_URI__
      ? window.__BLOGGER_PORTRAIT_DATA_URI__
      : '';
  const embeddedAboutPortrait =
    typeof window !== 'undefined' && window.__BLOGGER_ABOUT_PORTRAIT_DATA_URI__
      ? window.__BLOGGER_ABOUT_PORTRAIT_DATA_URI__
      : embeddedHeroPortrait;
  const embeddedAchievementPortrait =
    typeof window !== 'undefined' && window.__BLOGGER_ACHIEVEMENT_PORTRAIT_DATA_URI__
      ? window.__BLOGGER_ACHIEVEMENT_PORTRAIT_DATA_URI__
      : '';
  const embeddedDefaultPdf =
    typeof window !== 'undefined' && window.__BLOGGER_DEFAULT_PDF_DATA_URI__
      ? window.__BLOGGER_DEFAULT_PDF_DATA_URI__
      : '';

  const mergedProfile = {
    ...base.profile,
    ...(incoming.profile || {}),
  };

  mergedProfile.brandLogoUrl = normalizeUrlForHost(mergedProfile.brandLogoUrl, '');
  mergedProfile.portraitUrl = normalizeUrlForHost(
    mergedProfile.portraitUrl,
    embeddedHeroPortrait || (isBloggerHost() ? '' : DEFAULT_PORTFOLIO.profile.portraitUrl || '')
  );
  mergedProfile.aboutImageUrl = normalizeUrlForHost(
    mergedProfile.aboutImageUrl,
    embeddedAboutPortrait || (isBloggerHost() ? '' : DEFAULT_PORTFOLIO.profile.aboutImageUrl || '')
  );
  mergedProfile.achievementImageUrl = normalizeUrlForHost(
    mergedProfile.achievementImageUrl,
    embeddedAchievementPortrait ||
      (isBloggerHost() ? '' : DEFAULT_PORTFOLIO.profile.achievementImageUrl || '')
  );
  mergedProfile.originalPdfUrl = normalizeUrlForHost(
    mergedProfile.originalPdfUrl,
    embeddedDefaultPdf || (isBloggerHost() ? '' : DEFAULT_PORTFOLIO.profile.originalPdfUrl || '')
  );

  const mergedProjects = (incoming.projects ?? base.projects).map((p) => ({
    ...p,
    imageUrl: normalizeUrlForHost(p.imageUrl, ''),
  }));

  return {
    ...base,
    ...incoming,
    profile: mergedProfile,
    skillMeters: incoming.skillMeters ?? base.skillMeters,
    skills: incoming.skills ?? base.skills,
    experience: incoming.experience ?? base.experience,
    projects: mergedProjects,
    metrics: incoming.metrics ?? base.metrics,
    education: incoming.education ?? base.education,
    certifications: incoming.certifications ?? base.certifications,
  };
}

export default function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>(getInitialTheme);
  const [portfolioData, setPortfolioData] = useState<PortfolioData>(() => mergeWithDefaults({}));
  const [isAdminRoute, setIsAdminRoute] = useState<boolean>(isAdminLocation);
  const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(null);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [activeSection, setActiveSection] = useState<string>('#top');
  const programmaticScrollRef = useRef(false);
  const { scrollY } = useScroll();

  useEffect(() => {
    const syncRoute = () => setIsAdminRoute(isAdminLocation());
    window.addEventListener('popstate', syncRoute);
    window.addEventListener('hashchange', syncRoute);
    return () => {
      window.removeEventListener('popstate', syncRoute);
      window.removeEventListener('hashchange', syncRoute);
    };
  }, []);

  useEffect(() => {
    const path = 'portfolio/main';
    const unsubscribe = onSnapshot(
      doc(db, 'portfolio', 'main'),
      (snap) => {
        if (snap.exists()) {
          setPortfolioData(mergeWithDefaults(snap.data() as Partial<PortfolioData>));
        } else {
          setPortfolioData(mergeWithDefaults({}));
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, path);
      }
    );
    return () => unsubscribe();
  }, []);

  // Real-time public visitor presence & total view counter (starts from 0)
  useEffect(() => {
    if (isAdminRoute) return;

    const sessionId = getSessionPresenceId();
    const visitPath = (window.location.pathname + window.location.hash || '/').slice(0, 120);
    const device = detectDeviceType();

    try {
      if (!sessionStorage.getItem('portfolio_visit_counted_v1')) {
        sessionStorage.setItem('portfolio_visit_counted_v1', '1');
        void recordPortfolioVisit();
      }
    } catch {
      void recordPortfolioVisit();
    }

    void upsertVisitorPresence(sessionId, device, visitPath, false);

    const heartbeatId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void upsertVisitorPresence(sessionId, detectDeviceType(), visitPath, true);
      }
    }, 25000);

    const handleLeave = () => {
      void removeVisitorPresence(sessionId);
    };

    window.addEventListener('pagehide', handleLeave);
    window.addEventListener('beforeunload', handleLeave);

    return () => {
      window.clearInterval(heartbeatId);
      window.removeEventListener('pagehide', handleLeave);
      window.removeEventListener('beforeunload', handleLeave);
      void removeVisitorPresence(sessionId);
    };
  }, [isAdminRoute]);

  useEffect(() => {
    return scrollY.on('change', (latest) => {
      setShowScrollTop(latest > 480);
    });
  }, [scrollY]);

  useEffect(() => {
    if (isAdminRoute) return;

    const updateActiveFromScroll = () => {
      if (programmaticScrollRef.current) return;
      const scrollMarker = window.scrollY + 190;
      let current = '#top';
      for (const href of SECTION_ORDER) {
        const el = document.getElementById(href.slice(1));
        if (!el) continue;
        const top = el.getBoundingClientRect().top + window.scrollY;
        if (scrollMarker >= top) {
          current = href;
        }
      }
      if (
        window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - 36
      ) {
        current = document.getElementById('references') ? '#references' : '#contact';
      }
      setActiveSection(current);
    };

    const unsubNav = subscribeScrollNavigation((href, phase) => {
      if (phase === 'start') {
        programmaticScrollRef.current = true;
        setActiveSection(href);
      } else {
        programmaticScrollRef.current = false;
      }
    });

    updateActiveFromScroll();
    window.addEventListener('scroll', updateActiveFromScroll, { passive: true });
    window.addEventListener('resize', updateActiveFromScroll, { passive: true });
    return () => {
      unsubNav();
      programmaticScrollRef.current = false;
      window.removeEventListener('scroll', updateActiveFromScroll);
      window.removeEventListener('resize', updateActiveFromScroll);
    };
  }, [isAdminRoute]);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(STORAGE_KEY_THEME, theme);
    } catch {
      // Ignore storage errors
    }
  }, [theme]);

  useEffect(() => {
    document.title = isAdminRoute
      ? `Admin Console — ${portfolioData.profile.name}`
      : `${portfolioData.profile.name} — ${portfolioData.profile.role}`;
  }, [isAdminRoute, portfolioData.profile.name, portfolioData.profile.role]);

  const handleToggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const handleBackToSite = useCallback(() => {
    if (window.location.hash.startsWith('#/admin') || window.location.hash === '#admin') {
      window.history.pushState({}, '', window.location.pathname || '/');
    } else if (window.location.pathname === '/admin' || window.location.search.includes('admin=1')) {
      window.history.pushState({}, '', '/');
    }
    setIsAdminRoute(false);
    window.scrollTo({ top: 0 });
  }, []);

  const handleOpenAdmin = useCallback(() => {
    if (isBloggerHost()) {
      window.location.hash = '#/admin';
    } else {
      window.history.pushState({}, '', '/admin');
    }
    setIsAdminRoute(true);
    window.scrollTo({ top: 0 });
  }, []);

  if (isAdminRoute) {
    return (
      <ErrorBoundary>
        <MotionConfig reducedMotion="user">
          <Suspense
            fallback={
              <div className="min-h-screen bg-[#F6F6FB] dark:bg-[#070514] flex items-center justify-center text-sm text-zinc-500">
                Loading admin console...
              </div>
            }
          >
            <AdminPanel
              data={portfolioData}
              onSaveData={(next) => setPortfolioData(mergeWithDefaults(next))}
              onResetData={() => setPortfolioData(mergeWithDefaults({}))}
              onBackToSite={handleBackToSite}
            />
          </Suspense>
        </MotionConfig>
      </ErrorBoundary>
    );
  }

  const activeNavHref = mapSectionToNavHref(activeSection);

  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <div className="min-h-screen flex flex-col bg-[#F6F6FB] text-[#14122B] dark:bg-[#070514] dark:text-[#F4F3FF] transition-colors duration-200">
          <Navbar
            brandName={portfolioData.profile.brandName || portfolioData.profile.name}
            brandLogoUrl={portfolioData.profile.brandLogoUrl}
            activeHref={activeNavHref}
            theme={theme}
            onToggleTheme={handleToggleTheme}
            onTripleClickLogo={handleOpenAdmin}
          />

          <main className="flex-1">
            <Hero
              profile={portfolioData.profile}
              isActive={activeSection === '#top'}
            />

            <SectionReveal
              isActive={activeSection === '#about'}
              accent="violet"
            >
              <AboutSection
                profile={portfolioData.profile}
                metrics={portfolioData.metrics}
              />
            </SectionReveal>

            <SectionReveal
              isActive={activeSection === '#experience'}
              accent="sky"
            >
              <ExperienceSection
                experience={portfolioData.experience}
                achievementImageUrl={portfolioData.profile.achievementImageUrl}
                testimonial={portfolioData.testimonial}
              />
            </SectionReveal>

            <SectionReveal
              isActive={activeSection === '#skills' || activeSection === '#education'}
              accent="indigo"
            >
              <SkillsEducationSection
                skillMeters={portfolioData.skillMeters || []}
                skills={portfolioData.skills}
                education={portfolioData.education}
                certifications={portfolioData.certifications}
                languages={portfolioData.languages}
                qualities={portfolioData.qualities}
                personalInfo={portfolioData.personalInfo}
              />
            </SectionReveal>

            <SectionReveal
              isActive={activeSection === '#projects'}
              accent="violet"
            >
              <ProjectsSection
                projects={portfolioData.projects}
                onSelectProject={setSelectedProject}
              />
            </SectionReveal>

            <SectionReveal
              isActive={activeSection === '#contact'}
              accent="sky"
            >
              <ContactSection profile={portfolioData.profile} />
            </SectionReveal>

            <SectionReveal
              isActive={activeSection === '#references'}
              accent="indigo"
            >
              <ReferencesSection references={portfolioData.references} />
            </SectionReveal>
          </main>

          <Footer
            profile={portfolioData.profile}
            theme={theme}
            onToggleTheme={handleToggleTheme}
          />

          <AnimatePresence>
            {showScrollTop && (
              <motion.button
                type="button"
                initial={{ opacity: 0, y: 12, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 12, scale: 0.9 }}
                transition={{ duration: 0.2 }}
                onClick={() => scrollToSection('top')}
                aria-label="Back to top"
                className="no-print fixed bottom-5 right-5 z-30 inline-flex items-center justify-center w-11 h-11 rounded-full border border-indigo-200 dark:border-violet-400/30 bg-white/90 dark:bg-[#14112E]/90 text-violet-600 dark:text-violet-300 shadow-lg backdrop-blur-md hover:border-violet-500 transition-colors"
              >
                <ArrowUp className="w-4 h-4" />
              </motion.button>
            )}
          </AnimatePresence>

          <Suspense fallback={null}>
            {selectedProject && (
              <ProjectModal
                project={selectedProject}
                onClose={() => setSelectedProject(null)}
              />
            )}
          </Suspense>
        </div>
      </MotionConfig>
    </ErrorBoundary>
  );
}
