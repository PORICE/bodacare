/// <reference types="google.maps" />
import React, { useEffect, useRef } from 'react';
import {
  APILoadingStatus,
  APIProvider,
  AdvancedMarker,
  Map as GoogleMap,
  InfoWindow,
  Pin,
  useAdvancedMarkerRef,
  useApiLoadingStatus,
  useMap,
} from '@vis.gl/react-google-maps';
import { Navigation } from 'lucide-react';
import { Language, Translations } from '../translations';
import { formatAlertAge, getGoogleMapsDirectionsUrl } from '../utils/geo';
import type { IncidentItem } from './IncomingAlertsView';

export interface VisibleIncident extends IncidentItem {
  distanceKm: number;
}

interface NearbyAlertsMapProps {
  dict: Translations;
  lang: Language;
  userLat: number;
  userLng: number;
  incidents: VisibleIncident[];
  selectedIncidentId: string | null;
  onSelectIncident: (id: string | null) => void;
}

const MAPS_API_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined) || '';

const RadiusCircleOverlay: React.FC<{ userLat: number; userLng: number }> = ({
  userLat,
  userLng,
}) => {
  const map = useMap();
  const circleRef = useRef<google.maps.Circle | null>(null);

  useEffect(() => {
    if (!map) return;

    if (!circleRef.current) {
      circleRef.current = new google.maps.Circle({
        map,
        center: { lat: userLat, lng: userLng },
        radius: 5000,
        strokeColor: '#D71920',
        strokeOpacity: 0.45,
        strokeWeight: 1.5,
        fillColor: '#D71920',
        fillOpacity: 0.06,
        clickable: false,
      });
    } else {
      circleRef.current.setCenter({ lat: userLat, lng: userLng });
    }
  }, [map, userLat, userLng]);

  useEffect(() => {
    return () => {
      if (circleRef.current) {
        circleRef.current.setMap(null);
        circleRef.current = null;
      }
    };
  }, []);

  return null;
};

const CameraFocusController: React.FC<{
  userLat: number;
  userLng: number;
  selectedLat: number | null;
  selectedLng: number | null;
}> = ({ userLat, userLng, selectedLat, selectedLng }) => {
  const map = useMap();

  useEffect(() => {
    if (!map) return;
    if (selectedLat !== null && selectedLng !== null) {
      map.panTo({ lat: selectedLat, lng: selectedLng });
      const currentZoom = map.getZoom() ?? 13;
      if (currentZoom < 14) {
        map.setZoom(14);
      }
    } else {
      map.panTo({ lat: userLat, lng: userLng });
    }
  }, [map, userLat, userLng, selectedLat, selectedLng]);

  return null;
};

const AlertMarkerWithInfoWindow: React.FC<{
  incident: VisibleIncident;
  dict: Translations;
  lang: Language;
  isSelected: boolean;
  onSelect: () => void;
  onClose: () => void;
}> = ({ incident, dict, lang, isSelected, onSelect, onClose }) => {
  const [markerRef, marker] = useAdvancedMarkerRef();
  const ageText = formatAlertAge(incident.createdAt, lang);
  const comingCount = incident.respondersComingCount ?? 0;

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={{ lat: incident.lat, lng: incident.lng }}
        onClick={onSelect}
        zIndex={isSelected ? 1000 : 100}
        title={dict.awayLabel(incident.distanceKm.toFixed(1))}
      >
        <Pin
          background="#D71920"
          borderColor="#9E1015"
          glyphColor="#FFFFFF"
          scale={isSelected ? 1.2 : 1.0}
        />
      </AdvancedMarker>

      {isSelected && marker && (
        <InfoWindow anchor={marker} onCloseClick={onClose} maxWidth={240}>
          <div className="text-[#15172B] space-y-1 py-0.5 pr-1 font-sans">
            <p className="text-[14px] font-bold">
              {dict.awayLabel(incident.distanceKm.toFixed(1))}
              {ageText ? (
                <span className="font-normal text-[#626675]"> · {ageText}</span>
              ) : null}
            </p>
            <p
              className={`text-[12px] font-semibold ${
                comingCount > 0 ? 'text-[#16843B]' : 'text-[#626675]'
              }`}
            >
              {dict.helpersComingShort(comingCount)}
            </p>
            {incident.reason && dict.reasons[incident.reason] && (
              <p className="text-[13px] font-semibold text-[#D71920]">
                {dict.reasons[incident.reason]}
              </p>
            )}
            {incident.stage && (
              <p className="text-[12px] text-[#626675]">{incident.stage}</p>
            )}
            {incident.voiceNoteDataUrl && (
              <p className="text-[12px] font-semibold text-[#15172B]">
                {dict.voiceNoteAttachedShort}
              </p>
            )}
            <a
              href={getGoogleMapsDirectionsUrl(incident.lat, incident.lng)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#16843B] underline underline-offset-2 pt-0.5"
            >
              <Navigation className="w-3.5 h-3.5" />
              <span>{dict.getDirections}</span>
            </a>
          </div>
        </InfoWindow>
      )}
    </>
  );
};

const MapInner: React.FC<NearbyAlertsMapProps> = ({
  dict,
  lang,
  userLat,
  userLng,
  incidents,
  selectedIncidentId,
  onSelectIncident,
}) => {
  const status = useApiLoadingStatus();

  if (
    status === APILoadingStatus.FAILED ||
    status === APILoadingStatus.AUTH_FAILURE
  ) {
    return (
      <div className="h-[240px] w-full rounded-2xl border border-[#E5E7EB] dark:border-[#2A3038] bg-[#F9FAFB] dark:bg-[#1D2227] flex flex-col items-center justify-center text-center px-4">
        <p className="text-[16px] font-bold text-[#15172B] dark:text-[#F4F5F7]">
          {dict.mapUnavailableTitle}
        </p>
        <p className="text-[14px] text-[#626675] dark:text-[#9CA3AF] mt-1">
          {dict.mapUnavailableSubtext}
        </p>
      </div>
    );
  }

  const selectedIncident = incidents.find((i) => i.id === selectedIncidentId) ?? null;

  return (
    <div className="h-[280px] w-full rounded-2xl overflow-hidden border border-[#E5E7EB] dark:border-[#2A3038]">
      <GoogleMap
        mapId="DEMO_MAP_ID"
        defaultCenter={{ lat: userLat, lng: userLng }}
        defaultZoom={13}
        gestureHandling="greedy"
        streetViewControl={false}
        mapTypeControl={false}
        fullscreenControl={false}
        internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
        style={{ width: '100%', height: '100%' }}
      >
        <RadiusCircleOverlay userLat={userLat} userLng={userLng} />
        <CameraFocusController
          userLat={userLat}
          userLng={userLng}
          selectedLat={selectedIncident ? selectedIncident.lat : null}
          selectedLng={selectedIncident ? selectedIncident.lng : null}
        />

        {/* Responder current location marker */}
        <AdvancedMarker
          position={{ lat: userLat, lng: userLng }}
          title={dict.yourLocationLabel}
          zIndex={50}
        >
          <div className="w-4 h-4 rounded-full bg-[#15172B] border-[3px] border-white shadow-sm" />
        </AdvancedMarker>

        {/* Incoming SOS alert pins */}
        {incidents.map((inc) => (
          <AlertMarkerWithInfoWindow
            key={inc.id}
            incident={inc}
            dict={dict}
            lang={lang}
            isSelected={selectedIncidentId === inc.id}
            onSelect={() => onSelectIncident(inc.id)}
            onClose={() => onSelectIncident(null)}
          />
        ))}
      </GoogleMap>
    </div>
  );
};

export const NearbyAlertsMap: React.FC<NearbyAlertsMapProps> = (props) => {
  if (!MAPS_API_KEY) {
    return (
      <div className="h-[220px] w-full rounded-2xl border border-[#E5E7EB] dark:border-[#2A3038] bg-[#F9FAFB] dark:bg-[#1D2227] flex flex-col items-center justify-center text-center px-4">
        <p className="text-[16px] font-bold text-[#15172B] dark:text-[#F4F5F7]">
          {props.dict.mapUnavailableTitle}
        </p>
        <p className="text-[14px] text-[#626675] dark:text-[#9CA3AF] mt-1">
          {props.dict.mapUnavailableSubtext}
        </p>
      </div>
    );
  }

  return (
    <APIProvider
      apiKey={MAPS_API_KEY}
      libraries={['marker']}
      language={props.lang}
      region="KE"
    >
      <MapInner {...props} />
    </APIProvider>
  );
};
