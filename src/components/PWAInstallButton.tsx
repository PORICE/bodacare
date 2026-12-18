import React, { useState } from 'react';
import { Download, Smartphone } from 'lucide-react';
import { Translations } from '../translations';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  dict: Translations;
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  dict,
  compact = false,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (!isInstallable && !isIOS) {
    return null;
  }

  if (compact) {
    return (
      <>
        <button
          type="button"
          onClick={() => {
            if (isInstallable) {
              install();
            } else if (isIOS) {
              setShowIOSGuide(true);
            }
          }}
          className="w-full min-h-[48px] px-4 rounded-xl border border-[#E5E7EB] dark:border-[#2A3038] bg-boda-surface dark:bg-boda-surface-dark text-boda-ink dark:text-boda-ink-light text-[15px] font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#F3F4F6] dark:hover:bg-[#242A30] transition-colors"
        >
          {isInstallable ? (
            <Download className="w-4 h-4 shrink-0 text-[#D71920]" />
          ) : (
            <Smartphone className="w-4 h-4 shrink-0 text-[#D71920]" />
          )}
          <span>
            {isInstallable ? dict.installAppButton : dict.installOnIosButton}
          </span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-6">
            <div className="w-full max-w-[380px] rounded-2xl bg-white dark:bg-boda-surface-dark p-6 space-y-4 border border-[#E5E7EB] dark:border-[#2A3038]">
              <h2 className="text-[20px] font-bold text-boda-ink dark:text-boda-ink-light">
                {dict.installIosTitle}
              </h2>
              <div className="space-y-2 text-[15px] text-boda-muted dark:text-boda-muted-light">
                <p>{dict.installIosStep1}</p>
                <p>{dict.installIosStep2}</p>
              </div>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full min-h-[48px] rounded-xl bg-[#15172B] dark:bg-boda-surface text-white dark:text-boda-ink text-[16px] font-semibold"
              >
                {dict.closeLabel}
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return (
    <>
      <div className="rounded-xl border border-[#E5E7EB] dark:border-[#2A3038] bg-boda-surface dark:bg-boda-surface-dark p-4 space-y-3">
        <div>
          <p className="text-[16px] font-bold text-boda-ink dark:text-boda-ink-light">
            {dict.installAppTitle}
          </p>
          <p className="text-[14px] text-boda-muted dark:text-boda-muted-light mt-0.5">
            {dict.installAppHint}
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            if (isInstallable) {
              install();
            } else if (isIOS) {
              setShowIOSGuide(true);
            }
          }}
          className="w-full min-h-[48px] px-4 rounded-xl bg-[#15172B] dark:bg-boda-surface text-white dark:text-boda-ink text-[16px] font-semibold inline-flex items-center justify-center gap-2 hover:opacity-90 transition-opacity"
        >
          {isInstallable ? (
            <Download className="w-4 h-4 shrink-0" />
          ) : (
            <Smartphone className="w-4 h-4 shrink-0" />
          )}
          <span>
            {isInstallable ? dict.installAppButton : dict.installOnIosButton}
          </span>
        </button>
      </div>

      {showIOSGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-6">
          <div className="w-full max-w-[380px] rounded-2xl bg-white dark:bg-boda-surface-dark p-6 space-y-4 border border-[#E5E7EB] dark:border-[#2A3038]">
            <h2 className="text-[20px] font-bold text-boda-ink dark:text-boda-ink-light">
              {dict.installIosTitle}
            </h2>
            <div className="space-y-2 text-[15px] text-boda-muted dark:text-boda-muted-light">
              <p>{dict.installIosStep1}</p>
              <p>{dict.installIosStep2}</p>
            </div>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="w-full min-h-[48px] rounded-xl bg-[#15172B] dark:bg-boda-surface text-white dark:text-boda-ink text-[16px] font-semibold"
            >
              {dict.closeLabel}
            </button>
          </div>
        </div>
      )}
    </>
  );
};
