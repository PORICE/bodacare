import { useCallback, useEffect, useRef, useState } from 'react';

export interface WalkiePeer {
  uid: string;
  name: string;
  stage?: string;
  distanceKm: number;
  isSpeaking: boolean;
}

export interface WalkieSpeakerInfo {
  uid: string;
  name: string;
  stage?: string;
  distanceKm: number;
}

export type WalkieConnectionState =
  | 'off'
  | 'connecting'
  | 'connected'
  | 'reconnecting';

interface UseWalkieTalkieParams {
  uid: string | null;
  name: string;
  stage: string;
  lat: number;
  lng: number;
  isOnline: boolean;
}

const TARGET_SAMPLE_RATE = 16000;
const STORAGE_MUTED_KEY = 'bodacare_walkie_muted';

function loadMutedPeers(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_MUTED_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((id): id is string => typeof id === 'string')
      : [];
  } catch {
    return [];
  }
}

function downsampleTo16k(
  input: Float32Array,
  inputSampleRate: number
): Int16Array {
  if (inputSampleRate === TARGET_SAMPLE_RATE) {
    const out = new Int16Array(input.length);
    for (let i = 0; i < input.length; i++) {
      const s = Math.max(-1, Math.min(1, input[i]));
      out[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
    }
    return out;
  }

  const ratio = inputSampleRate / TARGET_SAMPLE_RATE;
  const outputLen = Math.max(1, Math.floor(input.length / ratio));
  const out = new Int16Array(outputLen);

  for (let i = 0; i < outputLen; i++) {
    const pos = i * ratio;
    const idx = Math.floor(pos);
    const frac = pos - idx;
    const s0 = input[idx] ?? 0;
    const s1 = input[Math.min(idx + 1, input.length - 1)] ?? s0;
    const sample = Math.max(-1, Math.min(1, s0 + (s1 - s0) * frac));
    out[i] = sample < 0 ? sample * 0x8000 : sample * 0x7fff;
  }
  return out;
}

function int16ToFloat32(pcmBytes: ArrayBuffer, byteOffset: number, byteLength: number): Float32Array {
  const sampleCount = Math.floor(byteLength / 2);
  const view = new DataView(pcmBytes, byteOffset, sampleCount * 2);
  const out = new Float32Array(sampleCount);
  for (let i = 0; i < sampleCount; i++) {
    out[i] = view.getInt16(i * 2, true) / 32768;
  }
  return out;
}

export function useWalkieTalkie({
  uid,
  name,
  stage,
  lat,
  lng,
  isOnline,
}: UseWalkieTalkieParams) {
  const [isEnabled, setIsEnabled] = useState(false);
  const [connectionState, setConnectionState] =
    useState<WalkieConnectionState>('off');
  const [peers, setPeers] = useState<WalkiePeer[]>([]);
  const [activeSpeaker, setActiveSpeaker] = useState<WalkieSpeakerInfo | null>(
    null
  );
  const [isPttHeld, setIsPttHeld] = useState(false);
  const [isOpenMic, setIsOpenMic] = useState(false);
  const [isSpeakerMuted, setIsSpeakerMuted] = useState(false);
  const [mutedPeerUids, setMutedPeerUids] = useState<string[]>(() => loadMutedPeers());
  const [micLevel, setMicLevel] = useState(0);
  const [micError, setMicError] = useState(false);

  const isTransmitting = isEnabled && (isPttHeld || isOpenMic);

  const wsRef = useRef<WebSocket | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const micSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const muteGainRef = useRef<GainNode | null>(null);
  const speakerTimelineRef = useRef<Map<string, number>>(new Map());
  const reconnectTimerRef = useRef<number | null>(null);
  const pingTimerRef = useRef<number | null>(null);
  const isEnabledRef = useRef(isEnabled);
  isEnabledRef.current = isEnabled;
  const isTransmittingRef = useRef(isTransmitting);
  isTransmittingRef.current = isTransmitting;
  const isSpeakerMutedRef = useRef(isSpeakerMuted);
  isSpeakerMutedRef.current = isSpeakerMuted;
  const mutedPeerUidsRef = useRef<Set<string>>(new Set(mutedPeerUids));
  mutedPeerUidsRef.current = new Set(mutedPeerUids);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_MUTED_KEY, JSON.stringify(mutedPeerUids));
    } catch {}
  }, [mutedPeerUids]);

  const profileRef = useRef({ uid, name, stage, lat, lng });
  profileRef.current = { uid, name, stage, lat, lng };

  const ensureAudioContext = useCallback(async () => {
    if (typeof window === 'undefined') return null;
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!Ctx) return null;

    if (!audioCtxRef.current || audioCtxRef.current.state === 'closed') {
      try {
        audioCtxRef.current = new Ctx({ sampleRate: TARGET_SAMPLE_RATE });
      } catch {
        audioCtxRef.current = new Ctx();
      }
    }
    if (audioCtxRef.current.state === 'suspended') {
      try {
        await audioCtxRef.current.resume();
      } catch {}
    }
    return audioCtxRef.current;
  }, []);

  const playCueTone = useCallback(
    (freqStart: number, freqEnd: number) => {
      if (isSpeakerMutedRef.current) return;
      const ctx = audioCtxRef.current;
      if (!ctx || ctx.state !== 'running') return;
      try {
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freqStart, now);
        osc.frequency.exponentialRampToValueAtTime(freqEnd, now + 0.045);
        gain.gain.setValueAtTime(0.04, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.06);
      } catch {}
    },
    []
  );

  const stopMicCapture = useCallback(() => {
    if (processorRef.current) {
      try {
        processorRef.current.disconnect();
      } catch {}
      processorRef.current.onaudioprocess = null;
      processorRef.current = null;
    }
    if (micSourceRef.current) {
      try {
        micSourceRef.current.disconnect();
      } catch {}
      micSourceRef.current = null;
    }
    if (muteGainRef.current) {
      try {
        muteGainRef.current.disconnect();
      } catch {}
      muteGainRef.current = null;
    }
    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((t) => t.stop());
      micStreamRef.current = null;
    }
    setMicLevel(0);
  }, []);

  const startMicCapture = useCallback(async (): Promise<boolean> => {
    setMicError(false);
    if (micStreamRef.current && processorRef.current) {
      return true;
    }
    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices?.getUserMedia
    ) {
      setMicError(true);
      return false;
    }

    try {
      const ctx = await ensureAudioContext();
      if (!ctx) {
        setMicError(true);
        return false;
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          channelCount: 1,
        },
      });

      micStreamRef.current = stream;
      const source = ctx.createMediaStreamSource(stream);
      micSourceRef.current = source;

      const processor = ctx.createScriptProcessor(2048, 1, 1);
      processorRef.current = processor;

      const muteGain = ctx.createGain();
      muteGain.gain.value = 0;
      muteGainRef.current = muteGain;

      processor.onaudioprocess = (event) => {
        if (!isTransmittingRef.current) {
          setMicLevel(0);
          return;
        }
        const input = event.inputBuffer.getChannelData(0);
        let sumSq = 0;
        for (let i = 0; i < input.length; i += 4) {
          sumSq += input[i] * input[i];
        }
        const rms = Math.sqrt(sumSq / Math.max(1, input.length / 4));
        setMicLevel(Math.min(1, rms * 4.5));

        const ws = wsRef.current;
        if (ws && ws.readyState === WebSocket.OPEN) {
          const pcm16 = downsampleTo16k(input, ctx.sampleRate);
          ws.send(pcm16.buffer as ArrayBuffer);
        }
      };

      source.connect(processor);
      processor.connect(muteGain);
      muteGain.connect(ctx.destination);
      return true;
    } catch {
      stopMicCapture();
      setMicError(true);
      return false;
    }
  }, [ensureAudioContext, stopMicCapture]);

  // Sync transmit state (ptt_start / ptt_stop + mic capture)
  useEffect(() => {
    const ws = wsRef.current;
    if (!isEnabled) {
      stopMicCapture();
      return;
    }

    if (isTransmitting) {
      let active = true;
      startMicCapture().then((ok) => {
        if (!active) return;
        if (!ok) {
          setIsPttHeld(false);
          setIsOpenMic(false);
          return;
        }
        playCueTone(560, 820);
        if (ws && ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ type: 'ptt_start' }));
        }
      });
      return () => {
        active = false;
      };
    } else {
      stopMicCapture();
      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: 'ptt_stop' }));
      }
    }
  }, [isEnabled, isTransmitting, startMicCapture, stopMicCapture, playCueTone]);

  const handleIncomingBinaryAudio = useCallback(
    async (arrayBuf: ArrayBuffer) => {
      if (isSpeakerMutedRef.current) return;
      if (arrayBuf.byteLength < 8) return;

      const headerView = new DataView(arrayBuf);
      const metaLen = headerView.getUint32(0, false);
      if (metaLen <= 0 || 4 + metaLen >= arrayBuf.byteLength) return;

      let meta: { uid: string; name: string; stage?: string; distanceKm: number; sr?: number };
      try {
        const metaStr = new TextDecoder().decode(
          new Uint8Array(arrayBuf, 4, metaLen)
        );
        meta = JSON.parse(metaStr);
      } catch {
        return;
      }

      if (mutedPeerUidsRef.current.has(meta.uid)) return;

      const ctx = await ensureAudioContext();
      if (!ctx) return;

      const pcmOffset = 4 + metaLen;
      const pcmLen = arrayBuf.byteLength - pcmOffset;
      const floatSamples = int16ToFloat32(arrayBuf, pcmOffset, pcmLen);
      if (floatSamples.length === 0) return;

      const sampleRate = meta.sr || TARGET_SAMPLE_RATE;
      const buffer = ctx.createBuffer(1, floatSamples.length, sampleRate);
      buffer.getChannelData(0).set(floatSamples);

      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(ctx.destination);

      const now = ctx.currentTime;
      const prevEnd = speakerTimelineRef.current.get(meta.uid) ?? 0;
      const startAt =
        prevEnd < now + 0.02 || prevEnd > now + 0.65 ? now + 0.04 : prevEnd;
      source.start(startAt);
      speakerTimelineRef.current.set(meta.uid, startAt + buffer.duration);

      setActiveSpeaker({
        uid: meta.uid,
        name: meta.name,
        stage: meta.stage,
        distanceKm: meta.distanceKm,
      });
    },
    [ensureAudioContext]
  );

  // WebSocket lifecycle while Walkie-Talkie mode is enabled
  useEffect(() => {
    if (!isEnabled || !uid || !isOnline) {
      if (reconnectTimerRef.current !== null) {
        window.clearTimeout(reconnectTimerRef.current);
        reconnectTimerRef.current = null;
      }
      if (pingTimerRef.current !== null) {
        window.clearInterval(pingTimerRef.current);
        pingTimerRef.current = null;
      }
      if (wsRef.current) {
        try {
          wsRef.current.close(1000, 'Walkie disabled');
        } catch {}
        wsRef.current = null;
      }
      setPeers([]);
      setActiveSpeaker(null);
      setConnectionState(isEnabled && !isOnline ? 'reconnecting' : 'off');
      return;
    }

    let closedByEffect = false;
    let attempt = 0;

    const connect = () => {
      if (closedByEffect || !isEnabledRef.current) return;
      setConnectionState(attempt === 0 ? 'connecting' : 'reconnecting');

      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${proto}//${window.location.host}/ws/walkie`);
      ws.binaryType = 'arraybuffer';
      wsRef.current = ws;

      ws.onopen = () => {
        if (closedByEffect) {
          ws.close();
          return;
        }
        attempt = 0;
        setConnectionState('connected');
        const p = profileRef.current;
        ws.send(
          JSON.stringify({
            type: 'join',
            uid: p.uid,
            name: p.name,
            stage: p.stage,
            lat: p.lat,
            lng: p.lng,
          })
        );
        if (isTransmittingRef.current) {
          ws.send(JSON.stringify({ type: 'ptt_start' }));
        }

        if (pingTimerRef.current !== null) {
          window.clearInterval(pingTimerRef.current);
        }
        pingTimerRef.current = window.setInterval(() => {
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({ type: 'ping' }));
          }
        }, 25000);
      };

      ws.onmessage = (event) => {
        if (event.data instanceof ArrayBuffer) {
          handleIncomingBinaryAudio(event.data);
          return;
        }
        if (typeof event.data !== 'string') return;
        try {
          const msg = JSON.parse(event.data) as {
            type?: string;
            peers?: WalkiePeer[];
            uid?: string;
            name?: string;
            stage?: string;
            distanceKm?: number;
            isSpeaking?: boolean;
          };
          if (msg.type === 'peers' && Array.isArray(msg.peers)) {
            setPeers(msg.peers);
            const speakingPeer = msg.peers.find(
              (p) => p.isSpeaking && !mutedPeerUidsRef.current.has(p.uid)
            );
            setActiveSpeaker(
              speakingPeer
                ? {
                    uid: speakingPeer.uid,
                    name: speakingPeer.name,
                    stage: speakingPeer.stage,
                    distanceKm: speakingPeer.distanceKm,
                  }
                : null
            );
          } else if (msg.type === 'speaker_state' && msg.uid) {
            if (msg.isSpeaking) {
              if (!mutedPeerUidsRef.current.has(msg.uid)) {
                playCueTone(680, 520);
                setActiveSpeaker({
                  uid: msg.uid,
                  name: msg.name || 'Boda Rider',
                  stage: msg.stage,
                  distanceKm: msg.distanceKm ?? 0,
                });
              }
            } else {
              setActiveSpeaker((prev) => (prev?.uid === msg.uid ? null : prev));
            }
          }
        } catch {}
      };

      ws.onclose = () => {
        if (pingTimerRef.current !== null) {
          window.clearInterval(pingTimerRef.current);
          pingTimerRef.current = null;
        }
        wsRef.current = null;
        if (closedByEffect || !isEnabledRef.current) return;

        setConnectionState('reconnecting');
        const delayMs = Math.min(5000, 1000 * Math.pow(1.5, attempt));
        attempt += 1;
        reconnectTimerRef.current = window.setTimeout(connect, delayMs);
      };

      ws.onerror = () => {
        try {
          ws.close();
        } catch {}
      };
    };

    connect();

    return () => {
      closedByEffect = true;
      if (reconnectTimerRef.current !== null) {
        window.clearTimeout(reconnectTimerRef.current);
        reconnectTimerRef.current = null;
      }
      if (pingTimerRef.current !== null) {
        window.clearInterval(pingTimerRef.current);
        pingTimerRef.current = null;
      }
      if (wsRef.current) {
        try {
          wsRef.current.close(1000, 'Walkie effect cleanup');
        } catch {}
        wsRef.current = null;
      }
    };
  }, [isEnabled, uid, isOnline, handleIncomingBinaryAudio, playCueTone]);

  // Push live location updates to walkie server while connected
  useEffect(() => {
    const ws = wsRef.current;
    if (!isEnabled || !ws || ws.readyState !== WebSocket.OPEN) return;
    ws.send(
      JSON.stringify({
        type: 'location',
        lat,
        lng,
        stage,
        name,
      })
    );
  }, [isEnabled, lat, lng, stage, name]);

  const toggleEnabled = useCallback(async () => {
    if (isEnabled) {
      setIsPttHeld(false);
      setIsOpenMic(false);
      setIsEnabled(false);
      setMicError(false);
    } else {
      await ensureAudioContext();
      setMicError(false);
      setIsEnabled(true);
    }
  }, [isEnabled, ensureAudioContext]);

  const startPtt = useCallback(async () => {
    if (!isEnabledRef.current) return;
    await ensureAudioContext();
    setIsPttHeld(true);
  }, [ensureAudioContext]);

  const stopPtt = useCallback(() => {
    setIsPttHeld(false);
  }, []);

  const stopTransmitting = useCallback(() => {
    setIsPttHeld(false);
    setIsOpenMic(false);
  }, []);

  const toggleOpenMic = useCallback(async () => {
    if (!isEnabledRef.current) return;
    await ensureAudioContext();
    setIsPttHeld(false);
    setIsOpenMic((prev) => !prev);
  }, [ensureAudioContext]);

  const toggleSpeakerMute = useCallback(() => {
    setIsSpeakerMuted((prev) => !prev);
  }, []);

  const toggleMutePeer = useCallback((peerUid: string) => {
    setMutedPeerUids((prev) => {
      const exists = prev.includes(peerUid);
      const next = exists ? prev.filter((id) => id !== peerUid) : [...prev, peerUid];
      if (!exists) {
        setActiveSpeaker((current) => (current?.uid === peerUid ? null : current));
      }
      return next;
    });
  }, []);

  const disableWalkie = useCallback(() => {
    setIsPttHeld(false);
    setIsOpenMic(false);
    setIsEnabled(false);
  }, []);

  return {
    isEnabled,
    connectionState,
    peers,
    activeSpeaker,
    isPttHeld,
    isOpenMic,
    isTransmitting,
    isSpeakerMuted,
    mutedPeerUids,
    micLevel,
    micError,
    toggleEnabled,
    startPtt,
    stopPtt,
    stopTransmitting,
    toggleOpenMic,
    toggleSpeakerMute,
    toggleMutePeer,
    disableWalkie,
  };
}
