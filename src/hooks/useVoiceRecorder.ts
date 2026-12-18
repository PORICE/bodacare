import { useCallback, useEffect, useRef, useState } from 'react';

export const MAX_VOICE_DURATION_SEC = 15;
export const MAX_VOICE_DATA_URL_LENGTH = 138000;

export interface RecordedVoiceNote {
  dataUrl: string;
  durationSec: number;
}

const MIME_CANDIDATES = [
  'audio/webm;codecs=opus',
  'audio/webm',
  'audio/mp4',
  'audio/ogg;codecs=opus',
];

function pickSupportedMimeType(): string | undefined {
  if (typeof MediaRecorder === 'undefined') return undefined;
  if (typeof MediaRecorder.isTypeSupported !== 'function') return undefined;
  return MIME_CANDIDATES.find((mime) => MediaRecorder.isTypeSupported(mime));
}

function blobToNormalizedDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const baseMime = (blob.type || 'audio/webm').split(';')[0].trim() || 'audio/webm';
    const normalizedBlob = new Blob([blob], { type: baseMime });
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to encode audio'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read audio'));
    reader.readAsDataURL(normalizedBlob);
  });
}

export function useVoiceRecorder(
  onRecorded: (note: RecordedVoiceNote) => void
) {
  const [isRecording, setIsRecording] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [errorType, setErrorType] = useState<'mic' | 'size' | null>(null);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const tickTimerRef = useRef<number | null>(null);
  const autoStopTimerRef = useRef<number | null>(null);
  const startedAtRef = useRef<number>(0);
  const cancelledRef = useRef<boolean>(false);
  const onRecordedRef = useRef(onRecorded);
  onRecordedRef.current = onRecorded;

  const cleanupStreams = useCallback(() => {
    if (tickTimerRef.current !== null) {
      window.clearInterval(tickTimerRef.current);
      tickTimerRef.current = null;
    }
    if (autoStopTimerRef.current !== null) {
      window.clearTimeout(autoStopTimerRef.current);
      autoStopTimerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    recorderRef.current = null;
  }, []);

  useEffect(() => {
    return () => {
      cancelledRef.current = true;
      if (recorderRef.current && recorderRef.current.state !== 'inactive') {
        try {
          recorderRef.current.stop();
        } catch {}
      }
      cleanupStreams();
    };
  }, [cleanupStreams]);

  const stopRecording = useCallback(() => {
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      try {
        recorderRef.current.stop();
      } catch {
        cleanupStreams();
        setIsRecording(false);
      }
    } else {
      cleanupStreams();
      setIsRecording(false);
    }
  }, [cleanupStreams]);

  const cancelRecording = useCallback(() => {
    cancelledRef.current = true;
    setErrorType(null);
    stopRecording();
    setElapsedSec(0);
  }, [stopRecording]);

  const startRecording = useCallback(async (): Promise<boolean> => {
    setErrorType(null);

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === 'undefined'
    ) {
      setErrorType('mic');
      return false;
    }

    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      return true;
    }

    cancelledRef.current = false;
    chunksRef.current = [];

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          channelCount: 1,
        },
      });

      if (cancelledRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        return false;
      }

      streamRef.current = stream;
      const mimeType = pickSupportedMimeType();
      const options: MediaRecorderOptions = mimeType
        ? { mimeType, audioBitsPerSecond: 16000 }
        : { audioBitsPerSecond: 16000 };

      let recorder: MediaRecorder;
      try {
        recorder = new MediaRecorder(stream, options);
      } catch {
        recorder = new MediaRecorder(stream);
      }

      recorderRef.current = recorder;
      startedAtRef.current = Date.now();
      setElapsedSec(0);
      setIsRecording(true);

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onstop = async () => {
        const wasCancelled = cancelledRef.current;
        const durationSec = Math.min(
          MAX_VOICE_DURATION_SEC,
          Math.max(1, Math.round((Date.now() - startedAtRef.current) / 1000))
        );
        const chunks = chunksRef.current;
        const mime = recorder.mimeType || mimeType || 'audio/webm';

        cleanupStreams();
        setIsRecording(false);
        setElapsedSec(0);

        if (wasCancelled || chunks.length === 0) return;

        try {
          const blob = new Blob(chunks, { type: mime });
          const dataUrl = await blobToNormalizedDataUrl(blob);
          if (dataUrl.length > MAX_VOICE_DATA_URL_LENGTH) {
            setErrorType('size');
            return;
          }
          onRecordedRef.current({ dataUrl, durationSec });
        } catch {
          setErrorType('size');
        }
      };

      recorder.onerror = () => {
        cleanupStreams();
        setIsRecording(false);
        setElapsedSec(0);
        setErrorType('mic');
      };

      recorder.start(250);

      tickTimerRef.current = window.setInterval(() => {
        const sec = Math.min(
          MAX_VOICE_DURATION_SEC,
          Math.floor((Date.now() - startedAtRef.current) / 1000)
        );
        setElapsedSec(sec);
      }, 250);

      autoStopTimerRef.current = window.setTimeout(() => {
        if (recorderRef.current && recorderRef.current.state !== 'inactive') {
          try {
            recorderRef.current.stop();
          } catch {}
        }
      }, MAX_VOICE_DURATION_SEC * 1000);

      return true;
    } catch {
      cleanupStreams();
      setIsRecording(false);
      setElapsedSec(0);
      setErrorType('mic');
      return false;
    }
  }, [cleanupStreams]);

  return {
    isRecording,
    elapsedSec,
    errorType,
    clearError: () => setErrorType(null),
    startRecording,
    stopRecording,
    cancelRecording,
  };
}
