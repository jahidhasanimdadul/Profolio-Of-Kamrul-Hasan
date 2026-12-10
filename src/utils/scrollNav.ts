import { animate } from 'motion/react';

export type ScrollNavPhase = 'start' | 'end' | 'cancel';
export type ScrollNavListener = (href: string, phase: ScrollNavPhase) => void;

let activeAnimation: ReturnType<typeof animate> | null = null;
let activeCleanup: (() => void) | null = null;
const listeners = new Set<ScrollNavListener>();

export function subscribeScrollNavigation(listener: ScrollNavListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function emitNavEvent(href: string, phase: ScrollNavPhase) {
  listeners.forEach((listener) => {
    try {
      listener(href, phase);
    } catch {
      // Ignore subscriber errors
    }
  });
}

function cancelActiveScroll(notifyCancel = false, href = '#top') {
  if (activeCleanup) {
    activeCleanup();
    activeCleanup = null;
  }
  if (activeAnimation) {
    activeAnimation.stop();
    activeAnimation = null;
    if (notifyCancel) {
      emitNavEvent(href, 'cancel');
    }
  }
}

export function normalizeSectionHref(hrefOrId: string): string {
  const clean = hrefOrId.replace(/^#/, '').trim();
  if (!clean || clean === 'top') return '#top';
  return `#${clean}`;
}

export function scrollToSection(hrefOrId: string) {
  if (typeof window === 'undefined') return;
  const normalizedHref = normalizeSectionHref(hrefOrId);
  const id = normalizedHref.slice(1);
  const prefersReduced =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let targetY = 0;
  if (id && id !== 'top') {
    const el = document.getElementById(id);
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const navbarOffset = 84;
    targetY = Math.max(0, window.scrollY + rect.top - navbarOffset);
  }

  emitNavEvent(normalizedHref, 'start');

  if (prefersReduced) {
    window.scrollTo({ top: targetY, behavior: 'auto' });
    emitNavEvent(normalizedHref, 'end');
    return;
  }

  cancelActiveScroll(false);

  const stopOnUserInput = () => {
    cancelActiveScroll(true, normalizedHref);
  };

  const cleanupListeners = () => {
    window.removeEventListener('wheel', stopOnUserInput);
    window.removeEventListener('touchstart', stopOnUserInput);
    window.removeEventListener('keydown', stopOnUserInput);
  };

  activeCleanup = cleanupListeners;

  window.addEventListener('wheel', stopOnUserInput, { passive: true, once: true });
  window.addEventListener('touchstart', stopOnUserInput, { passive: true, once: true });
  window.addEventListener('keydown', stopOnUserInput, { passive: true, once: true });

  const startY = window.scrollY;
  const distance = Math.abs(targetY - startY);
  const duration = distance < 12 ? 0.25 : Math.min(0.9, Math.max(0.45, distance / 1800));

  activeAnimation = animate(startY, targetY, {
    duration,
    ease: [0.22, 1, 0.36, 1],
    onUpdate: (latest) => {
      window.scrollTo({ top: latest, behavior: 'auto' });
    },
    onComplete: () => {
      activeAnimation = null;
      if (activeCleanup) {
        activeCleanup();
        activeCleanup = null;
      }
      if (id && id !== 'top') {
        window.history.replaceState(null, '', `#${id}`);
      } else {
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
      }
      emitNavEvent(normalizedHref, 'end');
    },
  });
}
