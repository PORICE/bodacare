import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, MapPin, Navigation, Phone } from 'lucide-react';
import { Language, SosReason, Translations } from '../translations';
import {
  calculateDistanceKm,
  formatAlertAge,
  formatTelHref,
  getGoogleMapsDirectionsUrl,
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
  userLat: number;
  userLng: number;
  incidents: IncidentItem[];
  myResponsesByIncident: Record<string, 'coming' | 'cant_help' | undefined>;
  onRespond: (incidentId: string, status: 'coming' | 'cant_help' | 'withdraw') => Promise<void>;
  onConfirmArrival: (incidentId: string) => Promise<void>;
  backLabel: string;
  onBack: () => void;
}

export const IncomingAlertsView: React.FC<IncomingAlertsViewProps> = ({
  dict,
  lang,
  userLat,
  userLng,
  incidents,
  myResponsesByIncident,
  onRespond,
  onConfirmArrival,
  backLabel,
  onBack,
}) => {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [mapOpen, setMapOpen] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [feedback, setFeedback] = useState<Record<string, {
    action: 'coming' | 'cant_help' | 'withdraw' | 'arrive';
    status: 'pending' | 'success' | 'error';
  }>>({});
  const pending = useRef(new Set<string>());
  const directions = useRef(new Map<string, HTMLAnchorElement>());

  async function respond(id: string, action: 'coming' | 'cant_help' | 'withdraw' | 'arrive') {
    if (pending.current.has(id)) return;
    pending.current.add(id);
    setDismissed(false);
    setFeedback((current) => ({ ...current, [id]: { action, status: 'pending' } }));
    try {
      if (action === 'arrive') await onConfirmArrival(id);
      else await onRespond(id, action);
      setFeedback((current) => ({ ...current, [id]: { action, status: 'success' } }));
      if (action === 'cant_help') setDismissed(true);
      if (action === 'coming') window.requestAnimationFrame(() => directions.current.get(id)?.focus());
    } catch {
      setFeedback((current) => ({ ...current, [id]: { action, status: 'error' } }));
    } finally {
      pending.current.delete(id);
    }
  }

  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 30000);
    return () => window.clearInterval(timer);
  }, []);

  const visibleIncidents: VisibleIncident[] = useMemo(() => {
    return incidents
      .map((inc) => {
        const distanceKm = calculateDistanceKm(userLat, userLng, inc.lat, inc.lng);
        return { ...inc, distanceKm };
      })
      .sort((a, b) => a.distanceKm - b.distanceKm);
  }, [incidents, userLat, userLng]);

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
          className="min-h-[48px] -ml-2 px-2 inline-flex items-center gap-1.5 text-[16px] font-semibold text-boda-ink dark:text-boda-ink-light hover:opacity-75 transition-opacity"
        >
          <ArrowLeft className="w-5 h-5" />
          <span>{backLabel}</span>
        </button>
      </div>

      <h1 className="text-[26px] font-bold text-boda-ink dark:text-boda-ink-light mb-1">
        {dict.nearbyAlertsTitle}
      </h1>
      <p className="text-[14px] text-boda-muted dark:text-boda-muted-light mb-4">
        {dict.radius5kmLabel}
      </p>
      <div aria-live="polite">
        {dismissed && <p className="mb-3 text-sm font-semibold">{dict.responseDismissed}</p>}
      </div>

      {visibleIncidents.length === 0 ? (
        <div className="py-8 text-center space-y-2">
          <p className="text-[18px] font-bold text-boda-ink dark:text-boda-ink-light">
            {dict.noActiveAlerts}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {visibleIncidents.map((inc) => {
            const myResp = myResponsesByIncident[inc.id];
            const isComing = myResp === 'coming';
            const isSelected = selectedIncidentId === inc.id;
            const responseFeedback = feedback[inc.id];
            const busy = responseFeedback?.status === 'pending';

            return (
              <div
                key={inc.id}
                className={`p-4 rounded-2xl border space-y-4 transition-colors ${
                  isSelected
                    ? 'border-[#D71920] bg-[#FFF8F8] dark:bg-[#23181A]'
                    : 'border-[#E5E7EB] dark:border-[#2A3038] bg-boda-surface dark:bg-boda-surface-dark'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedIncidentId(inc.id);
                      setMapOpen(true);
                    }}
                    className="text-left space-y-1 min-w-0 flex-1"
                  >
                    <p className="text-[16px] font-bold text-boda-ink dark:text-boda-ink-light inline-flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                      <MapPin className="w-4 h-4 text-[#D71920] shrink-0" />
                      <span>{dict.awayLabel(inc.distanceKm.toFixed(1))}</span>
                      {inc.createdAt && (
                        <>
                          <span aria-hidden="true" className="text-boda-muted dark:text-boda-muted-light">
                            ·
                          </span>
                          <span className="text-[14px] font-medium text-boda-muted dark:text-boda-muted-light">
                            {formatAlertAge(inc.createdAt, lang, nowMs)}
                          </span>
                        </>
                      )}
                    </p>
                    <p
                      className={`text-[14px] font-semibold ${
                        (inc.respondersComingCount ?? 0) > 0
                          ? 'text-[#16843B] dark:text-[#4ADE80]'
                          : 'text-boda-muted dark:text-boda-muted-light'
                      }`}
                    >
                      {dict.helpersComingShort(inc.respondersComingCount ?? 0)}
                    </p>
                    {inc.reason && dict.reasons[inc.reason] && (
                      <p className="text-[14px] font-semibold text-[#D71920]">
                        {dict.reasons[inc.reason]}
                      </p>
                    )}
                    {inc.stage && (
                      <p className="text-[14px] text-boda-muted dark:text-boda-muted-light">
                        {inc.stage}
                      </p>
                    )}
                  </button>

                  <a
                    ref={(element) => {
                      if (element) directions.current.set(inc.id, element);
                      else directions.current.delete(inc.id);
                    }}
                    href={getGoogleMapsDirectionsUrl(inc.lat, inc.lng)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[48px] px-3 inline-flex items-center gap-1.5 rounded-xl border border-[#D1D5DB] dark:border-[#343B46] text-[14px] font-semibold text-boda-ink dark:text-boda-ink-light hover:bg-black/5 dark:hover:bg-white/5 shrink-0"
                  >
                    <Navigation className="w-4 h-4" />
                    <span>{dict.getDirections}</span>
                  </a>
                </div>

                <div aria-live="polite">
                  {busy && <p className="text-sm">{dict.responseSending}</p>}
                  {responseFeedback?.status === 'success' && responseFeedback.action !== 'cant_help' && (
                    <p className="text-sm font-semibold">{dict.responseSaved[responseFeedback.action]}</p>
                  )}
                  {responseFeedback?.status === 'error' && (
                    <div className="flex flex-wrap items-center gap-3">
                      <p className="text-sm font-semibold">{dict.responseFailed}</p>
                      <button type="button" className="min-h-12 underline"
                        onClick={() => void respond(inc.id, responseFeedback.action)}>{dict.tryAgain}</button>
                    </div>
                  )}
                </div>

                {!isComing ? (
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void respond(inc.id, 'coming')}
                      className="min-h-[48px] rounded-xl bg-boda-ink px-2 text-white dark:bg-boda-ink-light dark:text-boda-ink text-[16px] font-semibold"
                    >
                      {dict.imComing}
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void respond(inc.id, 'cant_help')}
                      className="min-h-[48px] rounded-xl border border-[#D1D5DB] dark:border-[#343B46] text-boda-ink dark:text-boda-ink-light text-[16px] font-semibold hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
                    >
                      {dict.cantHelp}
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-3 py-1">
                      <div className="min-w-0">
                        <p className="text-[13px] text-boda-muted dark:text-boda-muted-light">
                          {dict.riderLabel}
                        </p>
                        <p className="text-[15px] font-bold text-boda-ink dark:text-boda-ink-light truncate">
                          {inc.riderName || dict.riderLabel}
                        </p>
                      </div>
                      {inc.riderPhone &&
                        inc.riderPhone.replace(/[^\d]/g, '').length >= 6 && (
                          <a
                            href={formatTelHref(inc.riderPhone)}
                            className="min-h-[48px] px-4 rounded-xl bg-[#15172B] dark:bg-boda-surface text-white dark:text-boda-ink text-[15px] font-semibold inline-flex items-center gap-1.5 shrink-0 hover:opacity-90 transition-opacity"
                          >
                            <Phone className="w-4 h-4 shrink-0" />
                            <span>{dict.callRider}</span>
                          </a>
                        )}
                    </div>
                    {inc.status === 'active' && (
                      <button
                        type="button"
                        disabled={busy}
                      onClick={() => void respond(inc.id, 'arrive')}
                        className="w-full min-h-[48px] rounded-xl bg-boda-success hover:bg-[#126E31] text-white text-[16px] font-semibold transition-colors"
                      >
                        {dict.confirmArrival}
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void respond(inc.id, 'withdraw')}
                      className="w-full min-h-[48px] rounded-xl border border-[#D1D5DB] dark:border-[#343B46] text-boda-muted dark:text-boda-muted-light text-[16px] font-semibold hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
                    >
                      {dict.withdraw}
                    </button>
                  </div>
                )}
                {inc.voiceNoteDataUrl && (
                  <VoiceNotePlayer dict={dict} src={inc.voiceNoteDataUrl} durationSec={inc.voiceNoteDurationSec ?? undefined} />
                )}
              </div>
            );
          })}
        </div>
      )}
      {visibleIncidents.length > 0 && (
        <section className="mt-6">
          <button type="button" aria-expanded={mapOpen} aria-controls="nearby-alert-map"
            onClick={() => setMapOpen((open) => !open)} className="min-h-12 font-semibold underline">
            {mapOpen ? dict.hideAlertMap : dict.showAlertMap}
          </button>
          {mapOpen && (
            <div id="nearby-alert-map">
              <NearbyAlertsMap dict={dict} lang={lang} userLat={userLat} userLng={userLng}
                incidents={visibleIncidents} selectedIncidentId={selectedIncidentId}
                onSelectIncident={setSelectedIncidentId} />
            </div>
          )}
        </section>
      )}
    </div>
  );
};
