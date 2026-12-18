import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, MapPin, Navigation, Phone } from 'lucide-react';
import { Language, SosReason, Translations } from '../translations';
import {
  calculateDistanceKm,
  formatAlertAge,
  formatTelHref,
  getGoogleMapsDirectionsUrl,
  isIncidentExpired,
  isWithinAlertRadius,
} from '../utils/geo';
import { NearbyAlertsMap, VisibleIncident } from './NearbyAlertsMap';
import { VoiceNotePlayer } from './VoiceNotePlayer';

export interface IncidentItem {
  id: string;
  riderId: string;
  riderName?: string;
  riderPhone?: string;
  stage?: string;
  reason?: SosReason;
  lat: number;
  lng: number;
  status: 'active' | 'arrived' | 'resolved' | 'cancelled';
  respondersComingCount?: number;
  voiceNoteDataUrl?: string | null;
  voiceNoteDurationSec?: number | null;
  createdAt: string;
}

interface IncomingAlertsViewProps {
  dict: Translations;
  lang: Language;
  currentUserId: string;
  userLat: number;
  userLng: number;
  incidents: IncidentItem[];
  myResponsesByIncident: Record<string, 'coming' | 'cant_help' | undefined>;
  onRespond: (incidentId: string, status: 'coming' | 'cant_help' | 'withdraw') => void;
  onConfirmArrival: (incidentId: string) => void;
  onBack: () => void;
}

export const IncomingAlertsView: React.FC<IncomingAlertsViewProps> = ({
  dict,
  lang,
  currentUserId,
  userLat,
  userLng,
  incidents,
  myResponsesByIncident,
  onRespond,
  onConfirmArrival,
  onBack,
}) => {
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 30000);
    return () => window.clearInterval(timer);
  }, []);

  const visibleIncidents: VisibleIncident[] = useMemo(() => {
    return incidents
      .filter((inc) => !isIncidentExpired(inc.createdAt, nowMs))
      .map((inc) => {
        const distanceKm = calculateDistanceKm(userLat, userLng, inc.lat, inc.lng);
        return { ...inc, distanceKm };
      })
      .filter((inc) => {
        const myResp = myResponsesByIncident[inc.id];
        if (myResp === 'cant_help') return false;
        return isWithinAlertRadius(inc.distanceKm);
      })
      .sort((a, b) => a.distanceKm - b.distanceKm);
  }, [incidents, userLat, userLng, myResponsesByIncident, nowMs]);

  const [selectedIncidentId, setSelectedIncidentId] = useState<string | null>(
    () => visibleIncidents[0]?.id ?? null
  );

  useEffect(() => {
    if (
      selectedIncidentId &&
      !visibleIncidents.some((inc) => inc.id === selectedIncidentId)
    ) {
      setSelectedIncidentId(visibleIncidents[0]?.id ?? null);
    }
  }, [visibleIncidents, selectedIncidentId]);

  return (
    <div className="flex-1 flex flex-col px-6 pb-10">
      <div className="flex items-center justify-between mb-4">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[48px] -ml-2 px-2 inline-flex items-center gap-1.5 text-[16px] font-semibold text-[#15172B] dark:text-[#F4F5F7] hover:opacity-75 transition-opacity"
        >
          <ArrowLeft className="w-5 h-5" />
          <span>{dict.backToSos}</span>
        </button>
      </div>

      <h1 className="text-[24px] font-bold text-[#15172B] dark:text-[#F4F5F7] mb-1">
        {dict.nearbyAlertsTitle}
      </h1>
      <p className="text-[14px] text-[#626675] dark:text-[#9CA3AF] mb-4">
        {dict.radius5kmLabel}
      </p>

      {/* Interactive Google Map */}
      <div className="mb-5">
        <NearbyAlertsMap
          dict={dict}
          lang={lang}
          userLat={userLat}
          userLng={userLng}
          incidents={visibleIncidents}
          selectedIncidentId={selectedIncidentId}
          onSelectIncident={setSelectedIncidentId}
        />
      </div>

      {visibleIncidents.length === 0 ? (
        <div className="py-8 text-center space-y-2">
          <p className="text-[18px] font-bold text-[#15172B] dark:text-[#F4F5F7]">
            {dict.noActiveAlerts}
          </p>
          <p className="text-[16px] text-[#626675] dark:text-[#9CA3AF]">
            {dict.noActiveAlertsSubtext}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {visibleIncidents.map((inc) => {
            const isOwn = inc.riderId === currentUserId;
            const myResp = myResponsesByIncident[inc.id];
            const isComing = myResp === 'coming';
            const isSelected = selectedIncidentId === inc.id;

            return (
              <div
                key={inc.id}
                className={`p-4 rounded-2xl border space-y-4 transition-colors ${
                  isSelected
                    ? 'border-[#D71920] bg-[#FFF8F8] dark:bg-[#23181A]'
                    : 'border-[#E5E7EB] dark:border-[#2A3038] bg-[#F9FAFB] dark:bg-[#1D2227]'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setSelectedIncidentId(inc.id)}
                    className="text-left space-y-1 min-w-0 flex-1"
                  >
                    <p className="text-[16px] font-bold text-[#15172B] dark:text-[#F4F5F7] inline-flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                      <MapPin className="w-4 h-4 text-[#D71920] shrink-0" />
                      <span>{dict.awayLabel(inc.distanceKm.toFixed(1))}</span>
                      {inc.createdAt && (
                        <>
                          <span aria-hidden="true" className="text-[#626675] dark:text-[#9CA3AF]">
                            ·
                          </span>
                          <span className="text-[14px] font-medium text-[#626675] dark:text-[#9CA3AF]">
                            {formatAlertAge(inc.createdAt, lang, nowMs)}
                          </span>
                        </>
                      )}
                    </p>
                    <p
                      className={`text-[14px] font-semibold ${
                        (inc.respondersComingCount ?? 0) > 0
                          ? 'text-[#16843B] dark:text-[#4ADE80]'
                          : 'text-[#626675] dark:text-[#9CA3AF]'
                      }`}
                    >
                      {dict.helpersComingShort(inc.respondersComingCount ?? 0)}
                    </p>
                    {inc.reason && dict.reasons[inc.reason] && (
                      <p className="text-[14px] font-semibold text-[#D71920]">
                        {dict.reasons[inc.reason]}
                      </p>
                    )}
                    {isOwn && (
                      <p className="text-[14px] font-semibold text-[#626675] dark:text-[#9CA3AF]">
                        {dict.yourActiveAlertNote}
                      </p>
                    )}
                    {inc.stage && (
                      <p className="text-[14px] text-[#626675] dark:text-[#9CA3AF]">
                        {inc.stage}
                      </p>
                    )}
                  </button>

                  <a
                    href={getGoogleMapsDirectionsUrl(inc.lat, inc.lng)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[48px] px-3 inline-flex items-center gap-1.5 rounded-xl border border-[#D1D5DB] dark:border-[#343B46] text-[14px] font-semibold text-[#15172B] dark:text-[#F4F5F7] hover:bg-black/5 dark:hover:bg-white/5 shrink-0"
                  >
                    <Navigation className="w-4 h-4" />
                    <span>{dict.getDirections}</span>
                  </a>
                </div>

                {inc.voiceNoteDataUrl && (
                  <VoiceNotePlayer
                    dict={dict}
                    src={inc.voiceNoteDataUrl}
                    durationSec={inc.voiceNoteDurationSec ?? undefined}
                  />
                )}

                {!isComing ? (
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => onRespond(inc.id, 'coming')}
                      className="min-h-[48px] rounded-xl bg-[#16843B] hover:bg-[#126E31] text-white text-[16px] font-semibold transition-colors"
                    >
                      {dict.imComing}
                    </button>
                    <button
                      type="button"
                      onClick={() => onRespond(inc.id, 'cant_help')}
                      className="min-h-[48px] rounded-xl border border-[#D1D5DB] dark:border-[#343B46] text-[#15172B] dark:text-[#F4F5F7] text-[16px] font-semibold hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
                    >
                      {dict.cantHelp}
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {!isOwn && (
                      <div className="flex items-center justify-between gap-3 py-1">
                        <div className="min-w-0">
                          <p className="text-[13px] text-[#626675] dark:text-[#9CA3AF]">
                            {dict.riderLabel}
                          </p>
                          <p className="text-[15px] font-bold text-[#15172B] dark:text-[#F4F5F7] truncate">
                            {inc.riderName || dict.riderLabel}
                          </p>
                        </div>
                        {inc.riderPhone &&
                          inc.riderPhone.replace(/[^\d]/g, '').length >= 6 && (
                            <a
                              href={formatTelHref(inc.riderPhone)}
                              className="min-h-[48px] px-4 rounded-xl bg-[#15172B] dark:bg-[#F4F5F7] text-white dark:text-[#15172B] text-[15px] font-semibold inline-flex items-center gap-1.5 shrink-0 hover:opacity-90 transition-opacity"
                            >
                              <Phone className="w-4 h-4 shrink-0" />
                              <span>{dict.callRider}</span>
                            </a>
                          )}
                      </div>
                    )}
                    {inc.status === 'active' && (
                      <button
                        type="button"
                        onClick={() => onConfirmArrival(inc.id)}
                        className="w-full min-h-[48px] rounded-xl bg-[#16843B] hover:bg-[#126E31] text-white text-[16px] font-semibold transition-colors"
                      >
                        {dict.confirmArrival}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onRespond(inc.id, 'withdraw')}
                      className="w-full min-h-[48px] rounded-xl border border-[#D1D5DB] dark:border-[#343B46] text-[#626675] dark:text-[#9CA3AF] text-[16px] font-semibold hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
                    >
                      {dict.withdraw}
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
