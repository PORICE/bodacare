import { useEffect, useEffectEvent, useState } from 'react';
import { APIProvider, APILoadingStatus, useApiLoadingStatus } from '@vis.gl/react-google-maps';
import type { Language, Translations } from '../translations';
import { calculateDistanceKm } from '../utils/geo';
import { MAPS_API_KEY } from '../utils/maps';

type Point = google.maps.LatLngLiteral;
const MIN_ROUTE_INTERVAL_MS = 15_000;
const TRAFFIC_REFRESH_MS = 60_000;
const MOVEMENT_THRESHOLD_KM = 0.05;

function RouteEstimate({ origin, destination, dict }: { origin: Point; destination: Point; dict: Translations }) {
  const status = useApiLoadingStatus();
  const [minutes, setMinutes] = useState<number | null>();
  const getPoints = useEffectEvent(() => ({ origin, destination }));
  const getEstimate = async (from: Point, to: Point) => {
    const { Route } = await google.maps.importLibrary('routes');
    const result = await Route.computeRoutes({
      origin: from,
      destination: to,
      fields: ['durationMillis'],
      travelMode: 'DRIVING',
      routingPreference: 'TRAFFIC_AWARE',
    });
    const duration = result.routes?.[0]?.durationMillis;
    return typeof duration === 'number' && Number.isFinite(duration) && duration >= 0
      ? Math.max(1, Math.ceil(duration / 60_000))
      : null;
  };

  useEffect(() => {
    if (status !== APILoadingStatus.LOADED) return;
    let active = true;
    let pending = false;
    let lastRequest: { origin: Point; destination: Point; startedAt: number } | undefined;
    const refresh = async () => {
      if (!active || document.hidden || pending) return;
      const now = Date.now();
      const points = getPoints();
      if (lastRequest) {
        const since = now - lastRequest.startedAt;
        if (since < MIN_ROUTE_INTERVAL_MS) return;
        const originMovement = calculateDistanceKm(
          lastRequest.origin.lat, lastRequest.origin.lng, points.origin.lat, points.origin.lng
        );
        const destinationMovement = calculateDistanceKm(
          lastRequest.destination.lat, lastRequest.destination.lng, points.destination.lat, points.destination.lng
        );
        if (since < TRAFFIC_REFRESH_MS &&
            originMovement < MOVEMENT_THRESHOLD_KM && destinationMovement < MOVEMENT_THRESHOLD_KM) return;
      }
      pending = true;
      lastRequest = { ...points, startedAt: now };
      try {
        const estimate = await getEstimate(points.origin, points.destination);
        if (active) setMinutes(estimate);
      } catch {
        if (active) setMinutes(null);
      } finally {
        pending = false;
      }
    };
    void refresh();
    const interval = window.setInterval(refresh, 5_000);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      active = false;
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [status]);

  if (status === APILoadingStatus.FAILED || status === APILoadingStatus.AUTH_FAILURE || minutes === null) {
    return <span>{dict.sosEtaUnavailable}</span>;
  }
  if (minutes === undefined) return <span>{dict.sosEtaLoading}</span>;
  return <span>{dict.sosEstimatedArrival(minutes)} · <span translate="no">Google Maps</span></span>;
}

export function HelperEta({ origin, destination, lang, dict }: {
  origin: Point | undefined;
  destination: Point;
  lang: Language;
  dict: Translations;
}) {
  return (
    <p className="mt-0.5 text-[13px] font-medium text-[#53626A] dark:text-[#AAB4BF]">
      {MAPS_API_KEY && origin ? (
        <APIProvider apiKey={MAPS_API_KEY} libraries={['marker']} language={lang} region="KE">
          <RouteEstimate origin={origin} destination={destination} dict={dict} />
        </APIProvider>
      ) : dict.sosEtaUnavailable}
    </p>
  );
}
