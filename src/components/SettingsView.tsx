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
          className="min-h-[48px] -ml-2 px-2 inline-flex items-center gap-1.5 text-[16px] font-semibold text-boda-ink dark:text-boda-ink-light hover:opacity-75 transition-opacity"
        >
          <ArrowLeft className="w-5 h-5" />
          <span>{dict.backToSos}</span>
        </button>
      </div>

      <h1 className="text-[26px] font-bold text-boda-ink dark:text-boda-ink-light mb-6">
        {dict.settingsTitle}
      </h1>

      <div className="space-y-6">
        <details className="rounded-xl bg-boda-surface p-4 dark:bg-boda-surface-dark">
          <summary className="min-h-8 cursor-pointer font-bold">{dict.setupLaterTitle}</summary>
          <ul className="mt-2 list-disc space-y-2 pl-5 text-boda-muted dark:text-boda-muted-light">
            <li><a className="underline" href="#my-details">{dict.setupLaterDetails}</a></li>
            <li><a className="underline" href="#help-nearby">{dict.setupLaterNotifications}</a></li>
            <li><a className="underline" href="#app-preferences">{dict.setupLaterInstall}</a></li>
          </ul>
        </details>

        <hr className="border-t border-[#E5E7EB] dark:border-[#262C34]" />

        {/* Rider Details */}
        <section id="my-details" className="scroll-mt-4">
          <h2 className="text-xl font-bold text-boda-ink dark:text-boda-ink-light mb-4">
            {dict.settingsMyDetails}
          </h2>

          <form id="rider-details-form" onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="rider-name"
                className="block text-[14px] font-semibold text-boda-ink dark:text-boda-ink-light mb-1.5"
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
                className="w-full min-h-[48px] px-3.5 rounded-xl border border-[#D1D5DB] dark:border-[#2E353E] bg-white dark:bg-boda-surface-dark text-[16px] text-boda-ink dark:text-boda-ink-light focus:outline-none focus:border-[#15172B] dark:focus:border-[#F4F5F7]"
              />
            </div>

            <div>
              <label
                htmlFor="rider-phone"
                className="block text-[14px] font-semibold text-boda-ink dark:text-boda-ink-light mb-1.5"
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
                className="w-full min-h-[48px] px-3.5 rounded-xl border border-[#D1D5DB] dark:border-[#2E353E] bg-white dark:bg-boda-surface-dark text-[16px] text-boda-ink dark:text-boda-ink-light focus:outline-none focus:border-[#15172B] dark:focus:border-[#F4F5F7]"
              />
            </div>

            <div>
              <label
                htmlFor="rider-stage-select"
                className="block text-[14px] font-semibold text-boda-ink dark:text-boda-ink-light mb-1.5"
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
                className="w-full min-h-[48px] px-3.5 rounded-xl border border-[#D1D5DB] dark:border-[#2E353E] bg-white dark:bg-boda-surface-dark text-[16px] text-boda-ink dark:text-boda-ink-light focus:outline-none focus:border-[#15172B] dark:focus:border-[#F4F5F7]"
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
                  className="mt-2 w-full min-h-[48px] px-3.5 rounded-xl border border-[#D1D5DB] dark:border-[#2E353E] bg-white dark:bg-boda-surface-dark text-[16px] text-boda-ink dark:text-boda-ink-light focus:outline-none focus:border-[#15172B] dark:focus:border-[#F4F5F7]"
                />
              )}
            </div>

            <div>
              <label
                htmlFor="trusted-phone"
                className="block text-[14px] font-semibold text-boda-ink dark:text-boda-ink-light mb-1.5"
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
                className="w-full min-h-[48px] px-3.5 rounded-xl border border-[#D1D5DB] dark:border-[#2E353E] bg-white dark:bg-boda-surface-dark text-[16px] text-boda-ink dark:text-boda-ink-light focus:outline-none focus:border-[#15172B] dark:focus:border-[#F4F5F7]"
              />
            </div>

            {saveMessage && (
              <p role="status" className="text-[14px] font-semibold text-[#16843B] dark:text-[#4ADE80]">
                {saveMessage}
              </p>
            )}
            {saveError && (
              <p role="alert" className="text-[14px] font-semibold text-boda-ink dark:text-boda-ink-light">
                {saveError}
              </p>
            )}

            <button
              type="submit"
              disabled={saving}
              className="w-full min-h-[48px] rounded-xl bg-[#15172B] dark:bg-boda-surface text-white dark:text-boda-ink text-[16px] font-semibold hover:opacity-90 transition-opacity disabled:opacity-60"
            >
              {dict.saveProfile}
            </button>
          </form>
          <button
            type="button"
            onClick={onOpenHistory}
            className="w-full min-h-[48px] px-4 rounded-xl border border-[#E5E7EB] dark:border-[#2A3038] bg-boda-surface dark:bg-boda-surface-dark flex items-center justify-between text-[16px] font-semibold text-boda-ink dark:text-boda-ink-light hover:bg-[#F3F4F6] dark:hover:bg-[#242A30] transition-colors duration-150"
          >
            <span>{dict.viewEmergencyHistory}</span>
            <ChevronRight className="w-5 h-5 text-boda-muted dark:text-boda-muted-light" />
          </button>

        </section>

        <hr className="border-t border-[#E5E7EB] dark:border-[#262C34]" />

        {/* Community Response */}
        <section id="help-nearby" className="space-y-3 scroll-mt-4">
          <h2 className="text-xl font-bold text-boda-ink dark:text-boda-ink-light">
            {dict.settingsHelpNearby}
          </h2>

          <div className="flex items-center justify-between gap-4 py-1">
            <div className="min-w-0">
              <p className="text-[16px] font-medium text-boda-ink dark:text-boda-ink-light">
                {dict.availableToHelp}
              </p>
              <p className="text-[14px] text-boda-muted dark:text-boda-muted-light">
                {dict.availableToHelpHint}
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={isAvailable}
              aria-label={dict.availableToHelp}
              onClick={() => onToggleAvailable(!isAvailable)}
              className={`min-h-[48px] min-w-[60px] px-1 flex items-center rounded-full transition-colors duration-150 shrink-0 ${
                isAvailable
                  ? 'bg-boda-success justify-end'
                  : 'bg-[#D1D5DB] dark:bg-[#374151] justify-start'
              }`}
            >
              <span className="w-7 h-7 rounded-full bg-white shadow-xs" />
            </button>
          </div>

          <div className="flex items-center justify-between gap-4 py-1">
            <div className="min-w-0">
              <p className="text-[16px] font-medium text-boda-ink dark:text-boda-ink-light">
                {dict.alertNotificationsLabel}
              </p>
              <p className="text-[14px] text-boda-muted dark:text-boda-muted-light">
                {dict.alertNotificationsHint}
              </p>
            </div>
            {notificationPermission === 'granted' ? (
              <span className="text-[14px] font-semibold text-[#16843B] dark:text-[#4ADE80] shrink-0">
                {dict.notificationsEnabled}
              </span>
            ) : notificationPermission === 'denied' ? (
              <span className="text-[14px] text-boda-muted dark:text-boda-muted-light shrink-0">
                {dict.notificationsBlocked}
              </span>
            ) : notificationPermission === 'unsupported' ? (
              <span className="text-[14px] text-boda-muted dark:text-boda-muted-light shrink-0">
                {dict.notificationsUnsupported}
              </span>
            ) : (
              <button
                type="button"
                onClick={onRequestNotifications}
                className="min-h-[48px] px-4 rounded-xl border border-[#D1D5DB] dark:border-[#2E353E] bg-white dark:bg-boda-surface-dark text-boda-ink dark:text-boda-ink-light text-[14px] font-semibold inline-flex items-center gap-1.5 hover:bg-black/5 dark:hover:bg-white/5 transition-colors shrink-0"
              >
                <Bell className="w-4 h-4" />
                <span>{dict.enableNotifications}</span>
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={onOpenNearbyAlerts}
            className="w-full min-h-[48px] px-4 rounded-xl border border-[#E5E7EB] dark:border-[#2A3038] bg-boda-surface dark:bg-boda-surface-dark flex items-center justify-between text-[16px] font-semibold text-boda-ink dark:text-boda-ink-light hover:bg-[#F3F4F6] dark:hover:bg-[#242A30] transition-colors duration-150"
          >
            <span>{dict.viewNearbyAlerts}</span>
            <span className="inline-flex items-center gap-2 text-boda-muted dark:text-boda-muted-light">
              <span className="tabular-nums">{nearbyAlertsCount}</span>
              <ChevronRight className="w-5 h-5" />
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenWalkieTalkie}
            className="w-full min-h-[48px] px-4 rounded-xl border border-[#E5E7EB] dark:border-[#2A3038] bg-boda-surface dark:bg-boda-surface-dark flex items-center justify-between text-[16px] font-semibold text-boda-ink dark:text-boda-ink-light hover:bg-[#F3F4F6] dark:hover:bg-[#242A30] transition-colors duration-150"
          >
            <span>{dict.walkieButtonLabel}</span>
            <span
              className={`inline-flex items-center gap-2 tabular-nums ${
                walkieEnabled
                  ? 'text-[#16843B] dark:text-[#4ADE80]'
                  : 'text-boda-muted dark:text-boda-muted-light'
              }`}
            >
              {walkieEnabled && <span>{walkiePeersCount}</span>}
              <ChevronRight className="w-5 h-5" />
            </span>
          </button>

        </section>

        <hr className="border-t border-[#E5E7EB] dark:border-[#262C34]" />

        {/* Local Practice Drill */}
        <section className="space-y-2.5">
          <h2 className="text-xl font-bold text-boda-ink dark:text-boda-ink-light">
            {dict.practiceDrillTitle}
          </h2>
          <p className="text-[14px] text-boda-muted dark:text-boda-muted-light">
            {dict.practiceDrillHint}
          </p>
          <button
            type="button"
            onClick={onStartPracticeDrill}
            className="w-full min-h-[48px] px-4 rounded-xl border border-[#D1D5DB] dark:border-[#2E353E] bg-white dark:bg-boda-surface-dark text-[16px] font-semibold text-boda-ink dark:text-boda-ink-light hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
          >
            {dict.startPracticeDrill}
          </button>
        </section>

        <hr className="border-t border-[#E5E7EB] dark:border-[#262C34]" />

        {/* Language & Appearance */}
        <section id="app-preferences" className="space-y-4 scroll-mt-4">
          <h2 className="text-xl font-bold">{dict.settingsPreferences}</h2>
          <div>
            <p className="text-[14px] font-semibold text-boda-ink dark:text-boda-ink-light mb-2">
              {dict.languageLabel}
            </p>
            <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-boda-surface dark:bg-boda-surface-dark">
              <button
                type="button"
                onClick={() => onChangeLang('en')}
                className={`min-h-[48px] rounded-lg text-[16px] font-semibold transition-colors duration-150 ${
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
                className={`min-h-[48px] rounded-lg text-[16px] font-semibold transition-colors duration-150 ${
                  lang === 'sw'
                    ? 'bg-white dark:bg-[#2A3038] text-boda-ink dark:text-white shadow-xs'
                    : 'text-boda-muted dark:text-boda-muted-light'
                }`}
              >
                Kiswahili
              </button>
            </div>
          </div>

          <div>
            <p className="text-[14px] font-semibold text-boda-ink dark:text-boda-ink-light mb-2">
              {dict.themeLabel}
            </p>
            <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-boda-surface dark:bg-boda-surface-dark">
              <button
                type="button"
                onClick={() => onChangeTheme(false)}
                className={`min-h-[48px] rounded-lg text-[16px] font-semibold transition-colors duration-150 ${
                  !isDark
                    ? 'bg-white dark:bg-[#2A3038] text-boda-ink dark:text-white shadow-xs'
                    : 'text-boda-muted dark:text-boda-muted-light'
                }`}
              >
                {dict.lightMode}
              </button>
              <button
                type="button"
                onClick={() => onChangeTheme(true)}
                className={`min-h-[48px] rounded-lg text-[16px] font-semibold transition-colors duration-150 ${
                  isDark
                    ? 'bg-white dark:bg-[#2A3038] text-boda-ink dark:text-white shadow-xs'
                    : 'text-boda-muted dark:text-boda-muted-light'
                }`}
              >
                {dict.darkMode}
              </button>
            </div>
          </div>

          <PWAInstallButton dict={dict} />
        </section>

        <hr className="border-t border-[#E5E7EB] dark:border-[#262C34]" />

        {/* Local Stage Chairman Quick-Dial */}
        <section className="space-y-3">
          <h2 className="text-xl font-bold text-boda-ink dark:text-boda-ink-light">
            {dict.stageChairmanSectionTitle}
          </h2>

          {localChairman ? (
            <div className="space-y-2.5">
              <p className="text-[14px] text-boda-muted dark:text-boda-muted-light">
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
                className="w-full min-h-[48px] px-4 rounded-xl bg-boda-sos hover:bg-[#B8141A] text-white text-[16px] font-semibold inline-flex items-center justify-center gap-2 transition-colors duration-150"
              >
                <Phone className="w-4 h-4 shrink-0" />
                <span>{dict.callStageChairman}</span>
              </a>
            </div>
          ) : (
            <p className="text-[14px] text-boda-muted dark:text-boda-muted-light">
              {dict.noChairmanRegistered}
            </p>
          )}
            <div className="flex items-center justify-between gap-4 py-1">
              <div className="min-w-0">
                <p className="text-[16px] font-medium text-boda-ink dark:text-boda-ink-light">
                  {dict.registerAsChairman}
                </p>
                <p className="text-[14px] text-boda-muted dark:text-boda-muted-light">
                  {dict.registerAsChairmanHint}
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={isChairman}
                aria-label={dict.registerAsChairman}
                onClick={() => setIsChairman(!isChairman)}
                className={`min-h-[48px] min-w-[60px] px-1 flex items-center rounded-full transition-colors duration-150 shrink-0 ${
                  isChairman
                    ? 'bg-boda-success justify-end'
                    : 'bg-[#D1D5DB] dark:bg-[#374151] justify-start'
                }`}
              >
                <span className="w-7 h-7 rounded-full bg-white shadow-xs" />
              </button>
            </div>

          <button type="submit" form="rider-details-form" disabled={saving}
            className="min-h-12 w-full rounded-xl border border-[#D1D5DB] font-semibold dark:border-[#343B46]">{dict.saveProfile}</button>
          {isChairman && (
            <button
              type="button"
              onClick={onOpenChairmanMetrics}
              className="w-full min-h-[48px] px-4 rounded-xl border border-[#E5E7EB] dark:border-[#2A3038] bg-boda-surface dark:bg-boda-surface-dark flex items-center justify-between text-[16px] font-semibold text-boda-ink dark:text-boda-ink-light hover:bg-[#F3F4F6] dark:hover:bg-[#242A30] transition-colors duration-150"
            >
              <span>{dict.openChairmanMetrics}</span>
              <ChevronRight className="w-5 h-5 text-boda-muted dark:text-boda-muted-light" />
            </button>
          )}
        </section>

        <hr className="border-t border-[#E5E7EB] dark:border-[#262C34]" />

        {/* Sign Out */}
        <button
          type="button"
          onClick={onLogout}
          className="w-full min-h-[48px] rounded-xl border border-[#E5E7EB] dark:border-[#2A3038] text-[#D71920] text-[16px] font-semibold inline-flex items-center justify-center gap-2 hover:bg-boda-sos/5 transition-colors"
        >
          <LogOut className="w-4 h-4" />
          <span>{dict.signOut}</span>
        </button>
      </div>
    </div>
  );
};
