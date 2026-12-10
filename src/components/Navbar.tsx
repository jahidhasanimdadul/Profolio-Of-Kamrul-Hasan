import { MouseEvent, useEffect, useRef, useState } from 'react';
import { Menu, Moon, Sun, X } from 'lucide-react';
import { AnimatePresence, motion, useScroll, useSpring } from 'motion/react';
import { scrollToSection } from '../utils/scrollNav';

interface NavbarProps {
  brandName: string;
  brandLogoUrl?: string;
  activeHref: string;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onTripleClickLogo?: () => void;
}

const NAV_LINKS = [
  { label: 'Home', href: '#top' },
  { label: 'About', href: '#about' },
  { label: 'Experience', href: '#experience' },
  { label: 'Skills', href: '#skills' },
  { label: 'Projects', href: '#projects' },
  { label: 'Contact', href: '#contact' },
];

export function Navbar({
  brandName,
  brandLogoUrl,
  activeHref,
  theme,
  onToggleTheme,
  onTripleClickLogo,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [logoImgError, setLogoImgError] = useState(false);
  const logoClickCountRef = useRef(0);
  const logoClickTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setLogoImgError(false);
  }, [brandLogoUrl]);

  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 240,
    damping: 32,
    restDelta: 0.001,
  });

  const initial = (brandName || 'K').trim().charAt(0).toUpperCase();

  const handleBrandClick = (e: MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    setMobileOpen(false);
    logoClickCountRef.current += 1;
    if (logoClickTimerRef.current !== null) {
      window.clearTimeout(logoClickTimerRef.current);
    }
    if (logoClickCountRef.current >= 3) {
      logoClickCountRef.current = 0;
      logoClickTimerRef.current = null;
      onTripleClickLogo?.();
      return;
    }
    if (logoClickCountRef.current === 1) {
      scrollToSection('#top');
    }
    logoClickTimerRef.current = window.setTimeout(() => {
      logoClickCountRef.current = 0;
      logoClickTimerRef.current = null;
    }, 1500);
  };

  const handleNavClick = (e: MouseEvent<HTMLAnchorElement>, href: string) => {
    e.preventDefault();
    setMobileOpen(false);
    scrollToSection(href);
  };

  return (
    <div className="no-print sticky top-3 z-40 mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
      <header className="relative overflow-hidden rounded-2xl border border-indigo-200/80 dark:border-violet-500/20 bg-white/85 dark:bg-[#110E27]/85 backdrop-blur-xl shadow-lg shadow-indigo-950/5 dark:shadow-violet-950/30">
        <div className="flex items-center justify-between gap-6 px-4 sm:px-6 h-16">
          {/* Brand Logo + Wordmark */}
          <a
            href="#top"
            onClick={handleBrandClick}
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-violet-500 select-none"
          >
            {brandLogoUrl && !logoImgError ? (
              <img
                src={brandLogoUrl}
                alt={`${brandName} logo`}
                referrerPolicy="no-referrer"
                onError={() => setLogoImgError(true)}
                className="h-8 w-8 rounded-lg object-cover border border-indigo-200/70 dark:border-white/15 bg-white/80 dark:bg-white/5 shadow-sm"
              />
            ) : (
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-violet-600 to-sky-500 text-sm font-display font-bold text-white shadow-sm">
                {initial}
              </span>
            )}
            <span className="font-display text-base sm:text-lg font-bold tracking-tight text-[#14122B] dark:text-white">
              {brandName}
            </span>
          </a>

          {/* Navigation Links with Sliding Active Section Underline */}
          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-6">
            {NAV_LINKS.map((item) => {
              const isActive = activeHref === item.href;
              return (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={(e) => handleNavClick(e, item.href)}
                  className={`relative py-1.5 text-sm font-medium transition-colors duration-200 whitespace-nowrap shrink-0 group ${
                    isActive
                      ? 'text-violet-700 dark:text-white'
                      : 'text-zinc-600 dark:text-zinc-300 hover:text-violet-700 dark:hover:text-white'
                  }`}
                >
                  <span>{item.label}</span>
                  {isActive ? (
                    <motion.span
                      layoutId="nav-active-underline"
                      transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                      aria-hidden="true"
                      className="absolute inset-x-0 -bottom-0.5 h-[2px] rounded-full bg-gradient-to-r from-violet-500 to-sky-400"
                    />
                  ) : (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 -bottom-0.5 h-[2px] origin-left scale-x-0 rounded-full bg-gradient-to-r from-violet-500/60 to-sky-400/60 transition-transform duration-200 group-hover:scale-x-100"
                    />
                  )}
                </a>
              );
            })}
          </nav>

          {/* Theme Toggle & Mobile Menu Trigger */}
          <div className="flex items-center gap-2 shrink-0">
            <div className="flex items-center rounded-full border border-indigo-200/80 dark:border-white/10 bg-indigo-50/70 dark:bg-white/[0.04] p-1">
              <button
                type="button"
                onClick={() => theme !== 'dark' && onToggleTheme()}
                aria-label="Dark mode"
                aria-pressed={theme === 'dark'}
                className={`inline-flex items-center justify-center w-8 h-8 rounded-full transition-colors ${
                  theme === 'dark'
                    ? 'bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-sm'
                    : 'text-zinc-500 hover:text-zinc-900'
                }`}
              >
                <Moon className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => theme !== 'light' && onToggleTheme()}
                aria-label="Light mode"
                aria-pressed={theme === 'light'}
                className={`inline-flex items-center justify-center w-8 h-8 rounded-full transition-colors ${
                  theme === 'light'
                    ? 'bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-sm'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                <Sun className="w-3.5 h-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-expanded={mobileOpen}
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-xl border border-indigo-200 dark:border-white/10 text-zinc-800 dark:text-zinc-200"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Scroll Progress Bar */}
        <motion.div
          aria-hidden="true"
          style={{ scaleX }}
          className="h-[2px] w-full origin-left bg-gradient-to-r from-violet-500 via-indigo-500 to-sky-400"
        />

        {/* Mobile Drawer */}
        <AnimatePresence>
          {mobileOpen && (
            <motion.nav
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              aria-label="Mobile navigation"
              className="md:hidden overflow-hidden border-t border-indigo-200/70 dark:border-white/10 px-4 py-3 space-y-1"
            >
              {NAV_LINKS.map((item) => {
                const isActive = activeHref === item.href;
                return (
                  <a
                    key={item.href}
                    href={item.href}
                    onClick={(e) => handleNavClick(e, item.href)}
                    className={`flex items-center min-h-[42px] px-3 rounded-xl text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-violet-500/15 text-violet-700 dark:text-white'
                        : 'text-zinc-700 dark:text-zinc-200 hover:bg-violet-500/10'
                    }`}
                  >
                    {item.label}
                  </a>
                );
              })}
            </motion.nav>
          )}
        </AnimatePresence>
      </header>
    </div>
  );
}
