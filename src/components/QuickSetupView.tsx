import React, { useState } from 'react';
import { Language, Translations } from '../translations';

interface QuickSetupViewProps {
  dict: Translations;
  lang: Language;
  onChangeLang: (lang: Language) => void;
  nameInput: string;
  setNameInput: (v: string) => void;
  phoneInput: string;
  setPhoneInput: (v: string) => void;
  locationReady: boolean;
  onEnableLocation: () => Promise<boolean>;
  onCompleteSetup: () => Promise<boolean>;
}

export const QuickSetupView: React.FC<QuickSetupViewProps> = ({
  dict,
  lang,
  onChangeLang,
  nameInput,
  setNameInput,
  phoneInput,
  setPhoneInput,
  locationReady,
  onEnableLocation,
  onCompleteSetup,
}) => {
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [locationPending, setLocationPending] = useState(false);
  const [locationFailed, setLocationFailed] = useState(false);

  const enableLocation = async () => {
    setLocationPending(true);
    setLocationFailed(!(await onEnableLocation()));
    setLocationPending(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const cleanedPhone = phoneInput.replace(/[^\d]/g, '');
    if (
      cleanedPhone.length < 9 ||
      phoneInput.trim() === '+254 700 000000'
    ) {
      setErrorMsg(dict.quickSetupPhoneError);
      return;
    }

    setSaving(true);
    const ok = await onCompleteSetup();
    setSaving(false);
    if (!ok) {
      setErrorMsg(dict.profileSaveError);
    }
  };

  return (
    <div className="flex-1 flex flex-col px-6 pt-2 pb-10">
      <div className="flex justify-end mb-4">
        <div className="inline-flex rounded-xl bg-boda-surface dark:bg-boda-surface-dark p-1">
          <button
            type="button"
            onClick={() => onChangeLang('en')}
            className={`min-h-[40px] px-3 rounded-lg text-[14px] font-semibold transition-colors ${
              lang === 'en'
                ? 'bg-white dark:bg-[#2A3038] text-boda-ink dark:text-white shadow-xs'
                : 'text-boda-muted dark:text-boda-muted-light'
            }`}
          >
            English
          </button>
          <button
            type="button"
            onClick={() => onChangeLang('sw')}
            className={`min-h-[40px] px-3 rounded-lg text-[14px] font-semibold transition-colors ${
              lang === 'sw'
                ? 'bg-white dark:bg-[#2A3038] text-boda-ink dark:text-white shadow-xs'
                : 'text-boda-muted dark:text-boda-muted-light'
            }`}
          >
            Kiswahili
          </button>
        </div>
      </div>

      <h1 className="text-[26px] font-bold text-boda-ink dark:text-boda-ink-light">
        {dict.quickSetupTitle}
      </h1>
      <p className="text-[17px] text-boda-muted dark:text-boda-muted-light mt-2 mb-6">
        {dict.quickSetupSubtitle}
      </p>

      <form onSubmit={handleSubmit} className="space-y-4 flex-1 flex flex-col">
        <div>
          <label
            htmlFor="setup-name"
            className="block text-[14px] font-semibold text-boda-ink dark:text-boda-ink-light mb-1.5"
          >
            {dict.fullNameLabel}
          </label>
          <input
            id="setup-name"
            autoComplete="name"
            type="text"
            maxLength={100}
            value={nameInput}
            onChange={(e) => setNameInput(e.target.value)}
            required
            className="w-full min-h-[48px] px-3.5 rounded-xl border border-[#D1D5DB] dark:border-[#2E353E] bg-white dark:bg-boda-surface-dark text-[16px] text-boda-ink dark:text-boda-ink-light focus:outline-none focus:border-[#15172B] dark:focus:border-[#F4F5F7]"
          />
        </div>

        <div>
          <label
            htmlFor="setup-phone"
            className="block text-[14px] font-semibold text-boda-ink dark:text-boda-ink-light mb-1.5"
          >
            {dict.phoneLabel}
          </label>
          <input
            id="setup-phone"
            autoComplete="tel"
            type="tel"
            maxLength={32}
            value={phoneInput === '+254 700 000000' ? '+254 7' : phoneInput}
            onChange={(e) => setPhoneInput(e.target.value)}
            placeholder="+254 712 345 678"
            required
            className="w-full min-h-[48px] px-3.5 rounded-xl border border-[#D1D5DB] dark:border-[#2E353E] bg-white dark:bg-boda-surface-dark text-[16px] text-boda-ink dark:text-boda-ink-light focus:outline-none focus:border-[#15172B] dark:focus:border-[#F4F5F7]"
          />
        </div>

        <fieldset className="rounded-xl bg-boda-surface p-4 dark:bg-boda-surface-dark">
          <legend className="sr-only">{dict.setupLocationTitle}</legend>
          <p className="font-bold">{dict.setupLocationTitle}</p>
          <p className="mt-1 text-boda-muted dark:text-boda-muted-light">{dict.setupLocationHint}</p>
          {locationReady ? (
            <p role="status" className="mt-2 font-semibold">{dict.setupLocationReady}</p>
          ) : (
            <button type="button" disabled={locationPending} onClick={() => void enableLocation()}
              className="min-h-12 font-semibold underline">
              {locationPending ? dict.setupLocationChecking : dict.setupLocationEnable}
            </button>
          )}
          {!locationReady && locationFailed && <p role="status">{dict.setupLocationLater}</p>}
        </fieldset>

        {errorMsg && (
          <p role="alert" className="text-[14px] font-semibold text-boda-ink dark:text-boda-ink-light">{errorMsg}</p>
        )}

        <div className="pt-2 mt-auto">
          <button
            type="submit"
            disabled={saving}
            className="w-full min-h-[48px] rounded-xl bg-boda-sos hover:bg-[#B8141A] text-white text-[16px] font-semibold transition-colors disabled:opacity-60"
          >
            {dict.quickSetupContinue}
          </button>
        </div>
      </form>
      <a href="tel:112" className="flex min-h-12 items-center justify-center font-semibold underline">
        {dict.call112}
      </a>
    </div>
  );
};
