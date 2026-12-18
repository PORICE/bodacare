import React from 'react';

export type EmergencyVisualState =
  | 'ready'
  | 'sending'
  | 'active'
  | 'failed'
  | 'on_the_way'
  | 'arrived'
  | 'ended';

interface EmergencyCircleProps {
  state: EmergencyVisualState;
  onTriggerSos?: () => void;
  disabled?: boolean;
  disablePulse?: boolean;
  sosAriaLabel: string;
}

const WhiteShieldIcon: React.FC<{ withCheck?: boolean; withAlert?: boolean }> = ({
  withCheck = false,
  withAlert = false,
}) => (
  <svg
    viewBox="0 0 48 48"
    className="w-14 h-14"
    aria-hidden="true"
    fill="none"
  >
    <path
      d="M24 5L8 11.5V22.8C8 32.9 14.8 41.9 24 44.5C33.2 41.9 40 32.9 40 22.8V11.5L24 5Z"
      fill="#FFFFFF"
    />
    {withCheck && (
      <path
        d="M17.5 24.5L21.8 28.8L30.8 19.8"
        stroke="#16843B"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    )}
    {withAlert && (
      <>
        <path
          d="M24 17V25"
          stroke="#D71920"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <circle cx="24" cy="31" r="2" fill="#D71920" />
      </>
    )}
  </svg>
);

export const EmergencyCircle: React.FC<EmergencyCircleProps> = ({
  state,
  onTriggerSos,
  disabled = false,
  disablePulse = false,
  sosAriaLabel,
}) => {
  let outerRingClass = 'bg-[#FCE8E9] dark:bg-[#2E1416]';
  let innerRingClass = 'bg-[#F7C6C8] dark:bg-[#4A1A1D]';
  let coreCircleClass = 'bg-[#D71920] text-white';

  if (state === 'failed') {
    outerRingClass = 'bg-[#F3F4F6] dark:bg-[#23272D]';
    innerRingClass = 'bg-[#E5E7EB] dark:bg-[#2F353D]';
    coreCircleClass = 'bg-[#D71920] text-white';
  } else if (state === 'on_the_way') {
    outerRingClass = 'bg-[#FDF2F2] dark:bg-[#281517]';
    innerRingClass = 'bg-[#FBE2E3] dark:bg-[#3A1C1F]';
    coreCircleClass = 'bg-[#F19A9E] dark:bg-[#9E454A] text-white';
  } else if (state === 'arrived' || state === 'ended') {
    outerRingClass = 'bg-[#EDF9F1] dark:bg-[#13261B]';
    innerRingClass = 'bg-[#D4F3DE] dark:bg-[#193826]';
    coreCircleClass = 'bg-[#9EE6B2] dark:bg-[#235A38] text-white';
  }

  const isWaitingActive = !disablePulse && (state === 'sending' || state === 'active');

  return (
    <div className="relative w-[224px] h-[224px] flex items-center justify-center">
      <div
        className={`absolute inset-0 rounded-full ${outerRingClass} ${
          isWaitingActive ? 'animate-sos-pulse' : ''
        }`}
        aria-hidden="true"
      />
      <div
        className={`absolute w-[184px] h-[184px] rounded-full ${innerRingClass} ${
          isWaitingActive ? 'animate-sos-pulse-delayed' : ''
        }`}
        aria-hidden="true"
      />
      {state === 'ready' ? (
        <button
          type="button"
          onClick={onTriggerSos}
          disabled={disabled}
          aria-label={sosAriaLabel}
          className="relative z-10 w-[144px] h-[144px] rounded-full flex items-center justify-center cursor-pointer bg-[#D71920] hover:bg-[#BE151B] active:bg-[#A61217] text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D71920] transition-colors duration-150"
        >
          <span className="text-[28px] font-bold tracking-[0.06em] leading-none">
            SOS
          </span>
        </button>
      ) : (
        <div
          className={`relative z-10 w-[144px] h-[144px] rounded-full flex items-center justify-center ${coreCircleClass}`}
          role="status"
        >
          {(state === 'sending' || state === 'active' || state === 'on_the_way') && (
            <WhiteShieldIcon />
          )}
          {state === 'failed' && <WhiteShieldIcon withAlert />}
          {(state === 'arrived' || state === 'ended') && (
            <WhiteShieldIcon withCheck />
          )}
        </div>
      )}
    </div>
  );
};
