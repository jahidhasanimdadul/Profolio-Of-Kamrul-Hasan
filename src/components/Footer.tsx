import { Globe, Moon, Sun } from 'lucide-react';
import { ProfileInfo } from '../types/portfolio';
import { scrollToSection } from '../utils/scrollNav';

interface FooterProps {
  profile: ProfileInfo;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
}

function safeExternalUrl(raw?: string): string {
  const val = (raw || '').trim();
  if (!val) return '';
  if (/^https?:\/\//i.test(val)) return val;
  if (/^[a-z0-9.-]+\.[a-z]{2,}(\/|$)/i.test(val)) return `https://${val}`;
  return '';
}

function FacebookIcon() {
  return (
    <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M13.5 22v-8.25h2.77l.415-3.22H13.5V8.475c0-.932.259-1.568 1.596-1.568h1.704V4.028A22.7 22.7 0 0 0 14.317 3.9c-2.457 0-4.14 1.5-4.14 4.254v2.376H7.39v3.22h2.787V22h3.323Z" />
    </svg>
  );
}

function InstagramIcon() {
  return (
    <svg
      className="w-4 h-4 stroke-current fill-none"
      viewBox="0 0 24 24"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

function LinkedInIcon() {
  return (
    <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M6.94 8.5H3.56V19.5H6.94V8.5ZM5.25 3.5C4.14 3.5 3.25 4.39 3.25 5.5C3.25 6.6 4.14 7.5 5.25 7.5C6.35 7.5 7.25 6.6 7.25 5.5C7.25 4.39 6.35 3.5 5.25 3.5ZM20.44 13.02C20.44 9.88 18.76 8.22 16.16 8.22C14.37 8.22 13.48 9.21 13.02 9.93V8.5H9.65C9.7 9.48 9.65 19.5 9.65 19.5H13.02V13.36C13.02 13.02 13.05 12.69 13.15 12.45C13.42 11.78 14.03 11.09 15.07 11.09C16.41 11.09 17.06 12.11 17.06 13.6V19.5H20.44V13.02Z" />
    </svg>
  );
}

function XIcon() {
  return (
    <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

function GitHubIcon() {
  return (
    <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z" />
    </svg>
  );
}

export function Footer({ profile, theme, onToggleTheme }: FooterProps) {
  const year = new Date().getFullYear();
  const showSocials = profile.showFooterSocials !== false;

  const socialItems = showSocials
    ? [
        {
          id: 'facebook',
          label: 'Facebook',
          url: safeExternalUrl(profile.facebook),
          icon: <FacebookIcon />,
          hoverCls:
            'hover:border-[#1877F2]/60 hover:text-[#1877F2] dark:hover:text-[#60A5FA]',
        },
        {
          id: 'instagram',
          label: 'Instagram',
          url: safeExternalUrl(profile.instagram),
          icon: <InstagramIcon />,
          hoverCls:
            'hover:border-pink-500/60 hover:text-pink-600 dark:hover:text-pink-400',
        },
        {
          id: 'linkedin',
          label: 'LinkedIn',
          url: safeExternalUrl(profile.linkedin),
          icon: <LinkedInIcon />,
          hoverCls:
            'hover:border-[#0A66C2]/60 hover:text-[#0A66C2] dark:hover:text-sky-400',
        },
        {
          id: 'twitter',
          label: 'X / Twitter',
          url: safeExternalUrl(profile.twitter),
          icon: <XIcon />,
          hoverCls:
            'hover:border-zinc-500/60 hover:text-[#14122B] dark:hover:text-white',
        },
        {
          id: 'github',
          label: 'GitHub',
          url: safeExternalUrl(profile.github),
          icon: <GitHubIcon />,
          hoverCls:
            'hover:border-violet-500/60 hover:text-violet-600 dark:hover:text-violet-300',
        },
        {
          id: 'website',
          label: 'Website',
          url: safeExternalUrl(profile.website),
          icon: <Globe className="w-4 h-4" />,
          hoverCls:
            'hover:border-emerald-500/60 hover:text-emerald-600 dark:hover:text-emerald-300',
        },
      ].filter((item) => Boolean(item.url))
    : [];

  return (
    <footer className="border-t border-indigo-200/70 dark:border-white/10 bg-white/70 dark:bg-[#070514]">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-8 flex flex-col md:flex-row items-center justify-between gap-5">
        <p className="text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
          © {year} {profile.name}. All rights reserved.
        </p>

        {socialItems.length > 0 && (
          <div
            aria-label="Social Media Links"
            className="no-print flex flex-wrap items-center justify-center gap-2.5"
          >
            {socialItems.map((item) => (
              <a
                key={item.id}
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={item.label}
                title={item.label}
                className={`inline-flex h-9 w-9 items-center justify-center rounded-full border border-indigo-200/80 dark:border-white/15 bg-white/80 dark:bg-white/[0.04] text-zinc-600 dark:text-zinc-300 shadow-xs transition-all hover:-translate-y-0.5 ${item.hoverCls}`}
              >
                {item.icon}
              </a>
            ))}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-center gap-5 text-xs text-zinc-600 dark:text-zinc-400">
          {[
            { label: 'About', href: '#about' },
            { label: 'Experience', href: '#experience' },
            { label: 'Skills', href: '#skills' },
            { label: 'Projects', href: '#projects' },
          ].map((link) => (
            <a
              key={link.href}
              href={link.href}
              onClick={(e) => {
                e.preventDefault();
                scrollToSection(link.href);
              }}
              className="hover:text-violet-600 dark:hover:text-violet-400 transition-colors"
            >
              {link.label}
            </a>
          ))}
          <button
            type="button"
            onClick={onToggleTheme}
            className="inline-flex items-center gap-1.5 hover:text-violet-600 dark:hover:text-violet-400 transition-colors"
          >
            {theme === 'dark' ? (
              <>
                <Sun className="w-3.5 h-3.5 text-sky-400" />
                <span>Light</span>
              </>
            ) : (
              <>
                <Moon className="w-3.5 h-3.5 text-violet-600" />
                <span>Dark</span>
              </>
            )}
          </button>
        </div>
      </div>
    </footer>
  );
}
