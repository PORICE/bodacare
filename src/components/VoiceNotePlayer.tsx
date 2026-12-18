import React, { useEffect, useRef, useState } from 'react';
import { Play, Square, Trash2, Volume2 } from 'lucide-react';
import { Translations } from '../translations';

interface VoiceNotePlayerProps {
  dict: Translations;
  src: string;
  durationSec?: number;
  onRemove?: () => void;
}

export const VoiceNotePlayer: React.FC<VoiceNotePlayerProps> = ({
  dict,
  src,
  durationSec,
  onRemove,
}) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    const audio = new Audio(src);
    audioRef.current = audio;

    const handleEnded = () => setIsPlaying(false);
    const handlePause = () => setIsPlaying(false);

    audio.addEventListener('ended', handleEnded);
    audio.addEventListener('pause', handlePause);

    return () => {
      audio.pause();
      audio.removeEventListener('ended', handleEnded);
      audio.removeEventListener('pause', handlePause);
      audioRef.current = null;
      setIsPlaying(false);
    };
  }, [src]);

  const handleTogglePlay = async () => {
    const audio = audioRef.current;
    if (!audio) return;

    if (isPlaying) {
      audio.pause();
      audio.currentTime = 0;
      setIsPlaying(false);
      return;
    }

    try {
      audio.currentTime = 0;
      await audio.play();
      setIsPlaying(true);
    } catch {
      setIsPlaying(false);
    }
  };

  const formattedDuration =
    typeof durationSec === 'number' && durationSec > 0
      ? `0:${String(durationSec).padStart(2, '0')}`
      : '';

  return (
    <div className="w-full flex items-center gap-2">
      <button
        type="button"
        onClick={handleTogglePlay}
        className="flex-1 min-w-0 min-h-[48px] px-3.5 rounded-xl border border-[#D1D5DB] dark:border-[#343B46] bg-white dark:bg-boda-surface-dark text-boda-ink dark:text-boda-ink-light text-[15px] font-semibold inline-flex items-center justify-between gap-2 hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
      >
        <span className="inline-flex items-center gap-2 min-w-0">
          {isPlaying ? (
            <Square className="w-4 h-4 text-[#D71920] shrink-0 fill-current" />
          ) : (
            <Play className="w-4 h-4 text-[#16843B] shrink-0 fill-current" />
          )}
          <span className="truncate">
            {isPlaying ? dict.pauseVoiceNote : dict.playVoiceNote}
          </span>
        </span>
        <span className="inline-flex items-center gap-1.5 text-[13px] text-boda-muted dark:text-boda-muted-light tabular-nums shrink-0">
          <Volume2 className="w-4 h-4" />
          {formattedDuration && <span>{formattedDuration}</span>}
        </span>
      </button>

      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          aria-label={dict.removeVoiceNote}
          className="min-h-[48px] min-w-[48px] px-3 rounded-xl border border-[#D1D5DB] dark:border-[#343B46] bg-white dark:bg-boda-surface-dark text-boda-muted dark:text-boda-muted-light hover:text-[#D71920] dark:hover:text-[#F87171] inline-flex items-center justify-center transition-colors shrink-0"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      )}
    </div>
  );
};
