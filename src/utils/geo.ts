export const MAX_RADIUS_KM = 5.0;
export const MAX_LOCATION_AGE_MS = 5 * 60 * 1000;
export const MAX_ACCURACY_METERS = 250;
export const INCIDENT_EXPIRY_MS = 2 * 60 * 60 * 1000; // 2 hours

export function isIncidentExpired(
  createdAtIso?: string,
  nowMs: number = Date.now()
): boolean {
  if (!createdAtIso) return false;
  const createdMs = new Date(createdAtIso).getTime();
  if (Number.isNaN(createdMs)) return false;
  return nowMs - createdMs >= INCIDENT_EXPIRY_MS;
}

export function formatAlertAge(
  createdAtIso: string | undefined,
  lang: 'en' | 'sw',
  nowMs: number = Date.now()
): string {
  if (!createdAtIso) return '';
  const createdMs = new Date(createdAtIso).getTime();
  if (Number.isNaN(createdMs)) return '';
  const diffMin = Math.max(0, Math.floor((nowMs - createdMs) / 60000));
  if (diffMin < 1) {
    return lang === 'sw' ? 'Sasa hivi' : 'Just now';
  }
  if (diffMin < 60) {
    return lang === 'sw' ? `Dak ${diffMin}` : `${diffMin}m ago`;
  }
  const hours = Math.floor(diffMin / 60);
  const mins = diffMin % 60;
  if (lang === 'sw') {
    return mins > 0 ? `Saa ${hours} dak ${mins}` : `Saa ${hours}`;
  }
  return mins > 0 ? `${hours}h ${mins}m ago` : `${hours}h ago`;
}

export const KENYA_DEFAULT_COORDS = {
  lat: -1.2921,
  lng: 36.8219,
};

export const KENYA_STAGE_PRESETS = [
  'Nairobi CBD Stage',
  'Westlands Stage',
  'Kasarani Stage',
  'Ruiru Stage',
  'Thika Stage',
  'Mombasa CBD Stage',
  'Kisumu Central Stage',
  'Nakuru CBD Stage',
  'Eldoret CBD Stage',
  'Machakos Stage',
  'Nyeri Stage',
  'Meru Stage',
] as const;

export const KENYA_STAGE_COORDS: Record<string, { lat: number; lng: number }> = {
  'Nairobi CBD Stage': { lat: -1.2864, lng: 36.8172 },
  'Westlands Stage': { lat: -1.2673, lng: 36.8111 },
  'Kasarani Stage': { lat: -1.2216, lng: 36.8984 },
  'Ruiru Stage': { lat: -1.1477, lng: 36.9607 },
  'Thika Stage': { lat: -1.0332, lng: 37.0693 },
  'Mombasa CBD Stage': { lat: -4.0435, lng: 39.6682 },
  'Kisumu Central Stage': { lat: -0.0917, lng: 34.768 },
  'Nakuru CBD Stage': { lat: -0.3031, lng: 36.08 },
  'Eldoret CBD Stage': { lat: 0.5143, lng: 35.2698 },
  'Machakos Stage': { lat: -1.5177, lng: 37.2634 },
  'Nyeri Stage': { lat: -0.4167, lng: 36.95 },
  'Meru Stage': { lat: 0.0463, lng: 37.6559 },
};

export function resolveStageFallbackCoords(
  stage?: string
): { lat: number; lng: number; matchedStage: string | null } {
  const trimmed = stage?.trim();
  if (trimmed && KENYA_STAGE_COORDS[trimmed]) {
    return { ...KENYA_STAGE_COORDS[trimmed], matchedStage: trimmed };
  }
  return { ...KENYA_DEFAULT_COORDS, matchedStage: null };
}

export interface StageChairmanContact {
  id: string;
  name: string;
  phone: string;
  stage?: string;
  lat: number;
  lng: number;
  distanceKm?: number;
}

export const CHAIRMAN_NOMINATIONS_REQUIRED = 20;

export const KENYA_BIKE_COLORS = [
  'Black',
  'Red',
  'Blue',
  'White',
  'Silver',
  'Green',
  'Yellow',
  'Orange',
  'Maroon',
  'Grey',
] as const;

export function normalizeBikePlate(raw: string): string {
  return raw
    .toUpperCase()
    .replace(/[^A-Z0-9\s-]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 20);
}

/**
 * Accepts Kenyan motorcycle plates such as "KMCA 123A", "KMDT 456B", "KMFG 012Z"
 * or general alphanumeric plates (5-14 non-space characters) so riders across Kenya
 * can register reliably.
 */
export function isValidBikePlate(raw: string): boolean {
  const compact = normalizeBikePlate(raw).replace(/[\s-]/g, '');
  if (compact.length < 5 || compact.length > 12) return false;
  return /^[A-Z0-9]+$/.test(compact) && /[A-Z]/.test(compact) && /[0-9]/.test(compact);
}

export function formatBikeSummary(
  plate?: string | null,
  color?: string | null,
  model?: string | null
): string {
  const parts = [
    plate?.trim() || null,
    color?.trim() || null,
    model?.trim() || null,
  ].filter(Boolean);
  return parts.join(' · ');
}

/**
 * Straight-line Haversine distance in kilometers.
 * Includes exactly 5.00 km (<= 5.00).
 */
export function calculateDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371; // Earth's radius in km
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 100) / 100;
}

export function isWithinAlertRadius(distanceKm: number): boolean {
  return distanceKm <= MAX_RADIUS_KM;
}

export function isLocationEligible(
  updatedAtIso?: string,
  accuracyMeters?: number
): boolean {
  if (typeof accuracyMeters === 'number' && accuracyMeters > MAX_ACCURACY_METERS) {
    return false;
  }
  if (!updatedAtIso) return true;
  const ageMs = Date.now() - new Date(updatedAtIso).getTime();
  return ageMs <= MAX_LOCATION_AGE_MS;
}

export function getGoogleMapsDirectionsUrl(
  lat: number,
  lng: number,
  originLat?: number,
  originLng?: number
): string {
  const params = new URLSearchParams({
    api: '1',
    destination: `${lat},${lng}`,
    travelmode: 'driving',
  });
  if (
    typeof originLat === 'number' &&
    typeof originLng === 'number' &&
    Number.isFinite(originLat) &&
    Number.isFinite(originLng)
  ) {
    params.set('origin', `${originLat},${originLng}`);
  }
  return `https://www.google.com/maps/dir/?${params.toString()}`;
}

export function getGoogleMapsPinUrl(lat: number, lng: number): string {
  return `https://maps.google.com/?q=${encodeURIComponent(`${lat},${lng}`)}`;
}

export function formatTelHref(phone: string): string {
  const cleaned = phone.replace(/[^\d+]/g, '');
  return `tel:${cleaned}`;
}

export function formatSmsHref(phone: string, body: string): string {
  const cleaned = phone.replace(/[^\d+]/g, '');
  return `sms:${cleaned}?body=${encodeURIComponent(body)}`;
}

export function formatWhatsAppHref(phone: string, text: string): string {
  let digits = phone.replace(/[^\d]/g, '');
  if (digits.startsWith('0') && digits.length === 10) {
    digits = `254${digits.slice(1)}`;
  }
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

/**
 * Finds the registered stage chairman for the incident/user area:
 * 1. Exact stage match within 5 km (or with valid coordinates/phone)
 * 2. Nearest registered chairman within 5.00 km straight-line distance
 */
export function findLocalStageChairman(
  chairmen: StageChairmanContact[],
  targetLat: number,
  targetLng: number,
  targetStage?: string
): StageChairmanContact | null {
  const normalizedTargetStage = targetStage?.trim().toLowerCase() || '';

  const valid = chairmen
    .filter((c) => Boolean(c.phone && c.phone.replace(/[^\d]/g, '').length >= 6))
    .map((c) => {
      const hasCoords = typeof c.lat === 'number' && typeof c.lng === 'number';
      const distanceKm = hasCoords
        ? calculateDistanceKm(targetLat, targetLng, c.lat, c.lng)
        : MAX_RADIUS_KM;
      return { ...c, distanceKm };
    })
    .filter((c) => isWithinAlertRadius(c.distanceKm));

  if (valid.length === 0) return null;

  if (normalizedTargetStage) {
    const stageMatches = valid
      .filter(
        (c) => (c.stage?.trim().toLowerCase() || '') === normalizedTargetStage
      )
      .sort((a, b) => (a.distanceKm ?? 0) - (b.distanceKm ?? 0));
    if (stageMatches.length > 0) {
      return stageMatches[0];
    }
  }

  valid.sort((a, b) => (a.distanceKm ?? 0) - (b.distanceKm ?? 0));
  return valid[0];
}
