import React from 'react';
import { Settings, X } from 'lucide-react';

interface HeaderProps {
  onLogoClick: () => void;
  onSettingsClick: () => void;
  isSettingsOpen: boolean;
  settingsAriaLabel: string;
}

export const Header: React.FC<HeaderProps> = ({
  onLogoClick,
  onSettingsClick,
  isSettingsOpen,
  settingsAriaLabel,
}) => {
  return (
    <header className="w-full px-6 pt-3 pb-2 flex items-center justify-between">
      <button
        type="button"
        onClick={onLogoClick}
        aria-label="Boda Care Africa SOS"
        className="min-h-[48px] flex items-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D71920] rounded-lg"
      >
        <span className="inline-flex items-center text-[#D71920] font-bold text-[22px] tracking-tight leading-none select-none">
          <span>S</span>
          <svg
            viewBox="0 0 24 24"
            className="w-[20px] h-[20px] mx-[1px]"
            aria-hidden="true"
            fill="currentColor"
          >
            <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5z" />
          </svg>
          <span>S</span>
        </span>
      </button>

      <button
        type="button"
        onClick={onSettingsClick}
        aria-label={settingsAriaLabel}
        className="min-h-[48px] min-w-[48px] -mr-2 flex items-center justify-center rounded-xl text-boda-ink dark:text-boda-ink-light hover:bg-black/5 dark:hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D71920] transition-colors duration-150"
      >
        {isSettingsOpen ? (
          <X className="w-6 h-6 stroke-[1.75]" />
        ) : (
          <Settings className="w-6 h-6 stroke-[1.75]" />
        )}
      </button>
    </header>
  );
};
