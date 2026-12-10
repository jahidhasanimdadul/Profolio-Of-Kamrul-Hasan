import { MouseEvent, ReactNode } from 'react';

interface SpotlightCardProps {
  children: ReactNode;
  className?: string;
}

export function SpotlightCard({ children, className = '' }: SpotlightCardProps) {
  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    e.currentTarget.style.setProperty('--mx', `${x}px`);
    e.currentTarget.style.setProperty('--my', `${y}px`);
  };

  return (
    <div
      onMouseMove={handleMouseMove}
      className={`spotlight-surface rounded-2xl border border-indigo-200/70 dark:border-violet-500/20 bg-white/90 dark:bg-[#110F26]/85 backdrop-blur-md transition-colors duration-200 ${className}`}
    >
      {children}
    </div>
  );
}
