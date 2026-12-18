import { MapPin, Phone, Radio, Shield } from 'lucide-react';
import type { Translations } from '../translations';
import { EmergencyCircle } from './EmergencyCircle';

export function SosReadyScreen({ dict, onSend, onWalkie }: {
  dict: Translations;
  onSend: () => void;
  onWalkie: () => void;
}) {
  return (
    <main className="mx-auto flex w-full max-w-[420px] flex-1 flex-col px-6 pb-8 text-center">
      <div className="mt-8 sm:mt-12">
        <h1 className="text-[clamp(1.9rem,7vw,2.375rem)] font-bold leading-[1.08] tracking-[-0.045em] text-balance">
          {dict.sendEmergencyAlert}
        </h1>
        <p className="mx-auto mt-3 max-w-[280px] text-[17px] leading-snug text-boda-muted dark:text-boda-muted-light">
          {dict.tapSosHint}
        </p>
      </div>
      <div className="flex justify-center py-7 sm:py-9">
        <EmergencyCircle state="ready" onTriggerSos={onSend} sosAriaLabel={dict.sendEmergencyAlert} />
      </div>
      <div className="mx-auto grid w-full max-w-[320px] grid-cols-2 divide-x divide-black/10 border-t border-black/10 pt-3 dark:divide-white/15 dark:border-white/15">
        <a href="tel:112" className="flex min-h-12 items-center justify-center gap-2 px-2 text-sm font-semibold hover:underline">
          <Phone aria-hidden="true" className="size-4 shrink-0" /> {dict.call112}
        </a>
        <button type="button" onClick={onWalkie}
          className="flex min-h-12 items-center justify-center gap-2 px-2 text-sm font-semibold hover:underline">
          <Radio aria-hidden="true" className="size-4 shrink-0" /> {dict.walkieTitle}
        </button>
      </div>
    </main>
  );
}

export function SosTrackingStatus({ label, heading, sentTime, location }: {
  label: string;
  heading: string;
  sentTime: string;
  location: string;
}) {
  return (
    <section aria-label={label} className="rounded-[24px] border border-[#E5E8EA] bg-[#FAFBFC] p-5 dark:border-white/10 dark:bg-boda-surface-dark sm:p-6">
      <div className="flex items-center gap-3">
        <div className="grid size-12 shrink-0 place-items-center rounded-full bg-[#FCEBED] text-boda-sos dark:bg-[#3B2026] dark:text-[#FF9BA4]">
          <Shield aria-hidden="true" className="size-6" strokeWidth={1.75} />
        </div>
        <div>
          <p className="text-sm font-bold">{label}</p>
          {sentTime && <p className="mt-0.5 text-sm text-boda-muted dark:text-boda-muted-light">{sentTime}</p>}
        </div>
      </div>
      <div aria-live="polite" aria-atomic="true">
        <h1 className="mt-5 text-[clamp(1.65rem,6vw,2rem)] font-bold leading-[1.12] tracking-[-0.04em] text-balance">{heading}</h1>
      </div>
      <p className="mt-5 flex items-center gap-2 border-t border-black/8 pt-4 text-sm font-semibold text-boda-muted dark:border-white/10 dark:text-boda-muted-light">
        <MapPin aria-hidden="true" className="size-4 shrink-0" /> {location}
      </p>
    </section>
  );
}
