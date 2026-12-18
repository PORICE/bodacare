/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Bell, Bike, ChevronDown, ChevronRight, MessageSquare, Mic, Phone, Square, WifiOff } from 'lucide-react';
import {
  ConfirmationResult,
  User as FirebaseUser,
  RecaptchaVerifier,
  deleteUser,
  onAuthStateChanged,
  signInWithPhoneNumber,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  runTransaction,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  OperationType,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  testConnection,
} from './firebase';
import { Language, SosReason, translations } from './translations';
import {
  KENYA_DEFAULT_COORDS,
  MAX_LOCATION_AGE_MS,
  StageChairmanContact,
  calculateDistanceKm,
  findLocalStageChairman,
  formatAlertAge,
  formatBikeSummary,
  formatSmsHref,
  formatTelHref,
  formatWhatsAppHref,
  getGoogleMapsPinUrl,
  isIncidentExpired,
  isLocationEligible,
  isValidBikePlate,
  normalizeBikePlate,
  resolveStageFallbackCoords,
} from './utils/geo';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { useResponderLocations } from './hooks/useResponderLocations';
import { Header } from './components/Header';
import { LocationBanner } from './components/LocationBanner';
import { EmergencyCircle, EmergencyVisualState } from './components/EmergencyCircle';
import { ChairmanApplicationItem, SettingsView } from './components/SettingsView';
import { QuickSetupView } from './components/QuickSetupView';
import { IncidentItem, IncomingAlertsView } from './components/IncomingAlertsView';
import {
  EmergencyHistoryView,
  HistoryIncidentItem,
} from './components/EmergencyHistoryView';
import { ChairmanMetricsView } from './components/ChairmanMetricsView';
import { VoiceNotePlayer } from './components/VoiceNotePlayer';
import { WalkieTalkieView } from './components/WalkieTalkieView';
import { SosLocationPicker } from './components/SosLocationPicker';
import { HelperEta } from './components/HelperEta';
import { SosReadyScreen, SosTrackingStatus } from './components/SosScreens';
import {
  RecordedVoiceNote,
  useVoiceRecorder,
} from './hooks/useVoiceRecorder';
import { useWalkieTalkie } from './hooks/useWalkieTalkie';

type ViewMode =
  | 'sos'
  | 'settings'
  | 'alerts'
  | 'history'
  | 'metrics'
  | 'walkie';

const SOS_REASONS: SosReason[] = ['accident', 'security', 'medical', 'breakdown'];

function hasValidPhone(raw?: string | null): boolean {
  if (!raw) return false;
  return raw.replace(/[^\d]/g, '').length >= 9;
}

function normalizeKenyaE164Phone(raw: string): string | null {
  const cleaned = raw.trim().replace(/[\s\-()]/g, '');
  if (!cleaned) return null;
  if (cleaned.startsWith('+')) {
    const digits = cleaned.slice(1);
    return /^\d{9,15}$/.test(digits) ? `+${digits}` : null;
  }
  if (/^0[17]\d{8}$/.test(cleaned)) {
    return `+254${cleaned.slice(1)}`;
  }
  if (/^254\d{9}$/.test(cleaned)) {
    return `+${cleaned}`;
  }
  if (/^[17]\d{8}$/.test(cleaned)) {
    return `+254${cleaned}`;
  }
  return null;
}

const STORAGE_LANG_KEY = 'bodacare_lang';
const STORAGE_THEME_KEY = 'bodacare_dark';

export default function App() {
  const [lang, setLang] = useState<Language>(() => {
    const saved = localStorage.getItem(STORAGE_LANG_KEY);
    return saved === 'sw' ? 'sw' : 'en';
  });
  const [isDark, setIsDark] = useState<boolean>(() => {
    return localStorage.getItem(STORAGE_THEME_KEY) === 'true';
  });

  const dict = translations[lang];

  // Sync dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem(STORAGE_THEME_KEY, String(isDark));
  }, [isDark]);

  // Persist language choice
  useEffect(() => {
    localStorage.setItem(STORAGE_LANG_KEY, lang);
    document.documentElement.lang = lang;
  }, [lang]);

  // Auth & Profile State
  const [authReady, setAuthReady] = useState(false);
  const [authUser, setAuthUser] = useState<FirebaseUser | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [userProfile, setUserProfile] = useState<any>(null);

  // Navigation Mode
  const [viewMode, setViewMode] = useState<ViewMode>('sos');
  const [alertsReturnTo, setAlertsReturnTo] = useState<'sos' | 'settings'>('sos');
  const openAlerts = (from: 'sos' | 'settings') => {
    setAlertsReturnTo(from);
    setViewMode('alerts');
  };
  const [walkieReturnTo, setWalkieReturnTo] = useState<'sos' | 'settings'>('settings');
  const openWalkieTalkie = (from: 'sos' | 'settings') => {
    setWalkieReturnTo(from);
    setViewMode('walkie');
  };
  // Rider Profile Form State
  const [profileExistsInDb, setProfileExistsInDb] = useState(false);
  const profileExistsInDbRef = useRef(false);
  profileExistsInDbRef.current = profileExistsInDb;

  const [nameInput, setNameInput] = useState('');
  const [phoneInput, setPhoneInput] = useState('');
  const [stageInput, setStageInput] = useState('');
  const [bikePlateInput, setBikePlateInput] = useState('');
  const [bikeColorInput, setBikeColorInput] = useState('');
  const [bikeModelInput, setBikeModelInput] = useState('');
  const [trustedPhone, setTrustedPhone] = useState('');
  const [isAvailable, setIsAvailable] = useState(true);
  const [isChairman, setIsChairman] = useState(false);

  // Phone Auth (SMS OTP) State
  const [phoneAuthOpen, setPhoneAuthOpen] = useState(false);
  const [authPhoneInput, setAuthPhoneInput] = useState('');
  const [authCodeInput, setAuthCodeInput] = useState('');
  const [authPhoneSending, setAuthPhoneSending] = useState(false);
  const [authPhoneVerifying, setAuthPhoneVerifying] = useState(false);
  const [authConfirmation, setAuthConfirmation] = useState<ConfirmationResult | null>(null);
  const recaptchaVerifierRef = useRef<RecaptchaVerifier | null>(null);

  // Registered Stage Chairmen & 20-Nomination Election State
  const [registeredChairmen, setRegisteredChairmen] = useState<StageChairmanContact[]>([]);
  const [myChairmanApplication, setMyChairmanApplication] =
    useState<ChairmanApplicationItem | null>(null);
  const [stageCandidates, setStageCandidates] = useState<ChairmanApplicationItem[]>([]);
  const [nominatedCandidateIds, setNominatedCandidateIds] = useState<Record<string, boolean>>({});

  // Rider Geo State
  const [coords, setCoords] = useState<{ lat: number; lng: number }>(
    KENYA_DEFAULT_COORDS
  );
  const [gpsStatus, setGpsStatus] = useState<'checking' | 'live' | 'unavailable'>(
    'checking'
  );
  const lastGpsPushRef = useRef<number>(0);

  // Online Connectivity State
  const isOnline = useOnlineStatus();

  // Active SOS State
  const [activeIncident, setActiveIncident] = useState<IncidentItem | null>(null);
  const [responses, setResponses] = useState<any[]>([]);
  const [sendStatus, setSendStatus] = useState<
    'idle' | 'sending' | 'needs_location' | 'sent' | 'failed' | 'unconfirmed' | 'ended'
  >('idle');
  const [showPinPicker, setShowPinPicker] = useState(false);
  const [trustedSmsState, setTrustedSmsState] = useState<'none' | 'sent' | 'failed'>(
    'none'
  );
  const pendingIncidentIdRef = useRef<string | null>(null);
  const sendStatusRef = useRef(sendStatus);
  sendStatusRef.current = sendStatus;
  const activeIncidentIdRef = useRef<string | null>(null);
  activeIncidentIdRef.current = activeIncident?.id ?? null;

  // Responder Nearby Alerts & Live Eligible Helpers State
  const [activeIncidentsList, setActiveIncidentsList] = useState<IncidentItem[]>([]);
  const [availableHelpersList, setAvailableHelpersList] = useState<
    Array<{
      id: string;
      lat: number;
      lng: number;
      updatedAt?: string;
      accuracy?: number;
    }>
  >([]);
  const [myResponsesByIncident, setMyResponsesByIncident] = useState<
    Record<string, 'coming' | 'cant_help' | undefined>
  >({});
  const [notificationPermission, setNotificationPermission] = useState<
    NotificationPermission | 'unsupported'
  >(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      return 'unsupported';
    }
    return Notification.permission;
  });
  const seenIncomingIdsRef = useRef<Set<string>>(new Set());
  const initialIncidentsLoadedRef = useRef(false);

  // Emergency History State
  const [historyItems, setHistoryItems] = useState<HistoryIncidentItem[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState(false);

  // Stage Chairman Pilot Metrics State
  const [metricsItems, setMetricsItems] = useState<HistoryIncidentItem[]>([]);
  const [metricsLoading, setMetricsLoading] = useState(false);
  const [metricsError, setMetricsError] = useState(false);

  // Alert Age Tick & 2-Hour Auto-Expiry State
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [autoExpiredNotice, setAutoExpiredNotice] = useState(false);
  const autoExpiringIdsRef = useRef<Set<string>>(new Set());

  const handleVoiceNoteRecorded = (note: RecordedVoiceNote) => {
    const targetId = activeIncidentIdRef.current;
    if (!targetId) return;
    setActiveIncident((prev) =>
      prev && prev.id === targetId
        ? {
            ...prev,
            voiceNoteDataUrl: note.dataUrl,
            voiceNoteDurationSec: note.durationSec,
          }
        : prev
    );
    updateDoc(doc(db, 'incidents', targetId), {
      voiceNoteDataUrl: note.dataUrl,
      voiceNoteDurationSec: note.durationSec,
      updatedAt: new Date().toISOString(),
    }).catch((err) => {
      console.error('Voice note save error:', err);
    });
  };

  const {
    isRecording: isRecordingVoice,
    elapsedSec: voiceElapsedSec,
    errorType: voiceErrorType,
    clearError: clearVoiceError,
    startRecording: startVoiceRecording,
    stopRecording: stopVoiceRecording,
    cancelRecording: cancelVoiceRecording,
  } = useVoiceRecorder(handleVoiceNoteRecorded);

  // 5 km Open-Call Walkie-Talkie Channel
  const walkie = useWalkieTalkie({
    uid: authUser?.uid ?? null,
    name: userProfile?.name || nameInput || 'Boda Rider',
    stage: userProfile?.stage || stageInput || '',
    lat: coords.lat,
    lng: coords.lng,
    isOnline,
  });

  const { isTransmitting, stopTransmitting } = walkie;
  useEffect(() => {
    if (viewMode !== 'walkie' && isTransmitting) stopTransmitting();
  }, [viewMode, isTransmitting, stopTransmitting]);

  // Google Maps Demo Key Quota Banner State
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);

  useEffect(() => {
    const onQuotaExceeded = () => setMapsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuotaExceeded);
  }, []);

  // Startup connection check
  useEffect(() => {
    testConnection();
  }, []);

  // Auth listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setAuthUser(user);
      setAuthReady(true);

      if (user) {
        try {
          const userRef = doc(db, 'users', user.uid);
          const snap = await getDoc(userRef);
          if (snap.exists()) {
            const data = snap.data();
            setProfileExistsInDb(true);
            setUserProfile(data);
            setNameInput(data.name || user.displayName || '');
            setPhoneInput(data.phone || user.phoneNumber || '');
            setStageInput(data.stage || '');
            setBikePlateInput(data.bikePlate || '');
            setBikeColorInput(data.bikeColor || '');
            setBikeModelInput(data.bikeModel || '');
            setTrustedPhone(data.trustedContactPhone || '');
            setIsAvailable(data.availableForHelp ?? true);
            setIsChairman(data.role === 'chairman');
            if (typeof data.lat === 'number' && typeof data.lng === 'number') {
              setCoords({ lat: data.lat, lng: data.lng });
            }
          } else {
            // Keep a local draft until Quick Setup collects valid phone + bike details
            const draftProfile = {
              id: user.uid,
              name: user.displayName || '',
              phone: user.phoneNumber || '',
              stage: '',
              bikePlate: '',
              bikeColor: '',
              bikeModel: '',
              role: 'rider',
              lat: KENYA_DEFAULT_COORDS.lat,
              lng: KENYA_DEFAULT_COORDS.lng,
              availableForHelp: true,
              trustedContactPhone: '',
              setupCompleted: false,
            };
            setProfileExistsInDb(false);
            setUserProfile(draftProfile);
            setNameInput(draftProfile.name);
            setPhoneInput(draftProfile.phone);
            setStageInput('');
            setBikePlateInput('');
            setBikeColorInput('');
            setBikeModelInput('');
            setTrustedPhone('');
            setIsAvailable(true);
            setIsChairman(false);
          }
        } catch (err) {
          console.error('Profile load error:', err);
        }
      } else {
        setProfileExistsInDb(false);
        setUserProfile(null);
        setNameInput('');
        setPhoneInput('');
        setStageInput('');
        setBikePlateInput('');
        setBikeColorInput('');
        setBikeModelInput('');
        setTrustedPhone('');
        setActiveIncident(null);
        setRegisteredChairmen([]);
        setMyChairmanApplication(null);
        setStageCandidates([]);
        setNominatedCandidateIds({});
        setIsChairman(false);
        setAuthConfirmation(null);
        setAuthCodeInput('');
        setPhoneAuthOpen(false);
        cancelVoiceRecording();
        walkie.disableWalkie();
        seenIncomingIdsRef.current.clear();
        initialIncidentsLoadedRef.current = false;
        setSendStatus('idle');
        setViewMode('sos');
      }
    });
    return () => unsubscribe();
  }, []);

  // Load registered stage chairmen from Firestore
  const loadRegisteredChairmen = async () => {
    if (!auth.currentUser) return;
    try {
      const q = query(
        collection(db, 'users'),
        where('role', '==', 'chairman'),
        limit(50)
      );
      const snapshot = await getDocs(q);
      const list: StageChairmanContact[] = [];
      snapshot.forEach((docSnap) => {
        const d = docSnap.data();
        list.push({
          id: docSnap.id,
          name: d.name || 'Stage Chairman',
          phone: d.phone || '',
          stage: d.stage || '',
          lat: typeof d.lat === 'number' ? d.lat : KENYA_DEFAULT_COORDS.lat,
          lng: typeof d.lng === 'number' ? d.lng : KENYA_DEFAULT_COORDS.lng,
        });
      });
      setRegisteredChairmen(list);
    } catch (err) {
      console.error('Chairmen load error:', err);
    }
  };

  useEffect(() => {
    if (!authUser) return;
    loadRegisteredChairmen();
  }, [authUser?.uid, activeIncident?.id]);

  // Load 20-nomination stage chairman applications & user's own votes
  const loadChairmanElectionData = useCallback(async () => {
    const uid = auth.currentUser?.uid;
    if (!uid) return;

    try {
      const myAppSnap = await getDoc(doc(db, 'chairmanApplications', uid));
      if (myAppSnap.exists()) {
        const d = myAppSnap.data();
        setMyChairmanApplication({
          id: myAppSnap.id,
          applicantId: d.applicantId,
          name: d.name || '',
          phone: d.phone || '',
          stage: d.stage || '',
          lat: typeof d.lat === 'number' ? d.lat : undefined,
          lng: typeof d.lng === 'number' ? d.lng : undefined,
          nominationCount: typeof d.nominationCount === 'number' ? d.nominationCount : 0,
          status: d.status === 'approved' ? 'approved' : 'pending',
          createdAt: d.createdAt || '',
        });
      } else {
        setMyChairmanApplication(null);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, `chairmanApplications/${uid}`);
    }

    const savedStage = (userProfile?.stage || '').trim();
    if (!savedStage) {
      setStageCandidates([]);
      setNominatedCandidateIds({});
      return;
    }

    try {
      const q = query(
        collection(db, 'chairmanApplications'),
        where('stage', '==', savedStage),
        limit(50)
      );
      const snap = await getDocs(q);
      const list: ChairmanApplicationItem[] = [];
      snap.forEach((docSnap) => {
        const d = docSnap.data();
        if (d.status !== 'pending') return;
        list.push({
          id: docSnap.id,
          applicantId: d.applicantId,
          name: d.name || 'Rider',
          phone: d.phone || '',
          stage: d.stage || savedStage,
          lat: typeof d.lat === 'number' ? d.lat : undefined,
          lng: typeof d.lng === 'number' ? d.lng : undefined,
          nominationCount: typeof d.nominationCount === 'number' ? d.nominationCount : 0,
          status: d.status === 'approved' ? 'approved' : 'pending',
          createdAt: d.createdAt || '',
        });
      });
      list.sort((a, b) => b.nominationCount - a.nominationCount);
      setStageCandidates(list);

      const nomChecks = await Promise.all(
        list
          .filter((cand) => cand.applicantId !== uid)
          .map(async (cand) => {
            try {
              const nomSnap = await getDoc(
                doc(db, 'chairmanApplications', cand.id, 'nominations', uid)
              );
              return [cand.id, nomSnap.exists()] as const;
            } catch {
              return [cand.id, false] as const;
            }
          })
      );
      const nextMap: Record<string, boolean> = {};
      for (const [candId, exists] of nomChecks) {
        if (exists) nextMap[candId] = true;
      }
      setNominatedCandidateIds(nextMap);
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'chairmanApplications');
    }
  }, [userProfile?.stage]);

  useEffect(() => {
    if (!authUser || viewMode !== 'settings') return;
    void loadChairmanElectionData();
  }, [authUser?.uid, viewMode, userProfile?.stage, loadChairmanElectionData]);

  const locationUserId = authUser?.uid;
  const requestRiderLocation = useCallback(async () => {
    if (!navigator.geolocation) {
      setGpsStatus('unavailable');
      return false;
    }
    try {
      const position = await new Promise<GeolocationPosition>((resolve, reject) =>
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true, timeout: 4500, maximumAge: 60000,
        })
      );
      const capturedAt = new Date(position.timestamp).toISOString();
      if (!isLocationEligible(capturedAt, position.coords.accuracy)) {
        setGpsStatus('unavailable');
        return false;
      }
      const point = { lat: position.coords.latitude, lng: position.coords.longitude };
      setCoords(point);
      setGpsStatus('live');
      if (locationUserId && profileExistsInDbRef.current) {
        updateDoc(doc(db, 'users', locationUserId), {
          ...point, accuracy: position.coords.accuracy, updatedAt: capturedAt,
        }).catch(() => {});
      }
      return true;
    } catch {
      setGpsStatus('unavailable');
      return false;
    }
  }, [locationUserId]);

  // Refresh quietly on startup only when the device has already granted access.
  useEffect(() => {
    if (!locationUserId) return;
    let cancelled = false;
    navigator.permissions?.query({ name: 'geolocation' }).then((permission) => {
      if (!cancelled && permission.state === 'granted') void requestRiderLocation();
    }).catch(() => {});
    return () => { cancelled = true; };
  }, [locationUserId, requestRiderLocation]);

  const shouldStreamGps =
    Boolean(authUser) && gpsStatus === 'live' &&
    (isAvailable ||
      activeIncident?.status === 'active' ||
      activeIncident?.status === 'arrived');

  useEffect(() => {
    if (!shouldStreamGps || !authUser || !navigator.geolocation) return;

    const geolocation = navigator.geolocation;
    const gpsOptions = { enableHighAccuracy: true, timeout: 8000, maximumAge: 15000 };
    const gpsPublishIntervalMs = 15_000;
    let active = true;
    let scheduledWrite: number | undefined;
    let pendingFix: GeolocationPosition | undefined;
    let latestFixTimestamp = 0;

    const publishFix = () => {
      scheduledWrite = undefined;
      if (!active || !pendingFix) return;
      const { coords: fix, timestamp } = pendingFix;
      pendingFix = undefined;
      const now = Date.now();
      const capturedAt = new Date(timestamp).toISOString();
      if (!isLocationEligible(capturedAt, fix.accuracy)) return;
      lastGpsPushRef.current = now;
      const nextCoords = { lat: fix.latitude, lng: fix.longitude };
      if (profileExistsInDbRef.current) {
        updateDoc(doc(db, 'users', authUser.uid), {
          ...nextCoords, accuracy: fix.accuracy, updatedAt: capturedAt,
        }).catch(() => {});
      }

      const incidentId = activeIncidentIdRef.current;
      if (!incidentId) return;
      updateDoc(doc(db, 'incidents', incidentId), {
        ...nextCoords, updatedAt: new Date(now).toISOString(),
      }).catch(() => {});
      setActiveIncident((previous) =>
        previous?.id === incidentId ? { ...previous, ...nextCoords } : previous
      );
    };

    const receiveFix = (position: GeolocationPosition) => {
      if (!active || position.timestamp <= latestFixTimestamp ||
          !isLocationEligible(new Date(position.timestamp).toISOString(), position.coords.accuracy)) return;
      latestFixTimestamp = position.timestamp;
      setCoords({ lat: position.coords.latitude, lng: position.coords.longitude });
      pendingFix = position;
      if (scheduledWrite !== undefined) return;
      const waitMs = Math.max(0, gpsPublishIntervalMs - (Date.now() - lastGpsPushRef.current));
      if (waitMs === 0) publishFix();
      else scheduledWrite = window.setTimeout(publishFix, waitMs);
    };

    const watchId = geolocation.watchPosition(receiveFix, () => {}, gpsOptions);
    // Stationary devices may stop emitting watch updates, so refresh their last fix while visible.
    const refreshFix = () => {
      if (!document.hidden) geolocation.getCurrentPosition(receiveFix, () => {}, { ...gpsOptions, maximumAge: 0 });
    };
    const heartbeat = window.setInterval(refreshFix, 90_000);
    document.addEventListener('visibilitychange', refreshFix);
    return () => {
      active = false;
      geolocation.clearWatch(watchId);
      window.clearTimeout(scheduledWrite);
      window.clearInterval(heartbeat);
      document.removeEventListener('visibilitychange', refreshFix);
    };
  }, [shouldStreamGps, authUser?.uid]);

  // Listen to active eligible helpers nationwide
  useEffect(() => {
    if (!authUser) {
      setAvailableHelpersList([]);
      return;
    }
    const q = query(
      collection(db, 'users'),
      where('availableForHelp', '==', true),
      limit(50)
    );
    const unsub = onSnapshot(
      q,
      (snapshot) => {
        const list: Array<{
          id: string;
          lat: number;
          lng: number;
          updatedAt?: string;
          accuracy?: number;
        }> = [];
        snapshot.forEach((docSnap) => {
          const d = docSnap.data();
          if (typeof d.lat === 'number' && typeof d.lng === 'number') {
            list.push({
              id: docSnap.id,
              lat: d.lat,
              lng: d.lng,
              updatedAt: d.updatedAt,
              accuracy: typeof d.accuracy === 'number' ? d.accuracy : undefined,
            });
          }
        });
        setAvailableHelpersList(list);
      },
      () => {}
    );
    return () => unsub();
  }, [authUser?.uid]);

  // Live 30s clock tick for alert ages and 2-hour auto-expiry
  useEffect(() => {
    if (
      !authUser ||
      (!activeIncident && viewMode !== 'alerts' && viewMode !== 'metrics')
    ) {
      return;
    }
    setNowMs(Date.now());
    const timer = window.setInterval(() => setNowMs(Date.now()), 30000);
    return () => window.clearInterval(timer);
  }, [authUser, activeIncident?.id, viewMode]);

  // Listen to active/arrived incidents (for both Rider recovery & Community Alerts)
  useEffect(() => {
    if (!authUser) return;
    const q = query(
      collection(db, 'incidents'),
      where('status', 'in', ['active', 'arrived']),
      limit(25)
    );
    const unsub = onSnapshot(
      q,
      { includeMetadataChanges: true },
      (snapshot) => {
        const list: IncidentItem[] = [];
        snapshot.forEach((docSnap) => {
          if (docSnap.metadata.hasPendingWrites && docSnap.id !== activeIncidentIdRef.current) {
            return;
          }
          list.push({ id: docSnap.id, ...(docSnap.data() as Omit<IncidentItem, 'id'>) });
        });
        setActiveIncidentsList(list);

        // Silently close rider's own stale (>2h) incident if encountered on startup
        const ownStale = list.find(
          (inc) =>
            inc.riderId === authUser.uid &&
            isIncidentExpired(inc.createdAt) &&
            inc.id !== activeIncidentIdRef.current
        );
        if (ownStale && !autoExpiringIdsRef.current.has(ownStale.id)) {
          autoExpiringIdsRef.current.add(ownStale.id);
          updateDoc(doc(db, 'incidents', ownStale.id), {
            status: 'resolved',
            locationSharingActive: false,
            autoExpired: true,
            updatedAt: new Date().toISOString(),
          }).catch(() => {});
        }

        // Restore or sync rider's own non-expired active/arrived incident
        const ownActive = list.find(
          (inc) =>
            inc.riderId === authUser.uid && !isIncidentExpired(inc.createdAt)
        );
        if (ownActive) {
          setActiveIncident(ownActive);
          pendingIncidentIdRef.current = ownActive.id;
          if (
            sendStatusRef.current === 'idle' ||
            sendStatusRef.current === 'sending' ||
            sendStatusRef.current === 'unconfirmed'
          ) {
            setSendStatus('sent');
          }
        } else if (activeIncidentIdRef.current && sendStatusRef.current === 'sent') {
          // Incident was closed or cancelled remotely
          setActiveIncident(null);
          pendingIncidentIdRef.current = null;
          setSendStatus('idle');
        }
      },
      (err) => {
        console.error('Incidents listener error:', err);
      }
    );
    return () => unsub();
  }, [authUser?.uid]);

  // Auto-expire currently active SOS after 2 hours
  useEffect(() => {
    if (!authUser || !activeIncident) return;
    if (
      activeIncident.status !== 'active' &&
      activeIncident.status !== 'arrived'
    ) {
      return;
    }
    if (!isIncidentExpired(activeIncident.createdAt, nowMs)) return;

    const targetId = activeIncident.id;
    if (autoExpiringIdsRef.current.has(targetId)) return;
    autoExpiringIdsRef.current.add(targetId);

    pendingIncidentIdRef.current = null;
    setAutoExpiredNotice(true);
    setSendStatus('ended');
    setActiveIncident(null);
    setResponses([]);

    updateDoc(doc(db, 'incidents', targetId), {
      status: 'resolved',
      locationSharingActive: false,
      autoExpired: true,
      updatedAt: new Date().toISOString(),
    }).catch((err) => {
      console.error('Auto-expire error:', err);
    });
  }, [authUser?.uid, activeIncident, nowMs]);

  // Listen to responses for the rider's active incident
  useEffect(() => {
    if (!authUser || !activeIncident?.id) {
      setResponses([]);
      return;
    }
    const incidentId = activeIncident.id;
    const respCol = collection(db, 'incidents', incidentId, 'responses');
    const unsub = onSnapshot(
      respCol,
      (snapshot) => {
        const list: any[] = [];
        snapshot.forEach((docSnap) => {
          list.push({ ...docSnap.data(), id: docSnap.id, incidentId });
        });
        setResponses(list);
      },
      (err) => {
        console.error('Responses listener error:', err);
      }
    );
    return () => unsub();
  }, [authUser?.uid, activeIncident?.id]);

  // Listen to current user's responder decisions when available or viewing alerts/settings
  useEffect(() => {
    if (
      !authUser ||
      (!isAvailable && viewMode !== 'alerts' && viewMode !== 'settings') ||
      activeIncidentsList.length === 0
    ) {
      return;
    }
    const unsubs = activeIncidentsList.map((inc) => {
      const myRespRef = doc(db, 'incidents', inc.id, 'responses', authUser.uid);
      return onSnapshot(
        myRespRef,
        (snap) => {
          setMyResponsesByIncident((prev) => ({
            ...prev,
            [inc.id]: snap.exists() ? snap.data().status : undefined,
          }));
        },
        () => {}
      );
    });
    return () => unsubs.forEach((u) => u());
  }, [authUser?.uid, isAvailable, viewMode, activeIncidentsList]);

  const handleRequestNotifications = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setNotificationPermission('unsupported');
      return;
    }
    try {
      const perm = await Notification.requestPermission();
      setNotificationPermission(perm);
    } catch {
      setNotificationPermission(Notification.permission);
    }
  };

  // Auth Handlers
  const clearRecaptcha = () => {
    if (recaptchaVerifierRef.current) {
      try {
        recaptchaVerifierRef.current.clear();
      } catch {}
      recaptchaVerifierRef.current = null;
    }
  };

  const handleGoogleLogin = async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch {
      setAuthError(dict.authErrorFallback);
    }
  };

  const handleSendPhoneCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    const e164 = normalizeKenyaE164Phone(authPhoneInput);
    if (!e164) {
      setAuthError(dict.phoneAuthInvalidPhone);
      return;
    }
    setAuthPhoneSending(true);
    try {
      clearRecaptcha();
      const verifier = new RecaptchaVerifier(auth, 'phone-recaptcha-container', {
        size: 'invisible',
      });
      recaptchaVerifierRef.current = verifier;
      const result = await signInWithPhoneNumber(auth, e164, verifier);
      setAuthConfirmation(result);
    } catch (err: any) {
      clearRecaptcha();
      if (err?.code === 'auth/operation-not-allowed') {
        setAuthError(dict.phoneAuthDisabled);
      } else if (err?.code === 'auth/invalid-phone-number') {
        setAuthError(dict.phoneAuthInvalidPhone);
      } else {
        setAuthError(dict.authErrorFallback);
      }
    } finally {
      setAuthPhoneSending(false);
    }
  };

  const handleVerifyPhoneCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authConfirmation) return;
    setAuthError(null);
    const code = authCodeInput.trim();
    if (!/^\d{6}$/.test(code)) {
      setAuthError(dict.phoneAuthInvalidCode);
      return;
    }
    setAuthPhoneVerifying(true);
    try {
      await authConfirmation.confirm(code);
      clearRecaptcha();
    } catch {
      setAuthError(dict.phoneAuthInvalidCode);
    } finally {
      setAuthPhoneVerifying(false);
    }
  };

  const handleResetPhoneAuth = () => {
    clearRecaptcha();
    setAuthConfirmation(null);
    setAuthCodeInput('');
    setAuthError(null);
  };

  const handleLogout = async () => {
    await signOut(auth);
  };

  const handleDeleteAccount = async (): Promise<boolean> => {
    const user = auth.currentUser;
    if (!user) return false;
    try {
      if (myChairmanApplication?.status === 'pending') {
        await deleteDoc(doc(db, 'chairmanApplications', user.uid)).catch(() => {});
      }
      if (profileExistsInDbRef.current) {
        await deleteDoc(doc(db, 'users', user.uid));
      }
      await deleteUser(user);
      return true;
    } catch (err) {
      console.error('Delete account error:', err);
      return false;
    }
  };

  // Profile Save Handler
  const handleSaveProfile = async (): Promise<boolean> => {
    if (!authUser) return false;
    const cleanedName = nameInput.trim().slice(0, 100);
    const cleanedPhone = phoneInput.trim().slice(0, 32);
    const normalizedPlate = normalizeBikePlate(bikePlateInput);
    const cleanedColor = bikeColorInput.trim().slice(0, 32);
    const cleanedModel = bikeModelInput.trim().slice(0, 60);
    if (
      !cleanedName ||
      !hasValidPhone(cleanedPhone) ||
      !isValidBikePlate(normalizedPlate) ||
      !cleanedColor
    ) {
      return false;
    }

    try {
      const trimmedStage = stageInput.trim().slice(0, 100);
      let fallbackLocation: { lat: number; lng: number } | undefined;
      if (gpsStatus !== 'live' && trimmedStage) {
        const stageFallback = resolveStageFallbackCoords(trimmedStage);
        if (stageFallback.matchedStage) {
          fallbackLocation = { lat: stageFallback.lat, lng: stageFallback.lng };
          setCoords(fallbackLocation);
        }
      }

      const nowIso = new Date().toISOString();
      const baseFields = {
        name: cleanedName,
        phone: cleanedPhone,
        stage: trimmedStage,
        bikePlate: normalizedPlate,
        bikeColor: cleanedColor,
        bikeModel: cleanedModel,
        trustedContactPhone: trustedPhone.trim().slice(0, 32),
        availableForHelp: isAvailable,
        setupCompleted: true,
        updatedAt: nowIso,
      };

      const userRef = doc(db, 'users', authUser.uid);
      if (!profileExistsInDbRef.current) {
        const newDoc = {
          id: authUser.uid,
          ...baseFields,
          role: 'rider' as const,
          lat: fallbackLocation?.lat ?? coords.lat,
          lng: fallbackLocation?.lng ?? coords.lng,
        };
        await setDoc(userRef, newDoc);
        setProfileExistsInDb(true);
        setUserProfile(newDoc);
      } else {
        await updateDoc(
          userRef,
          fallbackLocation
            ? { ...baseFields, ...fallbackLocation, accuracy: deleteField() }
            : baseFields
        );
        setUserProfile((prev: any) => ({ ...prev, ...baseFields, ...fallbackLocation }));
      }
      setBikePlateInput(normalizedPlate);
      await loadRegisteredChairmen();
      return true;
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${authUser.uid}`);
      return false;
    }
  };

  // Stage Chairman 20-Nomination Handlers
  const handleApplyChairman = async (phone: string) => {
    if (!authUser) throw new Error('Not signed in');
    const savedStage = (userProfile?.stage || '').trim();
    if (!savedStage) throw new Error('Stage required');
    const nowIso = new Date().toISOString();
    const payload = {
      applicantId: authUser.uid,
      name: (userProfile?.name || nameInput || 'Boda Rider').trim().slice(0, 100),
      phone: phone.trim().slice(0, 32),
      stage: savedStage,
      lat: coords.lat,
      lng: coords.lng,
      nominationCount: 0,
      status: 'pending' as const,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    await setDoc(doc(db, 'chairmanApplications', authUser.uid), payload);
    await loadChairmanElectionData();
  };

  const handleWithdrawChairmanApplication = async () => {
    if (!authUser) throw new Error('Not signed in');
    await deleteDoc(doc(db, 'chairmanApplications', authUser.uid));
    await loadChairmanElectionData();
  };

  const handleClaimChairmanRole = async () => {
    if (!authUser || !myChairmanApplication) throw new Error('No application');
    const nowIso = new Date().toISOString();
    // Sequential writes so firestore.rules hasValidChairmanApproval() sees status == 'approved' via get()
    if (myChairmanApplication.status !== 'approved') {
      await updateDoc(doc(db, 'chairmanApplications', authUser.uid), {
        status: 'approved',
        updatedAt: nowIso,
      });
    }
    await updateDoc(doc(db, 'users', authUser.uid), {
      role: 'chairman',
      updatedAt: nowIso,
    });
    setIsChairman(true);
    setUserProfile((prev: any) => ({ ...prev, role: 'chairman' }));
    await Promise.all([loadRegisteredChairmen(), loadChairmanElectionData()]);
  };

  const handleToggleNominate = async (candidate: ChairmanApplicationItem) => {
    if (!authUser || candidate.applicantId === authUser.uid) return;
    const appRef = doc(db, 'chairmanApplications', candidate.id);
    const nomRef = doc(db, 'chairmanApplications', candidate.id, 'nominations', authUser.uid);
    const nowIso = new Date().toISOString();

    await runTransaction(db, async (transaction) => {
      const [appSnap, nomSnap] = await Promise.all([
        transaction.get(appRef),
        transaction.get(nomRef),
      ]);
      const appData = appSnap.data();
      if (!appData || appData.status !== 'pending') {
        throw new Error('Application closed');
      }
      const currentCount =
        typeof appData.nominationCount === 'number' ? appData.nominationCount : 0;
      if (nomSnap.exists()) {
        transaction.delete(nomRef);
        transaction.update(appRef, {
          nominationCount: Math.max(0, currentCount - 1),
          updatedAt: nowIso,
        });
      } else {
        transaction.set(nomRef, {
          applicantId: candidate.id,
          voterId: authUser.uid,
          stage: appData.stage,
          createdAt: nowIso,
        });
        transaction.update(appRef, {
          nominationCount: currentCount + 1,
          updatedAt: nowIso,
        });
      }
    });

    await loadChairmanElectionData();
  };

  const handleToggleAvailable = async (next: boolean) => {
    setIsAvailable(next);
    if (!authUser || !profileExistsInDbRef.current) return;
    if (next && gpsStatus !== 'live') void requestRiderLocation();
    try {
      await updateDoc(doc(db, 'users', authUser.uid), {
        availableForHelp: next,
      });
      setUserProfile((prev: any) => ({ ...prev, availableForHelp: next }));
    } catch {}
  };

  // Screen 1 -> Screen 2: One-Tap SOS
  const handleTriggerSos = async (chosenLocation?: { lat: number; lng: number; stage?: string }) => {
    if (!authUser || sendStatus === 'sending' || sendStatus === 'unconfirmed') return;

    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate(80);
      } catch {}
    }

    // Show "Sending SOS..." immediately
    setAutoExpiredNotice(false);
    setShowPinPicker(false);
    setSendStatus('sending');
    setTrustedSmsState('none');

    // Immediate offline check
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setSendStatus('failed');
      return;
    }

    // Reuse single incident ID across retries
    if (!pendingIncidentIdRef.current) {
      pendingIncidentIdRef.current = doc(collection(db, 'incidents')).id;
    }
    const incidentId = pendingIncidentIdRef.current;

    try {
      let location = chosenLocation;
      if (!location && navigator.geolocation) {
        try {
          const position = await new Promise<GeolocationPosition>((resolve, reject) => {
            navigator.geolocation.getCurrentPosition(resolve, reject, {
              enableHighAccuracy: true,
              timeout: 3500,
              maximumAge: MAX_LOCATION_AGE_MS,
            });
          });
          if (pendingIncidentIdRef.current !== incidentId) return;
          if (isLocationEligible(new Date(position.timestamp).toISOString(), position.coords.accuracy)) {
            location = { lat: position.coords.latitude, lng: position.coords.longitude, stage: userProfile?.stage };
            setCoords({ lat: location.lat, lng: location.lng });
            setGpsStatus('live');
          }
        } catch { /* The rider can choose a location below. */ }
      }
      if (pendingIncidentIdRef.current !== incidentId) return;
      if (!location) {
        setGpsStatus('unavailable');
        setSendStatus('needs_location');
        return;
      }
      const { lat, lng, stage } = location;

      const nowIso = new Date().toISOString();

      const incidentPayload: Omit<IncidentItem, 'id'> & {
        riderPhone: string;
        locationSharingActive: boolean;
        trustedContactPhone: string;
        trustedContactSmsStatus: 'sent' | 'failed' | 'none';
        updatedAt: string;
      } = {
        riderId: authUser.uid,
        riderName: userProfile?.name || nameInput || 'Boda Rider',
        riderPhone: userProfile?.phone || phoneInput.trim() || '',
        riderBikePlate: userProfile?.bikePlate || bikePlateInput || '',
        riderBikeColor: userProfile?.bikeColor || bikeColorInput || '',
        riderBikeModel: userProfile?.bikeModel || bikeModelInput || '',
        stage: stage || '',
        lat,
        lng,
        status: 'active',
        locationSharingActive: true,
        respondersComingCount: 0,
        trustedContactPhone: userProfile?.trustedContactPhone || '',
        trustedContactSmsStatus: 'none',
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      if (pendingIncidentIdRef.current !== incidentId) return;
      const confirmationTimer = window.setTimeout(() => {
        if (pendingIncidentIdRef.current === incidentId && sendStatusRef.current === 'sending') {
          setSendStatus('unconfirmed');
        }
      }, 8000);

      try {
        await setDoc(doc(db, 'incidents', incidentId), incidentPayload);
      } finally {
        window.clearTimeout(confirmationTimer);
      }
      if (pendingIncidentIdRef.current !== incidentId) return;

      setActiveIncident({ id: incidentId, ...incidentPayload });
      setTrustedSmsState('none');
      setSendStatus('sent');
    } catch {
      if (pendingIncidentIdRef.current === incidentId) setSendStatus('failed');
    }
  };

  const handleRemoveVoiceNote = async () => {
    clearVoiceError();
    if (!activeIncident?.id) return;
    const targetId = activeIncident.id;
    setActiveIncident((prev) =>
      prev && prev.id === targetId
        ? { ...prev, voiceNoteDataUrl: null, voiceNoteDurationSec: null }
        : prev
    );
    try {
      await updateDoc(doc(db, 'incidents', targetId), {
        voiceNoteDataUrl: null,
        voiceNoteDurationSec: null,
        updatedAt: new Date().toISOString(),
      });
    } catch (err) {
      console.error('Remove voice note error:', err);
    }
  };

  const handleMarkTrustedNotified = () => {
    setTrustedSmsState('sent');
    if (activeIncident?.id) {
      updateDoc(doc(db, 'incidents', activeIncident.id), {
        trustedContactSmsStatus: 'sent',
        updatedAt: new Date().toISOString(),
      }).catch(() => {});
    }
  };

  // Cancel SOS (accidental tap -> returns to Ready screen)
  const handleCancelSos = async () => {
    const idToCancel = activeIncident?.id ||
      (sendStatus === 'needs_location' ? null : pendingIncidentIdRef.current);
    cancelVoiceRecording();
    pendingIncidentIdRef.current = null;
    setAutoExpiredNotice(false);
    setActiveIncident(null);
    setResponses([]);
    setSendStatus('idle');
    setTrustedSmsState('none');

    if (idToCancel) {
      try {
        await updateDoc(doc(db, 'incidents', idToCancel), {
          status: 'cancelled',
          locationSharingActive: false,
          updatedAt: new Date().toISOString(),
        });
      } catch {}
    }
  };

  // Confirm help has arrived -> Screen 4
  const handleConfirmArrival = async (incidentId: string, reportFailure = false) => {
    try {
      await updateDoc(doc(db, 'incidents', incidentId), {
        status: 'arrived',
        locationSharingActive: true,
        updatedAt: new Date().toISOString(),
      });
      if (activeIncident?.id === incidentId) {
        setActiveIncident((prev) => (prev ? { ...prev, status: 'arrived' } : prev));
      }
    } catch (err) {
      if (reportFailure) throw err;
      console.error('Confirm arrival error:', err);
    }
  };

  // End emergency -> Screen 5
  const handleEndEmergency = async () => {
    if (!activeIncident) return;
    const targetId = activeIncident.id;
    cancelVoiceRecording();
    pendingIncidentIdRef.current = null;
    setAutoExpiredNotice(false);
    setSendStatus('ended');
    setActiveIncident(null);
    setResponses([]);

    try {
      await updateDoc(doc(db, 'incidents', targetId), {
        status: 'resolved',
        locationSharingActive: false,
        updatedAt: new Date().toISOString(),
      });
    } catch (err) {
      console.error('End emergency error:', err);
    }
  };

  // Screen 5 Home -> Screen 1
  const handleGoHome = () => {
    cancelVoiceRecording();
    pendingIncidentIdRef.current = null;
    setAutoExpiredNotice(false);
    setActiveIncident(null);
    setResponses([]);
    setSendStatus('idle');
    setTrustedSmsState('none');
    setViewMode('sos');
  };

  // Optional SOS Reason update while Screen 2 is active
  const handleSelectReason = async (reason: SosReason) => {
    if (!activeIncident) return;
    const nextReason = activeIncident.reason === reason ? undefined : reason;
    setActiveIncident((prev) => (prev ? { ...prev, reason: nextReason } : prev));
    try {
      await updateDoc(doc(db, 'incidents', activeIncident.id), {
        reason: nextReason ?? null,
        updatedAt: new Date().toISOString(),
      });
    } catch (err) {
      console.error('Reason update error:', err);
    }
  };

  // Load bounded rider emergency history on demand
  const loadHistory = async () => {
    if (!authUser) return;
    setHistoryLoading(true);
    setHistoryError(false);
    try {
      const q = query(
        collection(db, 'incidents'),
        where('riderId', '==', authUser.uid),
        limit(25)
      );
      const snapshot = await getDocs(q);
      const list: HistoryIncidentItem[] = [];
      snapshot.forEach((docSnap) => {
        list.push({
          id: docSnap.id,
          ...(docSnap.data() as Omit<HistoryIncidentItem, 'id'>),
        });
      });
      list.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
      setHistoryItems(list);
    } catch (err) {
      console.error('History load error:', err);
      setHistoryError(true);
    } finally {
      setHistoryLoading(false);
    }
  };

  const handleOpenHistory = () => {
    setViewMode('history');
    loadHistory();
  };

  // Load Stage Chairman pilot metrics on demand
  const loadChairmanMetrics = async () => {
    if (!authUser) return;
    setMetricsLoading(true);
    setMetricsError(false);
    try {
      const targetStage = (userProfile?.stage || stageInput || '').trim();
      const q = targetStage
        ? query(
            collection(db, 'incidents'),
            where('stage', '==', targetStage),
            limit(50)
          )
        : query(
            collection(db, 'incidents'),
            where('status', 'in', ['active', 'arrived', 'resolved', 'cancelled']),
            limit(50)
          );
      const snapshot = await getDocs(q);
      const list: HistoryIncidentItem[] = [];
      snapshot.forEach((docSnap) => {
        list.push({
          id: docSnap.id,
          ...(docSnap.data() as Omit<HistoryIncidentItem, 'id'>),
        });
      });
      list.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
      setMetricsItems(list);
    } catch (err) {
      console.error('Chairman metrics load error:', err);
      setMetricsError(true);
    } finally {
      setMetricsLoading(false);
    }
  };

  const handleOpenChairmanMetrics = () => {
    setViewMode('metrics');
    loadChairmanMetrics();
  };

  // Responder actions
  const handleResponderAction = async (
    incidentId: string,
    action: 'coming' | 'cant_help' | 'withdraw'
  ) => {
    const incident = activeIncidentsList.find((item) => item.id === incidentId);
    if (!authUser || !incident || incident.riderId === authUser.uid) throw new Error('Alert unavailable');
    const respRef = doc(db, 'incidents', incidentId, 'responses', authUser.uid);
    const incRef = doc(db, 'incidents', incidentId);
    await runTransaction(db, async (transaction) => {
      const [current, previous] = await Promise.all([
        transaction.get(incRef),
        transaction.get(respRef),
      ]);
      const data = current.data();
      if (!data || !['active', 'arrived'].includes(data.status) || isIncidentExpired(data.createdAt)) {
        throw new Error('Alert closed');
      }
      const wasComing = previous.data()?.status === 'coming';
      const delta = Number(action === 'coming') - Number(wasComing);
      const now = new Date().toISOString();
      if (action === 'withdraw') {
        if (previous.exists()) transaction.delete(respRef);
      } else {
        transaction.set(respRef, {
          incidentId,
          responderId: authUser.uid,
          responderName: userProfile?.name || nameInput || 'Community Member',
          responderPhone: userProfile?.phone || phoneInput.trim() || '',
          responderBikePlate: userProfile?.bikePlate || bikePlateInput || '',
          responderBikeColor: userProfile?.bikeColor || bikeColorInput || '',
          responderBikeModel: userProfile?.bikeModel || bikeModelInput || '',
          distanceKm: calculateDistanceKm(coords.lat, coords.lng, data.lat, data.lng),
          status: action,
          createdAt: previous.data()?.createdAt ?? now,
        });
      }
      if (delta && data.respondersComingCount + delta >= 0) {
        transaction.update(incRef, {
          respondersComingCount: data.respondersComingCount + delta,
          updatedAt: now,
        });
      }
    });
    setMyResponsesByIncident((previous) => ({
      ...previous,
      [incidentId]: action === 'withdraw' ? undefined : action,
    }));
  };

  // Derive which of the 5 SOS screens is currently active
  const comingHelpers = useMemo(
    () => responses.filter((response) =>
      response.incidentId === activeIncident?.id &&
      response.id !== activeIncident?.riderId &&
      response.status === 'coming'
    ),
    [responses, activeIncident?.id, activeIncident?.riderId]
  );
  const comingResponsesCount = comingHelpers.length;
  const responderLocations = useResponderLocations(
    authUser?.uid,
    viewMode === 'sos' && activeIncident?.status === 'active' ? comingHelpers.map(({ id }) => id) : []
  );


  const visualState: EmergencyVisualState = useMemo(() => {
    if (sendStatus === 'ended') return 'ended';
    if (sendStatus === 'failed' || sendStatus === 'unconfirmed') return 'failed';
    if (sendStatus === 'sending') return 'sending';
    if (activeIncident) {
      if (activeIncident.status === 'arrived') return 'arrived';
      if (comingResponsesCount > 0) return 'on_the_way';
      return 'active';
    }
    return 'ready';
  }, [sendStatus, activeIncident, comingResponsesCount]);

  // Share the same incoming alerts across the list, map, counts and notifications.
  const nearbyIncomingAlerts = useMemo(() => {
    if (!authUser) return [];
    return activeIncidentsList.filter((inc) => {
      if (inc.riderId === authUser.uid) return false;
      if (isIncidentExpired(inc.createdAt, nowMs)) return false;
      if (myResponsesByIncident[inc.id] === 'cant_help') return false;
      return calculateDistanceKm(coords.lat, coords.lng, inc.lat, inc.lng) <= 5.0;
    });
  }, [activeIncidentsList, authUser, coords, myResponsesByIncident, nowMs]);

  // Notify helper with a privacy-preserving browser notification on newly incoming SOS within 5 km
  useEffect(() => {
    if (!authUser || !isAvailable) return;
    if (!initialIncidentsLoadedRef.current) {
      nearbyIncomingAlerts.forEach((inc) => seenIncomingIdsRef.current.add(inc.id));
      initialIncidentsLoadedRef.current = true;
      return;
    }
    const freshAlerts = nearbyIncomingAlerts.filter(
      (inc) => !seenIncomingIdsRef.current.has(inc.id)
    );
    freshAlerts.forEach((inc) => seenIncomingIdsRef.current.add(inc.id));

    if (freshAlerts.length > 0) {
      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        try {
          navigator.vibrate([300, 150, 300, 150, 400]);
        } catch {}
      }

      if (
        typeof window !== 'undefined' &&
        'Notification' in window &&
        Notification.permission === 'granted'
      ) {
        try {
          const n = new Notification(dict.notifTitle, {
            body: dict.notifBody,
            tag: `bodacare-sos-${freshAlerts[0].id}`,
          });
          n.onclick = () => {
            window.focus();
            openAlerts('sos');
            n.close();
          };
        } catch {}
      }
    }
  }, [nearbyIncomingAlerts, authUser, isAvailable, dict.notifTitle, dict.notifBody]);

  // Live count of eligible active helpers within 5.00 km (fresh fix <= 5 min, <= 250 m)
  const eligibleHelpersCount = useMemo(() => {
    const targetLat = activeIncident?.lat ?? coords.lat;
    const targetLng = activeIncident?.lng ?? coords.lng;
    return availableHelpersList.filter((h) => {
      if (authUser && h.id === authUser.uid) return false;
      if (!isLocationEligible(h.updatedAt, h.accuracy)) return false;
      return calculateDistanceKm(targetLat, targetLng, h.lat, h.lng) <= 5.0;
    }).length;
  }, [availableHelpersList, activeIncident?.lat, activeIncident?.lng, coords.lat, coords.lng, authUser?.uid]);

  // Nearest/stage-matched registered stage chairman for Settings & Emergency views
  const settingsChairman = useMemo(
    () =>
      findLocalStageChairman(
        registeredChairmen,
        coords.lat,
        coords.lng,
        stageInput || userProfile?.stage
      ),
    [registeredChairmen, coords.lat, coords.lng, stageInput, userProfile?.stage]
  );

  const incidentChairman = useMemo(() => {
    if (!activeIncident) return null;
    return findLocalStageChairman(
      registeredChairmen,
      activeIncident.lat,
      activeIncident.lng,
      activeIncident.stage
    );
  }, [registeredChairmen, activeIncident]);

  // Render helper for the 5-screen emergency copy & actions
  const renderSosFlow = () => {
    if (sendStatus === 'needs_location') {
      const stage = resolveStageFallbackCoords(userProfile?.stage || stageInput);
      return (
        <section className="flex-1 space-y-4 px-6 pb-8 pt-8 text-center">
          <h1 role="status" className="text-2xl font-bold">{dict.sosLocationRequired}</h1>
          <p className="text-boda-muted dark:text-boda-muted-light">{dict.sosLocationRequiredHint}</p>
          <a href="tel:112" className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-boda-success font-semibold text-white">
            <Phone className="h-4 w-4" /> {dict.call112}
          </a>
          {stage.matchedStage && (
            <button
              type="button"
              onClick={() => void handleTriggerSos({ lat: stage.lat, lng: stage.lng, stage: stage.matchedStage ?? undefined })}
              className="min-h-12 w-full rounded-xl border border-[#D1D5DB] px-4 font-semibold dark:border-[#343B46]"
            >
              {dict.sosUseStage(stage.matchedStage)}
            </button>
          )}
          {showPinPicker ? (
            <SosLocationPicker center={coords} lang={lang} dict={dict} onSend={(pin) => void handleTriggerSos(pin)} />
          ) : (
            <button type="button" onClick={() => setShowPinPicker(true)}
              className="min-h-12 w-full rounded-xl border border-[#D1D5DB] px-4 font-semibold dark:border-[#343B46]">
              {dict.sosDropPin}
            </button>
          )}
          <div className="flex flex-wrap items-center justify-center gap-4">
            <button type="button" onClick={() => void handleTriggerSos()} className="min-h-12 underline">{dict.tryAgain}</button>
            <button type="button" onClick={handleCancelSos} className="min-h-12 underline">{dict.cancelSos}</button>
          </div>
        </section>
      );
    }

    if (visualState === 'ready') {
      return <SosReadyScreen dict={dict} onSend={() => void handleTriggerSos()} onWalkie={() => openWalkieTalkie('sos')} />;
    }

    const isTracking = visualState === 'active' || visualState === 'on_the_way';
    const locationLabel = gpsStatus === 'live' ? dict.locationSharingActive : dict.sosSharedPin;

    let heading = dict.sendEmergencyAlert;
    let subtext = dict.tapSosHint;

    if (visualState === 'sending') {
      heading = dict.sendingSos;
      subtext = '';
    } else if (visualState === 'active') {
      heading = dict.sosIsActive;
      subtext = dict.sosActiveSubtext;
    } else if (visualState === 'failed') {
      heading = sendStatus === 'unconfirmed' ? dict.sosUnconfirmed : dict.sosNotSent;
      subtext = sendStatus === 'unconfirmed' ? dict.sosUnconfirmedSubtext : dict.sosNotSentSubtext;
    } else if (visualState === 'on_the_way') {
      heading = dict.peopleComing(comingResponsesCount);
      subtext = '';
    } else if (visualState === 'arrived') {
      heading = dict.helpHasArrived;
      subtext = dict.helpHasArrivedSubtext;
    } else if (visualState === 'ended') {
      heading = dict.emergencyEnded;
      subtext = autoExpiredNotice
        ? dict.alertExpiredNotice
        : dict.locationSharingStopped;
    }

    const effectiveTrustedPhone = (
      userProfile?.trustedContactPhone ||
      trustedPhone ||
      ''
    ).trim();
    const hasValidTrustedPhone =
      effectiveTrustedPhone.replace(/[^\d]/g, '').length >= 6;
    const pinLat = activeIncident?.lat ?? coords.lat;
    const pinLng = activeIncident?.lng ?? coords.lng;
    const riderBikeColor = activeIncident?.riderBikeColor || userProfile?.bikeColor || bikeColorInput;
    const localizedRiderColor = riderBikeColor
      ? dict.bikeColors[riderBikeColor] ?? riderBikeColor
      : undefined;
    const riderBikeSummary = formatBikeSummary(
      activeIncident?.riderBikePlate || userProfile?.bikePlate || bikePlateInput,
      localizedRiderColor,
      activeIncident?.riderBikeModel || userProfile?.bikeModel || bikeModelInput
    );
    const trustedMessage = dict.trustedSosMessage({
      name: userProfile?.name || nameInput || 'Boda Rider',
      stage: activeIncident?.stage || userProfile?.stage || stageInput,
      bike: riderBikeSummary || undefined,
      reason: activeIncident?.reason
        ? dict.reasons[activeIncident.reason]
        : undefined,
      pinUrl: getGoogleMapsPinUrl(pinLat, pinLng),
    });

    const renderTrustedContactActions = () => {
      if (!hasValidTrustedPhone) return null;
      return (
        <div className="w-full pt-1 space-y-1.5">
          <p className="text-[13px] font-semibold text-boda-muted dark:text-boda-muted-light text-center">
            {dict.notifyTrustedTitle}
          </p>
          <div className="grid grid-cols-2 gap-2">
            <a
              href={formatSmsHref(effectiveTrustedPhone, trustedMessage)}
              onClick={handleMarkTrustedNotified}
              className="min-h-[48px] px-3 rounded-xl border border-[#D1D5DB] dark:border-[#2E353E] bg-white dark:bg-boda-surface-dark text-boda-ink dark:text-boda-ink-light text-[15px] font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
            >
              <MessageSquare className="w-4 h-4 shrink-0" />
              <span>{dict.sendTrustedSms}</span>
            </a>
            <a
              href={formatWhatsAppHref(effectiveTrustedPhone, trustedMessage)}
              target="_blank"
              rel="noopener noreferrer"
              onClick={handleMarkTrustedNotified}
              className="min-h-[48px] px-3 rounded-xl border border-[#16843B] bg-[#EBF9F1] dark:bg-[#14281D] text-[#16843B] dark:text-[#4ADE80] text-[15px] font-semibold inline-flex items-center justify-center gap-1.5 hover:opacity-90 transition-opacity"
            >
              <MessageSquare className="w-4 h-4 shrink-0" />
              <span>{dict.sendTrustedWhatsApp}</span>
            </a>
          </div>
        </div>
      );
    };

    const attachedVoiceUrl =
      activeIncident?.voiceNoteDataUrl;
    const attachedVoiceDuration =
      activeIncident?.voiceNoteDurationSec;

    const renderVoiceNoteSection = () => (
      <div className="w-full pt-1 space-y-1.5">
        <p className="text-[13px] font-semibold text-boda-muted dark:text-boda-muted-light text-center">
          {dict.voiceNoteTitle}
        </p>

        {isRecordingVoice ? (
          <div className="w-full p-2.5 rounded-xl border border-[#D71920] bg-[#FFF8F8] dark:bg-[#23181A] flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-[14px] font-semibold text-[#D71920] tabular-nums min-w-0">
              <Mic className="w-4 h-4 shrink-0" />
              <span className="truncate">{dict.recordingVoice(voiceElapsedSec)}</span>
            </span>
            <button
              type="button"
              onClick={stopVoiceRecording}
              className="min-h-[48px] px-3.5 rounded-xl bg-boda-sos hover:bg-[#B8141A] text-white text-[14px] font-semibold inline-flex items-center gap-1.5 shrink-0 transition-colors"
            >
              <Square className="w-3.5 h-3.5 fill-current" />
              <span>{dict.stopRecording}</span>
            </button>
          </div>
        ) : attachedVoiceUrl ? (
          <VoiceNotePlayer
            dict={dict}
            src={attachedVoiceUrl}
            durationSec={attachedVoiceDuration ?? undefined}
            onRemove={handleRemoveVoiceNote}
          />
        ) : (
          <button
            type="button"
            onClick={startVoiceRecording}
            className="w-full min-h-[48px] px-4 rounded-xl border border-[#D1D5DB] dark:border-[#2E353E] bg-white dark:bg-boda-surface-dark text-boda-ink dark:text-boda-ink-light text-[15px] font-semibold inline-flex items-center justify-center gap-2 hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
          >
            <Mic className="w-4 h-4 text-[#D71920]" />
            <span>{dict.recordVoiceNote}</span>
          </button>
        )}

        {voiceErrorType && (
          <p className="text-[13px] text-boda-muted dark:text-boda-muted-light text-center">
            {voiceErrorType === 'size'
              ? dict.voiceRecordingTooLarge
              : dict.voiceRecordingError}
          </p>
        )}
      </div>
    );

    return (
      <main className="mx-auto flex w-full max-w-[420px] flex-1 flex-col px-6 pb-8 pt-6 sm:pt-9">
        {isTracking ? (
          <SosTrackingStatus
            label={dict.sosIsActive}
            heading={visualState === 'active' ? dict.sosActiveSubtext : heading}
            sentTime={activeIncident?.createdAt ? dict.startedAgoLabel(formatAlertAge(activeIncident.createdAt, lang, nowMs)) : ''}
            location={locationLabel}
          />
        ) : (
          <>
            {visualState === 'arrived' && <LocationBanner label={locationLabel}
              liveText={gpsStatus === 'live' ? dict.liveBadge : dict.sosPinBadge} />}
            <div aria-live="polite" aria-atomic="true" className="mt-6 text-center">
              <h1 className="text-[26px] font-bold leading-tight text-balance">{heading}</h1>
              {subtext && <p className="mx-auto mt-2 max-w-[300px] text-[17px] text-boda-muted dark:text-boda-muted-light">{subtext}</p>}
            </div>
            <div className="flex justify-center py-5">
              <EmergencyCircle state={visualState} sosAriaLabel={dict.sendEmergencyAlert} />
            </div>
          </>
        )}
        <div className="mt-5 space-y-3">
          {visualState !== 'ended' && (
            <a href="tel:112" className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-boda-ink px-4 text-[16px] font-semibold text-white hover:opacity-90 dark:bg-boda-ink-light dark:text-boda-ink">
              <Phone aria-hidden="true" className="size-4" /> {dict.call112}
            </a>
          )}

          {(visualState === 'sending' || isTracking) && (
            <>
              <button
                type="button"
                onClick={handleCancelSos}
                className="flex min-h-12 w-full items-center justify-center rounded-xl border border-[#E0E4E7] px-4 text-[16px] font-semibold hover:bg-boda-surface dark:border-white/15 dark:hover:bg-boda-surface-dark"
              >
                {dict.cancelSos}
              </button>

              {visualState === 'active' && renderTrustedContactActions()}

              {trustedSmsState === 'sent' && (
                <p className="text-[14px] text-[#16843B] dark:text-[#4ADE80] text-center">
                  {dict.trustedContactSent}
                </p>
              )}

              {visualState === 'active' && (
                <>
                  {incidentChairman && (
                    <a
                      href={formatTelHref(incidentChairman.phone)}
                      className="w-full min-h-[48px] px-4 rounded-xl border border-[#D1D5DB] dark:border-[#2E353E] bg-boda-surface dark:bg-boda-surface-dark text-boda-ink dark:text-boda-ink-light text-[15px] font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#F3F4F6] dark:hover:bg-[#242A30] transition-colors"
                    >
                      <Phone className="w-4 h-4 shrink-0 text-[#D71920]" />
                      <span className="truncate">
                        {dict.callStageChairman} · {incidentChairman.name}
                      </span>
                    </a>
                  )}
                </>
              )}
            </>
          )}

          {visualState === 'failed' && (
            <div className="w-full flex flex-col items-center gap-2">
              {renderTrustedContactActions()}
              {settingsChairman && (
                <a
                  href={formatTelHref(settingsChairman.phone)}
                  className="w-full min-h-[48px] px-4 rounded-xl border border-[#D1D5DB] dark:border-[#2E353E] bg-boda-surface dark:bg-boda-surface-dark text-boda-ink dark:text-boda-ink-light text-[15px] font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#F3F4F6] dark:hover:bg-[#242A30] transition-colors"
                >
                  <Phone className="w-4 h-4 shrink-0 text-[#D71920]" />
                  <span className="truncate">
                    {dict.callStageChairman} · {settingsChairman.name}
                  </span>
                </a>
              )}
              {sendStatus === 'failed' && (
                <button
                  type="button"
                  onClick={() => void handleTriggerSos()}
                  className="min-h-[48px] px-6 inline-flex items-center justify-center text-[16px] font-semibold text-boda-ink dark:text-boda-ink-light underline underline-offset-4 hover:opacity-75 transition-opacity"
                >
                  {dict.tryAgain}
                </button>
              )}
            </div>
          )}

          {visualState === 'on_the_way' && (
            <div className="w-full flex flex-col items-center gap-2">
              {comingHelpers.length > 0 && (
                <div className="w-full rounded-xl border border-[#E5E7EB] dark:border-[#2A3038] bg-boda-surface dark:bg-boda-surface-dark divide-y divide-[#E5E7EB] dark:divide-[#2A3038] mb-1">
                  {comingHelpers.map((helper) => {
                    const location = responderLocations[helper.id];
                    const origin = location && isLocationEligible(location.updatedAt, location.accuracy)
                      ? location
                      : undefined;
                    const distanceKm = origin && activeIncident
                      ? calculateDistanceKm(origin.lat, origin.lng, activeIncident.lat, activeIncident.lng)
                      : undefined;
                    const hasPhone =
                      typeof helper.responderPhone === 'string' &&
                      helper.responderPhone.replace(/[^\d]/g, '').length >= 6;
                    const helperColor = helper.responderBikeColor
                      ? dict.bikeColors[helper.responderBikeColor] ?? helper.responderBikeColor
                      : null;
                    const helperBikeSummary = formatBikeSummary(
                      helper.responderBikePlate,
                      helperColor,
                      helper.responderBikeModel
                    );
                    return (
                      <div
                        key={helper.id}
                        className="px-3.5 py-2.5 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="text-[15px] font-bold text-boda-ink dark:text-boda-ink-light truncate">
                            {helper.responderName || dict.helpersComingTitle}
                          </p>
                          {helperBikeSummary && (
                            <p className="text-[12px] font-semibold text-amber-800 dark:text-amber-300 flex items-center gap-1 mt-0.5 truncate">
                              <Bike className="w-3.5 h-3.5 shrink-0" />
                              <span className="truncate">{helperBikeSummary}</span>
                            </p>
                          )}
                          {distanceKm !== undefined && (
                            <p className="text-[13px] text-boda-muted dark:text-boda-muted-light">
                              {dict.awayLabel(distanceKm.toFixed(1))}
                            </p>
                          )}
                          {activeIncident && (
                            <HelperEta origin={origin} destination={activeIncident} lang={lang} dict={dict} />
                          )}
                        </div>
                        {hasPhone && (
                          <a
                            href={formatTelHref(helper.responderPhone)}
                            className="min-h-[48px] px-3.5 rounded-xl border border-[#D1D5DB] dark:border-[#343B46] bg-white dark:bg-[#242A30] text-boda-ink dark:text-boda-ink-light text-[14px] font-semibold inline-flex items-center gap-1.5 shrink-0 hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
                          >
                            <Phone className="w-4 h-4 text-[#16843B]" />
                            <span>{dict.callHelper}</span>
                          </a>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {renderTrustedContactActions()}
              {incidentChairman && (
                <a
                  href={formatTelHref(incidentChairman.phone)}
                  className="w-full min-h-[48px] px-4 rounded-xl border border-[#D1D5DB] dark:border-[#2E353E] bg-boda-surface dark:bg-boda-surface-dark text-boda-ink dark:text-boda-ink-light text-[15px] font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#F3F4F6] dark:hover:bg-[#242A30] transition-colors"
                >
                  <Phone className="w-4 h-4 shrink-0 text-[#D71920]" />
                  <span className="truncate">
                    {dict.callStageChairman} · {incidentChairman.name}
                  </span>
                </a>
              )}
              {activeIncident && (
                <button
                  type="button"
                  onClick={() => handleConfirmArrival(activeIncident.id)}
                  className="min-h-[48px] px-4 inline-flex items-center justify-center text-[14px] font-semibold text-boda-muted dark:text-boda-muted-light hover:text-boda-ink dark:hover:text-boda-ink-light transition-colors"
                >
                  {dict.confirmHelpArrived}
                </button>
              )}
            </div>
          )}

          {isTracking && activeIncident && (
            <details key={activeIncident.id} className="group border-t border-black/10 dark:border-white/10">
              <summary
                onClick={(event) => { if (isRecordingVoice) event.preventDefault(); }}
                className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-1 py-2 text-sm font-semibold [&::-webkit-details-marker]:hidden"
              >
                {dict.sosAddDetails}
                <ChevronDown aria-hidden="true" className="size-4 group-open:rotate-180" />
              </summary>
              <div className="space-y-4 pb-2 pt-1">
                <fieldset>
                  <legend className="mb-2 text-sm font-semibold text-boda-muted dark:text-boda-muted-light">{dict.sosReasonPrompt}</legend>
                  <div className="grid grid-cols-2 gap-2">
                    {SOS_REASONS.map((reason) => (
                      <button
                        key={reason}
                        type="button"
                        onClick={() => void handleSelectReason(reason)}
                        aria-pressed={activeIncident.reason === reason}
                        className="min-h-12 rounded-xl border border-[#DCE2E6] px-2 text-sm font-semibold aria-pressed:bg-boda-surface aria-pressed:border-boda-ink hover:bg-boda-surface dark:border-white/15 dark:aria-pressed:bg-white/10 dark:hover:bg-white/10"
                      >
                        {dict.reasons[reason]}
                      </button>
                    ))}
                  </div>
                </fieldset>
                {renderVoiceNoteSection()}
              </div>
            </details>
          )}

          {visualState === 'arrived' && (
            <button
              type="button"
              onClick={handleEndEmergency}
              className="w-full min-h-[48px] rounded-xl bg-boda-success hover:bg-[#126E31] text-white text-[16px] font-semibold inline-flex items-center justify-center transition-colors"
            >
              {dict.endEmergency}
            </button>
          )}

          {visualState === 'ended' && (
            <button
              type="button"
              onClick={handleGoHome}
              className="w-full min-h-[48px] rounded-xl bg-boda-success hover:bg-[#126E31] text-white text-[16px] font-semibold inline-flex items-center justify-center transition-colors"
            >
              {dict.home}
            </button>
          )}
        </div>
      </main>
    );
  };

  // Setup / Auth screen (shown once before first emergency)
  const renderAuthScreen = () => (
    <div className="flex-1 flex flex-col justify-between px-6 pt-4 pb-10">
      <div className="flex justify-end">
        <div className="inline-flex rounded-xl bg-boda-surface dark:bg-boda-surface-dark p-1">
          <button
            type="button"
            onClick={() => setLang('en')}
            className={`min-h-[40px] px-3 rounded-lg text-[14px] font-semibold transition-colors ${
              lang === 'en'
                ? 'bg-white dark:bg-[#2A3038] text-boda-ink dark:text-white shadow-xs'
                : 'text-boda-muted dark:text-boda-muted-light'
            }`}
          >
            English
          </button>
          <button
            type="button"
            onClick={() => setLang('sw')}
            className={`min-h-[40px] px-3 rounded-lg text-[14px] font-semibold transition-colors ${
              lang === 'sw'
                ? 'bg-white dark:bg-[#2A3038] text-boda-ink dark:text-white shadow-xs'
                : 'text-boda-muted dark:text-boda-muted-light'
            }`}
          >
            Kiswahili
          </button>
        </div>
      </div>

      <div className="flex flex-col items-center text-center my-auto py-8">
        <EmergencyCircle state="active" sosAriaLabel={dict.setupTitle} />

        <h1 className="text-[26px] font-bold text-boda-ink dark:text-boda-ink-light mt-8">
          {dict.setupTitle}
        </h1>
        <p className="text-[17px] text-boda-muted dark:text-boda-muted-light mt-2 max-w-[300px]">
          {dict.setupSubtitle}
        </p>

        {authError && (
          <p className="text-[14px] font-semibold text-[#D71920] mt-4">
            {authError}
          </p>
        )}
      </div>

      <div className="space-y-3">
        <div id="phone-recaptcha-container" />
        {!phoneAuthOpen ? (
          <>
            <button
              type="button"
              onClick={handleGoogleLogin}
              className="w-full min-h-[48px] px-4 rounded-xl bg-[#15172B] dark:bg-boda-surface text-white dark:text-boda-ink text-[16px] font-semibold inline-flex items-center justify-center gap-3 hover:opacity-90 transition-opacity"
            >
              <span>{dict.signInWithGoogle}</span>
            </button>

            <div className="flex items-center gap-3 text-[13px] text-boda-muted dark:text-boda-muted-light">
              <span className="h-px flex-1 bg-[#E5E7EB] dark:bg-[#2A3038]" />
              <span>{dict.authOrDivider}</span>
              <span className="h-px flex-1 bg-[#E5E7EB] dark:bg-[#2A3038]" />
            </div>

            <button
              type="button"
              onClick={() => {
                setAuthError(null);
                setPhoneAuthOpen(true);
              }}
              className="w-full min-h-[48px] px-4 rounded-xl border border-[#D1D5DB] dark:border-[#2E353E] text-boda-ink dark:text-boda-ink-light text-[16px] font-semibold inline-flex items-center justify-center gap-2 hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
            >
              <Phone className="w-4 h-4" />
              <span>{dict.signInWithPhone}</span>
            </button>
          </>
        ) : !authConfirmation ? (
          <form onSubmit={handleSendPhoneCode} className="space-y-3 rounded-2xl border border-[#E5E7EB] dark:border-[#2A3038] bg-boda-surface dark:bg-boda-surface-dark p-4">
            <p className="text-[15px] font-bold text-boda-ink dark:text-boda-ink-light">
              {dict.phoneAuthTitle}
            </p>
            <input
              type="tel"
              autoComplete="tel"
              value={authPhoneInput}
              onChange={(e) => setAuthPhoneInput(e.target.value)}
              placeholder="+254 712 345 678"
              required
              className="w-full min-h-[48px] px-3.5 rounded-xl border border-[#D1D5DB] dark:border-[#2E353E] bg-white dark:bg-boda-dark text-[16px]"
            />
            <button
              type="submit"
              disabled={authPhoneSending}
              className="w-full min-h-[48px] rounded-xl bg-[#15172B] dark:bg-boda-surface text-white dark:text-boda-ink text-[15px] font-semibold disabled:opacity-60"
            >
              {authPhoneSending ? dict.phoneAuthSending : dict.phoneAuthSendCode}
            </button>
            <button
              type="button"
              onClick={() => {
                handleResetPhoneAuth();
                setPhoneAuthOpen(false);
              }}
              className="w-full min-h-[40px] text-[14px] font-semibold text-boda-muted dark:text-boda-muted-light underline"
            >
              {dict.signInWithGoogle}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyPhoneCode} className="space-y-3 rounded-2xl border border-[#E5E7EB] dark:border-[#2A3038] bg-boda-surface dark:bg-boda-surface-dark p-4">
            <label htmlFor="sms-otp" className="block text-[14px] font-bold text-boda-ink dark:text-boda-ink-light">
              {dict.phoneAuthCodeLabel}
            </label>
            <input
              id="sms-otp"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              value={authCodeInput}
              onChange={(e) => setAuthCodeInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder="123456"
              required
              className="w-full min-h-[48px] px-3.5 rounded-xl border border-[#D1D5DB] dark:border-[#2E353E] bg-white dark:bg-boda-dark text-[20px] font-bold tracking-[0.25em] text-center"
            />
            <button
              type="submit"
              disabled={authPhoneVerifying}
              className="w-full min-h-[48px] rounded-xl bg-[#16843B] text-white text-[15px] font-semibold disabled:opacity-60"
            >
              {authPhoneVerifying ? dict.phoneAuthVerifying : dict.phoneAuthVerify}
            </button>
            <button
              type="button"
              onClick={handleResetPhoneAuth}
              className="w-full min-h-[40px] text-[14px] font-semibold text-boda-muted dark:text-boda-muted-light underline"
            >
              {dict.phoneAuthChangeNumber}
            </button>
          </form>
        )}
        <a href="tel:112" className="flex min-h-12 items-center justify-center font-semibold underline">
          {dict.call112}
        </a>
      </div>
    </div>
  );

  return (
    <div className="min-h-dvh w-full bg-boda-canvas dark:bg-boda-dark text-boda-ink dark:text-boda-ink-light flex flex-col">
      {mapsQuotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}
      <div className="w-full max-w-[460px] mx-auto flex-1 flex flex-col min-h-dvh">
        <Header
          onLogoClick={() => setViewMode('sos')}
          onSettingsClick={() =>
            setViewMode((prev) => (prev === 'sos' ? 'settings' : 'sos'))
          }
          isSettingsOpen={viewMode !== 'sos'}
          settingsAriaLabel={dict.settingsTitle}
          walkieLabel={dict.walkieButtonLabel}
          onWalkieClick={viewMode === 'sos' && (visualState === 'active' || visualState === 'on_the_way')
            ? () => openWalkieTalkie('sos')
            : undefined}
        />

        {!isOnline && (
          <div className="mx-6 mt-1 mb-1 min-h-[40px] px-3.5 py-2 rounded-xl bg-amber-50 dark:bg-[#2B2110] border border-amber-300 dark:border-amber-700 text-amber-950 dark:text-amber-200 text-[13px] font-semibold flex items-center gap-2">
            <WifiOff className="w-4 h-4 shrink-0" />
            <span>{dict.offlineIndicator}</span>
          </div>
        )}

        {authUser &&
          userProfile &&
          !(
            !userProfile.setupCompleted ||
            !hasValidPhone(userProfile.phone) ||
            !userProfile.bikePlate ||
            !userProfile.bikeColor
          ) &&
          viewMode === 'sos' &&
          isAvailable &&
          nearbyIncomingAlerts.length > 0 && (
            <button
              type="button"
              onClick={() => openAlerts('sos')}
              className="mx-6 mt-1 mb-1 min-h-[48px] px-4 rounded-xl bg-boda-sos text-white flex items-center justify-between gap-3 text-left hover:bg-[#B8141A] transition-colors"
            >
              <span className="inline-flex items-center gap-2 min-w-0 text-[14px] font-semibold">
                <Bell className="w-4 h-4 shrink-0" />
                <span className="truncate">
                  {dict.nearbyBannerLabel(nearbyIncomingAlerts.length)}
                </span>
              </span>
              <span className="inline-flex items-center gap-1 text-[14px] font-bold shrink-0">
                <span>{dict.nearbyBannerTapHint}</span>
                <ChevronRight className="w-4 h-4" />
              </span>
            </button>
          )}

        {!authReady ? (
          <div className="flex-1" />
        ) : !authUser ? (
          renderAuthScreen()
        ) : !userProfile ? (
          <div className="flex-1" />
        ) : (!userProfile.setupCompleted ||
            !hasValidPhone(userProfile.phone) ||
            !userProfile.bikePlate ||
            !userProfile.bikeColor) &&
          !activeIncident ? (
          <QuickSetupView
            dict={dict}
            lang={lang}
            onChangeLang={setLang}
            nameInput={nameInput}
            setNameInput={setNameInput}
            phoneInput={phoneInput}
            setPhoneInput={setPhoneInput}
            stageInput={stageInput}
            setStageInput={setStageInput}
            bikePlateInput={bikePlateInput}
            setBikePlateInput={setBikePlateInput}
            bikeColorInput={bikeColorInput}
            setBikeColorInput={setBikeColorInput}
            bikeModelInput={bikeModelInput}
            setBikeModelInput={setBikeModelInput}
            locationReady={gpsStatus === 'live'}
            onEnableLocation={requestRiderLocation}
            onCompleteSetup={handleSaveProfile}
          />
        ) : viewMode === 'settings' ? (
          <SettingsView
            dict={dict}
            lang={lang}
            onChangeLang={setLang}
            isDark={isDark}
            onChangeTheme={setIsDark}
            currentUid={authUser.uid}
            savedStage={(userProfile.stage || '').trim()}
            nameInput={nameInput}
            setNameInput={setNameInput}
            phoneInput={phoneInput}
            setPhoneInput={setPhoneInput}
            stageInput={stageInput}
            setStageInput={setStageInput}
            bikePlateInput={bikePlateInput}
            setBikePlateInput={setBikePlateInput}
            bikeColorInput={bikeColorInput}
            setBikeColorInput={setBikeColorInput}
            bikeModelInput={bikeModelInput}
            setBikeModelInput={setBikeModelInput}
            trustedPhone={trustedPhone}
            setTrustedPhone={setTrustedPhone}
            isAvailable={isAvailable}
            onToggleAvailable={handleToggleAvailable}
            notificationPermission={notificationPermission}
            onRequestNotifications={handleRequestNotifications}
            isChairman={isChairman}
            localChairman={settingsChairman}
            myChairmanApplication={myChairmanApplication}
            stageCandidates={stageCandidates}
            nominatedCandidateIds={nominatedCandidateIds}
            onApplyChairman={handleApplyChairman}
            onWithdrawChairmanApplication={handleWithdrawChairmanApplication}
            onClaimChairmanRole={handleClaimChairmanRole}
            onToggleNominate={handleToggleNominate}
            onSaveProfile={handleSaveProfile}
            onOpenNearbyAlerts={() => openAlerts('settings')}
            nearbyAlertsCount={nearbyIncomingAlerts.length}
            onOpenWalkieTalkie={() => openWalkieTalkie('settings')}
            walkieEnabled={walkie.isEnabled}
            walkiePeersCount={walkie.peers.length}
            onOpenHistory={handleOpenHistory}
            onOpenChairmanMetrics={handleOpenChairmanMetrics}
            onBackToSos={() => setViewMode('sos')}
            onLogout={handleLogout}
            onDeleteAccount={handleDeleteAccount}
          />
        ) : viewMode === 'walkie' ? (
          <WalkieTalkieView
            dict={dict}
            isEnabled={walkie.isEnabled}
            connectionState={walkie.connectionState}
            peers={walkie.peers}
            activeSpeaker={walkie.activeSpeaker}
            isPttHeld={walkie.isPttHeld}
            isOpenMic={walkie.isOpenMic}
            isTransmitting={walkie.isTransmitting}
            isSpeakerMuted={walkie.isSpeakerMuted}
            mutedPeerUids={walkie.mutedPeerUids}
            micLevel={walkie.micLevel}
            micError={walkie.micError}
            onToggleEnabled={walkie.toggleEnabled}
            onStartPtt={walkie.startPtt}
            onStopPtt={walkie.stopPtt}
            onToggleOpenMic={walkie.toggleOpenMic}
            onToggleSpeakerMute={walkie.toggleSpeakerMute}
            onToggleMutePeer={walkie.toggleMutePeer}
            backLabel={walkieReturnTo === 'sos' ? dict.backToSos : dict.backToSettings}
            onBack={() => setViewMode(walkieReturnTo)}
          />
        ) : viewMode === 'alerts' ? (
          <IncomingAlertsView
            dict={dict}
            lang={lang}
            userLat={coords.lat}
            userLng={coords.lng}
            incidents={nearbyIncomingAlerts}
            myResponsesByIncident={myResponsesByIncident}
            onRespond={handleResponderAction}
            onConfirmArrival={(id) => handleConfirmArrival(id, true)}
            backLabel={alertsReturnTo === 'settings' ? dict.backToSettings : dict.backToSos}
            onBack={() => setViewMode(alertsReturnTo)}
            stageChairmen={registeredChairmen}
          />
        ) : viewMode === 'history' ? (
          <EmergencyHistoryView
            dict={dict}
            lang={lang}
            items={historyItems}
            loading={historyLoading}
            error={historyError}
            onRetry={loadHistory}
            onBack={() => setViewMode('settings')}
          />
        ) : viewMode === 'metrics' ? (
          <ChairmanMetricsView
            dict={dict}
            lang={lang}
            stageLabel={(userProfile?.stage || stageInput || '').trim()}
            items={metricsItems}
            eligibleHelpersCount={eligibleHelpersCount}
            loading={metricsLoading}
            error={metricsError}
            onRetry={loadChairmanMetrics}
            onBack={() => setViewMode('settings')}
          />
        ) : (
          renderSosFlow()
        )}
      </div>
    </div>
  );
}
