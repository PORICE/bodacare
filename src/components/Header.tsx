import React from 'react';
import { Radio, Settings, X } from 'lucide-react';

interface HeaderProps {
  onLogoClick: () => void;
  onSettingsClick: () => void;
  isSettingsOpen: boolean;
  settingsAriaLabel: string;
  walkieLabel?: string;
  onWalkieClick?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  onLogoClick,
  onSettingsClick,
  isSettingsOpen,
  settingsAriaLabel,
  walkieLabel,
  onWalkieClick,
}) => {
  return (
    <header className="mx-auto flex w-full max-w-[420px] items-center justify-between px-6 pb-3 pt-4">
      <button
        type="button"
        onClick={onLogoClick}
        aria-label="Boda Care Africa SOS"
        className="flex min-h-12 items-center gap-3 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-boda-sos"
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
        <span className="border-l border-black/10 pl-3 text-[16px] font-bold leading-none tracking-[-0.025em] dark:border-white/15">Boda Care</span>
      </button>

      <div className="-mr-2 flex items-center gap-1">
        {onWalkieClick && (
          <button
            type="button"
            onClick={onWalkieClick}
            aria-label={walkieLabel}
            title={walkieLabel}
            className="grid size-12 place-items-center rounded-full border border-black/10 hover:bg-boda-surface dark:border-white/15 dark:hover:bg-boda-surface-dark"
          >
            <Radio aria-hidden="true" className="size-5" />
          </button>
        )}
      <button
        type="button"
        onClick={onSettingsClick}
        aria-label={settingsAriaLabel}
        className="grid size-12 place-items-center rounded-full hover:bg-boda-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-boda-sos dark:hover:bg-boda-surface-dark"
      >
        {isSettingsOpen ? (
          <X className="w-6 h-6 stroke-[1.75]" />
        ) : (
          <Settings className="w-6 h-6 stroke-[1.75]" />
        )}
      </button>
      </div>
    </header>
  );
};
