import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowUp,
  Bike,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  CornerUpLeft,
  CornerUpRight,
  Flag,
  MapPin,
  Merge,
  Navigation,
  Phone,
  RotateCcw,
  Route,
} from 'lucide-react';
import { Language, SosReason, Translations } from '../translations';
import {
  StageChairmanContact,
  calculateDistanceKm,
  formatAlertAge,
  formatBikeSummary,
  formatTelHref,
  getGoogleMapsDirectionsUrl,
} from '../utils/geo';
import {
  NearbyAlertsMap,
  RouteCheckpoint,
  RouteInfoState,
  RouteStep,
  VisibleIncident,
} from './NearbyAlertsMap';
import { VoiceNotePlayer } from './VoiceNotePlayer';

export interface IncidentItem {
  id: string;
  riderId: string;
  riderName?: string;
  riderPhone?: string;
  riderBikePlate?: string;
  riderBikeColor?: string;
  riderBikeModel?: string;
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
  stageChairmen?: StageChairmanContact[];
}

function ManeuverIcon({
  maneuver,
  className = 'w-4 h-4 shrink-0',
}: {
  maneuver: string | null;
  className?: string;
}) {
  const m = (maneuver ?? '').toUpperCase();
  if (m.includes('UTURN')) return <RotateCcw className={className} />;
  if (m.includes('LEFT')) return <CornerUpLeft className={className} />;
  if (m.includes('RIGHT')) return <CornerUpRight className={className} />;
  if (m.includes('MERGE') || m.includes('FORK') || m.includes('RAMP')) {
    return <Merge className={className} />;
  }
  return <ArrowUp className={className} />;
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
  stageChairmen,
}) => {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [stepsOpen, setStepsOpen] = useState(false);
  const [focusedStepId, setFocusedStepId] = useState<string | null>(null);
  const [checkpoints, setCheckpoints] = useState<RouteCheckpoint[]>([]);
  const [focusedCheckpointId, setFocusedCheckpointId] = useState<string | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const [routeInfo, setRouteInfo] = useState<RouteInfoState | null>(null);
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
      if (action === 'coming') {
        setStepsOpen(false);
        window.requestAnimationFrame(() => directions.current.get(id)?.focus());
      }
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
      visibleIncidents.length > 0 &&
      (!selectedIncidentId || !visibleIncidents.some((inc) => inc.id === selectedIncidentId))
    ) {
      setSelectedIncidentId(visibleIncidents[0].id);
      setFocusedStepId(null);
      setFocusedCheckpointId(null);
      setCheckpoints([]);
    } else if (visibleIncidents.length === 0 && selectedIncidentId !== null) {
      setSelectedIncidentId(null);
      setFocusedStepId(null);
      setFocusedCheckpointId(null);
      setCheckpoints([]);
    }
  }, [visibleIncidents, selectedIncidentId]);

  const selectedIncident =
    visibleIncidents.find((inc) => inc.id === selectedIncidentId) ?? visibleIncidents[0] ?? null;

  const activeRouteInfo =
    routeInfo && routeInfo.incidentId === selectedIncident?.id ? routeInfo : null;

  const routeSteps: RouteStep[] = activeRouteInfo?.steps ?? [];
  const nextStep = routeSteps[0] ?? null;
  const focusedStep =
    focusedStepId ? routeSteps.find((s) => s.id === focusedStepId) ?? null : null;

  const handleSelectStep = (step: RouteStep) => {
    setFocusedCheckpointId(null);
    setFocusedStepId(step.id);
  };

  const handleSelectCheckpoint = (id: string | null) => {
    if (id) setFocusedStepId(null);
    setFocusedCheckpointId((prev) => (id && prev === id ? null : id));
  };

  // Empty / Dismissed state
  if (visibleIncidents.length === 0) {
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

        <h1 className="text-[26px] font-bold leading-tight text-boda-ink dark:text-boda-ink-light mb-1">
          {dict.nearbyAlertsTitle}
        </h1>
        <p className="text-[14px] text-boda-muted dark:text-boda-muted-light mb-8">
          {dict.radius5kmLabel}
        </p>

        <div className="flex-1 flex flex-col items-center justify-center text-center py-8 space-y-5">
          <div className="grid size-16 place-items-center rounded-full bg-boda-surface dark:bg-boda-surface-dark text-boda-muted dark:text-boda-muted-light">
            <MapPin className="w-7 h-7" />
          </div>
          <div className="space-y-1.5 max-w-[280px]">
            <p className="text-[19px] font-bold text-boda-ink dark:text-boda-ink-light">
              {dismissed ? dict.responseDismissed : dict.noActiveAlerts}
            </p>
          </div>
        </div>
      </div>
    );
  }

  const inc = selectedIncident!;
  const myResp = myResponsesByIncident[inc.id];
  const isComing = myResp === 'coming';
  const isArrived = inc.status === 'arrived';
  const responseFeedback = feedback[inc.id];
  const busy = responseFeedback?.status === 'pending';
  const directionsUrl = getGoogleMapsDirectionsUrl(inc.lat, inc.lng, userLat, userLng);
  const ageText = formatAlertAge(inc.createdAt, lang, nowMs);
  const comingCount = inc.respondersComingCount ?? 0;

  const localizedBikeColor = inc.riderBikeColor
    ? dict.bikeColors[inc.riderBikeColor] ?? inc.riderBikeColor
    : null;
  const bikeSummary = formatBikeSummary(
    inc.riderBikePlate,
    localizedBikeColor,
    inc.riderBikeModel
  );

  const topOverlayContent = (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          aria-label={backLabel}
          className="size-11 rounded-full bg-white/95 dark:bg-[#16191D]/95 text-boda-ink dark:text-boda-ink-light shadow-md border border-black/8 dark:border-white/15 grid place-items-center hover:bg-white dark:hover:bg-[#16191D] active:scale-95 transition-all"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>

        <span className="inline-flex items-center gap-1.5 min-h-9 px-3 rounded-full bg-white/92 dark:bg-[#16191D]/92 text-boda-ink dark:text-boda-ink-light text-[12px] font-semibold shadow-sm border border-black/8 dark:border-white/15 backdrop-blur-sm">
          <span>{dict.radius5kmLabel}</span>
        </span>
      </div>

      {nextStep && (
        <button
          type="button"
          onClick={() => {
            handleSelectStep(nextStep);
            setStepsOpen(true);
          }}
          className="w-full rounded-2xl bg-[#126E31]/95 backdrop-blur-md text-white px-3.5 py-2.5 shadow-lg border border-white/15 flex items-center gap-3 text-left hover:bg-[#105E2A] active:scale-[0.99] transition-all"
        >
          <span className="grid size-9 place-items-center rounded-xl bg-white/18 shrink-0">
            <ManeuverIcon maneuver={nextStep.maneuver} className="w-5 h-5" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[11px] font-bold uppercase tracking-wider text-[#B6F7CB]">
              {dict.nextTurnLabel}
              {nextStep.distanceText ? ` · ${nextStep.distanceText}` : ''}
            </span>
            <span className="block text-[14px] font-bold leading-snug line-clamp-1">
              {nextStep.instruction}
            </span>
          </span>
        </button>
      )}
    </div>
  );

  return (
    <div className="flex-1 flex flex-col bg-boda-canvas dark:bg-boda-dark">
      {/* Full-bleed Interactive Rescue Map */}
      <NearbyAlertsMap
        dict={dict}
        lang={lang}
        userLat={userLat}
        userLng={userLng}
        incidents={visibleIncidents}
        selectedIncidentId={inc.id}
        onSelectIncident={(id) => {
          if (id) {
            setSelectedIncidentId(id);
            setFocusedStepId(null);
            setFocusedCheckpointId(null);
            setCheckpoints([]);
          }
        }}
        onRouteInfo={setRouteInfo}
        focusedStepLocation={focusedStep?.location ?? null}
        stageChairmen={stageChairmen}
        checkpoints={checkpoints}
        focusedCheckpointId={focusedCheckpointId}
        onSelectCheckpoint={handleSelectCheckpoint}
        onCheckpointsChange={setCheckpoints}
        heightClassName="h-[395px] sm:h-[420px]"
        edgeToEdge
        topOverlay={topOverlayContent}
      />

      {/* Overlapping Rounded Bottom Sheet */}
      <section
        aria-label={dict.nearbyAlertsTitle}
        className="relative z-10 -mt-6 flex-1 rounded-t-[28px] bg-boda-canvas dark:bg-boda-dark px-5 pt-3 pb-8 shadow-[0_-8px_30px_rgba(15,23,42,0.12)] dark:shadow-[0_-8px_30px_rgba(0,0,0,0.45)] flex flex-col"
      >
        <div
          aria-hidden="true"
          className="w-10 h-1 rounded-full bg-black/15 dark:bg-white/20 mx-auto mb-3.5"
        />

        {visibleIncidents.length > 1 && (
          <div className="flex gap-2 overflow-x-auto pb-3 mb-2 -mx-1 px-1">
            {visibleIncidents.map((item) => {
              const selected = item.id === inc.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSelectedIncidentId(item.id);
                    setFocusedStepId(null);
                    setFocusedCheckpointId(null);
                    setCheckpoints([]);
                    setStepsOpen(false);
                  }}
                  className={`min-h-10 px-3.5 rounded-full text-[13px] font-semibold whitespace-nowrap shrink-0 transition-colors ${
                    selected
                      ? 'bg-[#D71920] text-white'
                      : 'bg-boda-surface dark:bg-boda-surface-dark text-boda-ink dark:text-boda-ink-light border border-black/8 dark:border-white/10'
                  }`}
                >
                  {item.distanceKm.toFixed(1)} km
                  {item.riderBikePlate ? ` · ${item.riderBikePlate}` : ''}
                </button>
              );
            })}
          </div>
        )}

        {/* Primary Request Summary Row */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[12px] font-bold uppercase tracking-wide">
              {isComing ? (
                <span
                  className={`inline-flex items-center gap-1 ${
                    isArrived
                      ? 'text-[#16843B] dark:text-[#4ADE80]'
                      : 'text-[#15172B] dark:text-[#F4F5F7]'
                  }`}
                >
                  {isArrived && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
                  <span>{isArrived ? dict.arrivedHeading : dict.respondingHeading}</span>
                </span>
              ) : (
                <span className="text-[#D71920]">
                  {inc.reason && dict.reasons[inc.reason]
                    ? dict.reasons[inc.reason]
                    : dict.rescueRequestHeading}
                </span>
              )}
              {ageText && (
                <span className="font-semibold normal-case tracking-normal text-boda-muted dark:text-boda-muted-light">
                  · {ageText}
                </span>
              )}
            </div>

            <h1 className="text-[22px] font-bold leading-tight text-boda-ink dark:text-boda-ink-light tracking-[-0.02em]">
              {inc.stage || dict.awayLabel(inc.distanceKm.toFixed(1))}
            </h1>

            <p
              className={`text-[14px] font-semibold ${
                comingCount > 0
                  ? 'text-[#16843B] dark:text-[#4ADE80]'
                  : 'text-boda-muted dark:text-boda-muted-light'
              }`}
            >
              {dict.helpersComingShort(comingCount)}
              {activeRouteInfo?.status === 'ready' && activeRouteInfo.savedKm
                ? ` · ${dict.savedKmLabel(activeRouteInfo.savedKm.toFixed(1))}`
                : ''}
            </p>
          </div>

          <a
            href={directionsUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={dict.getDirections}
            title={dict.getDirections}
            className="size-12 rounded-2xl bg-boda-surface dark:bg-boda-surface-dark border border-black/8 dark:border-white/12 text-boda-ink dark:text-boda-ink-light grid place-items-center shrink-0 hover:bg-black/5 dark:hover:bg-white/10 active:scale-95 transition-all"
          >
            <Navigation className="w-5 h-5 text-[#16843B]" />
          </a>
        </div>

        {/* Rider Identity & Bike Card (so rescuer spots the exact bike immediately) */}
        {(bikeSummary || inc.riderName) && (
          <div className="mt-3.5 rounded-2xl bg-boda-surface dark:bg-boda-surface-dark border border-black/8 dark:border-white/10 px-3.5 py-2.5 flex items-center gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-amber-100 dark:bg-[#2B2110] text-amber-800 dark:text-amber-300">
              <Bike className="w-5 h-5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-bold uppercase tracking-wide text-boda-muted dark:text-boda-muted-light">
                {dict.riderBikeLabel}
              </p>
              {inc.riderBikePlate ? (
                <p className="text-[17px] font-extrabold tracking-wide text-boda-ink dark:text-boda-ink-light leading-tight truncate">
                  {inc.riderBikePlate}
                  {localizedBikeColor && (
                    <span className="font-semibold text-[14px] text-boda-muted dark:text-boda-muted-light ml-2">
                      · {localizedBikeColor}
                    </span>
                  )}
                </p>
              ) : (
                <p className="text-[15px] font-bold text-boda-ink dark:text-boda-ink-light truncate">
                  {bikeSummary || inc.riderName}
                </p>
              )}
              {(inc.riderBikeModel || (isComing && inc.riderName)) && (
                <p className="text-[12px] font-medium text-boda-muted dark:text-boda-muted-light truncate">
                  {[isComing ? inc.riderName : null, inc.riderBikeModel]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
              )}
            </div>
          </div>
        )}

        {/* Attached voice note */}
        {inc.voiceNoteDataUrl && (
          <div className="mt-3.5">
            <VoiceNotePlayer
              dict={dict}
              src={inc.voiceNoteDataUrl}
              durationSec={inc.voiceNoteDurationSec ?? undefined}
            />
          </div>
        )}

        {/* Numbered Stage & Landmark Checkpoints along closest route */}
        {checkpoints.length > 0 && (
          <div className="mt-4">
            <div className="flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-wide text-[#B45309] dark:text-[#FBBF24] mb-2">
              <MapPin className="w-3.5 h-3.5 shrink-0" />
              <span>{dict.checkpointsTitle(checkpoints.length)}</span>
            </div>
            <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
              {checkpoints.map((cp) => {
                const isFocused = focusedCheckpointId === cp.id;
                const typeLabel =
                  dict.checkpointTypes[cp.typeKey] ?? dict.checkpointTypes.landmark;
                return (
                  <button
                    key={cp.id}
                    type="button"
                    onClick={() => handleSelectCheckpoint(cp.id)}
                    className={`min-w-[152px] max-w-[196px] shrink-0 rounded-xl px-2.5 py-2 border text-left flex items-start gap-2 transition-all active:scale-[0.98] ${
                      isFocused
                        ? 'bg-[#FEF3C7] dark:bg-[#2B2110] border-[#D97706] shadow-sm'
                        : 'bg-boda-surface dark:bg-boda-surface-dark border-black/8 dark:border-white/10 hover:border-[#D97706]/50'
                    }`}
                  >
                    <span
                      className={`mt-0.5 grid size-5 shrink-0 place-items-center rounded-full text-[11px] font-bold text-white tabular-nums ${
                        isFocused ? 'bg-[#B45309]' : 'bg-[#D97706]'
                      }`}
                    >
                      {cp.orderIndex}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[13px] font-bold leading-snug text-boda-ink dark:text-boda-ink-light truncate">
                        {cp.name}
                      </span>
                      <span className="block text-[11px] font-medium text-boda-muted dark:text-boda-muted-light truncate tabular-nums">
                        {typeLabel} · {cp.distanceFromStartKm.toFixed(1)} km
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Turn-by-turn expandable strip */}
        {routeSteps.length > 0 && (
          <div className="mt-4 border-y border-black/8 dark:border-white/10">
            <button
              type="button"
              aria-expanded={stepsOpen}
              aria-controls="rescue-turn-steps"
              onClick={() => setStepsOpen((open) => !open)}
              className="w-full min-h-[48px] flex items-center justify-between gap-2 text-[14px] font-semibold text-boda-ink dark:text-boda-ink-light"
            >
              <span className="inline-flex items-center gap-2">
                <Route className="w-4 h-4 text-[#16843B] shrink-0" />
                <span>
                  {stepsOpen
                    ? dict.hideStepsLabel
                    : `${dict.closestPathBadge} · ${dict.turnByTurnTitle(routeSteps.length)}`}
                </span>
              </span>
              {stepsOpen ? (
                <ChevronUp className="w-4 h-4 text-boda-muted dark:text-boda-muted-light shrink-0" />
              ) : (
                <ChevronDown className="w-4 h-4 text-boda-muted dark:text-boda-muted-light shrink-0" />
              )}
            </button>

            {stepsOpen && (
              <ol
                id="rescue-turn-steps"
                className="pb-2 divide-y divide-black/6 dark:divide-white/8 max-h-[220px] overflow-y-auto"
              >
                {routeSteps.map((step, idx) => {
                  const isFocused = focusedStepId === step.id;
                  return (
                    <li key={step.id}>
                      <button
                        type="button"
                        onClick={() => handleSelectStep(step)}
                        className={`w-full py-2.5 px-2 -mx-2 rounded-xl flex items-start gap-3 text-left transition-colors ${
                          isFocused
                            ? 'bg-[#F3FBF6] dark:bg-[#13241A]'
                            : 'hover:bg-black/4 dark:hover:bg-white/5'
                        }`}
                      >
                        <span className="mt-0.5 grid size-7 place-items-center rounded-lg bg-boda-surface dark:bg-boda-surface-dark text-boda-ink dark:text-boda-ink-light shrink-0">
                          <ManeuverIcon maneuver={step.maneuver} className="w-4 h-4" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-[14px] font-medium text-boda-ink dark:text-boda-ink-light leading-snug">
                            <span className="font-bold text-boda-muted dark:text-boda-muted-light mr-1.5 tabular-nums">
                              {idx + 1}.
                            </span>
                            {step.instruction}
                          </span>
                          {step.distanceText && (
                            <span className="block text-[12px] font-semibold text-boda-muted dark:text-boda-muted-light mt-0.5 tabular-nums">
                              {step.distanceText}
                            </span>
                          )}
                        </span>
                      </button>
                    </li>
                  );
                })}
                <li className="py-2.5 flex items-center gap-3">
                  <span className="grid size-7 place-items-center rounded-lg bg-[#D71920]/10 text-[#D71920] shrink-0">
                    <Flag className="w-4 h-4" />
                  </span>
                  <span className="text-[14px] font-semibold text-boda-ink dark:text-boda-ink-light">
                    {dict.routeArriveLabel}
                  </span>
                </li>
              </ol>
            )}
          </div>
        )}

        {/* Inline response feedback */}
        <div aria-live="polite" className="mt-3">
          {busy && (
            <p className="text-sm font-medium text-boda-muted dark:text-boda-muted-light">
              {dict.responseSending}
            </p>
          )}
          {responseFeedback?.status === 'success' &&
            responseFeedback.action !== 'cant_help' && (
              <p className="text-sm font-semibold text-[#16843B] dark:text-[#4ADE80]">
                {dict.responseSaved[responseFeedback.action]}
              </p>
            )}
          {responseFeedback?.status === 'error' && (
            <div className="flex flex-wrap items-center gap-3">
              <p className="text-sm font-semibold text-[#D71920]">{dict.responseFailed}</p>
              <button
                type="button"
                className="min-h-10 text-sm font-semibold underline"
                onClick={() => void respond(inc.id, responseFeedback.action)}
              >
                {dict.tryAgain}
              </button>
            </div>
          )}
        </div>

        {/* Thumb-Zone Actions */}
        <div className="mt-auto pt-4 space-y-2.5">
          {!isComing ? (
            <>
              <button
                type="button"
                disabled={busy}
                onClick={() => void respond(inc.id, 'coming')}
                className="w-full min-h-[54px] rounded-2xl bg-[#D71920] hover:bg-[#B8141A] text-white text-[17px] font-bold shadow-sm active:scale-[0.99] transition-all"
              >
                {dict.imComing}
              </button>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void respond(inc.id, 'cant_help')}
                  className="min-h-[48px] rounded-xl border border-[#D1D5DB] dark:border-[#343B46] text-boda-ink dark:text-boda-ink-light text-[15px] font-semibold hover:bg-black/5 dark:hover:bg-white/5 active:scale-[0.99] transition-all"
                >
                  {dict.cantHelp}
                </button>
                <a
                  href={directionsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[48px] rounded-xl bg-boda-surface dark:bg-boda-surface-dark text-boda-ink dark:text-boda-ink-light text-[15px] font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-black/5 dark:hover:bg-white/10 active:scale-[0.99] transition-all"
                >
                  <Navigation className="w-4 h-4 text-[#16843B] shrink-0" />
                  <span>{dict.getDirections}</span>
                </a>
              </div>
            </>
          ) : (
            <>
              <div className="flex items-center justify-between gap-3 rounded-2xl bg-boda-surface dark:bg-boda-surface-dark px-3.5 py-2.5">
                <div className="min-w-0">
                  <p className="text-[12px] font-semibold text-boda-muted dark:text-boda-muted-light">
                    {dict.riderLabel}
                  </p>
                  <p className="text-[16px] font-bold text-boda-ink dark:text-boda-ink-light truncate">
                    {inc.riderName || dict.riderLabel}
                  </p>
                </div>
                {inc.riderPhone &&
                  inc.riderPhone.replace(/[^\d]/g, '').length >= 6 && (
                    <a
                      href={formatTelHref(inc.riderPhone)}
                      className="min-h-[44px] px-4 rounded-xl bg-[#15172B] dark:bg-boda-surface text-white dark:text-boda-ink text-[14px] font-semibold inline-flex items-center gap-1.5 shrink-0 hover:opacity-90 active:scale-[0.98] transition-all"
                    >
                      <Phone className="w-4 h-4 shrink-0" />
                      <span>{dict.callRider}</span>
                    </a>
                  )}
              </div>

              <div className="grid grid-cols-1 gap-2.5">
                <a
                  ref={(element) => {
                    if (element) directions.current.set(inc.id, element);
                    else directions.current.delete(inc.id);
                  }}
                  href={directionsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full min-h-[52px] px-4 rounded-2xl bg-[#15172B] dark:bg-boda-surface text-white dark:text-boda-ink text-[16px] font-bold inline-flex items-center justify-center gap-2 hover:opacity-90 active:scale-[0.99] transition-all"
                >
                  <Navigation className="w-4 h-4 shrink-0" />
                  <span>{dict.openInMaps}</span>
                </a>

                {inc.status === 'active' && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void respond(inc.id, 'arrive')}
                    className="w-full min-h-[52px] rounded-2xl bg-boda-success hover:bg-[#126E31] text-white text-[16px] font-bold active:scale-[0.99] transition-all"
                  >
                    {dict.confirmArrival}
                  </button>
                )}

                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void respond(inc.id, 'withdraw')}
                  className="w-full min-h-[44px] text-boda-muted dark:text-boda-muted-light text-[14px] font-semibold underline underline-offset-4 hover:text-boda-ink dark:hover:text-boda-ink-light transition-colors"
                >
                  {dict.withdraw}
                </button>
              </div>
            </>
          )}
        </div>
      </section>
    </div>
  );
};
