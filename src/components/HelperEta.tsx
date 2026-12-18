import { useEffect, useEffectEvent, useState } from 'react';
import { APIProvider, APILoadingStatus, useApiLoadingStatus } from '@vis.gl/react-google-maps';
import type { Language, Translations } from '../translations';
import { MAPS_API_KEY } from '../utils/maps';

type Point = google.maps.LatLngLiteral;
const REFRESH_MS = 60_000;

function RouteEstimate({ origin, destination, dict }: { origin: Point; destination: Point; dict: Translations }) {
  const status = useApiLoadingStatus();
  const [minutes, setMinutes] = useState<number | null>();
  const getEstimate = useEffectEvent(async () => {
    const { Route } = await google.maps.importLibrary('routes');
    const result = await Route.computeRoutes({
      origin,
      destination,
      fields: ['durationMillis'],
      travelMode: 'DRIVING',
      routingPreference: 'TRAFFIC_AWARE',
    });
    const duration = result.routes?.[0]?.durationMillis;
    return typeof duration === 'number' && Number.isFinite(duration) && duration >= 0
      ? Math.max(1, Math.ceil(duration / 60_000))
      : null;
  });

  useEffect(() => {
    if (status !== APILoadingStatus.LOADED) return;
    let active = true;
    let timeout: number;
    const refresh = async () => {
      if (!document.hidden) {
        try {
          const estimate = await getEstimate();
          if (active) setMinutes(estimate);
        } catch {
          if (active) setMinutes(null);
        }
      }
      if (active) timeout = window.setTimeout(refresh, REFRESH_MS);
    };
    void refresh();
    return () => {
      active = false;
      window.clearTimeout(timeout);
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
