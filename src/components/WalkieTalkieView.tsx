import React from 'react';
import { ArrowLeft, Mic, MicOff, Radio, Volume2, VolumeX } from 'lucide-react';
import { Translations } from '../translations';
import {
  WalkieConnectionState,
  WalkiePeer,
  WalkieSpeakerInfo,
} from '../hooks/useWalkieTalkie';

interface WalkieTalkieViewProps {
  dict: Translations;
  isEnabled: boolean;
  connectionState: WalkieConnectionState;
  peers: WalkiePeer[];
  activeSpeaker: WalkieSpeakerInfo | null;
  isPttHeld: boolean;
  isOpenMic: boolean;
  isTransmitting: boolean;
  isSpeakerMuted: boolean;
  mutedPeerUids: string[];
  micLevel: number;
  micError: boolean;
  onToggleEnabled: () => void;
  onStartPtt: () => void;
  onStopPtt: () => void;
  onToggleOpenMic: () => void;
  onToggleSpeakerMute: () => void;
  onToggleMutePeer: (peerUid: string) => void;
  backLabel: string;
  onBack: () => void;
}

export const WalkieTalkieView: React.FC<WalkieTalkieViewProps> = ({
  dict,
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
  onToggleEnabled,
  onStartPtt,
  onStopPtt,
  onToggleOpenMic,
  onToggleSpeakerMute,
  onToggleMutePeer,
  backLabel,
  onBack,
}) => {
  const statusCopy = !isEnabled
    ? dict.walkieOffState
    : connectionState === 'connecting'
    ? dict.walkieConnecting
    : connectionState === 'reconnecting'
    ? dict.walkieReconnecting
    : peers.length > 0
    ? dict.walkiePeersCount(peers.length)
    : dict.walkieNoPeersNearby;

  return (
    <div className="flex-1 flex flex-col px-6 pb-10">
      <div className="flex items-center justify-between mb-4">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[48px] -ml-2 px-2 inline-flex items-center gap-1.5 text-[16px] font-semibold text-boda-ink dark:text-boda-ink-light hover:opacity-75 transition-opacity"
        >
          <ArrowLeft className="w-5 h-5" />
          <span>{backLabel}</span>
        </button>

        {isEnabled && (
          <button
            type="button"
            onClick={onToggleSpeakerMute}
            className="min-h-[48px] px-3.5 rounded-xl border border-[#D1D5DB] dark:border-[#2E353E] bg-white dark:bg-boda-surface-dark text-boda-ink dark:text-boda-ink-light text-[14px] font-semibold inline-flex items-center gap-1.5 hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
          >
            {isSpeakerMuted ? (
              <VolumeX className="w-4 h-4 text-[#D71920]" />
            ) : (
              <Volume2 className="w-4 h-4 text-[#16843B]" />
            )}
            <span>
              {isSpeakerMuted ? dict.walkieSpeakerMuted : dict.walkieSpeakerOn}
            </span>
          </button>
        )}
      </div>

      <h1 className="text-[26px] font-bold text-boda-ink dark:text-boda-ink-light text-balance">
        {dict.walkieTitle}
      </h1>
      <p className="text-[15px] text-boda-muted dark:text-boda-muted-light mt-1 mb-5">
        {dict.walkieSubtitle}
      </p>

      {/* Channel On/Off Switch */}
      <div className="p-4 rounded-2xl border border-[#E5E7EB] dark:border-[#2A3038] bg-boda-surface dark:bg-boda-surface-dark flex items-center justify-between gap-4 mb-5">
        <div className="min-w-0">
          <p className="text-[16px] font-semibold text-boda-ink dark:text-boda-ink-light">
            {dict.walkieToggleLabel}
          </p>
          <p className="text-[13px] text-boda-muted dark:text-boda-muted-light mt-0.5">
            {dict.walkieToggleHint}
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={isEnabled}
          onClick={onToggleEnabled}
          className={`min-h-[48px] min-w-[60px] px-1 flex items-center rounded-full transition-colors duration-150 shrink-0 ${
            isEnabled
              ? 'bg-boda-success justify-end'
              : 'bg-[#D1D5DB] dark:bg-[#374151] justify-start'
          }`}
        >
          <span className="w-7 h-7 rounded-full bg-white shadow-xs" />
        </button>
      </div>

      {/* Live Status & Active Speaker Banner */}
      <div className="mb-6 space-y-2 text-center">
        <p className="text-[15px] font-semibold text-boda-ink dark:text-boda-ink-light tabular-nums">
          {statusCopy}
        </p>

        {isTransmitting && (
          <p className="text-[14px] font-bold text-[#D71920]">
            {dict.walkieYouSpeaking}
          </p>
        )}

        {!isTransmitting && activeSpeaker && (
          <p className="text-[14px] font-bold text-[#16843B] dark:text-[#4ADE80] tabular-nums">
            {dict.walkieSpeakingNow(
              activeSpeaker.name,
              activeSpeaker.distanceKm.toFixed(1)
            )}
          </p>
        )}

        {micError && (
          <p className="text-[14px] font-semibold text-[#D71920]">
            {dict.walkieMicDenied}
          </p>
        )}
      </div>

      {/* Push-to-Talk & Open Mic Controls */}
      {isEnabled && (
        <div className="flex flex-col items-center gap-4 mb-6">
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              if (!isOpenMic) onStartPtt();
            }}
            onPointerUp={() => {
              if (isPttHeld) onStopPtt();
            }}
            onPointerLeave={() => {
              if (isPttHeld) onStopPtt();
            }}
            onPointerCancel={() => {
              if (isPttHeld) onStopPtt();
            }}
            onKeyDown={(e) => {
              if ((e.key === ' ' || e.key === 'Enter') && !e.repeat && !isOpenMic) {
                e.preventDefault();
                onStartPtt();
              }
            }}
            onKeyUp={(e) => {
              if ((e.key === ' ' || e.key === 'Enter') && isPttHeld) {
                e.preventDefault();
                onStopPtt();
              }
            }}
            disabled={isOpenMic}
            className={`w-36 h-36 rounded-full flex flex-col items-center justify-center gap-2 select-none touch-none transition-transform duration-150 ${
              isTransmitting
                ? 'bg-boda-sos text-white scale-[0.97]'
                : 'bg-[#15172B] dark:bg-boda-surface text-white dark:text-boda-ink hover:opacity-95'
            } ${isOpenMic ? 'opacity-60 cursor-default' : 'cursor-pointer'}`}
          >
            {isTransmitting ? (
              <Mic className="w-8 h-8" />
            ) : (
              <Radio className="w-8 h-8" />
            )}
            <span className="text-[14px] font-bold px-3 text-center leading-tight">
              {isTransmitting ? dict.walkieTransmitting : dict.walkieHoldToTalk}
            </span>
          </button>

          {/* Compositor-only live audio input meter */}
          <div className="w-48 h-1.5 rounded-full bg-[#E5E7EB] dark:bg-[#2A3038] overflow-hidden">
            <div
              className="h-full w-full bg-boda-sos origin-left transition-transform duration-75"
              style={{
                transform: `scaleX(${isTransmitting ? Math.max(0.06, micLevel) : 0})`,
              }}
            />
          </div>

          <button
            type="button"
            onClick={onToggleOpenMic}
            className={`w-full min-h-[48px] px-4 rounded-xl border text-[15px] font-semibold inline-flex items-center justify-center gap-2 transition-colors ${
              isOpenMic
                ? 'bg-boda-sos border-[#D71920] text-white'
                : 'bg-white dark:bg-boda-surface-dark border-[#D1D5DB] dark:border-[#2E353E] text-boda-ink dark:text-boda-ink-light hover:bg-black/5 dark:hover:bg-white/5'
            }`}
          >
            {isOpenMic ? (
              <MicOff className="w-4 h-4 shrink-0" />
            ) : (
              <Mic className="w-4 h-4 text-[#16843B] shrink-0" />
            )}
            <span>
              {isOpenMic ? dict.walkieOpenMicStop : dict.walkieOpenMicStart}
            </span>
          </button>
        </div>
      )}

      {/* Nearby Active Listeners List */}
      {isEnabled && peers.length > 0 && (
        <section className="pt-2">
          <h2 className="text-[15px] font-bold text-boda-ink dark:text-boda-ink-light mb-2">
            {dict.walkieNearbyListTitle}
          </h2>
          <ul className="divide-y divide-[#E5E7EB] dark:divide-[#262C34] border-t border-b border-[#E5E7EB] dark:border-[#262C34]">
            {peers.map((peer) => {
              const isMuted = mutedPeerUids.includes(peer.uid);
              return (
                <li
                  key={peer.uid}
                  className="py-3 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 min-w-0">
                      <p className={`text-[15px] font-semibold truncate ${isMuted ? 'text-boda-muted dark:text-boda-muted-light' : 'text-boda-ink dark:text-boda-ink-light'}`}>
                        {peer.name}
                      </p>
                      {isMuted && (
                        <span className="text-[11px] font-bold uppercase tracking-wide text-[#D71920] shrink-0">
                          {dict.walkieMutedTag}
                        </span>
                      )}
                    </div>
                    <p className="text-[13px] text-boda-muted dark:text-boda-muted-light truncate tabular-nums">
                      {[
                        peer.stage || null,
                        dict.awayLabel(peer.distanceKm.toFixed(1)),
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {!isMuted && peer.isSpeaking && (
                      <Volume2
                        className="w-4 h-4 text-[#16843B] shrink-0"
                        aria-label={dict.walkieTransmitting}
                      />
                    )}
                    <button
                      type="button"
                      aria-pressed={isMuted}
                      onClick={() => onToggleMutePeer(peer.uid)}
                      className={`min-h-[38px] px-3 rounded-xl border text-[12px] font-semibold inline-flex items-center gap-1.5 transition-colors ${
                        isMuted
                          ? 'border-[#D71920]/40 bg-[#FCEBED]/60 dark:bg-[#3B2026]/50 text-[#D71920]'
                          : 'border-[#D1D5DB] dark:border-[#2E353E] bg-white dark:bg-boda-surface-dark text-boda-ink dark:text-boda-ink-light hover:bg-black/5 dark:hover:bg-white/5'
                      }`}
                    >
                      {isMuted ? (
                        <Volume2 className="w-3.5 h-3.5" />
                      ) : (
                        <VolumeX className="w-3.5 h-3.5" />
                      )}
                      <span>{isMuted ? dict.walkieUnmutePeer : dict.walkieMutePeer}</span>
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
};
