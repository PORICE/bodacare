import React, { useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { Language, Translations } from '../translations';
import {
  KENYA_BIKE_COLORS,
  KENYA_STAGE_PRESETS,
  isValidBikePlate,
  normalizeBikePlate,
} from '../utils/geo';

interface QuickSetupViewProps {
  dict: Translations;
  lang: Language;
  onChangeLang: (lang: Language) => void;
  nameInput: string;
  setNameInput: (v: string) => void;
  phoneInput: string;
  setPhoneInput: (v: string) => void;
  stageInput: string;
  setStageInput: (v: string) => void;
  bikePlateInput: string;
  setBikePlateInput: (v: string) => void;
  bikeColorInput: string;
  setBikeColorInput: (v: string) => void;
  bikeModelInput: string;
  setBikeModelInput: (v: string) => void;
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
  stageInput,
  setStageInput,
  bikePlateInput,
  setBikePlateInput,
  bikeColorInput,
  setBikeColorInput,
  bikeModelInput,
  setBikeModelInput,
  locationReady,
  onEnableLocation,
  onCompleteSetup,
}) => {
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [locationPending, setLocationPending] = useState(false);
  const [locationFailed, setLocationFailed] = useState(false);

  const isPresetStage = KENYA_STAGE_PRESETS.includes(
    stageInput as (typeof KENYA_STAGE_PRESETS)[number]
  );
  const [customStageMode, setCustomStageMode] = useState(
    Boolean(stageInput && !isPresetStage)
  );
  const showCustomStage = customStageMode || Boolean(stageInput && !isPresetStage);
  const stageSelectValue = showCustomStage
    ? '__custom__'
    : isPresetStage
    ? stageInput
    : '';

  const isPresetColor = KENYA_BIKE_COLORS.includes(
    bikeColorInput as (typeof KENYA_BIKE_COLORS)[number]
  );
  const [customColorMode, setCustomColorMode] = useState(
    Boolean(bikeColorInput && !isPresetColor)
  );
  const showCustomColor = customColorMode || Boolean(bikeColorInput && !isPresetColor);
  const colorSelectValue = showCustomColor
    ? '__custom__'
    : isPresetColor
    ? bikeColorInput
    : '';

  const enableLocation = async () => {
    setLocationPending(true);
    setLocationFailed(!(await onEnableLocation()));
    setLocationPending(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const cleanedPhone = phoneInput.replace(/[^\d]/g, '');
    if (cleanedPhone.length < 9) {
      setErrorMsg(dict.quickSetupPhoneError);
      return;
    }

    if (!isValidBikePlate(bikePlateInput)) {
      setErrorMsg(dict.bikePlateError);
      return;
    }

    if (!bikeColorInput.trim()) {
      setErrorMsg(dict.bikeColorRequiredError);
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
      <p className="text-[16px] text-boda-muted dark:text-boda-muted-light mt-1.5 mb-5">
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
            value={phoneInput}
            onChange={(e) => setPhoneInput(e.target.value)}
            placeholder="+254 712 345 678"
            required
            className="w-full min-h-[48px] px-3.5 rounded-xl border border-[#D1D5DB] dark:border-[#2E353E] bg-white dark:bg-boda-surface-dark text-[16px] text-boda-ink dark:text-boda-ink-light focus:outline-none focus:border-[#15172B] dark:focus:border-[#F4F5F7]"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="setup-plate"
              className="block text-[14px] font-semibold text-boda-ink dark:text-boda-ink-light mb-1.5"
            >
              {dict.bikePlateLabel}
            </label>
            <input
              id="setup-plate"
              type="text"
              maxLength={20}
              value={bikePlateInput}
              onChange={(e) =>
                setBikePlateInput(normalizeBikePlate(e.target.value))
              }
              placeholder={dict.bikePlatePlaceholder}
              required
              autoCapitalize="characters"
              spellCheck={false}
              className="w-full min-h-[48px] px-3.5 rounded-xl border border-[#D1D5DB] dark:border-[#2E353E] bg-white dark:bg-boda-surface-dark text-[16px] font-semibold uppercase tracking-wide text-boda-ink dark:text-boda-ink-light focus:outline-none focus:border-[#15172B] dark:focus:border-[#F4F5F7]"
            />
          </div>

          <div>
            <label
              htmlFor="setup-color"
              className="block text-[14px] font-semibold text-boda-ink dark:text-boda-ink-light mb-1.5"
            >
              {dict.bikeColorLabel}
            </label>
            <select
              id="setup-color"
              value={colorSelectValue}
              onChange={(e) => {
                const val = e.target.value;
                if (val === '__custom__') {
                  setCustomColorMode(true);
                  if (isPresetColor) setBikeColorInput('');
                } else {
                  setCustomColorMode(false);
                  setBikeColorInput(val);
                }
              }}
              required={!showCustomColor}
              className="w-full min-h-[48px] px-3 rounded-xl border border-[#D1D5DB] dark:border-[#2E353E] bg-white dark:bg-boda-surface-dark text-[15px] text-boda-ink dark:text-boda-ink-light focus:outline-none focus:border-[#15172B] dark:focus:border-[#F4F5F7]"
            >
              <option value="">{dict.bikeColorSelectOption}</option>
              {KENYA_BIKE_COLORS.map((c) => (
                <option key={c} value={c}>
                  {dict.bikeColors[c] ?? c}
                </option>
              ))}
              <option value="__custom__">{dict.bikeColorCustomOption}</option>
            </select>
          </div>
        </div>

        {showCustomColor && (
          <input
            type="text"
            maxLength={32}
            value={bikeColorInput}
            onChange={(e) => setBikeColorInput(e.target.value)}
            placeholder={dict.bikeColorCustomPlaceholder}
            required
            className="w-full min-h-[48px] px-3.5 rounded-xl border border-[#D1D5DB] dark:border-[#2E353E] bg-white dark:bg-boda-surface-dark text-[16px] text-boda-ink dark:text-boda-ink-light focus:outline-none focus:border-[#15172B] dark:focus:border-[#F4F5F7]"
          />
        )}

        <div>
          <label
            htmlFor="setup-model"
            className="block text-[14px] font-semibold text-boda-ink dark:text-boda-ink-light mb-1.5"
          >
            {dict.bikeModelLabel}
          </label>
          <input
            id="setup-model"
            type="text"
            maxLength={60}
            value={bikeModelInput}
            onChange={(e) => setBikeModelInput(e.target.value)}
            placeholder={dict.bikeModelPlaceholder}
            className="w-full min-h-[48px] px-3.5 rounded-xl border border-[#D1D5DB] dark:border-[#2E353E] bg-white dark:bg-boda-surface-dark text-[16px] text-boda-ink dark:text-boda-ink-light focus:outline-none focus:border-[#15172B] dark:focus:border-[#F4F5F7]"
          />
        </div>

        <div>
          <label
            htmlFor="setup-stage-select"
            className="block text-[14px] font-semibold text-boda-ink dark:text-boda-ink-light mb-1.5"
          >
            {dict.stageLabel}
          </label>
          <select
            id="setup-stage-select"
            value={stageSelectValue}
            onChange={(e) => {
              const val = e.target.value;
              if (val === '__custom__') {
                setCustomStageMode(true);
                if (isPresetStage) setStageInput('');
              } else {
                setCustomStageMode(false);
                setStageInput(val);
              }
            }}
            className="w-full min-h-[48px] px-3.5 rounded-xl border border-[#D1D5DB] dark:border-[#2E353E] bg-white dark:bg-boda-surface-dark text-[16px] text-boda-ink dark:text-boda-ink-light focus:outline-none focus:border-[#15172B] dark:focus:border-[#F4F5F7]"
          >
            <option value="">{dict.stageNoneOption}</option>
            {KENYA_STAGE_PRESETS.map((preset) => (
              <option key={preset} value={preset}>
                {preset}
              </option>
            ))}
            <option value="__custom__">{dict.stageCustomOption}</option>
          </select>
          {showCustomStage && (
            <input
              type="text"
              maxLength={100}
              value={stageInput}
              onChange={(e) => setStageInput(e.target.value)}
              placeholder={dict.stageCustomPlaceholder}
              className="mt-2 w-full min-h-[48px] px-3.5 rounded-xl border border-[#D1D5DB] dark:border-[#2E353E] bg-white dark:bg-boda-surface-dark text-[16px] text-boda-ink dark:text-boda-ink-light focus:outline-none focus:border-[#15172B] dark:focus:border-[#F4F5F7]"
            />
          )}
        </div>

        <fieldset className="rounded-xl bg-boda-surface p-4 dark:bg-boda-surface-dark">
          <legend className="sr-only">{dict.setupLocationTitle}</legend>
          <p className="font-bold">{dict.setupLocationTitle}</p>
          <p className="mt-1 text-[14px] text-boda-muted dark:text-boda-muted-light">
            {dict.setupLocationHint}
          </p>
          {locationReady ? (
            <p role="status" className="mt-2 text-[14px] font-semibold text-[#16843B] dark:text-[#4ADE80]">
              {dict.setupLocationReady}
            </p>
          ) : (
            <button
              type="button"
              disabled={locationPending}
              onClick={() => void enableLocation()}
              className="min-h-11 text-[14px] font-semibold underline"
            >
              {locationPending ? dict.setupLocationChecking : dict.setupLocationEnable}
            </button>
          )}
          {!locationReady && locationFailed && (
            <p role="status" className="mt-1 text-[13px] text-boda-muted dark:text-boda-muted-light">
              {dict.setupLocationLater}
            </p>
          )}
        </fieldset>

        <div className="flex items-start gap-2.5 rounded-xl border border-black/8 dark:border-white/10 p-3 text-[13px] leading-snug text-boda-muted dark:text-boda-muted-light">
          <ShieldCheck className="w-4 h-4 text-[#16843B] shrink-0 mt-0.5" />
          <p>{dict.setupSafetyNotice}</p>
        </div>

        {errorMsg && (
          <p role="alert" className="text-[14px] font-semibold text-[#D71920]">
            {errorMsg}
          </p>
        )}

        <div className="pt-2 mt-auto">
          <button
            type="submit"
            disabled={saving}
            className="w-full min-h-[50px] rounded-xl bg-boda-sos hover:bg-[#B8141A] text-white text-[16px] font-bold transition-colors disabled:opacity-60"
          >
            {dict.quickSetupContinue}
          </button>
        </div>
      </form>

      <a
        href="tel:112"
        className="flex min-h-12 items-center justify-center font-semibold underline mt-1"
      >
        {dict.call112}
      </a>
    </div>
  );
};
