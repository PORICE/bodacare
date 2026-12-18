/// <reference types="google.maps" />
import React, { useEffect, useRef, useState } from 'react';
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
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import { LocateFixed, Navigation } from 'lucide-react';
import { Language, Translations } from '../translations';
import {
  StageChairmanContact,
  calculateDistanceKm,
  formatAlertAge,
  getGoogleMapsDirectionsUrl,
} from '../utils/geo';
import { MAPS_API_KEY, MAPS_MAP_ID } from '../utils/maps';
import type { IncidentItem } from './IncomingAlertsView';

export interface RouteCheckpoint {
  id: string;
  name: string;
  typeKey: string;
  location: google.maps.LatLngLiteral;
  distanceFromStartKm: number;
  orderIndex: number;
}

export interface VisibleIncident extends IncidentItem {
  distanceKm: number;
}

export interface RouteStep {
  id: string;
  instruction: string;
  distanceText: string;
  maneuver: string | null;
  location: google.maps.LatLngLiteral | null;
}

export interface RouteInfoState {
  incidentId: string;
  status: 'loading' | 'ready' | 'unavailable';
  distanceKm?: number;
  durationMinutes?: number;
  durationMillis?: number;
  savedKm?: number;
  computedAt?: number;
  steps: RouteStep[];
}

type ComputeRoutesPromise = ReturnType<
  typeof google.maps.routes.Route.computeRoutes
>;

const MIN_REROUTE_INTERVAL_MS = 15_000;
const TRAFFIC_REFRESH_MS = 60_000;
const REROUTE_MOVE_THRESHOLD_KM = 0.05; // 50 meters
const DISTANCE_TIE_METERS = 100;

const MAP_FIT_PADDING = { top: 84, right: 36, bottom: 108, left: 36 };

const MAX_ROUTE_CHECKPOINTS = 4;
const CHECKPOINT_NEAR_ROUTE_KM = 0.45;
const CHECKPOINT_ENDPOINT_BUFFER_KM = 0.15;
const LANDMARK_PRIMARY_TYPES = [
  'gas_station',
  'school',
  'hospital',
  'supermarket',
  'bus_station',
  'bank',
  'church',
  'mosque',
  'pharmacy',
];
const KNOWN_CHECKPOINT_TYPE_KEYS = new Set(['stage', ...LANDMARK_PRIMARY_TYPES]);

interface NearbyAlertsMapProps {
  dict: Translations;
  lang: Language;
  userLat: number;
  userLng: number;
  incidents: VisibleIncident[];
  selectedIncidentId: string | null;
  onSelectIncident: (id: string | null) => void;
  onRouteInfo?: (info: RouteInfoState | null) => void;
  focusedStepLocation?: google.maps.LatLngLiteral | null;
  stageChairmen?: StageChairmanContact[];
  checkpoints?: RouteCheckpoint[];
  focusedCheckpointId?: string | null;
  onSelectCheckpoint?: (id: string | null) => void;
  onCheckpointsChange?: (checkpoints: RouteCheckpoint[]) => void;
  recenterSignal?: number;
  heightClassName?: string;
  edgeToEdge?: boolean;
  topOverlay?: React.ReactNode;
}

function formatStepDistance(meters: number | undefined | null): string {
  if (typeof meters !== 'number' || !Number.isFinite(meters) || meters <= 0) {
    return '';
  }
  if (meters < 1000) {
    return `${Math.round(meters / 10) * 10} m`;
  }
  return `${(meters / 1000).toFixed(1)} km`;
}

function formatEtaClockTime(durationMillis: number, baseMs: number, lang: Language): string {
  try {
    return new Intl.DateTimeFormat(lang === 'sw' ? 'sw-KE' : 'en-KE', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(new Date(baseMs + durationMillis));
  } catch {
    const d = new Date(baseMs + durationMillis);
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  }
}

function toLatLngLiteral(
  dirLoc: google.maps.routes.DirectionalLocation | null | undefined
): google.maps.LatLngLiteral | null {
  if (!dirLoc) return null;
  const lat = Number(dirLoc.lat);
  const lng = Number(dirLoc.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  return { lat, lng };
}

/**
 * Strictly selects the closest possible road route (lowest distanceMeters).
 * When two routes are virtually identical in distance (<= 100 m), picks the
 * faster route by durationMillis.
 */
function pickClosestRoute(routes: google.maps.routes.Route[]): {
  closest: google.maps.routes.Route;
  others: google.maps.routes.Route[];
  savedKm: number;
} {
  const ranked = [...routes].sort((a, b) => {
    const distA =
      typeof a.distanceMeters === 'number' && Number.isFinite(a.distanceMeters)
        ? a.distanceMeters
        : Number.POSITIVE_INFINITY;
    const distB =
      typeof b.distanceMeters === 'number' && Number.isFinite(b.distanceMeters)
        ? b.distanceMeters
        : Number.POSITIVE_INFINITY;

    if (Math.abs(distA - distB) > DISTANCE_TIE_METERS) {
      return distA - distB;
    }

    const durA =
      typeof a.durationMillis === 'number' && Number.isFinite(a.durationMillis)
        ? a.durationMillis
        : Number.POSITIVE_INFINITY;
    const durB =
      typeof b.durationMillis === 'number' && Number.isFinite(b.durationMillis)
        ? b.durationMillis
        : Number.POSITIVE_INFINITY;
    return durA - durB;
  });

  const closest = ranked[0];
  const others = ranked.slice(1);
  const maxOtherDist = others.reduce((max, r) => {
    const d =
      typeof r.distanceMeters === 'number' && Number.isFinite(r.distanceMeters)
        ? r.distanceMeters
        : 0;
    return Math.max(max, d);
  }, 0);
  const closestDist =
    typeof closest.distanceMeters === 'number' &&
    Number.isFinite(closest.distanceMeters)
      ? closest.distanceMeters
      : 0;
  const savedKm =
    maxOtherDist > closestDist + 100
      ? (maxOtherDist - closestDist) / 1000
      : 0;

  return { closest, others, savedKm };
}

function extractRouteSteps(route: google.maps.routes.Route): RouteStep[] {
  const rawSteps = route.legs?.[0]?.steps ?? [];
  const parsed: RouteStep[] = [];

  for (let i = 0; i < rawSteps.length; i++) {
    const step = rawSteps[i];
    const text = (step.instructions ?? '').replace(/\s+/g, ' ').trim();
    if (!text) continue;
    const distanceText =
      step.localizedValues?.distance?.trim() ||
      formatStepDistance(step.distanceMeters);
    parsed.push({
      id: `step-${i}`,
      instruction: text,
      distanceText,
      maneuver: step.maneuver ?? null,
      location: toLatLngLiteral(step.startLocation) ?? toLatLngLiteral(step.endLocation),
    });
  }

  return parsed;
}

function toPointLiteral(
  value:
    | google.maps.LatLng
    | google.maps.LatLngLiteral
    | google.maps.LatLngAltitude
    | google.maps.LatLngAltitudeLiteral
    | null
    | undefined
): google.maps.LatLngLiteral | null {
  if (!value) return null;
  const rawLat = typeof value.lat === 'function' ? value.lat() : value.lat;
  const rawLng = typeof value.lng === 'function' ? value.lng() : value.lng;
  const lat = Number(rawLat);
  const lng = Number(rawLng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  return { lat, lng };
}

function extractRoutePath(route: google.maps.routes.Route): google.maps.LatLngLiteral[] {
  const pathPoints: google.maps.LatLngLiteral[] = [];
  if (Array.isArray(route.path) && route.path.length > 0) {
    for (const pt of route.path) {
      const lit = toPointLiteral(pt);
      if (lit) pathPoints.push(lit);
    }
  }
  if (pathPoints.length >= 2) return pathPoints;

  const rawSteps = route.legs?.[0]?.steps ?? [];
  for (const step of rawSteps) {
    const start = toLatLngLiteral(step.startLocation);
    if (start) pathPoints.push(start);
    const end = toLatLngLiteral(step.endLocation);
    if (end) pathPoints.push(end);
  }
  return pathPoints;
}

function sampleRouteMidpoints(
  path: google.maps.LatLngLiteral[],
  origin: google.maps.LatLngLiteral,
  dest: google.maps.LatLngLiteral,
  totalDistKm: number
): google.maps.LatLngLiteral[] {
  if (path.length < 2) return [];
  const fractions =
    totalDistKm < 1.0
      ? [0.5]
      : totalDistKm < 2.5
      ? [0.33, 0.67]
      : [0.25, 0.5, 0.75];

  const samples: google.maps.LatLngLiteral[] = [];
  for (const f of fractions) {
    const idx = Math.min(path.length - 1, Math.max(0, Math.round((path.length - 1) * f)));
    const candidate = path[idx];
    if (!candidate) continue;
    const distStart = calculateDistanceKm(origin.lat, origin.lng, candidate.lat, candidate.lng);
    const distEnd = calculateDistanceKm(dest.lat, dest.lng, candidate.lat, candidate.lng);
    if (distStart < 0.18 || distEnd < 0.18) continue;
    const tooClose = samples.some(
      (s) => calculateDistanceKm(s.lat, s.lng, candidate.lat, candidate.lng) < 0.25
    );
    if (!tooClose) samples.push(candidate);
  }
  return samples;
}

function findClosestPathPoint(
  point: google.maps.LatLngLiteral,
  path: google.maps.LatLngLiteral[]
): { index: number; distKm: number } {
  let bestIndex = 0;
  let bestDist = Number.POSITIVE_INFINITY;
  for (let i = 0; i < path.length; i++) {
    const d = calculateDistanceKm(point.lat, point.lng, path[i].lat, path[i].lng);
    if (d < bestDist) {
      bestDist = d;
      bestIndex = i;
    }
  }
  return { index: bestIndex, distKm: bestDist };
}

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
        strokeOpacity: 0.22,
        strokeWeight: 1.25,
        fillColor: '#D71920',
        fillOpacity: 0.025,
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

/**
 * Computes alternative routes + SHORTER_DISTANCE reference route via
 * `routesLib.Route.computeRoutes`, always picks and prominently renders the
 * closest possible path, refreshes ETA live every 60s or on >=50m GPS movement,
 * and emits plain-text turn-by-turn steps.
 */
const RescueRouteRenderer: React.FC<{
  incidentId: string;
  originLat: number;
  originLng: number;
  destLat: number;
  destLng: number;
  lang: Language;
  stageChairmen?: StageChairmanContact[];
  focusedStepLocation?: google.maps.LatLngLiteral | null;
  focusedCheckpointLocation?: google.maps.LatLngLiteral | null;
  recenterSignal?: number;
  refreshTick?: number;
  onRouteInfo?: (info: RouteInfoState | null) => void;
  onCheckpointsChange?: (checkpoints: RouteCheckpoint[]) => void;
}> = ({
  incidentId,
  originLat,
  originLng,
  destLat,
  destLng,
  lang,
  stageChairmen,
  focusedStepLocation,
  focusedCheckpointLocation,
  recenterSignal = 0,
  refreshTick = 0,
  onRouteInfo,
  onCheckpointsChange,
}) => {
  const map = useMap();
  const routesLib = useMapsLibrary('routes');
  const placesLib = useMapsLibrary('places');
  const polylinesRef = useRef<google.maps.Polyline[]>([]);
  const fallbackLineRef = useRef<google.maps.Polyline | null>(null);
  const lastBoundsRef = useRef<google.maps.LatLngBounds | null>(null);
  const lastPlacesKeyRef = useRef<string | null>(null);
  const lastStageKeyRef = useRef<string | null>(null);
  const stageCheckpointsRef = useRef<
    Array<{
      id: string;
      name: string;
      typeKey: string;
      location: google.maps.LatLngLiteral;
      distanceFromStartKm: number;
      pathIndex: number;
    }>
  >([]);
  const placeCheckpointsRef = useRef<
    Array<{
      id: string;
      name: string;
      typeKey: string;
      location: google.maps.LatLngLiteral;
      distanceFromStartKm: number;
      pathIndex: number;
    }>
  >([]);
  const [routeSnapshot, setRouteSnapshot] = useState<{
    key: string;
    originLat: number;
    originLng: number;
    destLat: number;
    destLng: number;
    distanceKm: number;
    path: google.maps.LatLngLiteral[];
  } | null>(null);
  const lastFetchedRef = useRef<{
    key: string;
    incidentId: string;
    lat: number;
    lng: number;
    destLat: number;
    destLng: number;
    at: number;
    failed: boolean;
  } | null>(null);
  const inFlightRef = useRef<{
    key: string;
    promise: ComputeRoutesPromise;
  } | null>(null);
  const onRouteInfoRef = useRef(onRouteInfo);
  const onCheckpointsChangeRef = useRef(onCheckpointsChange);
  const stageChairmenRef = useRef(stageChairmen);

  useEffect(() => {
    onRouteInfoRef.current = onRouteInfo;
    onCheckpointsChangeRef.current = onCheckpointsChange;
    stageChairmenRef.current = stageChairmen;
  });

  // Merge and emit sorted stage + place checkpoints along the active route
  const emitMergedCheckpoints = (key: string) => {
    if (lastStageKeyRef.current !== key) return;
    const byId = new Map<
      string,
      {
        id: string;
        name: string;
        typeKey: string;
        location: google.maps.LatLngLiteral;
        distanceFromStartKm: number;
        pathIndex: number;
      }
    >();
    for (const item of stageCheckpointsRef.current) byId.set(item.id, item);
    for (const item of placeCheckpointsRef.current) {
      if (!byId.has(item.id)) byId.set(item.id, item);
    }
    const ordered = Array.from(byId.values())
      .sort((a, b) => {
        if (a.pathIndex !== b.pathIndex) return a.pathIndex - b.pathIndex;
        return a.distanceFromStartKm - b.distanceFromStartKm;
      })
      .slice(0, MAX_ROUTE_CHECKPOINTS)
      .map<RouteCheckpoint>((item, idx) => ({
        id: item.id,
        name: item.name,
        typeKey: item.typeKey,
        location: item.location,
        distanceFromStartKm: item.distanceFromStartKm,
        orderIndex: idx + 1,
      }));
    onCheckpointsChangeRef.current?.(ordered);
  };

  // Discover real Google Places (New) landmarks once per route key when placesLib is ready
  useEffect(() => {
    if (!routeSnapshot || !placesLib?.Place?.searchNearby) return;
    if (lastPlacesKeyRef.current === routeSnapshot.key) return;
    lastPlacesKeyRef.current = routeSnapshot.key;

    let cancelled = false;
    const {
      key,
      originLat: oLat,
      originLng: oLng,
      destLat: dLat,
      destLng: dLng,
      distanceKm,
      path,
    } = routeSnapshot;
    const originLit = { lat: oLat, lng: oLng };
    const destLit = { lat: dLat, lng: dLng };
    const samples = sampleRouteMidpoints(path, originLit, destLit, distanceKm);
    if (samples.length === 0) return;

    Promise.allSettled(
      samples.map((center) =>
        placesLib.Place.searchNearby({
          fields: ['id', 'displayName', 'location', 'primaryType'],
          locationRestriction: { center, radius: 350 },
          includedPrimaryTypes: LANDMARK_PRIMARY_TYPES,
          maxResultCount: 3,
          rankPreference: 'DISTANCE',
          language: lang,
          region: 'KE',
          internalUsageAttributionIds: ['gmp_mcp_codeassist_v1_aistudio'],
        })
      )
    ).then((results) => {
      if (cancelled || lastPlacesKeyRef.current !== key) return;
      const refPath = path.length >= 2 ? path : [originLit, destLit];
      const found: typeof placeCheckpointsRef.current = [];
      const seen = new Set<string>();
      for (const res of results) {
        if (res.status !== 'fulfilled') continue;
        const places = res.value?.places ?? [];
        for (const place of places) {
          const loc = toPointLiteral(place.location);
          const displayName = place.displayName?.trim();
          const placeId = place.id?.trim();
          if (!loc || !displayName || !placeId) continue;
          const id = `place-${placeId}`;
          if (seen.has(id)) continue;
          const dStart = calculateDistanceKm(oLat, oLng, loc.lat, loc.lng);
          const dEnd = calculateDistanceKm(dLat, dLng, loc.lat, loc.lng);
          if (
            dStart <= CHECKPOINT_ENDPOINT_BUFFER_KM ||
            dEnd <= CHECKPOINT_ENDPOINT_BUFFER_KM
          ) {
            continue;
          }
          const { index, distKm } = findClosestPathPoint(loc, refPath);
          if (distKm > CHECKPOINT_NEAR_ROUTE_KM) continue;
          seen.add(id);
          found.push({
            id,
            name: displayName,
            typeKey: KNOWN_CHECKPOINT_TYPE_KEYS.has(place.primaryType ?? '')
              ? (place.primaryType as string)
              : 'landmark',
            location: loc,
            distanceFromStartKm: dStart,
            pathIndex: index,
          });
        }
      }
      placeCheckpointsRef.current = found;
      emitMergedCheckpoints(key);
    });

    return () => {
      cancelled = true;
    };
  }, [placesLib, routeSnapshot, lang]);

  // Pan cleanly when a responder taps a turn-by-turn step
  const focusedLat = focusedStepLocation?.lat ?? null;
  const focusedLng = focusedStepLocation?.lng ?? null;
  useEffect(() => {
    if (!map || focusedLat === null || focusedLng === null) return;
    map.panTo({ lat: focusedLat, lng: focusedLng });
    const z = map.getZoom() ?? 14;
    if (z < 16) map.setZoom(16);
  }, [map, focusedLat, focusedLng]);

  // Pan cleanly when a responder taps a landmark checkpoint
  const checkpointLat = focusedCheckpointLocation?.lat ?? null;
  const checkpointLng = focusedCheckpointLocation?.lng ?? null;
  useEffect(() => {
    if (!map || checkpointLat === null || checkpointLng === null) return;
    map.panTo({ lat: checkpointLat, lng: checkpointLng });
    const z = map.getZoom() ?? 14;
    if (z < 16) map.setZoom(16);
  }, [map, checkpointLat, checkpointLng]);

  // Reframe entire shortest path on recenter tap
  useEffect(() => {
    if (!map || recenterSignal <= 0) return;
    if (lastBoundsRef.current) {
      map.fitBounds(lastBoundsRef.current, MAP_FIT_PADDING);
    } else {
      const bounds = new google.maps.LatLngBounds();
      bounds.extend({ lat: originLat, lng: originLng });
      bounds.extend({ lat: destLat, lng: destLng });
      map.fitBounds(bounds, MAP_FIT_PADDING);
    }
  }, [map, recenterSignal, originLat, originLng, destLat, destLng]);

  const oLatKey = originLat.toFixed(4);
  const oLngKey = originLng.toFixed(4);
  const dLatKey = destLat.toFixed(4);
  const dLngKey = destLng.toFixed(4);

  useEffect(() => {
    if (!map) return;

    const clearOverlays = () => {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
      if (fallbackLineRef.current) {
        fallbackLineRef.current.setMap(null);
        fallbackLineRef.current = null;
      }
    };

    const fitPins = () => {
      const bounds = new google.maps.LatLngBounds();
      bounds.extend({ lat: originLat, lng: originLng });
      bounds.extend({ lat: destLat, lng: destLng });
      lastBoundsRef.current = bounds;
      map.fitBounds(bounds, MAP_FIT_PADDING);
    };

    const drawDirectFallback = () => {
      clearOverlays();
      fallbackLineRef.current = new google.maps.Polyline({
        path: [
          { lat: originLat, lng: originLng },
          { lat: destLat, lng: destLng },
        ],
        geodesic: true,
        strokeColor: '#16843B',
        strokeOpacity: 0,
        icons: [
          {
            icon: {
              path: 'M 0,-1 0,1',
              strokeOpacity: 0.85,
              scale: 3,
              strokeColor: '#16843B',
            },
            offset: '0',
            repeat: '12px',
          },
        ],
        map,
      });
      fitPins();
    };

    if (!lastFetchedRef.current || lastFetchedRef.current.incidentId !== incidentId) {
      fitPins();
    }

    if (!routesLib) return;

    const requestKey = `${incidentId}:${lang}:${oLatKey},${oLngKey}->${dLatKey},${dLngKey}:r${refreshTick}`;

    // Skip re-fetching if same incident hasn't changed meaningfully or previously failed
    if (lastFetchedRef.current) {
      const prev = lastFetchedRef.current;
      const baseSameRoute =
        prev.incidentId === incidentId &&
        Math.abs(prev.destLat - destLat) < 0.0002 &&
        Math.abs(prev.destLng - destLng) < 0.0002;

      if (prev.key === requestKey) {
        polylinesRef.current.forEach((p) => {
          if (p.getMap() !== map) p.setMap(map);
        });
        return;
      }

      if (baseSameRoute) {
        // Never auto-retry failed requests for the exact same route coords
        const movedKm = calculateDistanceKm(prev.lat, prev.lng, originLat, originLng);
        const elapsedMs = Date.now() - prev.at;
        if (prev.failed && movedKm < REROUTE_MOVE_THRESHOLD_KM) {
          return;
        }
        const allowTrafficRefresh = !prev.failed && elapsedMs >= TRAFFIC_REFRESH_MS;
        if (!allowTrafficRefresh && (movedKm < REROUTE_MOVE_THRESHOLD_KM || elapsedMs < MIN_REROUTE_INTERVAL_MS)) {
          return;
        }
      }
    }

    let cancelled = false;
    const reusesInFlight = inFlightRef.current?.key === requestKey;
    let activePromise: ComputeRoutesPromise;

    const computeWithFallback = (): ComputeRoutesPromise => {
      const baseFields = [
        'path',
        'distanceMeters',
        'durationMillis',
        'viewport',
        'legs',
        'routeLabels',
      ];
      return routesLib.Route.computeRoutes({
        origin: { lat: originLat, lng: originLng },
        destination: { lat: destLat, lng: destLng },
        travelMode: 'DRIVING',
        routingPreference: 'TRAFFIC_AWARE_OPTIMAL',
        computeAlternativeRoutes: true,
        requestedReferenceRoutes: ['SHORTER_DISTANCE'],
        language: lang,
        region: 'KE',
        fields: baseFields,
      }).catch(() =>
        routesLib.Route.computeRoutes({
          origin: { lat: originLat, lng: originLng },
          destination: { lat: destLat, lng: destLng },
          travelMode: 'DRIVING',
          routingPreference: 'TRAFFIC_AWARE',
          computeAlternativeRoutes: true,
          language: lang,
          region: 'KE',
          fields: ['path', 'distanceMeters', 'durationMillis', 'viewport', 'legs'],
        })
      );
    };

    const isInitialForIncident =
      !lastFetchedRef.current || lastFetchedRef.current.incidentId !== incidentId;

    if (reusesInFlight && inFlightRef.current) {
      activePromise = inFlightRef.current.promise;
    } else {
      if (isInitialForIncident) {
        onRouteInfoRef.current?.({
          incidentId,
          status: 'loading',
          steps: [],
        });
      }
      activePromise = computeWithFallback();
      inFlightRef.current = { key: requestKey, promise: activePromise };
    }

    activePromise
      .then(({ routes }) => {
        if (cancelled) return;
        if (inFlightRef.current?.key === requestKey) {
          inFlightRef.current = null;
        }
        const now = Date.now();
        lastFetchedRef.current = {
          key: requestKey,
          incidentId,
          lat: originLat,
          lng: originLng,
          destLat,
          destLng,
          at: now,
          failed: false,
        };

        if (!routes || routes.length === 0) {
          drawDirectFallback();
          lastStageKeyRef.current = null;
          lastPlacesKeyRef.current = null;
          stageCheckpointsRef.current = [];
          placeCheckpointsRef.current = [];
          setRouteSnapshot(null);
          onCheckpointsChangeRef.current?.([]);
          onRouteInfoRef.current?.({
            incidentId,
            status: 'unavailable',
            steps: [],
          });
          return;
        }

        const { closest, others, savedKm } = pickClosestRoute(routes);
        clearOverlays();

        const created: google.maps.Polyline[] = [];

        others.forEach((alt) => {
          alt.createPolylines().forEach((polyline: google.maps.Polyline) => {
            polyline.setOptions({
              strokeColor: '#94A3B8',
              strokeOpacity: 0.5,
              strokeWeight: 3.5,
              zIndex: 1,
            });
            polyline.setMap(map);
            created.push(polyline);
          });
        });

        closest.createPolylines().forEach((polyline: google.maps.Polyline) => {
          polyline.setOptions({
            strokeColor: '#FFFFFF',
            strokeOpacity: 0.96,
            strokeWeight: 10,
            zIndex: 5,
          });
          polyline.setMap(map);
          created.push(polyline);
        });

        closest.createPolylines().forEach((polyline: google.maps.Polyline) => {
          polyline.setOptions({
            strokeColor: '#16843B',
            strokeOpacity: 1.0,
            strokeWeight: 6,
            zIndex: 10,
          });
          polyline.setMap(map);
          created.push(polyline);
        });

        polylinesRef.current = created;

        if (closest.viewport) {
          lastBoundsRef.current = closest.viewport;
          if (isInitialForIncident) {
            map.fitBounds(closest.viewport, MAP_FIT_PADDING);
          }
        } else if (isInitialForIncident) {
          fitPins();
        }

        const distanceKm =
          typeof closest.distanceMeters === 'number' &&
          Number.isFinite(closest.distanceMeters)
            ? closest.distanceMeters / 1000
            : undefined;
        const durationMillis =
          typeof closest.durationMillis === 'number' &&
          Number.isFinite(closest.durationMillis) &&
          closest.durationMillis >= 0
            ? closest.durationMillis
            : undefined;
        const durationMinutes =
          durationMillis !== undefined
            ? Math.max(1, Math.ceil(durationMillis / 60000))
            : undefined;

        onRouteInfoRef.current?.({
          incidentId,
          status: 'ready',
          distanceKm,
          durationMillis,
          durationMinutes,
          savedKm: savedKm >= 0.1 ? savedKm : undefined,
          computedAt: now,
          steps: extractRouteSteps(closest),
        });

        // Discover real stage checkpoints & snapshot path once per route (never on 60s ETA ticks)
        const checkpointsKey = `${incidentId}:${lang}:${oLatKey},${oLngKey}->${dLatKey},${dLngKey}`;
        if (lastStageKeyRef.current !== checkpointsKey) {
          lastStageKeyRef.current = checkpointsKey;
          placeCheckpointsRef.current = [];
          const originLit = { lat: originLat, lng: originLng };
          const destLit = { lat: destLat, lng: destLng };
          const routePath = extractRoutePath(closest);
          const effectiveDistKm =
            distanceKm ??
            calculateDistanceKm(originLat, originLng, destLat, destLng);
          const refPath = routePath.length >= 2 ? routePath : [originLit, destLit];

          const stageCandidates: typeof stageCheckpointsRef.current = [];
          const seenStages = new Set<string>();
          const chairmen = stageChairmenRef.current ?? [];
          for (const chair of chairmen) {
            const stageName = chair.stage?.trim();
            if (!stageName) continue;
            if (!Number.isFinite(chair.lat) || !Number.isFinite(chair.lng)) continue;
            const id = `stage-${chair.id}`;
            if (seenStages.has(id)) continue;
            const dStart = calculateDistanceKm(originLat, originLng, chair.lat, chair.lng);
            const dEnd = calculateDistanceKm(destLat, destLng, chair.lat, chair.lng);
            if (
              dStart <= CHECKPOINT_ENDPOINT_BUFFER_KM ||
              dEnd <= CHECKPOINT_ENDPOINT_BUFFER_KM
            ) {
              continue;
            }
            const { index, distKm } = findClosestPathPoint(
              { lat: chair.lat, lng: chair.lng },
              refPath
            );
            if (distKm > CHECKPOINT_NEAR_ROUTE_KM) continue;
            seenStages.add(id);
            stageCandidates.push({
              id,
              name: stageName,
              typeKey: 'stage',
              location: { lat: chair.lat, lng: chair.lng },
              distanceFromStartKm: dStart,
              pathIndex: index,
            });
          }

          stageCheckpointsRef.current = stageCandidates;
          emitMergedCheckpoints(checkpointsKey);
          setRouteSnapshot({
            key: checkpointsKey,
            originLat,
            originLng,
            destLat,
            destLng,
            distanceKm: effectiveDistKm,
            path: routePath,
          });
        }
      })
      .catch(() => {
        if (cancelled) return;
        if (inFlightRef.current?.key === requestKey) {
          inFlightRef.current = null;
        }
        lastFetchedRef.current = {
          key: requestKey,
          incidentId,
          lat: originLat,
          lng: originLng,
          destLat,
          destLng,
          at: Date.now(),
          failed: true,
        };
        drawDirectFallback();
        lastStageKeyRef.current = null;
        lastPlacesKeyRef.current = null;
        stageCheckpointsRef.current = [];
        placeCheckpointsRef.current = [];
        setRouteSnapshot(null);
        onCheckpointsChangeRef.current?.([]);
        onRouteInfoRef.current?.({
          incidentId,
          status: 'unavailable',
          steps: [],
        });
      });

    return () => {
      cancelled = true;
    };
  }, [
    map,
    routesLib,
    incidentId,
    lang,
    oLatKey,
    oLngKey,
    dLatKey,
    dLngKey,
    originLat,
    originLng,
    destLat,
    destLng,
    refreshTick,
  ]);

  useEffect(() => {
    return () => {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
      if (fallbackLineRef.current) {
        fallbackLineRef.current.setMap(null);
        fallbackLineRef.current = null;
      }
    };
  }, []);

  return null;
};

const AlertMarkerWithInfoWindow: React.FC<{
  incident: VisibleIncident;
  dict: Translations;
  lang: Language;
  userLat: number;
  userLng: number;
  isSelected: boolean;
  onSelect: () => void;
  onClose: () => void;
}> = ({ incident, dict, lang, userLat, userLng, isSelected, onSelect, onClose }) => {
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
        <InfoWindow anchor={marker} onCloseClick={onClose} maxWidth={230}>
          <div className="text-boda-ink space-y-1 py-0.5 pr-1 font-sans">
            <p className="text-[14px] font-bold">
              {dict.awayLabel(incident.distanceKm.toFixed(1))}
              {ageText ? (
                <span className="font-normal text-boda-muted"> · {ageText}</span>
              ) : null}
            </p>
            <p
              className={`text-[12px] font-semibold ${
                comingCount > 0 ? 'text-[#16843B]' : 'text-boda-muted'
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
              <p className="text-[12px] text-boda-muted">{incident.stage}</p>
            )}
            {incident.voiceNoteDataUrl && (
              <p className="text-[12px] font-semibold text-boda-ink">
                {dict.voiceNoteAttachedShort}
              </p>
            )}
            <a
              href={getGoogleMapsDirectionsUrl(
                incident.lat,
                incident.lng,
                userLat,
                userLng
              )}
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

const CheckpointMarkerWithInfoWindow: React.FC<{
  checkpoint: RouteCheckpoint;
  dict: Translations;
  isSelected: boolean;
  onSelect: () => void;
  onClose: () => void;
}> = ({ checkpoint, dict, isSelected, onSelect, onClose }) => {
  const [markerRef, marker] = useAdvancedMarkerRef();
  const typeLabel =
    dict.checkpointTypes[checkpoint.typeKey] ?? dict.checkpointTypes.landmark;

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={checkpoint.location}
        onClick={onSelect}
        zIndex={isSelected ? 850 : 250}
        title={`${checkpoint.orderIndex}. ${checkpoint.name}`}
      >
        <div
          className={`flex items-center justify-center rounded-full border-2 border-white font-bold text-white shadow-md transition-transform tabular-nums ${
            isSelected
              ? 'size-8 bg-[#B45309] scale-110 ring-2 ring-[#F59E0B]/60 text-[13px]'
              : 'size-6 bg-[#D97706] text-[11px] hover:scale-105'
          }`}
        >
          {checkpoint.orderIndex}
        </div>
      </AdvancedMarker>

      {isSelected && marker && (
        <InfoWindow anchor={marker} onCloseClick={onClose} maxWidth={220}>
          <div className="text-boda-ink space-y-0.5 py-0.5 pr-1 font-sans">
            <p className="text-[11px] font-bold uppercase tracking-wide text-[#B45309]">
              {checkpoint.orderIndex}. {typeLabel}
            </p>
            <p className="text-[14px] font-bold leading-snug">{checkpoint.name}</p>
            <p className="text-[12px] text-boda-muted tabular-nums">
              {dict.checkpointFromYou(checkpoint.distanceFromStartKm.toFixed(1))}
            </p>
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
  onRouteInfo,
  focusedStepLocation,
  stageChairmen,
  checkpoints = [],
  focusedCheckpointId = null,
  onSelectCheckpoint,
  onCheckpointsChange,
  heightClassName = 'h-[390px]',
  edgeToEdge = false,
  topOverlay,
}) => {
  const status = useApiLoadingStatus();
  const [recenterCount, setRecenterCount] = useState(0);
  const [refreshTick, setRefreshTick] = useState(0);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [localRouteInfo, setLocalRouteInfo] = useState<RouteInfoState | null>(null);

  // Refresh live traffic ETA every 60s when visible
  useEffect(() => {
    const id = window.setInterval(() => {
      if (!document.hidden) {
        setRefreshTick((t) => t + 1);
      }
    }, TRAFFIC_REFRESH_MS);
    return () => window.clearInterval(id);
  }, []);

  // Keep arrival clock text fresh every 30s
  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  const handleRouteInfo = (info: RouteInfoState | null) => {
    setLocalRouteInfo(info);
    onRouteInfo?.(info);
  };

  const frameClass = edgeToEdge
    ? `relative ${heightClassName} w-full overflow-hidden bg-[#EAECEF] dark:bg-[#1B2026]`
    : `relative ${heightClassName} w-full rounded-2xl overflow-hidden border border-[#E5E7EB] dark:border-[#2A3038] bg-[#EAECEF] dark:bg-[#1B2026]`;

  if (
    status === APILoadingStatus.FAILED ||
    status === APILoadingStatus.AUTH_FAILURE
  ) {
    return (
      <div
        className={`${frameClass} flex flex-col items-center justify-center text-center px-6`}
      >
        {topOverlay && (
          <div className="pointer-events-none absolute inset-x-0 top-0 z-20 p-4">
            <div className="pointer-events-auto">{topOverlay}</div>
          </div>
        )}
        <p className="text-[16px] font-bold text-boda-ink dark:text-boda-ink-light">
          {dict.mapUnavailableTitle}
        </p>
        <p className="text-[14px] text-boda-muted dark:text-boda-muted-light mt-1">
          {dict.mapUnavailableSubtext}
        </p>
      </div>
    );
  }

  const selectedIncident =
    incidents.find((i) => i.id === selectedIncidentId) ?? incidents[0] ?? null;
  const activeEta =
    localRouteInfo && localRouteInfo.incidentId === selectedIncident?.id
      ? localRouteInfo
      : null;

  const arrivalClock =
    activeEta?.status === 'ready' && typeof activeEta.durationMillis === 'number'
      ? formatEtaClockTime(
          activeEta.durationMillis,
          activeEta.computedAt ?? nowMs,
          lang
        )
      : null;

  return (
    <div className={frameClass}>
      <GoogleMap
        mapId={MAPS_MAP_ID}
        defaultCenter={{ lat: userLat, lng: userLng }}
        defaultZoom={13}
        gestureHandling="greedy"
        disableDefaultUI
        internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
        style={{ width: '100%', height: '100%' }}
      >
        <RadiusCircleOverlay userLat={userLat} userLng={userLng} />

        {selectedIncident && (
          <RescueRouteRenderer
            incidentId={selectedIncident.id}
            originLat={userLat}
            originLng={userLng}
            destLat={selectedIncident.lat}
            destLng={selectedIncident.lng}
            lang={lang}
            stageChairmen={stageChairmen}
            focusedStepLocation={focusedStepLocation}
            focusedCheckpointLocation={
              focusedCheckpointId
                ? checkpoints.find((c) => c.id === focusedCheckpointId)?.location ?? null
                : null
            }
            recenterSignal={recenterCount}
            refreshTick={refreshTick}
            onRouteInfo={handleRouteInfo}
            onCheckpointsChange={onCheckpointsChange}
          />
        )}

        {/* Responder live GPS location marker */}
        <AdvancedMarker
          position={{ lat: userLat, lng: userLng }}
          title={dict.yourLocationLabel}
          zIndex={150}
        >
          <div className="relative flex items-center justify-center">
            <span className="absolute w-10 h-10 rounded-full bg-[#15172B]/20 animate-pulse" />
            <div className="relative w-4 h-4 rounded-full bg-[#15172B] border-[3px] border-white shadow-md" />
          </div>
        </AdvancedMarker>

        {/* Focused turn-by-turn maneuver junction marker */}
        {focusedStepLocation && (
          <AdvancedMarker
            position={focusedStepLocation}
            zIndex={900}
            title={dict.nextTurnLabel}
          >
            <div className="w-5 h-5 rounded-full bg-[#16843B] border-[3px] border-white shadow-md" />
          </AdvancedMarker>
        )}

        {/* Route stage & landmark checkpoints */}
        {selectedIncident &&
          checkpoints.map((cp) => (
            <CheckpointMarkerWithInfoWindow
              key={cp.id}
              checkpoint={cp}
              dict={dict}
              isSelected={focusedCheckpointId === cp.id}
              onSelect={() => onSelectCheckpoint?.(cp.id)}
              onClose={() => onSelectCheckpoint?.(null)}
            />
          ))}

        {/* Incoming SOS alert pins */}
        {incidents.map((inc) => (
          <AlertMarkerWithInfoWindow
            key={inc.id}
            incident={inc}
            dict={dict}
            lang={lang}
            userLat={userLat}
            userLng={userLng}
            isSelected={selectedIncident?.id === inc.id}
            onSelect={() => onSelectIncident(inc.id)}
            onClose={() => onSelectIncident(null)}
          />
        ))}
      </GoogleMap>

      {/* Top Floating Controls / Next-Turn Guidance */}
      {topOverlay && (
        <div className="pointer-events-none absolute inset-x-0 top-0 z-20 p-3.5">
          <div className="pointer-events-auto">{topOverlay}</div>
        </div>
      )}

      {/* Floating Live ETA Badge (bottom-left above sheet overlap) */}
      {selectedIncident && (
        <div
          aria-live="polite"
          className="absolute bottom-9 left-4 z-20 max-w-[74%] rounded-2xl bg-[#15172B]/94 backdrop-blur-md text-white px-3.5 py-2.5 shadow-lg border border-white/10"
        >
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#4ADE80]">
            <span className="relative flex size-2">
              <span className="absolute inline-flex h-full w-full rounded-full bg-[#4ADE80] opacity-75 animate-ping" />
              <span className="relative inline-flex rounded-full size-2 bg-[#4ADE80]" />
            </span>
            <span>{dict.etaLiveLabel}</span>
            {activeEta?.savedKm && (
              <span className="text-white/75 normal-case tracking-normal font-medium">
                · {dict.savedKmLabel(activeEta.savedKm.toFixed(1))}
              </span>
            )}
          </div>

          {activeEta?.status === 'ready' &&
          typeof activeEta.durationMinutes === 'number' ? (
            <div className="mt-0.5 flex items-baseline gap-2 flex-wrap">
              <span className="text-[22px] font-bold leading-none tabular-nums tracking-tight">
                {dict.etaMinutesShort(activeEta.durationMinutes)}
              </span>
              {typeof activeEta.distanceKm === 'number' && (
                <span className="text-[13px] font-semibold text-white/85 tabular-nums">
                  {activeEta.distanceKm.toFixed(1)} km
                </span>
              )}
              {arrivalClock && (
                <span className="text-[12px] font-medium text-white/70 tabular-nums">
                  · {dict.etaArrivalTimeLabel(arrivalClock)}
                </span>
              )}
            </div>
          ) : activeEta?.status === 'unavailable' ? (
            <div className="mt-0.5 flex items-baseline gap-2">
              <span className="text-[18px] font-bold leading-tight tabular-nums">
                {selectedIncident.distanceKm.toFixed(1)} km
              </span>
              <span className="text-[12px] font-medium text-white/70">
                {dict.closestPathBadge}
              </span>
            </div>
          ) : (
            <div className="mt-0.5 flex items-baseline gap-2">
              <span className="text-[15px] font-semibold text-white/90">
                {dict.etaCalculating}
              </span>
            </div>
          )}
        </div>
      )}

      {/* Floating Fit Route Button (bottom-right above sheet overlap) */}
      {selectedIncident && (
        <button
          type="button"
          onClick={() => setRecenterCount((c) => c + 1)}
          aria-label={dict.recenterRouteLabel}
          title={dict.recenterRouteLabel}
          className="absolute bottom-9 right-4 z-20 size-12 rounded-full bg-white/95 dark:bg-[#16191D]/95 text-boda-ink dark:text-boda-ink-light border border-black/10 dark:border-white/15 shadow-lg grid place-items-center hover:bg-white dark:hover:bg-[#16191D] active:scale-95 transition-all"
        >
          <LocateFixed className="w-5 h-5 text-[#16843B]" />
        </button>
      )}
    </div>
  );
};

export const NearbyAlertsMap: React.FC<NearbyAlertsMapProps> = (props) => {
  const heightClassName = props.heightClassName ?? 'h-[390px]';
  const fallbackClass = props.edgeToEdge
    ? `relative ${heightClassName} w-full bg-boda-surface dark:bg-boda-surface-dark flex flex-col items-center justify-center text-center px-6`
    : `relative ${heightClassName} w-full rounded-2xl border border-[#E5E7EB] dark:border-[#2A3038] bg-boda-surface dark:bg-boda-surface-dark flex flex-col items-center justify-center text-center px-6`;

  if (!MAPS_API_KEY) {
    return (
      <div className={fallbackClass}>
        {props.topOverlay && (
          <div className="pointer-events-none absolute inset-x-0 top-0 z-20 p-3.5">
            <div className="pointer-events-auto">{props.topOverlay}</div>
          </div>
        )}
        <p className="text-[16px] font-bold text-boda-ink dark:text-boda-ink-light">
          {props.dict.mapUnavailableTitle}
        </p>
        <p className="text-[14px] text-boda-muted dark:text-boda-muted-light mt-1">
          {props.dict.mapUnavailableSubtext}
        </p>
      </div>
    );
  }

  return (
    <APIProvider
      apiKey={MAPS_API_KEY}
      libraries={['marker', 'routes', 'places']}
      language={props.lang}
      region="KE"
    >
      <MapInner {...props} />
    </APIProvider>
  );
};
