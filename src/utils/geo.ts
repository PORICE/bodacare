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

export const RUIRU_DEFAULT_COORDS = {
  lat: -1.1477,
  lng: 36.9607,
};

export const RUIRU_STAGE_PRESETS = [
  'Ruiru Main Stage',
  'Ruiru Bypass Stage',
  'Kihunguro Stage',
  'Membley Stage',
  'Kimbo / Toll Stage',
  'Tatu City Junction Stage',
  'Gitothua Stage',
  'Mugutha Stage',
] as const;

export const RUIRU_STAGE_COORDS: Record<string, { lat: number; lng: number }> = {
  'Ruiru Main Stage': { lat: -1.1477, lng: 36.9607 },
  'Ruiru Bypass Stage': { lat: -1.1502, lng: 36.9732 },
  'Kihunguro Stage': { lat: -1.1618, lng: 36.9522 },
  'Membley Stage': { lat: -1.1643, lng: 36.9384 },
  'Kimbo / Toll Stage': { lat: -1.1325, lng: 36.9746 },
  'Tatu City Junction Stage': { lat: -1.1271, lng: 36.9462 },
  'Gitothua Stage': { lat: -1.1422, lng: 36.9815 },
  'Mugutha Stage': { lat: -1.1268, lng: 36.9608 },
};

export function resolveStageFallbackCoords(
  stage?: string
): { lat: number; lng: number; matchedStage: string | null } {
  const trimmed = stage?.trim();
  if (trimmed && RUIRU_STAGE_COORDS[trimmed]) {
    return { ...RUIRU_STAGE_COORDS[trimmed], matchedStage: trimmed };
  }
  return { ...RUIRU_DEFAULT_COORDS, matchedStage: null };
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

export function getGoogleMapsDirectionsUrl(lat: number, lng: number): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
    `${lat},${lng}`
  )}`;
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
