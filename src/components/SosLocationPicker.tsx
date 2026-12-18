import { useState } from 'react';
import { APIProvider, APILoadingStatus, AdvancedMarker, Map, useApiLoadingStatus } from '@vis.gl/react-google-maps';
import type { Language, Translations } from '../translations';
import { getGoogleMapsPinUrl } from '../utils/geo';
import { MAPS_API_KEY, MAPS_MAP_ID } from '../utils/maps';

type Point = google.maps.LatLngLiteral;

function PinMap({ center, pin, pick }: { center: Point; pin: Point | null; pick: (point: Point) => void }) {
  const status = useApiLoadingStatus();
  if (status !== APILoadingStatus.LOADED) return null;
  return (
    <Map
      className="h-56 w-full overflow-hidden rounded-xl"
      defaultCenter={center}
      defaultZoom={15}
      mapId={MAPS_MAP_ID}
      gestureHandling="greedy"
      disableDefaultUI
      zoomControl
      onClick={(event) => {
        if (event.detail.latLng) pick(event.detail.latLng);
      }}
    >
      {pin && <AdvancedMarker position={pin} />}
    </Map>
  );
}

export function SosLocationPicker({ center, dict, lang, onSend }: {
  center: Point;
  dict: Translations;
  lang: Language;
  onSend: (point: Point) => void;
}) {
  const [text, setText] = useState('');
  const values = text.trim().split(/\s*,\s*/);
  const [lat, lng] = values.map(Number);
  const valid = values.length === 2 && values.every((value) => /^[+-]?\d+(\.\d+)?$/.test(value))
    && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;
  const pin = valid ? { lat, lng } : null;

  return (
    <div className="w-full space-y-3 text-left">
      {MAPS_API_KEY && (
        <APIProvider apiKey={MAPS_API_KEY} libraries={['marker']} language={lang} region="KE">
          <PinMap center={center} pin={pin} pick={(point) => setText(`${point.lat.toFixed(6)}, ${point.lng.toFixed(6)}`)} />
        </APIProvider>
      )}
      <details open className="space-y-2">
      <summary className="cursor-pointer font-semibold">{dict.sosPinCoordinates}</summary>
      <p className="text-sm text-boda-muted dark:text-boda-muted-light">{dict.sosPinHint}</p>
      <a href={getGoogleMapsPinUrl(center.lat, center.lng)} target="_blank" rel="noreferrer" className="inline-flex min-h-12 items-center font-semibold underline">
        {dict.sosOpenMaps}
      </a>
      <label className="block text-sm font-semibold" htmlFor="sos-pin-coordinates">{dict.sosPinCoordinates}</label>
      <input id="sos-pin-coordinates" value={text} onChange={(event) => setText(event.target.value)}
        placeholder="-1.1477, 36.9607" autoComplete="off" spellCheck={false}
        className="min-h-12 w-full rounded-xl border border-[#D1D5DB] bg-transparent px-3 dark:border-[#343B46]" />
      </details>
      {pin && (
        <p role="status" className="rounded-xl bg-boda-surface p-3 dark:bg-boda-surface-dark">
          {dict.sosPinSelected} <span dir="ltr">{pin.lat.toFixed(5)}, {pin.lng.toFixed(5)}</span>
        </p>
      )}
      <button type="button" disabled={!pin} onClick={() => { if (pin) onSend(pin); }}
        className="min-h-12 w-full rounded-xl bg-boda-sos px-4 font-semibold text-white disabled:opacity-50">
        {dict.sosUsePin}
      </button>
    </div>
  );
}
