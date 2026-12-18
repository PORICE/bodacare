import React, { useState } from 'react';
import { ChevronRight, ArrowLeft, LogOut, Phone, Bell } from 'lucide-react';
import { Language, Translations } from '../translations';
import {
  RUIRU_STAGE_PRESETS,
  StageChairmanContact,
  formatTelHref,
} from '../utils/geo';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsViewProps {
  dict: Translations;
  lang: Language;
  onChangeLang: (lang: Language) => void;
  isDark: boolean;
  onChangeTheme: (dark: boolean) => void;
  nameInput: string;
  setNameInput: (v: string) => void;
  phoneInput: string;
  setPhoneInput: (v: string) => void;
  stageInput: string;
  setStageInput: (v: string) => void;
  trustedPhone: string;
  setTrustedPhone: (v: string) => void;
  isAvailable: boolean;
  onToggleAvailable: (next: boolean) => void;
  notificationPermission: NotificationPermission | 'unsupported';
  onRequestNotifications: () => void;
  isChairman: boolean;
  setIsChairman: (v: boolean) => void;
  localChairman: StageChairmanContact | null;
  onSaveProfile: (e: React.FormEvent) => Promise<boolean>;
  onOpenNearbyAlerts: () => void;
  nearbyAlertsCount: number;
  onOpenWalkieTalkie: () => void;
  walkieEnabled: boolean;
  walkiePeersCount: number;
  onOpenHistory: () => void;
  onStartPracticeDrill: () => void;
  onOpenChairmanMetrics: () => void;
  onBackToSos: () => void;
  onLogout: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  dict,
  lang,
  onChangeLang,
  isDark,
  onChangeTheme,
  nameInput,
  setNameInput,
  phoneInput,
  setPhoneInput,
  stageInput,
  setStageInput,
  trustedPhone,
  setTrustedPhone,
  isAvailable,
  onToggleAvailable,
  notificationPermission,
  onRequestNotifications,
  isChairman,
  setIsChairman,
  localChairman,
  onSaveProfile,
  onOpenNearbyAlerts,
  nearbyAlertsCount,
  onOpenWalkieTalkie,
  walkieEnabled,
  walkiePeersCount,
  onOpenHistory,
  onStartPracticeDrill,
  onOpenChairmanMetrics,
  onBackToSos,
  onLogout,
}) => {
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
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
    setSaving(true);
    setSaveMessage(null);
    setSaveError(null);
    const ok = await onSaveProfile(e);
    setSaving(false);
    if (ok) {
      setSaveMessage(dict.profileSaved);
    } else {
      setSaveError(dict.profileSaveError);
    }
  };

  return (
    <div className="flex-1 flex flex-col px-6 pb-10">
      <div className="flex items-center justify-between mb-6">
        <button
          type="button"
          onClick={onBackToSos}
          className="min-h-[48px] -ml-2 px-2 inline-flex items-center gap-1.5 text-[16px] font-semibold text-[#15172B] dark:text-[#F4F5F7] hover:opacity-75 transition-opacity"
        >
          <ArrowLeft className="w-5 h-5" />
          <span>{dict.backToSos}</span>
        </button>
      </div>

      <h1 className="text-[24px] font-bold text-[#15172B] dark:text-[#F4F5F7] mb-6">
        {dict.settingsTitle}
      </h1>

      <div className="space-y-6">
        {/* Language & Appearance */}
        <section className="space-y-4">
          <div>
            <p className="text-[14px] font-semibold text-[#15172B] dark:text-[#F4F5F7] mb-2">
              {dict.languageLabel}
            </p>
            <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#F4F5F7] dark:bg-[#1D2227]">
              <button
                type="button"
                onClick={() => onChangeLang('en')}
                className={`min-h-[48px] rounded-lg text-[16px] font-semibold transition-colors duration-150 ${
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
                className={`min-h-[48px] rounded-lg text-[16px] font-semibold transition-colors duration-150 ${
                  lang === 'sw'
                    ? 'bg-white dark:bg-[#2A3038] text-[#15172B] dark:text-white shadow-xs'
                    : 'text-[#626675] dark:text-[#9CA3AF]'
                }`}
              >
                Kiswahili
              </button>
            </div>
          </div>

          <div>
            <p className="text-[14px] font-semibold text-[#15172B] dark:text-[#F4F5F7] mb-2">
              {dict.themeLabel}
            </p>
            <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#F4F5F7] dark:bg-[#1D2227]">
              <button
                type="button"
                onClick={() => onChangeTheme(false)}
                className={`min-h-[48px] rounded-lg text-[16px] font-semibold transition-colors duration-150 ${
                  !isDark
                    ? 'bg-white dark:bg-[#2A3038] text-[#15172B] dark:text-white shadow-xs'
                    : 'text-[#626675] dark:text-[#9CA3AF]'
                }`}
              >
                {dict.lightMode}
              </button>
              <button
                type="button"
                onClick={() => onChangeTheme(true)}
                className={`min-h-[48px] rounded-lg text-[16px] font-semibold transition-colors duration-150 ${
                  isDark
                    ? 'bg-white dark:bg-[#2A3038] text-[#15172B] dark:text-white shadow-xs'
                    : 'text-[#626675] dark:text-[#9CA3AF]'
                }`}
              >
                {dict.darkMode}
              </button>
            </div>
          </div>

          <PWAInstallButton dict={dict} />
        </section>

        <hr className="border-t border-[#E5E7EB] dark:border-[#262C34]" />

        {/* Community Response */}
        <section className="space-y-3">
          <h2 className="text-[16px] font-bold text-[#15172B] dark:text-[#F4F5F7]">
            {dict.responderSectionTitle}
          </h2>

          <div className="flex items-center justify-between gap-4 py-1">
            <div className="min-w-0">
              <p className="text-[16px] font-medium text-[#15172B] dark:text-[#F4F5F7]">
                {dict.availableToHelp}
              </p>
              <p className="text-[14px] text-[#626675] dark:text-[#9CA3AF]">
                {dict.availableToHelpHint}
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={isAvailable}
              onClick={() => onToggleAvailable(!isAvailable)}
              className={`min-h-[48px] min-w-[60px] px-1 flex items-center rounded-full transition-colors duration-150 shrink-0 ${
                isAvailable
                  ? 'bg-[#16843B] justify-end'
                  : 'bg-[#D1D5DB] dark:bg-[#374151] justify-start'
              }`}
            >
              <span className="w-7 h-7 rounded-full bg-white shadow-xs" />
            </button>
          </div>

          <div className="flex items-center justify-between gap-4 py-1">
            <div className="min-w-0">
              <p className="text-[16px] font-medium text-[#15172B] dark:text-[#F4F5F7]">
                {dict.alertNotificationsLabel}
              </p>
              <p className="text-[14px] text-[#626675] dark:text-[#9CA3AF]">
                {dict.alertNotificationsHint}
              </p>
            </div>
            {notificationPermission === 'granted' ? (
              <span className="text-[14px] font-semibold text-[#16843B] dark:text-[#4ADE80] shrink-0">
                {dict.notificationsEnabled}
              </span>
            ) : notificationPermission === 'denied' ? (
              <span className="text-[14px] text-[#626675] dark:text-[#9CA3AF] shrink-0">
                {dict.notificationsBlocked}
              </span>
            ) : notificationPermission === 'unsupported' ? (
              <span className="text-[14px] text-[#626675] dark:text-[#9CA3AF] shrink-0">
                {dict.notificationsUnsupported}
              </span>
            ) : (
              <button
                type="button"
                onClick={onRequestNotifications}
                className="min-h-[48px] px-4 rounded-xl border border-[#D1D5DB] dark:border-[#2E353E] bg-white dark:bg-[#1D2227] text-[#15172B] dark:text-[#F4F5F7] text-[14px] font-semibold inline-flex items-center gap-1.5 hover:bg-black/5 dark:hover:bg-white/5 transition-colors shrink-0"
              >
                <Bell className="w-4 h-4" />
                <span>{dict.enableNotifications}</span>
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={onOpenNearbyAlerts}
            className="w-full min-h-[48px] px-4 rounded-xl border border-[#E5E7EB] dark:border-[#2A3038] bg-[#F9FAFB] dark:bg-[#1D2227] flex items-center justify-between text-[16px] font-semibold text-[#15172B] dark:text-[#F4F5F7] hover:bg-[#F3F4F6] dark:hover:bg-[#242A30] transition-colors duration-150"
          >
            <span>{dict.viewNearbyAlerts}</span>
            <span className="inline-flex items-center gap-2 text-[#626675] dark:text-[#9CA3AF]">
              <span className="tabular-nums">{nearbyAlertsCount}</span>
              <ChevronRight className="w-5 h-5" />
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenWalkieTalkie}
            className="w-full min-h-[48px] px-4 rounded-xl border border-[#E5E7EB] dark:border-[#2A3038] bg-[#F9FAFB] dark:bg-[#1D2227] flex items-center justify-between text-[16px] font-semibold text-[#15172B] dark:text-[#F4F5F7] hover:bg-[#F3F4F6] dark:hover:bg-[#242A30] transition-colors duration-150"
          >
            <span>{dict.walkieButtonLabel}</span>
            <span
              className={`inline-flex items-center gap-2 tabular-nums ${
                walkieEnabled
                  ? 'text-[#16843B] dark:text-[#4ADE80]'
                  : 'text-[#626675] dark:text-[#9CA3AF]'
              }`}
            >
              {walkieEnabled && <span>{walkiePeersCount}</span>}
              <ChevronRight className="w-5 h-5" />
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenHistory}
            className="w-full min-h-[48px] px-4 rounded-xl border border-[#E5E7EB] dark:border-[#2A3038] bg-[#F9FAFB] dark:bg-[#1D2227] flex items-center justify-between text-[16px] font-semibold text-[#15172B] dark:text-[#F4F5F7] hover:bg-[#F3F4F6] dark:hover:bg-[#242A30] transition-colors duration-150"
          >
            <span>{dict.viewEmergencyHistory}</span>
            <ChevronRight className="w-5 h-5 text-[#626675] dark:text-[#9CA3AF]" />
          </button>

          {isChairman && (
            <button
              type="button"
              onClick={onOpenChairmanMetrics}
              className="w-full min-h-[48px] px-4 rounded-xl border border-[#E5E7EB] dark:border-[#2A3038] bg-[#F9FAFB] dark:bg-[#1D2227] flex items-center justify-between text-[16px] font-semibold text-[#15172B] dark:text-[#F4F5F7] hover:bg-[#F3F4F6] dark:hover:bg-[#242A30] transition-colors duration-150"
            >
              <span>{dict.openChairmanMetrics}</span>
              <ChevronRight className="w-5 h-5 text-[#626675] dark:text-[#9CA3AF]" />
            </button>
          )}
        </section>

        <hr className="border-t border-[#E5E7EB] dark:border-[#262C34]" />

        {/* Local Practice Drill */}
        <section className="space-y-2.5">
          <h2 className="text-[16px] font-bold text-[#15172B] dark:text-[#F4F5F7]">
            {dict.practiceDrillTitle}
          </h2>
          <p className="text-[14px] text-[#626675] dark:text-[#9CA3AF]">
            {dict.practiceDrillHint}
          </p>
          <button
            type="button"
            onClick={onStartPracticeDrill}
            className="w-full min-h-[48px] px-4 rounded-xl border border-[#D1D5DB] dark:border-[#2E353E] bg-white dark:bg-[#1D2227] text-[16px] font-semibold text-[#15172B] dark:text-[#F4F5F7] hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
          >
            {dict.startPracticeDrill}
          </button>
        </section>

        <hr className="border-t border-[#E5E7EB] dark:border-[#262C34]" />

        {/* Local Stage Chairman Quick-Dial */}
        <section className="space-y-3">
          <h2 className="text-[16px] font-bold text-[#15172B] dark:text-[#F4F5F7]">
            {dict.stageChairmanSectionTitle}
          </h2>

          {localChairman ? (
            <div className="space-y-2.5">
              <p className="text-[14px] text-[#626675] dark:text-[#9CA3AF]">
                {[
                  localChairman.name,
                  localChairman.stage || null,
                  typeof localChairman.distanceKm === 'number'
                    ? dict.awayLabel(localChairman.distanceKm.toFixed(2))
                    : null,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
              <a
                href={formatTelHref(localChairman.phone)}
                className="w-full min-h-[48px] px-4 rounded-xl bg-[#D71920] hover:bg-[#B8141A] text-white text-[16px] font-semibold inline-flex items-center justify-center gap-2 transition-colors duration-150"
              >
                <Phone className="w-4 h-4 shrink-0" />
                <span>{dict.callStageChairman}</span>
              </a>
            </div>
          ) : (
            <p className="text-[14px] text-[#626675] dark:text-[#9CA3AF]">
              {dict.noChairmanRegistered}
            </p>
          )}
        </section>

        <hr className="border-t border-[#E5E7EB] dark:border-[#262C34]" />

        {/* Rider Details */}
        <section>
          <h2 className="text-[16px] font-bold text-[#15172B] dark:text-[#F4F5F7] mb-4">
            {dict.profileSectionTitle}
          </h2>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="rider-name"
                className="block text-[14px] font-semibold text-[#15172B] dark:text-[#F4F5F7] mb-1.5"
              >
                {dict.fullNameLabel}
              </label>
              <input
                id="rider-name"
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
                htmlFor="rider-phone"
                className="block text-[14px] font-semibold text-[#15172B] dark:text-[#F4F5F7] mb-1.5"
              >
                {dict.phoneLabel}
              </label>
              <input
                id="rider-phone"
                type="tel"
                maxLength={32}
                value={phoneInput}
                onChange={(e) => setPhoneInput(e.target.value)}
                required
                className="w-full min-h-[48px] px-3.5 rounded-xl border border-[#D1D5DB] dark:border-[#2E353E] bg-white dark:bg-[#1D2227] text-[16px] text-[#15172B] dark:text-[#F4F5F7] focus:outline-none focus:border-[#15172B] dark:focus:border-[#F4F5F7]"
              />
            </div>

            <div>
              <label
                htmlFor="rider-stage-select"
                className="block text-[14px] font-semibold text-[#15172B] dark:text-[#F4F5F7] mb-1.5"
              >
                {dict.stageLabel}
              </label>
              <select
                id="rider-stage-select"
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
                  id="rider-stage"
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
                htmlFor="trusted-phone"
                className="block text-[14px] font-semibold text-[#15172B] dark:text-[#F4F5F7] mb-1.5"
              >
                {dict.trustedContactLabel}
              </label>
              <input
                id="trusted-phone"
                type="tel"
                maxLength={32}
                value={trustedPhone}
                onChange={(e) => setTrustedPhone(e.target.value)}
                placeholder={dict.trustedContactPlaceholder}
                className="w-full min-h-[48px] px-3.5 rounded-xl border border-[#D1D5DB] dark:border-[#2E353E] bg-white dark:bg-[#1D2227] text-[16px] text-[#15172B] dark:text-[#F4F5F7] focus:outline-none focus:border-[#15172B] dark:focus:border-[#F4F5F7]"
              />
            </div>

            <div className="flex items-center justify-between gap-4 py-1">
              <div className="min-w-0">
                <p className="text-[16px] font-medium text-[#15172B] dark:text-[#F4F5F7]">
                  {dict.registerAsChairman}
                </p>
                <p className="text-[14px] text-[#626675] dark:text-[#9CA3AF]">
                  {dict.registerAsChairmanHint}
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={isChairman}
                onClick={() => setIsChairman(!isChairman)}
                className={`min-h-[48px] min-w-[60px] px-1 flex items-center rounded-full transition-colors duration-150 shrink-0 ${
                  isChairman
                    ? 'bg-[#16843B] justify-end'
                    : 'bg-[#D1D5DB] dark:bg-[#374151] justify-start'
                }`}
              >
                <span className="w-7 h-7 rounded-full bg-white shadow-xs" />
              </button>
            </div>

            {saveMessage && (
              <p className="text-[14px] font-semibold text-[#16843B] dark:text-[#4ADE80]">
                {saveMessage}
              </p>
            )}
            {saveError && (
              <p className="text-[14px] font-semibold text-[#D71920]">
                {saveError}
              </p>
            )}

            <button
              type="submit"
              disabled={saving}
              className="w-full min-h-[48px] rounded-xl bg-[#15172B] dark:bg-[#F4F5F7] text-white dark:text-[#15172B] text-[16px] font-semibold hover:opacity-90 transition-opacity disabled:opacity-60"
            >
              {dict.saveProfile}
            </button>
          </form>
        </section>

        <hr className="border-t border-[#E5E7EB] dark:border-[#262C34]" />

        {/* Sign Out */}
        <button
          type="button"
          onClick={onLogout}
          className="w-full min-h-[48px] rounded-xl border border-[#E5E7EB] dark:border-[#2A3038] text-[#D71920] text-[16px] font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#D71920]/5 transition-colors"
        >
          <LogOut className="w-4 h-4" />
          <span>{dict.signOut}</span>
        </button>
      </div>
    </div>
  );
};
