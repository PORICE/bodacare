/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Bell, ChevronRight, MessageSquare, Mic, Phone, Radio, Square, WifiOff } from 'lucide-react';
import {
  User as FirebaseUser,
  onAuthStateChanged,
  signInAnonymously,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  onSnapshot,
  query,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db, googleProvider, testConnection } from './firebase';
import { Language, SosReason, translations } from './translations';
import {
  RUIRU_DEFAULT_COORDS,
  RUIRU_STAGE_PRESETS,
  StageChairmanContact,
  calculateDistanceKm,
  findLocalStageChairman,
  formatSmsHref,
  formatTelHref,
  formatWhatsAppHref,
  getGoogleMapsPinUrl,
  isIncidentExpired,
  isLocationEligible,
  resolveStageFallbackCoords,
  formatAlertAge,
} from './utils/geo';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { Header } from './components/Header';
import { LocationBanner } from './components/LocationBanner';
import { EmergencyCircle, EmergencyVisualState } from './components/EmergencyCircle';
import { SettingsView } from './components/SettingsView';
import { QuickSetupView } from './components/QuickSetupView';
import { IncidentItem, IncomingAlertsView } from './components/IncomingAlertsView';
import {
  EmergencyHistoryView,
  HistoryIncidentItem,
} from './components/EmergencyHistoryView';
import { PracticeDrillView } from './components/PracticeDrillView';
import { ChairmanMetricsView } from './components/ChairmanMetricsView';
import { VoiceNotePlayer } from './components/VoiceNotePlayer';
import { WalkieTalkieView } from './components/WalkieTalkieView';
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
  | 'drill'
  | 'metrics'
  | 'walkie';

const SOS_REASONS: SosReason[] = ['accident', 'security', 'medical', 'breakdown'];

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

  // Rider Profile Form State
  const [nameInput, setNameInput] = useState('');
  const [phoneInput, setPhoneInput] = useState('');
  const [stageInput, setStageInput] = useState('');
  const [trustedPhone, setTrustedPhone] = useState('');
  const [isAvailable, setIsAvailable] = useState(true);
  const [isChairman, setIsChairman] = useState(false);

  // Registered Stage Chairmen State
  const [registeredChairmen, setRegisteredChairmen] = useState<StageChairmanContact[]>([]);

  // Rider Geo State
  const [coords, setCoords] = useState<{ lat: number; lng: number }>(
    RUIRU_DEFAULT_COORDS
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
    'idle' | 'sending' | 'sent' | 'failed' | 'ended'
  >('idle');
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

  // Quick SOS Voice Note State
  const [pendingVoiceNote, setPendingVoiceNote] =
    useState<RecordedVoiceNote | null>(null);
  const pendingVoiceNoteRef = useRef<RecordedVoiceNote | null>(null);

  const handleVoiceNoteRecorded = (note: RecordedVoiceNote) => {
    const targetId = activeIncidentIdRef.current;
    if (targetId) {
      pendingVoiceNoteRef.current = null;
      setPendingVoiceNote(null);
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
    } else {
      pendingVoiceNoteRef.current = note;
      setPendingVoiceNote(note);
    }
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
    name: userProfile?.name || nameInput || 'Ruiru Rider',
    stage: userProfile?.stage || stageInput || '',
    lat: coords.lat,
    lng: coords.lng,
    isOnline,
  });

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
            setUserProfile(data);
            setNameInput(data.name || user.displayName || 'Ruiru Rider');
            setPhoneInput(data.phone || '+254 7');
            setStageInput(data.stage || '');
            setTrustedPhone(data.trustedContactPhone || '');
            setIsAvailable(data.availableForHelp ?? true);
            setIsChairman(data.role === 'chairman');
            if (typeof data.lat === 'number' && typeof data.lng === 'number') {
              setCoords({ lat: data.lat, lng: data.lng });
            }
          } else {
            const defaultProfile = {
              id: user.uid,
              name: user.displayName || 'Ruiru Rider',
              phone: '+254 700 000000',
              stage: 'Ruiru Main Stage',
              role: 'rider',
              lat: RUIRU_DEFAULT_COORDS.lat,
              lng: RUIRU_DEFAULT_COORDS.lng,
              availableForHelp: true,
              trustedContactPhone: '',
              updatedAt: new Date().toISOString(),
            };
            await setDoc(userRef, defaultProfile);
            setUserProfile(defaultProfile);
            setNameInput(defaultProfile.name);
            setPhoneInput(defaultProfile.phone);
            setStageInput(defaultProfile.stage);
            setTrustedPhone(defaultProfile.trustedContactPhone);
            setIsAvailable(true);
            setIsChairman(false);
          }
        } catch (err) {
          console.error('Profile load error:', err);
        }
      } else {
        setUserProfile(null);
        setActiveIncident(null);
        setRegisteredChairmen([]);
        setIsChairman(false);
        cancelVoiceRecording();
        walkie.disableWalkie();
        pendingVoiceNoteRef.current = null;
        setPendingVoiceNote(null);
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
          lat: typeof d.lat === 'number' ? d.lat : RUIRU_DEFAULT_COORDS.lat,
          lng: typeof d.lng === 'number' ? d.lng : RUIRU_DEFAULT_COORDS.lng,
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

  // Refresh location on mount and stream live GPS updates while available or during active SOS
  useEffect(() => {
    if (!authUser) return;
    if (!navigator.geolocation) {
      setGpsStatus('unavailable');
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const nextCoords = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        };
        setCoords(nextCoords);
        setGpsStatus('live');
        if (isLocationEligible(new Date().toISOString(), pos.coords.accuracy)) {
          updateDoc(doc(db, 'users', authUser.uid), {
            lat: nextCoords.lat,
            lng: nextCoords.lng,
            accuracy: pos.coords.accuracy,
            updatedAt: new Date().toISOString(),
          }).catch(() => {});
        }
      },
      () => {
        setGpsStatus('unavailable');
        const fallback = resolveStageFallbackCoords(
          stageInput || userProfile?.stage
        );
        setCoords({ lat: fallback.lat, lng: fallback.lng });
      },
      { enableHighAccuracy: false, timeout: 4500, maximumAge: 60000 }
    );
  }, [authUser?.uid]);

  const shouldStreamGps =
    Boolean(authUser) &&
    (isAvailable ||
      activeIncident?.status === 'active' ||
      activeIncident?.status === 'arrived');

  useEffect(() => {
    if (!shouldStreamGps || !authUser || !navigator.geolocation) return;

    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        const nextCoords = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        };
        setCoords(nextCoords);
        setGpsStatus('live');

        const now = Date.now();
        if (now - lastGpsPushRef.current < 15000) return;
        lastGpsPushRef.current = now;

        const nowIso = new Date().toISOString();
        if (isLocationEligible(nowIso, pos.coords.accuracy)) {
          updateDoc(doc(db, 'users', authUser.uid), {
            lat: nextCoords.lat,
            lng: nextCoords.lng,
            accuracy: pos.coords.accuracy,
            updatedAt: nowIso,
          }).catch(() => {});
        }

        const currentIncId = activeIncidentIdRef.current;
        if (currentIncId) {
          updateDoc(doc(db, 'incidents', currentIncId), {
            lat: nextCoords.lat,
            lng: nextCoords.lng,
            updatedAt: nowIso,
          }).catch(() => {});
          setActiveIncident((prev) =>
            prev && prev.id === currentIncId
              ? { ...prev, lat: nextCoords.lat, lng: nextCoords.lng }
              : prev
          );
        }
      },
      () => {
        setGpsStatus('unavailable');
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 15000 }
    );

    return () => navigator.geolocation.clearWatch(watchId);
  }, [shouldStreamGps, authUser?.uid]);

  // Listen to active eligible helpers within Ruiru pilot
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
      (snapshot) => {
        const list: IncidentItem[] = [];
        snapshot.forEach((docSnap) => {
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
          if (sendStatusRef.current === 'idle' || sendStatusRef.current === 'sending') {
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
    const respCol = collection(db, 'incidents', activeIncident.id, 'responses');
    const unsub = onSnapshot(
      respCol,
      (snapshot) => {
        const list: any[] = [];
        snapshot.forEach((docSnap) => {
          list.push({ id: docSnap.id, ...docSnap.data() });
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
  const handleGoogleLogin = async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch {
      setAuthError(dict.authErrorFallback);
    }
  };

  const handleAnonLogin = async () => {
    setAuthError(null);
    try {
      await signInAnonymously(auth);
    } catch {
      setAuthError(dict.authErrorFallback);
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
  };

  // Profile Save Handler
  const handleSaveProfile = async (): Promise<boolean> => {
    if (!authUser) return false;
    try {
      const trimmedStage = stageInput.trim().slice(0, 100);
      let nextCoords = coords;
      if (gpsStatus !== 'live' && trimmedStage) {
        const stageFallback = resolveStageFallbackCoords(trimmedStage);
        if (stageFallback.matchedStage) {
          nextCoords = { lat: stageFallback.lat, lng: stageFallback.lng };
          setCoords(nextCoords);
        }
      }

      const updated = {
        name: nameInput.trim().slice(0, 100) || 'Ruiru Rider',
        phone: phoneInput.trim().slice(0, 32) || '+254 700 000000',
        stage: trimmedStage,
        trustedContactPhone: trustedPhone.trim().slice(0, 32),
        availableForHelp: isAvailable,
        role: isChairman ? 'chairman' : 'rider',
        setupCompleted: true,
        lat: nextCoords.lat,
        lng: nextCoords.lng,
        updatedAt: new Date().toISOString(),
      };
      await updateDoc(doc(db, 'users', authUser.uid), updated);
      setUserProfile((prev: any) => ({ ...prev, ...updated }));
      await loadRegisteredChairmen();
      return true;
    } catch {
      return false;
    }
  };

  const handleToggleAvailable = async (next: boolean) => {
    setIsAvailable(next);
    if (!authUser) return;
    try {
      await updateDoc(doc(db, 'users', authUser.uid), {
        availableForHelp: next,
        updatedAt: new Date().toISOString(),
      });
      setUserProfile((prev: any) => ({ ...prev, availableForHelp: next }));
    } catch {}
  };

  // Screen 1 -> Screen 2: One-Tap SOS
  const handleTriggerSos = async () => {
    if (!authUser || sendStatus === 'sending') return;

    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate(80);
      } catch {}
    }

    // Show "Sending SOS..." immediately
    setAutoExpiredNotice(false);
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
      // Short timeout GPS fix, falling back to stage coordinates if GPS is blocked
      let lat = coords.lat;
      let lng = coords.lng;
      if (navigator.geolocation) {
        try {
          const position = await new Promise<GeolocationPosition>((resolve, reject) => {
            navigator.geolocation.getCurrentPosition(resolve, reject, {
              enableHighAccuracy: true,
              timeout: 3500,
              maximumAge: 300000,
            });
          });
          lat = position.coords.latitude;
          lng = position.coords.longitude;
          setCoords({ lat, lng });
          setGpsStatus('live');
        } catch {
          setGpsStatus('unavailable');
          const stageFallback = resolveStageFallbackCoords(
            userProfile?.stage || stageInput
          );
          if (stageFallback.matchedStage) {
            lat = stageFallback.lat;
            lng = stageFallback.lng;
            setCoords({ lat, lng });
          }
        }
      }

      const nowIso = new Date().toISOString();
      const attachedBeforeWrite = pendingVoiceNoteRef.current;

      const incidentPayload: Omit<IncidentItem, 'id'> & {
        riderPhone: string;
        locationSharingActive: boolean;
        trustedContactPhone: string;
        trustedContactSmsStatus: 'sent' | 'failed' | 'none';
        updatedAt: string;
      } = {
        riderId: authUser.uid,
        riderName: userProfile?.name || 'Ruiru Rider',
        riderPhone: userProfile?.phone || '+254 700 000000',
        stage: userProfile?.stage || '',
        lat,
        lng,
        status: 'active',
        locationSharingActive: true,
        respondersComingCount: 0,
        trustedContactPhone: userProfile?.trustedContactPhone || '',
        trustedContactSmsStatus: 'none',
        ...(attachedBeforeWrite
          ? {
              voiceNoteDataUrl: attachedBeforeWrite.dataUrl,
              voiceNoteDurationSec: attachedBeforeWrite.durationSec,
            }
          : {}),
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      // Write with timeout guard so network failure lands cleanly on "SOS not sent"
      await Promise.race([
        setDoc(doc(db, 'incidents', incidentId), incidentPayload),
        new Promise((_, reject) =>
          setTimeout(() => reject(new Error('Network timeout')), 8000)
        ),
      ]);

      let finalIncident: IncidentItem = { id: incidentId, ...incidentPayload };
      const attachedDuringWrite = pendingVoiceNoteRef.current;
      if (attachedDuringWrite && !attachedBeforeWrite) {
        finalIncident = {
          ...finalIncident,
          voiceNoteDataUrl: attachedDuringWrite.dataUrl,
          voiceNoteDurationSec: attachedDuringWrite.durationSec,
        };
        updateDoc(doc(db, 'incidents', incidentId), {
          voiceNoteDataUrl: attachedDuringWrite.dataUrl,
          voiceNoteDurationSec: attachedDuringWrite.durationSec,
          updatedAt: new Date().toISOString(),
        }).catch(() => {});
      }
      pendingVoiceNoteRef.current = null;
      setPendingVoiceNote(null);

      setActiveIncident(finalIncident);
      setTrustedSmsState('none');
      setSendStatus('sent');
    } catch {
      setSendStatus('failed');
    }
  };

  const handleTriggerSosWithVoice = () => {
    clearVoiceError();
    handleTriggerSos();
    startVoiceRecording();
  };

  const handleRemoveVoiceNote = async () => {
    pendingVoiceNoteRef.current = null;
    setPendingVoiceNote(null);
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
    const idToCancel = activeIncident?.id || pendingIncidentIdRef.current;
    cancelVoiceRecording();
    pendingVoiceNoteRef.current = null;
    setPendingVoiceNote(null);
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
  const handleConfirmArrival = async (incidentId: string) => {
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
      console.error('Confirm arrival error:', err);
    }
  };

  // End emergency -> Screen 5
  const handleEndEmergency = async () => {
    if (!activeIncident) return;
    const targetId = activeIncident.id;
    cancelVoiceRecording();
    pendingVoiceNoteRef.current = null;
    setPendingVoiceNote(null);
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
    pendingVoiceNoteRef.current = null;
    setPendingVoiceNote(null);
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
    if (!authUser) return;
    const respRef = doc(db, 'incidents', incidentId, 'responses', authUser.uid);
    const incRef = doc(db, 'incidents', incidentId);
    const prevStatus = myResponsesByIncident[incidentId];

    try {
      if (action === 'withdraw') {
        await deleteDoc(respRef);
        if (prevStatus === 'coming') {
          await updateDoc(incRef, {
            respondersComingCount: increment(-1),
            updatedAt: new Date().toISOString(),
          });
        }
      } else {
        await setDoc(respRef, {
          incidentId,
          responderId: authUser.uid,
          responderName: userProfile?.name || 'Community Member',
          responderPhone: userProfile?.phone || '+254 700 000000',
          distanceKm: calculateDistanceKm(
            coords.lat,
            coords.lng,
            activeIncidentsList.find((i) => i.id === incidentId)?.lat ?? coords.lat,
            activeIncidentsList.find((i) => i.id === incidentId)?.lng ?? coords.lng
          ),
          status: action,
          createdAt: new Date().toISOString(),
        });

        if (action === 'coming' && prevStatus !== 'coming') {
          await updateDoc(incRef, {
            respondersComingCount: increment(1),
            updatedAt: new Date().toISOString(),
          });
        } else if (action === 'cant_help' && prevStatus === 'coming') {
          await updateDoc(incRef, {
            respondersComingCount: increment(-1),
            updatedAt: new Date().toISOString(),
          });
        }
      }
    } catch (err) {
      console.error('Responder action error:', err);
    }
  };

  // Derive which of the 5 SOS screens is currently active
  const comingResponsesCount = useMemo(() => {
    const subCount = responses.filter((r) => r.status === 'coming').length;
    const incCount = activeIncident?.respondersComingCount ?? 0;
    return Math.max(subCount, incCount);
  }, [responses, activeIncident?.respondersComingCount]);

  const visualState: EmergencyVisualState = useMemo(() => {
    if (sendStatus === 'ended') return 'ended';
    if (sendStatus === 'failed') return 'failed';
    if (sendStatus === 'sending') return 'sending';
    if (activeIncident) {
      if (activeIncident.status === 'arrived') return 'arrived';
      if (comingResponsesCount > 0) return 'on_the_way';
      return 'active';
    }
    return 'ready';
  }, [sendStatus, activeIncident, comingResponsesCount]);

  // Nearby active alerts count (within 5.00 km, non-expired, and not dismissed)
  const nearbyAlertsCount = useMemo(() => {
    return activeIncidentsList.filter((inc) => {
      if (isIncidentExpired(inc.createdAt, nowMs)) return false;
      if (myResponsesByIncident[inc.id] === 'cant_help') return false;
      return calculateDistanceKm(coords.lat, coords.lng, inc.lat, inc.lng) <= 5.0;
    }).length;
  }, [activeIncidentsList, coords, myResponsesByIncident, nowMs]);

  // Nearby alerts from other riders for top banner & browser notifications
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
            setViewMode('alerts');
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

  const handleSelectFallbackStageForIncident = async (stageName: string) => {
    if (!activeIncident || !stageName) return;
    const fallback = resolveStageFallbackCoords(stageName);
    setStageInput(stageName);
    setCoords({ lat: fallback.lat, lng: fallback.lng });
    setActiveIncident((prev) =>
      prev
        ? { ...prev, stage: stageName, lat: fallback.lat, lng: fallback.lng }
        : prev
    );
    try {
      await updateDoc(doc(db, 'incidents', activeIncident.id), {
        stage: stageName,
        lat: fallback.lat,
        lng: fallback.lng,
        updatedAt: new Date().toISOString(),
      });
    } catch {}
  };

  const comingHelpers = useMemo(
    () => responses.filter((r) => r.status === 'coming'),
    [responses]
  );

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
    const showLocationBanner =
      visualState === 'sending' ||
      visualState === 'active' ||
      visualState === 'on_the_way' ||
      visualState === 'arrived';

    let heading = dict.sendEmergencyAlert;
    let subtext = dict.tapSosHint;

    if (visualState === 'sending') {
      heading = dict.sendingSos;
      subtext = dict.sosActiveSubtext;
    } else if (visualState === 'active') {
      heading = dict.sosIsActive;
      subtext = dict.sosActiveSubtext;
    } else if (visualState === 'failed') {
      heading = dict.sosNotSent;
      subtext = dict.sosNotSentSubtext;
    } else if (visualState === 'on_the_way') {
      heading = dict.helpIsOnTheWay;
      subtext = dict.peopleComing(comingResponsesCount);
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
    const trustedMessage = dict.trustedSosMessage({
      name: userProfile?.name || nameInput || 'Ruiru Rider',
      stage: activeIncident?.stage || userProfile?.stage || stageInput,
      reason: activeIncident?.reason
        ? dict.reasons[activeIncident.reason]
        : undefined,
      pinUrl: getGoogleMapsPinUrl(pinLat, pinLng),
    });

    const renderTrustedContactActions = () => {
      if (!hasValidTrustedPhone) return null;
      return (
        <div className="w-full pt-1 space-y-1.5">
          <p className="text-[13px] font-semibold text-[#626675] dark:text-[#9CA3AF] text-center">
            {dict.notifyTrustedTitle}
          </p>
          <div className="grid grid-cols-2 gap-2">
            <a
              href={formatSmsHref(effectiveTrustedPhone, trustedMessage)}
              onClick={handleMarkTrustedNotified}
              className="min-h-[48px] px-3 rounded-xl border border-[#D1D5DB] dark:border-[#2E353E] bg-white dark:bg-[#1D2227] text-[#15172B] dark:text-[#F4F5F7] text-[15px] font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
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
      activeIncident?.voiceNoteDataUrl || pendingVoiceNote?.dataUrl || null;
    const attachedVoiceDuration =
      activeIncident?.voiceNoteDurationSec ?? pendingVoiceNote?.durationSec;

    const renderVoiceNoteSection = () => (
      <div className="w-full pt-1 space-y-1.5">
        <p className="text-[13px] font-semibold text-[#626675] dark:text-[#9CA3AF] text-center">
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
              className="min-h-[48px] px-3.5 rounded-xl bg-[#D71920] hover:bg-[#B8141A] text-white text-[14px] font-semibold inline-flex items-center gap-1.5 shrink-0 transition-colors"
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
            className="w-full min-h-[48px] px-4 rounded-xl border border-[#D1D5DB] dark:border-[#2E353E] bg-white dark:bg-[#1D2227] text-[#15172B] dark:text-[#F4F5F7] text-[15px] font-semibold inline-flex items-center justify-center gap-2 hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
          >
            <Mic className="w-4 h-4 text-[#D71920]" />
            <span>{dict.recordVoiceNote}</span>
          </button>
        )}

        {voiceErrorType && (
          <p className="text-[13px] text-[#626675] dark:text-[#9CA3AF] text-center">
            {voiceErrorType === 'size'
              ? dict.voiceRecordingTooLarge
              : dict.voiceRecordingError}
          </p>
        )}
      </div>
    );

    return (
      <div className="flex-1 flex flex-col justify-between px-6 pt-2 pb-8">
        {/* Slot A: Fixed-height Location Sharing Banner */}
        <div className="h-10 flex items-center justify-center">
          {showLocationBanner && (
            <LocationBanner
              label={dict.locationSharingActive}
              liveText={dict.liveBadge}
            />
          )}
        </div>

        {/* Slot B: Fixed-position Heading & Supporting Copy */}
        <div className="min-h-[96px] flex flex-col items-center justify-center text-center mt-2">
          <h1 className="text-[24px] font-bold leading-[1.25] text-[#15172B] dark:text-[#F4F5F7] text-balance">
            {heading}
          </h1>
          <p className="text-[16px] font-normal leading-[1.5] text-[#626675] dark:text-[#9CA3AF] mt-2 max-w-[300px]">
            {subtext}
          </p>
          {(visualState === 'active' || visualState === 'on_the_way') &&
            activeIncident?.createdAt && (
              <p className="text-[13px] font-medium text-[#626675] dark:text-[#9CA3AF] mt-1 tabular-nums">
                {dict.startedAgoLabel(
                  formatAlertAge(activeIncident.createdAt, lang, nowMs)
                )}
              </p>
            )}
        </div>

        {/* Slot C: Fixed-position 144px Circle with Two Static Rings */}
        <div className="flex flex-col items-center justify-center my-4">
          <EmergencyCircle
            state={visualState}
            onTriggerSos={handleTriggerSos}
            disabled={visualState === 'sending'}
            sosAriaLabel={dict.sendEmergencyAlert}
          />
        </div>

        {/* Slot D: Fixed-position Bottom Action Area */}
        <div className="min-h-[124px] flex flex-col items-center justify-start pt-2 gap-2">
          {visualState === 'ready' && (
            <>
              <div className="w-full grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleTriggerSosWithVoice}
                  className="min-h-[48px] px-3 rounded-xl border border-[#D1D5DB] dark:border-[#2E353E] bg-white dark:bg-[#1D2227] text-[#15172B] dark:text-[#F4F5F7] text-[14px] font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
                >
                  <Mic className="w-4 h-4 text-[#D71920] shrink-0" />
                  <span className="truncate">{dict.sosWithVoice}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('walkie')}
                  className={`min-h-[48px] px-3 rounded-xl border text-[14px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
                    walkie.isEnabled
                      ? 'border-[#16843B] bg-[#EBF9F1] dark:bg-[#14281D] text-[#16843B] dark:text-[#4ADE80]'
                      : 'border-[#D1D5DB] dark:border-[#2E353E] bg-white dark:bg-[#1D2227] text-[#15172B] dark:text-[#F4F5F7] hover:bg-black/5 dark:hover:bg-white/5'
                  }`}
                >
                  <Radio className="w-4 h-4 shrink-0" />
                  <span className="truncate">{dict.walkieButtonLabel}</span>
                </button>
              </div>
              <a
                href="tel:112"
                className="min-h-[48px] px-6 inline-flex items-center justify-center text-[16px] font-semibold text-[#15172B] dark:text-[#F4F5F7] underline underline-offset-4 hover:opacity-75 transition-opacity"
              >
                {dict.call112}
              </a>
            </>
          )}

          {(visualState === 'sending' || visualState === 'active') && (
            <>
              <button
                type="button"
                onClick={handleCancelSos}
                className="min-h-[48px] px-6 inline-flex items-center justify-center text-[16px] font-semibold text-[#15172B] dark:text-[#F4F5F7] underline underline-offset-4 hover:opacity-75 transition-opacity"
              >
                {dict.cancelSos}
              </button>

              {visualState === 'active' && activeIncident && (
                <>
                  <p
                    className={`text-[14px] font-semibold text-center ${
                      eligibleHelpersCount > 0
                        ? 'text-[#16843B] dark:text-[#4ADE80]'
                        : 'text-[#626675] dark:text-[#9CA3AF]'
                    }`}
                  >
                    {eligibleHelpersCount > 0
                      ? dict.eligibleHelpersNearby(eligibleHelpersCount)
                      : dict.noNearbyRespondersNote}
                  </p>

                  {gpsStatus === 'unavailable' && (
                    <div className="w-full pt-1 space-y-1.5">
                      <label
                        htmlFor="active-stage-fallback"
                        className="block text-[13px] font-semibold text-[#626675] dark:text-[#9CA3AF] text-center"
                      >
                        {activeIncident.stage
                          ? dict.gpsStageFallbackNotice(activeIncident.stage)
                          : dict.updateStagePinPrompt}
                      </label>
                      <select
                        id="active-stage-fallback"
                        value={
                          RUIRU_STAGE_PRESETS.includes(
                            (activeIncident.stage || '') as (typeof RUIRU_STAGE_PRESETS)[number]
                          )
                            ? activeIncident.stage
                            : ''
                        }
                        onChange={(e) => {
                          if (e.target.value) {
                            handleSelectFallbackStageForIncident(e.target.value);
                          }
                        }}
                        className="w-full min-h-[48px] px-3.5 rounded-xl border border-[#D1D5DB] dark:border-[#2E353E] bg-white dark:bg-[#1D2227] text-[15px] text-[#15172B] dark:text-[#F4F5F7]"
                      >
                        <option value="">{dict.updateStagePinPrompt}</option>
                        {RUIRU_STAGE_PRESETS.map((preset) => (
                          <option key={preset} value={preset}>
                            {preset}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div className="w-full pt-2 space-y-2">
                    <p className="text-[14px] font-semibold text-[#626675] dark:text-[#9CA3AF] text-center">
                      {dict.sosReasonPrompt}
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      {SOS_REASONS.map((reasonKey) => {
                        const isSelected = activeIncident.reason === reasonKey;
                        return (
                          <button
                            key={reasonKey}
                            type="button"
                            onClick={() => handleSelectReason(reasonKey)}
                            className={`min-h-[48px] px-3 rounded-xl border text-[15px] font-semibold transition-colors duration-150 ${
                              isSelected
                                ? 'bg-[#D71920] border-[#D71920] text-white'
                                : 'bg-white dark:bg-[#1D2227] border-[#D1D5DB] dark:border-[#2E353E] text-[#15172B] dark:text-[#F4F5F7] hover:bg-black/5 dark:hover:bg-white/5'
                            }`}
                          >
                            {dict.reasons[reasonKey]}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </>
              )}

              {visualState === 'sending' && isRecordingVoice && renderVoiceNoteSection()}

              {visualState === 'active' && renderVoiceNoteSection()}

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
                      className="w-full min-h-[48px] px-4 rounded-xl border border-[#D1D5DB] dark:border-[#2E353E] bg-[#F9FAFB] dark:bg-[#1D2227] text-[#15172B] dark:text-[#F4F5F7] text-[15px] font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#F3F4F6] dark:hover:bg-[#242A30] transition-colors"
                    >
                      <Phone className="w-4 h-4 shrink-0 text-[#D71920]" />
                      <span className="truncate">
                        {dict.callStageChairman} · {incidentChairman.name}
                      </span>
                    </a>
                  )}
                  <a
                    href="tel:112"
                    className={`min-h-[48px] px-6 inline-flex items-center justify-center gap-2 text-[16px] font-semibold transition-colors ${
                      eligibleHelpersCount === 0
                        ? 'w-full rounded-xl bg-[#16843B] hover:bg-[#126E31] text-white'
                        : 'text-[#16843B] dark:text-[#4ADE80] hover:opacity-75'
                    }`}
                  >
                    <Phone className="w-4 h-4" />
                    <span>{dict.call112}</span>
                  </a>
                </>
              )}
            </>
          )}

          {visualState === 'failed' && (
            <div className="w-full flex flex-col items-center gap-2">
              <a
                href="tel:112"
                className="w-full min-h-[48px] rounded-xl bg-[#16843B] hover:bg-[#126E31] text-white text-[16px] font-semibold inline-flex items-center justify-center gap-2 transition-colors"
              >
                <Phone className="w-4 h-4" />
                <span>{dict.call112}</span>
              </a>
              {renderTrustedContactActions()}
              {settingsChairman && (
                <a
                  href={formatTelHref(settingsChairman.phone)}
                  className="w-full min-h-[48px] px-4 rounded-xl border border-[#D1D5DB] dark:border-[#2E353E] bg-[#F9FAFB] dark:bg-[#1D2227] text-[#15172B] dark:text-[#F4F5F7] text-[15px] font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#F3F4F6] dark:hover:bg-[#242A30] transition-colors"
                >
                  <Phone className="w-4 h-4 shrink-0 text-[#D71920]" />
                  <span className="truncate">
                    {dict.callStageChairman} · {settingsChairman.name}
                  </span>
                </a>
              )}
              <button
                type="button"
                onClick={handleTriggerSos}
                className="min-h-[48px] px-6 inline-flex items-center justify-center text-[16px] font-semibold text-[#15172B] dark:text-[#F4F5F7] underline underline-offset-4 hover:opacity-75 transition-opacity"
              >
                {dict.tryAgain}
              </button>
            </div>
          )}

          {visualState === 'on_the_way' && (
            <div className="w-full flex flex-col items-center gap-2">
              {comingHelpers.length > 0 && (
                <div className="w-full rounded-xl border border-[#E5E7EB] dark:border-[#2A3038] bg-[#F9FAFB] dark:bg-[#1D2227] divide-y divide-[#E5E7EB] dark:divide-[#2A3038] mb-1">
                  {comingHelpers.map((helper) => {
                    const hasPhone =
                      typeof helper.responderPhone === 'string' &&
                      helper.responderPhone.replace(/[^\d]/g, '').length >= 6;
                    return (
                      <div
                        key={helper.id}
                        className="px-3.5 py-2 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="text-[15px] font-bold text-[#15172B] dark:text-[#F4F5F7] truncate">
                            {helper.responderName || dict.helpersComingTitle}
                          </p>
                          {typeof helper.distanceKm === 'number' && (
                            <p className="text-[13px] text-[#626675] dark:text-[#9CA3AF]">
                              {dict.awayLabel(helper.distanceKm.toFixed(1))}
                            </p>
                          )}
                        </div>
                        {hasPhone && (
                          <a
                            href={formatTelHref(helper.responderPhone)}
                            className="min-h-[48px] px-3.5 rounded-xl border border-[#D1D5DB] dark:border-[#343B46] bg-white dark:bg-[#242A30] text-[#15172B] dark:text-[#F4F5F7] text-[14px] font-semibold inline-flex items-center gap-1.5 shrink-0 hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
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

              <a
                href="tel:112"
                className="w-full min-h-[48px] rounded-xl bg-[#16843B] hover:bg-[#126E31] text-white text-[16px] font-semibold inline-flex items-center justify-center gap-2 transition-colors"
              >
                <Phone className="w-4 h-4" />
                <span>{dict.call112}</span>
              </a>
              {renderVoiceNoteSection()}
              {renderTrustedContactActions()}
              {incidentChairman && (
                <a
                  href={formatTelHref(incidentChairman.phone)}
                  className="w-full min-h-[48px] px-4 rounded-xl border border-[#D1D5DB] dark:border-[#2E353E] bg-[#F9FAFB] dark:bg-[#1D2227] text-[#15172B] dark:text-[#F4F5F7] text-[15px] font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#F3F4F6] dark:hover:bg-[#242A30] transition-colors"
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
                  className="min-h-[48px] px-4 inline-flex items-center justify-center text-[14px] font-semibold text-[#626675] dark:text-[#9CA3AF] hover:text-[#15172B] dark:hover:text-[#F4F5F7] transition-colors"
                >
                  {dict.confirmHelpArrived}
                </button>
              )}
            </div>
          )}

          {visualState === 'arrived' && (
            <button
              type="button"
              onClick={handleEndEmergency}
              className="w-full min-h-[48px] rounded-xl bg-[#16843B] hover:bg-[#126E31] text-white text-[16px] font-semibold inline-flex items-center justify-center transition-colors"
            >
              {dict.endEmergency}
            </button>
          )}

          {visualState === 'ended' && (
            <button
              type="button"
              onClick={handleGoHome}
              className="w-full min-h-[48px] rounded-xl bg-[#16843B] hover:bg-[#126E31] text-white text-[16px] font-semibold inline-flex items-center justify-center transition-colors"
            >
              {dict.home}
            </button>
          )}
        </div>
      </div>
    );
  };

  // Setup / Auth screen (shown once before first emergency)
  const renderAuthScreen = () => (
    <div className="flex-1 flex flex-col justify-between px-6 pt-4 pb-10">
      <div className="flex justify-end">
        <div className="inline-flex rounded-xl bg-[#F4F5F7] dark:bg-[#1D2227] p-1">
          <button
            type="button"
            onClick={() => setLang('en')}
            className={`min-h-[40px] px-3 rounded-lg text-[14px] font-semibold transition-colors ${
              lang === 'en'
                ? 'bg-white dark:bg-[#2A3038] text-[#15172B] dark:text-white shadow-xs'
                : 'text-[#626675] dark:text-[#9CA3AF]'
            }`}
          >
            English
          </button>
          <button
            type="button"
            onClick={() => setLang('sw')}
            className={`min-h-[40px] px-3 rounded-lg text-[14px] font-semibold transition-colors ${
              lang === 'sw'
                ? 'bg-white dark:bg-[#2A3038] text-[#15172B] dark:text-white shadow-xs'
                : 'text-[#626675] dark:text-[#9CA3AF]'
            }`}
          >
            Kiswahili
          </button>
        </div>
      </div>

      <div className="flex flex-col items-center text-center my-auto py-8">
        <EmergencyCircle state="active" disablePulse sosAriaLabel={dict.setupTitle} />

        <h1 className="text-[24px] font-bold text-[#15172B] dark:text-[#F4F5F7] mt-8">
          {dict.setupTitle}
        </h1>
        <p className="text-[16px] text-[#626675] dark:text-[#9CA3AF] mt-2 max-w-[300px]">
          {dict.setupSubtitle}
        </p>

        {authError && (
          <p className="text-[14px] font-semibold text-[#D71920] mt-4">
            {authError}
          </p>
        )}
      </div>

      <div className="space-y-3">
        <button
          type="button"
          onClick={handleGoogleLogin}
          className="w-full min-h-[48px] px-4 rounded-xl bg-[#15172B] dark:bg-[#F4F5F7] text-white dark:text-[#15172B] text-[16px] font-semibold inline-flex items-center justify-center gap-3 hover:opacity-90 transition-opacity"
        >
          <span>{dict.signInWithGoogle}</span>
        </button>

        <button
          type="button"
          onClick={handleAnonLogin}
          className="w-full min-h-[48px] px-4 rounded-xl border border-[#D1D5DB] dark:border-[#2E353E] text-[#15172B] dark:text-[#F4F5F7] text-[16px] font-semibold inline-flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
        >
          {dict.quickDemoLogin}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-dvh w-full bg-white dark:bg-[#14181B] text-[#15172B] dark:text-[#F4F5F7] flex flex-col">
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
            !userProfile.setupCompleted &&
            (!userProfile.phone || userProfile.phone === '+254 700 000000')
          ) &&
          walkie.isEnabled &&
          viewMode !== 'walkie' &&
          viewMode !== 'drill' && (
            <button
              type="button"
              onClick={() => setViewMode('walkie')}
              className="mx-6 mt-1 mb-1 min-h-[44px] px-4 rounded-xl border border-[#16843B] bg-[#EBF9F1] dark:bg-[#14281D] text-[#16843B] dark:text-[#4ADE80] flex items-center justify-between gap-3 text-left hover:opacity-90 transition-opacity"
            >
              <span className="inline-flex items-center gap-2 min-w-0 text-[13px] font-semibold tabular-nums">
                <Radio className="w-4 h-4 shrink-0" />
                <span className="truncate">
                  {walkie.activeSpeaker
                    ? dict.walkieSpeakingNow(
                        walkie.activeSpeaker.name,
                        walkie.activeSpeaker.distanceKm.toFixed(1)
                      )
                    : dict.walkieBannerOn(walkie.peers.length)}
                </span>
              </span>
              <ChevronRight className="w-4 h-4 shrink-0" />
            </button>
          )}

        {authUser &&
          userProfile &&
          !(
            !userProfile.setupCompleted &&
            (!userProfile.phone || userProfile.phone === '+254 700 000000')
          ) &&
          viewMode === 'sos' &&
          isAvailable &&
          nearbyIncomingAlerts.length > 0 && (
            <button
              type="button"
              onClick={() => setViewMode('alerts')}
              className="mx-6 mt-1 mb-1 min-h-[48px] px-4 rounded-xl bg-[#D71920] text-white flex items-center justify-between gap-3 text-left hover:bg-[#B8141A] transition-colors"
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
        ) : !userProfile.setupCompleted &&
          (!userProfile.phone || userProfile.phone === '+254 700 000000') &&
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
            trustedPhone={trustedPhone}
            setTrustedPhone={setTrustedPhone}
            onCompleteSetup={handleSaveProfile}
          />
        ) : viewMode === 'settings' ? (
          <SettingsView
            dict={dict}
            lang={lang}
            onChangeLang={setLang}
            isDark={isDark}
            onChangeTheme={setIsDark}
            nameInput={nameInput}
            setNameInput={setNameInput}
            phoneInput={phoneInput}
            setPhoneInput={setPhoneInput}
            stageInput={stageInput}
            setStageInput={setStageInput}
            trustedPhone={trustedPhone}
            setTrustedPhone={setTrustedPhone}
            isAvailable={isAvailable}
            onToggleAvailable={handleToggleAvailable}
            notificationPermission={notificationPermission}
            onRequestNotifications={handleRequestNotifications}
            isChairman={isChairman}
            setIsChairman={setIsChairman}
            localChairman={settingsChairman}
            onSaveProfile={handleSaveProfile}
            onOpenNearbyAlerts={() => setViewMode('alerts')}
            nearbyAlertsCount={nearbyAlertsCount}
            onOpenWalkieTalkie={() => setViewMode('walkie')}
            walkieEnabled={walkie.isEnabled}
            walkiePeersCount={walkie.peers.length}
            onOpenHistory={handleOpenHistory}
            onStartPracticeDrill={() => setViewMode('drill')}
            onOpenChairmanMetrics={handleOpenChairmanMetrics}
            onBackToSos={() => setViewMode('sos')}
            onLogout={handleLogout}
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
            micLevel={walkie.micLevel}
            micError={walkie.micError}
            onToggleEnabled={walkie.toggleEnabled}
            onStartPtt={walkie.startPtt}
            onStopPtt={walkie.stopPtt}
            onToggleOpenMic={walkie.toggleOpenMic}
            onToggleSpeakerMute={walkie.toggleSpeakerMute}
            onBack={() => setViewMode('sos')}
          />
        ) : viewMode === 'alerts' ? (
          <IncomingAlertsView
            dict={dict}
            lang={lang}
            currentUserId={authUser.uid}
            userLat={coords.lat}
            userLng={coords.lng}
            incidents={activeIncidentsList}
            myResponsesByIncident={myResponsesByIncident}
            onRespond={handleResponderAction}
            onConfirmArrival={handleConfirmArrival}
            onBack={() => setViewMode('sos')}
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
        ) : viewMode === 'drill' ? (
          <PracticeDrillView
            dict={dict}
            onExit={() => setViewMode('settings')}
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
