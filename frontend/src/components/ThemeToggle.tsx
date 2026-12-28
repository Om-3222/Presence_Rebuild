import { Moon, Sun } from 'lucide-react';
import type { ThemeMode } from '../types';

interface ThemeToggleProps {
  theme: ThemeMode;
  onToggle: () => void;
  showLabel?: boolean;
  className?: string;
}

export function ThemeToggle({
  theme,
  onToggle,
  showLabel = false,
  className = '',
}: ThemeToggleProps) {
  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      className={`inline-flex items-center justify-center gap-2 min-h-[36px] min-w-[36px] px-2.5 rounded-lg border border-[#E6E6E0] bg-white text-[#5C5D56] hover:text-[#161614] hover:bg-[#F1F1EC] dark:border-[#2C2D28] dark:bg-[#1B1C19] dark:text-[#A8AA9F] dark:hover:text-[#F3F3EE] dark:hover:bg-[#252622] transition-colors cursor-pointer whitespace-nowrap shrink-0 text-xs font-medium ${className}`}
    >
      {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
      {showLabel && <span>{isDark ? 'Light mode' : 'Dark mode'}</span>}
    </button>
  );
}
