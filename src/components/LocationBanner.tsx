import React from 'react';
import { MapPin } from 'lucide-react';

interface LocationBannerProps {
  label: string;
  liveText: string;
}

export const LocationBanner: React.FC<LocationBannerProps> = ({
  label,
  liveText,
}) => {
  return (
    <div
      className="w-full h-10 px-3.5 rounded-xl bg-[#EBF9F1] dark:bg-[#14281D] flex items-center justify-between"
      role="status"
    >
      <div className="flex items-center gap-2 min-w-0">
        <MapPin
          className="w-4 h-4 text-[#16843B] dark:text-[#4ADE80] shrink-0"
          aria-hidden="true"
        />
        <span className="text-[14px] font-semibold text-[#16843B] dark:text-[#4ADE80] truncate">
          {label}
        </span>
      </div>
      <span className="text-[11px] font-semibold tracking-wider text-[#16843B] dark:text-[#4ADE80] shrink-0 ml-2">
        {liveText}
      </span>
    </div>
  );
};
