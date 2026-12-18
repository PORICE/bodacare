import React, { useState } from 'react';
import { Language, Translations } from '../translations';
import { RUIRU_STAGE_PRESETS } from '../utils/geo';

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
  trustedPhone: string;
  setTrustedPhone: (v: string) => void;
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
  trustedPhone,
  setTrustedPhone,
  onCompleteSetup,
}) => {
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const isPresetStage = RUIRU_STAGE_PRESETS.includes(
    stageInput as (typeof RUIRU_STAGE_PRESETS)[number]
  );
  const [customStageMode, setCustomStageMode] = useState<boolean>(
    Boolean(stageInput && !isPresetStage)
  );
  const showCustomStageInput =
    customStageMode || Boolean(stageInput && !isPresetStage);
  const selectValue = showCustomStageInput
    ? '__custom__'
    : isPresetStage
    ? stageInput
    : '';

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
        <div className="inline-flex rounded-xl bg-[#F4F5F7] dark:bg-[#1D2227] p-1">
          <button
            type="button"
            onClick={() => onChangeLang('en')}
            className={`min-h-[40px] px-3 rounded-lg text-[14px] font-semibold transition-colors ${
              lang === 'en'
                ? 'bg-white dark:bg-[#2A3038] text-[#15172B] dark:text-white shadow-xs'
                : 'text-[#626675] dark:text-[#9CA3AF]'
            }`}
          >
            English
          </button>
          <button
            type="button"
            onClick={() => onChangeLang('sw')}
            className={`min-h-[40px] px-3 rounded-lg text-[14px] font-semibold transition-colors ${
              lang === 'sw'
                ? 'bg-white dark:bg-[#2A3038] text-[#15172B] dark:text-white shadow-xs'
                : 'text-[#626675] dark:text-[#9CA3AF]'
            }`}
          >
            Kiswahili
          </button>
        </div>
      </div>

      <h1 className="text-[24px] font-bold text-[#15172B] dark:text-[#F4F5F7]">
        {dict.quickSetupTitle}
      </h1>
      <p className="text-[16px] text-[#626675] dark:text-[#9CA3AF] mt-2 mb-6">
        {dict.quickSetupSubtitle}
      </p>

      <form onSubmit={handleSubmit} className="space-y-4 flex-1 flex flex-col">
        <div>
          <label
            htmlFor="setup-name"
            className="block text-[14px] font-semibold text-[#15172B] dark:text-[#F4F5F7] mb-1.5"
          >
            {dict.fullNameLabel}
          </label>
          <input
            id="setup-name"
            type="text"
            maxLength={100}
            value={nameInput}
            onChange={(e) => setNameInput(e.target.value)}
            required
            className="w-full min-h-[48px] px-3.5 rounded-xl border border-[#D1D5DB] dark:border-[#2E353E] bg-white dark:bg-[#1D2227] text-[16px] text-[#15172B] dark:text-[#F4F5F7] focus:outline-none focus:border-[#15172B] dark:focus:border-[#F4F5F7]"
          />
        </div>

        <div>
          <label
            htmlFor="setup-phone"
            className="block text-[14px] font-semibold text-[#15172B] dark:text-[#F4F5F7] mb-1.5"
          >
            {dict.phoneLabel}
          </label>
          <input
            id="setup-phone"
            type="tel"
            maxLength={32}
            value={phoneInput === '+254 700 000000' ? '+254 7' : phoneInput}
            onChange={(e) => setPhoneInput(e.target.value)}
            placeholder="+254 712 345 678"
            required
            className="w-full min-h-[48px] px-3.5 rounded-xl border border-[#D1D5DB] dark:border-[#2E353E] bg-white dark:bg-[#1D2227] text-[16px] text-[#15172B] dark:text-[#F4F5F7] focus:outline-none focus:border-[#15172B] dark:focus:border-[#F4F5F7]"
          />
        </div>

        <div>
          <label
            htmlFor="setup-stage-select"
            className="block text-[14px] font-semibold text-[#15172B] dark:text-[#F4F5F7] mb-1.5"
          >
            {dict.stageLabel}
          </label>
          <select
            id="setup-stage-select"
            value={selectValue}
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
            className="w-full min-h-[48px] px-3.5 rounded-xl border border-[#D1D5DB] dark:border-[#2E353E] bg-white dark:bg-[#1D2227] text-[16px] text-[#15172B] dark:text-[#F4F5F7] focus:outline-none focus:border-[#15172B] dark:focus:border-[#F4F5F7]"
          >
            <option value="">{dict.stageNoneOption}</option>
            {RUIRU_STAGE_PRESETS.map((preset) => (
              <option key={preset} value={preset}>
                {preset}
              </option>
            ))}
            <option value="__custom__">{dict.stageCustomOption}</option>
          </select>

          {showCustomStageInput && (
            <input
              id="setup-stage"
              type="text"
              maxLength={100}
              value={stageInput}
              onChange={(e) => setStageInput(e.target.value)}
              placeholder={dict.stageCustomPlaceholder}
              className="mt-2 w-full min-h-[48px] px-3.5 rounded-xl border border-[#D1D5DB] dark:border-[#2E353E] bg-white dark:bg-[#1D2227] text-[16px] text-[#15172B] dark:text-[#F4F5F7] focus:outline-none focus:border-[#15172B] dark:focus:border-[#F4F5F7]"
            />
          )}
        </div>

        <div>
          <label
            htmlFor="setup-trusted-phone"
            className="block text-[14px] font-semibold text-[#15172B] dark:text-[#F4F5F7] mb-1.5"
          >
            {dict.trustedContactLabel}
          </label>
          <input
            id="setup-trusted-phone"
            type="tel"
            maxLength={32}
            value={trustedPhone}
            onChange={(e) => setTrustedPhone(e.target.value)}
            placeholder={dict.trustedContactPlaceholder}
            className="w-full min-h-[48px] px-3.5 rounded-xl border border-[#D1D5DB] dark:border-[#2E353E] bg-white dark:bg-[#1D2227] text-[16px] text-[#15172B] dark:text-[#F4F5F7] focus:outline-none focus:border-[#15172B] dark:focus:border-[#F4F5F7]"
          />
        </div>

        {errorMsg && (
          <p className="text-[14px] font-semibold text-[#D71920]">{errorMsg}</p>
        )}

        <div className="pt-2 mt-auto">
          <button
            type="submit"
            disabled={saving}
            className="w-full min-h-[48px] rounded-xl bg-[#D71920] hover:bg-[#B8141A] text-white text-[16px] font-semibold transition-colors disabled:opacity-60"
          >
            {dict.quickSetupContinue}
          </button>
        </div>
      </form>
    </div>
  );
};
