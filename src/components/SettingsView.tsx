import React, { useState } from 'react';
import {
  ArrowLeft,
  Bell,
  CheckCircle2,
  ChevronRight,
  LogOut,
  Phone,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { Language, Translations } from '../translations';
import {
  CHAIRMAN_NOMINATIONS_REQUIRED,
  KENYA_BIKE_COLORS,
  KENYA_STAGE_PRESETS,
  StageChairmanContact,
  formatTelHref,
  isValidBikePlate,
  normalizeBikePlate,
} from '../utils/geo';
import { PWAInstallButton } from './PWAInstallButton';

export interface ChairmanApplicationItem {
  id: string;
  applicantId: string;
  name: string;
  phone: string;
  stage: string;
  lat?: number;
  lng?: number;
  nominationCount: number;
  status: 'pending' | 'approved';
  createdAt: string;
}

interface SettingsViewProps {
  dict: Translations;
  lang: Language;
  onChangeLang: (lang: Language) => void;
  isDark: boolean;
  onChangeTheme: (dark: boolean) => void;
  currentUid: string;
  savedStage: string;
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
  trustedPhone: string;
  setTrustedPhone: (v: string) => void;
  isAvailable: boolean;
  onToggleAvailable: (next: boolean) => void;
  notificationPermission: NotificationPermission | 'unsupported';
  onRequestNotifications: () => void;
  isChairman: boolean;
  localChairman: StageChairmanContact | null;
  myChairmanApplication: ChairmanApplicationItem | null;
  stageCandidates: ChairmanApplicationItem[];
  nominatedCandidateIds: Record<string, boolean>;
  onApplyChairman: (phone: string) => Promise<void>;
  onWithdrawChairmanApplication: () => Promise<void>;
  onClaimChairmanRole: () => Promise<void>;
  onToggleNominate: (candidate: ChairmanApplicationItem) => Promise<void>;
  onSaveProfile: (e: React.FormEvent) => Promise<boolean>;
  onOpenNearbyAlerts: () => void;
  nearbyAlertsCount: number;
  onOpenWalkieTalkie: () => void;
  walkieEnabled: boolean;
  walkiePeersCount: number;
  onOpenHistory: () => void;
  onOpenChairmanMetrics: () => void;
  onBackToSos: () => void;
  onLogout: () => void;
  onDeleteAccount: () => Promise<boolean>;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  dict,
  lang,
  onChangeLang,
  isDark,
  onChangeTheme,
  currentUid,
  savedStage,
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
  trustedPhone,
  setTrustedPhone,
  isAvailable,
  onToggleAvailable,
  notificationPermission,
  onRequestNotifications,
  isChairman,
  localChairman,
  myChairmanApplication,
  stageCandidates,
  nominatedCandidateIds,
  onApplyChairman,
  onWithdrawChairmanApplication,
  onClaimChairmanRole,
  onToggleNominate,
  onSaveProfile,
  onOpenNearbyAlerts,
  nearbyAlertsCount,
  onOpenWalkieTalkie,
  walkieEnabled,
  walkiePeersCount,
  onOpenHistory,
  onOpenChairmanMetrics,
  onBackToSos,
  onLogout,
  onDeleteAccount,
}) => {
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const [chairPhoneInput, setChairPhoneInput] = useState(
    myChairmanApplication?.phone || phoneInput || ''
  );
  const [chairBusy, setChairBusy] = useState(false);
  const [chairError, setChairError] = useState<string | null>(null);
  const [chairNotice, setChairNotice] = useState<string | null>(null);

  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const isPresetStage = KENYA_STAGE_PRESETS.includes(
    stageInput as (typeof KENYA_STAGE_PRESETS)[number]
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

  const isPresetColor = KENYA_BIKE_COLORS.includes(
    bikeColorInput as (typeof KENYA_BIKE_COLORS)[number]
  );
  const [customColorMode, setCustomColorMode] = useState<boolean>(
    Boolean(bikeColorInput && !isPresetColor)
  );
  const showCustomColorInput =
    customColorMode || Boolean(bikeColorInput && !isPresetColor);
  const colorSelectValue = showCustomColorInput
    ? '__custom__'
    : isPresetColor
    ? bikeColorInput
    : '';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveMessage(null);
    setSaveError(null);

    const cleanedPhone = phoneInput.replace(/[^\d]/g, '');
    if (cleanedPhone.length < 9) {
      setSaveError(dict.quickSetupPhoneError);
      return;
    }

    if (!isValidBikePlate(bikePlateInput)) {
      setSaveError(dict.bikePlateError);
      return;
    }

    if (!bikeColorInput.trim()) {
      setSaveError(dict.bikeColorRequiredError);
      return;
    }

    setSaving(true);
    const ok = await onSaveProfile(e);
    setSaving(false);
    if (ok) {
      setSaveMessage(dict.profileSaved);
    } else {
      setSaveError(dict.profileSaveError);
    }
  };

  const handleChairApply = async (e: React.FormEvent) => {
    e.preventDefault();
    setChairError(null);
    setChairNotice(null);
    if (!savedStage.trim()) {
      setChairError(dict.chairmanApplyStageRequired);
      return;
    }
    const candidatePhone = (chairPhoneInput || phoneInput).trim();
    if (candidatePhone.replace(/[^\d]/g, '').length < 9) {
      setChairError(dict.chairmanApplyPhoneError);
      return;
    }
    setChairBusy(true);
    try {
      await onApplyChairman(candidatePhone);
    } catch {
      setChairError(dict.chairmanActionError);
    } finally {
      setChairBusy(false);
    }
  };

  const handleClaim = async () => {
    setChairError(null);
    setChairNotice(null);
    setChairBusy(true);
    try {
      await onClaimChairmanRole();
      setChairNotice(dict.chairmanClaimedNotice);
    } catch {
      setChairError(dict.chairmanActionError);
    } finally {
      setChairBusy(false);
    }
  };

  const handleWithdraw = async () => {
    setChairError(null);
    setChairNotice(null);
    setChairBusy(true);
    try {
      await onWithdrawChairmanApplication();
    } catch {
      setChairError(dict.chairmanActionError);
    } finally {
      setChairBusy(false);
    }
  };

  const handleNominateClick = async (candidate: ChairmanApplicationItem) => {
    setChairError(null);
    setChairBusy(true);
    try {
      await onToggleNominate(candidate);
    } catch {
      setChairError(dict.chairmanActionError);
    } finally {
      setChairBusy(false);
    }
  };

  const handleConfirmDelete = async () => {
    setDeletingAccount(true);
    setDeleteError(null);
    const ok = await onDeleteAccount();
    setDeletingAccount(false);
    if (!ok) {
      setDeleteError(dict.deleteAccountError);
    }
  };

  const myAppCount = myChairmanApplication?.nominationCount ?? 0;
  const myAppPct = Math.min(
    100,
    Math.round((myAppCount / CHAIRMAN_NOMINATIONS_REQUIRED) * 100)
  );
  const canClaimChairman =
    myChairmanApplication && myAppCount >= CHAIRMAN_NOMINATIONS_REQUIRED && !isChairman;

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
        {/* Rider & Bike Details */}
        <section id="my-details" className="scroll-mt-4 space-y-4">
          <h2 className="text-xl font-bold text-boda-ink dark:text-boda-ink-light">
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
                placeholder="+254 712 345 678"
                required
                className="w-full min-h-[48px] px-3.5 rounded-xl border border-[#D1D5DB] dark:border-[#2E353E] bg-white dark:bg-boda-surface-dark text-[16px] text-boda-ink dark:text-boda-ink-light focus:outline-none focus:border-[#15172B] dark:focus:border-[#F4F5F7]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="rider-plate"
                  className="block text-[14px] font-semibold text-boda-ink dark:text-boda-ink-light mb-1.5"
                >
                  {dict.bikePlateLabel}
                </label>
                <input
                  id="rider-plate"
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
                  htmlFor="rider-color"
                  className="block text-[14px] font-semibold text-boda-ink dark:text-boda-ink-light mb-1.5"
                >
                  {dict.bikeColorLabel}
                </label>
                <select
                  id="rider-color"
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
                  required={!showCustomColorInput}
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

            {showCustomColorInput && (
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
                htmlFor="rider-model"
                className="block text-[14px] font-semibold text-boda-ink dark:text-boda-ink-light mb-1.5"
              >
                {dict.bikeModelLabel}
              </label>
              <input
                id="rider-model"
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
                {KENYA_STAGE_PRESETS.map((preset) => (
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
              <p role="alert" className="text-[14px] font-semibold text-[#D71920]">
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

        {/* Local Stage Chairman Quick-Dial & 20-Nomination Election */}
        <section className="space-y-4">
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

          {isChairman ? (
            <div className="space-y-3">
              <div className="rounded-xl bg-[#F3FBF6] dark:bg-[#13241A] border border-[#16843B]/25 px-3.5 py-2.5 flex items-center gap-2 text-[14px] font-semibold text-[#16843B] dark:text-[#4ADE80]">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>{dict.chairmanApprovedBadge}</span>
              </div>
              <button
                type="button"
                onClick={onOpenChairmanMetrics}
                className="w-full min-h-[48px] px-4 rounded-xl border border-[#E5E7EB] dark:border-[#2A3038] bg-boda-surface dark:bg-boda-surface-dark flex items-center justify-between text-[16px] font-semibold text-boda-ink dark:text-boda-ink-light hover:bg-[#F3F4F6] dark:hover:bg-[#242A30] transition-colors duration-150"
              >
                <span>{dict.openChairmanMetrics}</span>
                <ChevronRight className="w-5 h-5 text-boda-muted dark:text-boda-muted-light" />
              </button>
            </div>
          ) : !savedStage.trim() ? (
            <p className="text-[14px] text-boda-muted dark:text-boda-muted-light rounded-xl bg-boda-surface dark:bg-boda-surface-dark p-3.5">
              {dict.chairmanNeedStageHint}
            </p>
          ) : (
            <div className="space-y-4">
              {myChairmanApplication ? (
                <div className="rounded-2xl border border-[#E5E7EB] dark:border-[#2A3038] bg-boda-surface dark:bg-boda-surface-dark p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[15px] font-bold text-boda-ink dark:text-boda-ink-light">
                        {canClaimChairman
                          ? dict.chairmanAppReadyTitle
                          : dict.chairmanAppPendingTitle}
                      </p>
                      <p className="text-[13px] text-boda-muted dark:text-boda-muted-light mt-0.5">
                        {myChairmanApplication.stage} · {myChairmanApplication.phone}
                      </p>
                    </div>
                    <span className="text-[13px] font-bold tabular-nums text-[#B45309] dark:text-[#FBBF24] shrink-0">
                      {dict.chairmanAppProgress(
                        myAppCount,
                        CHAIRMAN_NOMINATIONS_REQUIRED
                      )}
                    </span>
                  </div>

                  <div className="w-full h-2 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        canClaimChairman ? 'bg-[#16843B]' : 'bg-[#D97706]'
                      }`}
                      style={{ width: `${myAppPct}%` }}
                    />
                  </div>

                  {canClaimChairman ? (
                    <button
                      type="button"
                      disabled={chairBusy}
                      onClick={() => void handleClaim()}
                      className="w-full min-h-[48px] rounded-xl bg-[#16843B] hover:bg-[#126E31] text-white text-[15px] font-bold disabled:opacity-60"
                    >
                      {dict.chairmanAppClaimButton}
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={chairBusy}
                      onClick={() => void handleWithdraw()}
                      className="min-h-[40px] text-[14px] font-semibold text-boda-muted dark:text-boda-muted-light underline underline-offset-2 disabled:opacity-60"
                    >
                      {dict.chairmanAppWithdrawButton}
                    </button>
                  )}
                </div>
              ) : (
                <form
                  onSubmit={handleChairApply}
                  className="rounded-2xl border border-[#E5E7EB] dark:border-[#2A3038] bg-boda-surface dark:bg-boda-surface-dark p-4 space-y-3"
                >
                  <div>
                    <p className="text-[15px] font-bold text-boda-ink dark:text-boda-ink-light">
                      {dict.chairmanApplyTitle}
                    </p>
                    <p className="text-[13px] text-boda-muted dark:text-boda-muted-light mt-0.5">
                      {dict.chairmanApplyHint}
                    </p>
                  </div>
                  <div>
                    <label
                      htmlFor="chairman-phone"
                      className="block text-[13px] font-semibold text-boda-ink dark:text-boda-ink-light mb-1"
                    >
                      {dict.chairmanApplyPhoneLabel}
                    </label>
                    <input
                      id="chairman-phone"
                      type="tel"
                      maxLength={32}
                      value={chairPhoneInput}
                      onChange={(e) => setChairPhoneInput(e.target.value)}
                      placeholder="+254 712 345 678"
                      required
                      className="w-full min-h-[44px] px-3 rounded-xl border border-[#D1D5DB] dark:border-[#2E353E] bg-white dark:bg-boda-dark text-[15px]"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={chairBusy}
                    className="w-full min-h-[46px] rounded-xl bg-[#15172B] dark:bg-boda-surface text-white dark:text-boda-ink text-[15px] font-semibold hover:opacity-90 disabled:opacity-60"
                  >
                    {dict.chairmanApplyButton}
                  </button>
                </form>
              )}

              {/* Candidates at your stage */}
              <div className="space-y-2">
                <p className="text-[14px] font-bold text-boda-ink dark:text-boda-ink-light">
                  {dict.chairmanCandidatesTitle} ({savedStage})
                </p>
                {stageCandidates.length === 0 ? (
                  <p className="text-[13px] text-boda-muted dark:text-boda-muted-light">
                    {dict.chairmanNoCandidates}
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {stageCandidates.map((cand) => {
                      const isSelf = cand.applicantId === currentUid;
                      const isNominated = Boolean(nominatedCandidateIds[cand.id]);
                      return (
                        <li
                          key={cand.id}
                          className="rounded-xl border border-[#E5E7EB] dark:border-[#2A3038] bg-white dark:bg-boda-surface-dark px-3.5 py-2.5 flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <p className="text-[15px] font-bold text-boda-ink dark:text-boda-ink-light truncate">
                              {cand.name}
                            </p>
                            <p className="text-[12px] text-boda-muted dark:text-boda-muted-light tabular-nums">
                              {dict.chairmanAppProgress(
                                cand.nominationCount,
                                CHAIRMAN_NOMINATIONS_REQUIRED
                              )}
                            </p>
                          </div>

                          {isSelf ? (
                            <span className="text-[12px] font-semibold text-boda-muted dark:text-boda-muted-light shrink-0">
                              {dict.chairmanSelfBadge}
                            </span>
                          ) : (
                            <button
                              type="button"
                              disabled={chairBusy}
                              onClick={() => void handleNominateClick(cand)}
                              className={`min-h-[40px] px-3.5 rounded-xl text-[13px] font-semibold inline-flex items-center gap-1.5 shrink-0 transition-colors disabled:opacity-60 ${
                                isNominated
                                  ? 'bg-[#F3FBF6] dark:bg-[#13241A] text-[#16843B] dark:text-[#4ADE80] border border-[#16843B]/40'
                                  : 'bg-[#15172B] dark:bg-boda-surface text-white dark:text-boda-ink'
                              }`}
                            >
                              {isNominated && <CheckCircle2 className="w-3.5 h-3.5" />}
                              <span>
                                {isNominated
                                  ? dict.chairmanNominatedButton
                                  : dict.chairmanNominateButton}
                              </span>
                            </button>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </div>
          )}

          {chairNotice && (
            <p role="status" className="text-[14px] font-semibold text-[#16843B] dark:text-[#4ADE80]">
              {chairNotice}
            </p>
          )}
          {chairError && (
            <p role="alert" className="text-[14px] font-semibold text-[#D71920]">
              {chairError}
            </p>
          )}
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

        {/* Sign Out & Delete Account */}
        <div className="space-y-3">
          <button
            type="button"
            onClick={onLogout}
            className="w-full min-h-[48px] rounded-xl border border-[#E5E7EB] dark:border-[#2A3038] text-[#D71920] text-[16px] font-semibold inline-flex items-center justify-center gap-2 hover:bg-boda-sos/5 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>{dict.signOut}</span>
          </button>

          {!confirmDeleteOpen ? (
            <button
              type="button"
              onClick={() => setConfirmDeleteOpen(true)}
              className="w-full min-h-[44px] text-[14px] font-semibold text-boda-muted dark:text-boda-muted-light inline-flex items-center justify-center gap-1.5 hover:text-[#D71920] transition-colors"
            >
              <Trash2 className="w-4 h-4" />
              <span>{dict.deleteAccountButton}</span>
            </button>
          ) : (
            <div className="rounded-2xl border border-[#D71920]/40 bg-[#FCEBED]/50 dark:bg-[#3B2026]/40 p-4 space-y-3">
              <p className="text-[15px] font-bold text-boda-ink dark:text-boda-ink-light">
                {dict.deleteAccountConfirmTitle}
              </p>
              <p className="text-[13px] text-boda-muted dark:text-boda-muted-light">
                {dict.deleteAccountConfirmHint}
              </p>
              {deleteError && (
                <p role="alert" className="text-[13px] font-semibold text-[#D71920]">
                  {deleteError}
                </p>
              )}
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={deletingAccount}
                  onClick={() => setConfirmDeleteOpen(false)}
                  className="min-h-[44px] rounded-xl border border-[#D1D5DB] dark:border-[#343B46] bg-white dark:bg-boda-surface-dark text-[14px] font-semibold"
                >
                  {dict.deleteAccountCancel}
                </button>
                <button
                  type="button"
                  disabled={deletingAccount}
                  onClick={() => void handleConfirmDelete()}
                  className="min-h-[44px] rounded-xl bg-[#D71920] text-white text-[14px] font-semibold disabled:opacity-60"
                >
                  {deletingAccount
                    ? dict.deleteAccountDeleting
                    : dict.deleteAccountConfirm}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
