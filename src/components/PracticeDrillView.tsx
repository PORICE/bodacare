import React, { useEffect, useState } from 'react';
import { Translations } from '../translations';
import { EmergencyCircle, EmergencyVisualState } from './EmergencyCircle';
import { LocationBanner } from './LocationBanner';

interface PracticeDrillViewProps {
  dict: Translations;
  onExit: () => void;
}

export const PracticeDrillView: React.FC<PracticeDrillViewProps> = ({
  dict,
  onExit,
}) => {
  const [drillState, setDrillState] = useState<EmergencyVisualState>('ready');

  useEffect(() => {
    if (drillState !== 'sending') return;
    const timer = window.setTimeout(() => {
      setDrillState('active');
    }, 900);
    return () => window.clearTimeout(timer);
  }, [drillState]);

  const showLocationBanner =
    drillState === 'sending' ||
    drillState === 'active' ||
    drillState === 'on_the_way' ||
    drillState === 'arrived';

  let heading = dict.sendEmergencyAlert;
  let subtext = dict.tapSosHint;

  if (drillState === 'sending') {
    heading = dict.sendingSos;
    subtext = dict.sosActiveSubtext;
  } else if (drillState === 'active') {
    heading = dict.sosIsActive;
    subtext = dict.sosActiveSubtext;
  } else if (drillState === 'on_the_way') {
    heading = dict.helpIsOnTheWay;
    subtext = dict.peopleComing(2);
  } else if (drillState === 'arrived') {
    heading = dict.helpHasArrived;
    subtext = dict.helpHasArrivedSubtext;
  } else if (drillState === 'ended') {
    heading = dict.emergencyEnded;
    subtext = dict.locationSharingStopped;
  }

  return (
    <div className="flex-1 flex flex-col justify-between px-6 pt-1 pb-8">
      <div className="flex items-center justify-between gap-3 py-2 px-3.5 rounded-xl bg-amber-50 dark:bg-[#2B2110] border border-amber-300 dark:border-amber-700 text-amber-950 dark:text-amber-200 mb-2">
        <span className="text-[13px] font-semibold truncate">
          {dict.practiceDrillBanner}
        </span>
        <button
          type="button"
          onClick={onExit}
          className="min-h-[40px] px-2.5 text-[13px] font-bold underline underline-offset-2 shrink-0"
        >
          {dict.exitPracticeDrill}
        </button>
      </div>

      {/* Slot A */}
      <div className="h-10 flex items-center justify-center">
        {showLocationBanner && (
          <LocationBanner
            label={dict.locationSharingActive}
            liveText={dict.liveBadge}
          />
        )}
      </div>

      {/* Slot B */}
      <div className="min-h-[96px] flex flex-col items-center justify-center text-center mt-2">
        <h1 className="text-[24px] font-bold leading-[1.25] text-[#15172B] dark:text-[#F4F5F7] text-balance">
          {heading}
        </h1>
        <p className="text-[16px] font-normal leading-[1.5] text-[#626675] dark:text-[#9CA3AF] mt-2 max-w-[300px]">
          {subtext}
        </p>
      </div>

      {/* Slot C */}
      <div className="flex flex-col items-center justify-center my-4">
        <EmergencyCircle
          state={drillState}
          onTriggerSos={() => setDrillState('sending')}
          disabled={drillState === 'sending'}
          sosAriaLabel={dict.sendEmergencyAlert}
        />
      </div>

      {/* Slot D */}
      <div className="min-h-[124px] flex flex-col items-center justify-start pt-2 gap-2">
        {drillState === 'ready' && (
          <button
            type="button"
            onClick={onExit}
            className="min-h-[48px] px-6 inline-flex items-center justify-center text-[16px] font-semibold text-[#15172B] dark:text-[#F4F5F7] underline underline-offset-4"
          >
            {dict.exitPracticeDrill}
          </button>
        )}

        {(drillState === 'sending' || drillState === 'active') && (
          <>
            <button
              type="button"
              onClick={() => setDrillState('ready')}
              className="min-h-[48px] px-6 inline-flex items-center justify-center text-[16px] font-semibold text-[#15172B] dark:text-[#F4F5F7] underline underline-offset-4"
            >
              {dict.cancelSos}
            </button>
            {drillState === 'active' && (
              <button
                type="button"
                onClick={() => setDrillState('on_the_way')}
                className="w-full min-h-[48px] rounded-xl bg-[#15172B] dark:bg-[#F4F5F7] text-white dark:text-[#15172B] text-[16px] font-semibold hover:opacity-90 transition-opacity"
              >
                {dict.simulateHelperComing}
              </button>
            )}
          </>
        )}

        {drillState === 'on_the_way' && (
          <button
            type="button"
            onClick={() => setDrillState('arrived')}
            className="w-full min-h-[48px] rounded-xl bg-[#16843B] hover:bg-[#126E31] text-white text-[16px] font-semibold transition-colors"
          >
            {dict.simulateHelperArrived}
          </button>
        )}

        {drillState === 'arrived' && (
          <button
            type="button"
            onClick={() => setDrillState('ended')}
            className="w-full min-h-[48px] rounded-xl bg-[#16843B] hover:bg-[#126E31] text-white text-[16px] font-semibold transition-colors"
          >
            {dict.endEmergency}
          </button>
        )}

        {drillState === 'ended' && (
          <button
            type="button"
            onClick={() => setDrillState('ready')}
            className="w-full min-h-[48px] rounded-xl bg-[#16843B] hover:bg-[#126E31] text-white text-[16px] font-semibold transition-colors"
          >
            {dict.home}
          </button>
        )}
      </div>
    </div>
  );
};
