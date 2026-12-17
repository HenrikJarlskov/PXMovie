import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Trophy, RotateCcw, Home, Sparkles, Crown, Download, Check } from 'lucide-react';
import type { ParticipantPublicState } from '../types/quiz';
import { AvatarImage } from './AvatarImage';
import { SoundToggle } from './SoundToggle';
import { quizAudio, unlockAudio } from '../utils/sound';
import { launchInteractiveFirework, startWinnerFireworks } from '../utils/effects';

interface FinalPodiumProps {
  quizName: string;
  roomCode?: string;
  questionCount: number;
  neutralizedCount?: number;
  participants: ParticipantPublicState[];
  currentParticipantId?: string | null;
  isHost: boolean;
  onHostNewQuiz: () => void;
  onGoHome: () => void;
}

const MEDAL_STYLES = {
  gold: {
    label: '1st Place · Gold Trophy',
    shortLabel: '1st',
    ring: 'ring-[3px] ring-[#F5C55B] shadow-[0_0_28px_rgba(245,197,91,0.55)]',
    trophyColor: 'text-[#F5C55B]',
    pedestalBg:
      'bg-gradient-to-b from-[#332914] via-[#221D14] to-[#161A22] border-[#E5B454]/70',
    pedestalHeight: 'min-h-[184px] sm:min-h-[218px]',
  },
  silver: {
    label: '2nd Place · Silver Trophy',
    shortLabel: '2nd',
    ring: 'ring-2 ring-[#C0C7D6]',
    trophyColor: 'text-[#D1D7E4]',
    pedestalBg: 'bg-gradient-to-b from-[#1E232E] to-[#161A22] border-[#9BA4B8]/40',
    pedestalHeight: 'min-h-[144px] sm:min-h-[174px]',
  },
  bronze: {
    label: '3rd Place · Bronze Trophy',
    shortLabel: '3rd',
    ring: 'ring-2 ring-[#CD8756]',
    trophyColor: 'text-[#D69262]',
    pedestalBg: 'bg-gradient-to-b from-[#261D17] to-[#161A22] border-[#CD8756]/40',
    pedestalHeight: 'min-h-[124px] sm:min-h-[148px]',
  },
};

const GLITTER_SPARKLES: Array<{
  top: string;
  left: string;
  size: number;
  delay: string;
  duration: string;
  color: string;
}> = [
  { top: '-12%', left: '12%', size: 18, delay: '0s', duration: '1.6s', color: '#FDE68A' },
  { top: '-14%', left: '78%', size: 15, delay: '0.45s', duration: '1.9s', color: '#FFFBEB' },
  { top: '14%', left: '-18%', size: 16, delay: '0.9s', duration: '1.7s', color: '#F5C55B' },
  { top: '18%', left: '102%', size: 20, delay: '0.25s', duration: '2.0s', color: '#FDE68A' },
  { top: '64%', left: '-16%', size: 14, delay: '1.2s', duration: '1.8s', color: '#FFFBEB' },
  { top: '68%', left: '100%', size: 16, delay: '0.65s', duration: '1.65s', color: '#E5B454' },
  { top: '94%', left: '16%', size: 14, delay: '1.05s', duration: '2.1s', color: '#FDE68A' },
  { top: '92%', left: '78%', size: 17, delay: '0.35s', duration: '1.75s', color: '#FFFBEB' },
];

const SparkleStar: React.FC<{ size: number; color: string }> = ({ size, color }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    aria-hidden="true"
  >
    <path
      d="M12 1L14.6 9.4L23 12L14.6 14.6L12 23L9.4 14.6L1 12L9.4 9.4L12 1Z"
      fill={color}
    />
  </svg>
);

export const FinalPodium: React.FC<FinalPodiumProps> = ({
  quizName,
  roomCode,
  questionCount,
  neutralizedCount = 0,
  participants,
  currentParticipantId,
  isHost,
  onHostNewQuiz,
  onGoHome,
}) => {
  const first = participants[0];
  const second = participants[1];
  const third = participants[2];
  const rest = participants.slice(3);
  const scoredQuestionCount = Math.max(0, questionCount - neutralizedCount);

  const [pdfDownloaded, setPdfDownloaded] = useState(false);
  const [pdfLoading, setPdfLoading] = useState(false);
  const stopMusicRef = useRef<(() => void) | null>(null);
  const stopFireworksRef = useRef<(() => void) | null>(null);

  const handleDownloadPdf = async () => {
    if (pdfLoading) return;
    setPdfLoading(true);
    try {
      const { downloadQuizResultsPdf } = await import('../utils/resultsPdf');
      downloadQuizResultsPdf({
        quizName,
        roomCode,
        questionCount: scoredQuestionCount,
        neutralizedCount,
        participants,
      });
      setPdfDownloaded(true);
      setTimeout(() => setPdfDownloaded(false), 2400);
    } finally {
      setPdfLoading(false);
    }
  };

  const runGrandCelebration = useCallback(() => {
    stopMusicRef.current?.();
    stopFireworksRef.current?.();

    unlockAudio();
    stopMusicRef.current = quizAudio.playWinnerCelebration();
    stopFireworksRef.current = startWinnerFireworks(
      (intensity) => {
        quizAudio.playFireworkBurst(0, intensity);
      },
      () => {
        quizAudio.playFireworkLaunch(0);
      }
    );
  }, []);

  const handleStageFireworkTap = useCallback(
    (e: React.MouseEvent<HTMLElement>) => {
      if (participants.length === 0) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest('button, a, input, select, textarea')) return;
      if (typeof window === 'undefined' || window.innerWidth <= 0) return;
      const xNorm = e.clientX / window.innerWidth;
      const yNorm = Math.min(0.45, Math.max(0.14, e.clientY / window.innerHeight));
      unlockAudio();
      launchInteractiveFirework(
        xNorm,
        yNorm,
        () => quizAudio.playFireworkBurst(0, 0.95),
        () => quizAudio.playFireworkLaunch(0)
      );
    },
    [participants.length]
  );

  useEffect(() => {
    if (participants.length === 0) return;
    runGrandCelebration();

    return () => {
      stopMusicRef.current?.();
      stopFireworksRef.current?.();
      stopMusicRef.current = null;
      stopFireworksRef.current = null;
    };
  }, [participants.length, runGrandCelebration]);

  const renderWinnerAvatar = (avatarId: string, ringClass: string) => (
    <div className="relative mb-3 flex items-center justify-center p-4">
      {/* Rotating Golden Light Rays */}
      <div
        aria-hidden="true"
        className="winner-rays pointer-events-none absolute -inset-7 rounded-full"
      />

      {/* Soft Pulsing Golden Aura */}
      <div
        aria-hidden="true"
        className="winner-aura pointer-events-none absolute -inset-4 rounded-full"
      />

      {/* Floating Crown Accent */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-2.5 left-1/2 z-20 -translate-x-1/2 drop-shadow-[0_2px_10px_rgba(245,197,91,0.85)]"
      >
        <Crown className="h-7 w-7 fill-[#F5C55B] text-[#FFFBEB]" />
      </div>

      {/* Circular Avatar with Specular Shining Sweep */}
      <div className="relative z-10 overflow-hidden rounded-full">
        <AvatarImage avatarId={avatarId} size="xl" className={ringClass} />
        <div
          aria-hidden="true"
          className="winner-shine-sweep pointer-events-none absolute inset-y-0 -left-1/2 w-1/2"
        />
      </div>

      {/* Twinkling 4-Point Glitter Sparkles Around the Perimeter */}
      {GLITTER_SPARKLES.map((sp, i) => (
        <span
          key={i}
          aria-hidden="true"
          className="glitter-star pointer-events-none absolute z-20"
          style={{
            top: sp.top,
            left: sp.left,
            animationDelay: sp.delay,
            animationDuration: sp.duration,
          }}
        >
          <SparkleStar size={sp.size} color={sp.color} />
        </span>
      ))}
    </div>
  );

  const renderPodiumSlot = (
    player: ParticipantPublicState | undefined,
    tier: 'gold' | 'silver' | 'bronze',
    orderClass: string
  ) => {
    if (!player) return null;
    const style = MEDAL_STYLES[tier];
    const isMe = currentParticipantId === player.id;
    const isWinner = tier === 'gold';

    return (
      <div className={`flex flex-col items-center ${orderClass}`}>
        <div className="mb-3 flex flex-col items-center text-center">
          {isWinner ? (
            renderWinnerAvatar(player.avatarId, style.ring)
          ) : (
            <div className="relative mb-2">
              <AvatarImage avatarId={player.avatarId} size="lg" className={style.ring} />
            </div>
          )}
          <p
            className={`max-w-[170px] truncate font-semibold text-[#F4F1EA] ${
              isWinner ? 'text-lg sm:text-xl' : 'text-base'
            }`}
          >
            {player.name}
            {isMe ? ' (You)' : ''}
          </p>
          <p className="mt-0.5 text-xs text-[#9BA4B8] tabular-nums">
            {player.correctCount}/{scoredQuestionCount} correct
          </p>
        </div>

        <div
          className={`flex w-full flex-col items-center justify-between rounded-t-2xl border p-4 text-center ${style.pedestalBg} ${style.pedestalHeight}`}
        >
          <div className="flex flex-col items-center gap-1.5">
            <Trophy
              className={`${isWinner ? 'h-10 w-10' : 'h-7 w-7'} ${style.trophyColor}`}
              aria-hidden="true"
            />
            <span className="text-xs font-medium text-[#C8CFDE]">{style.label}</span>
          </div>

          <div className="mt-4">
            <p className="font-mono text-2xl sm:text-3xl font-bold text-[#F4F1EA] tabular-nums">
              {player.score.toLocaleString()}
            </p>
            <p className="text-xs text-[#8D96AA]">points</p>
          </div>
        </div>
      </div>
    );
  };

  return (
    <section
      onClick={handleStageFireworkTap}
      className="oscars-red-curtain relative min-h-[calc(100vh-3.5rem)] overflow-hidden"
    >
      {/* Top Oscars Velvet Curtain Valance Swags & Golden Fringe Trim */}
      <div
        aria-hidden="true"
        className="oscars-curtain-swags pointer-events-none absolute inset-x-0 top-0 z-0 h-16 border-b-2 border-[#E5B454]/60 opacity-95 shadow-[0_12px_32px_rgba(0,0,0,0.75)]"
      />

      {/* Side Velvet Drapery Vignette & Golden Stage Spotlight Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 bg-gradient-to-b from-black/25 via-transparent to-[#0D0F14]/85"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 z-0 w-16 sm:w-28 bg-gradient-to-r from-[#180104]/90 via-[#4A0610]/45 to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-0 z-0 w-16 sm:w-28 bg-gradient-to-l from-[#180104]/90 via-[#4A0610]/45 to-transparent"
      />

      <div className="relative z-10 mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:py-14">
        <div className="flex flex-col items-center text-center">
          <p className="text-sm font-medium text-[#F5C55B] drop-shadow">
            Final Results <span aria-hidden="true">·</span> {questionCount} Questions
            {neutralizedCount > 0 && (
              <>
                {' '}
                <span aria-hidden="true">·</span> {neutralizedCount} Neutralized
              </>
            )}
          </p>
          <h1 className="mt-2 font-display text-3xl sm:text-5xl font-bold tracking-tight text-[#F4F1EA] drop-shadow-[0_2px_14px_rgba(0,0,0,0.65)]">
            {quizName}
          </h1>
          {first && (
            <p className="mt-2 text-sm text-[#F4F1EA]/90 drop-shadow">
              Champion: <span className="font-semibold text-[#F5C55B]">{first.name}</span>{' '}
              <span aria-hidden="true">·</span>{' '}
              <span className="font-mono tabular-nums">{first.score.toLocaleString()} pts</span>
            </p>
          )}
        </div>

        {participants.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-[#E5B454]/30 bg-[#12090D]/90 backdrop-blur-md p-10 text-center shadow-2xl">
            <p className="text-[#C8CFDE]">No participants recorded scores in this quiz.</p>
          </div>
        ) : (
          <>
            {/* Top 3 Podium */}
            <div className="mt-10 grid grid-cols-1 items-end gap-6 sm:grid-cols-3 sm:gap-5">
              {renderPodiumSlot(second, 'silver', 'order-2 sm:order-1')}
              {renderPodiumSlot(first, 'gold', 'order-1 sm:order-2')}
              {renderPodiumSlot(third, 'bronze', 'order-3 sm:order-3')}
            </div>

            {/* Remaining Participants (4th and below) */}
            {rest.length > 0 && (
              <div className="mt-10 rounded-2xl border border-[#E5B454]/35 bg-[#12080C]/90 backdrop-blur-md overflow-hidden shadow-2xl">
                <div className="border-b border-[#E5B454]/25 px-5 py-4">
                  <h2 className="font-display text-lg font-semibold text-[#F4F1EA]">
                    Full Standings
                  </h2>
                </div>
                <ol className="divide-y divide-[#2E131B]">
                  {rest.map((player, idx) => {
                    const rank = idx + 4;
                    const isMe = currentParticipantId === player.id;
                    return (
                      <li
                        key={player.id}
                        className={`flex items-center justify-between gap-4 px-5 py-3.5 ${
                          isMe ? 'bg-[#E5B454]/15' : ''
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-3.5">
                          <span className="w-7 font-mono text-sm font-semibold text-[#C8CFDE] tabular-nums">
                            #{rank}
                          </span>
                          <AvatarImage avatarId={player.avatarId} size="sm" />
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-[#F4F1EA]">
                              {player.name}
                              {isMe ? ' (You)' : ''}
                            </p>
                            <p className="text-xs text-[#C8CFDE]/80 tabular-nums">
                              {player.correctCount}/{scoredQuestionCount} correct
                            </p>
                          </div>
                        </div>
                        <div className="shrink-0 text-right">
                          <p className="font-mono text-base font-bold text-[#F4F1EA] tabular-nums">
                            {player.score.toLocaleString()}
                          </p>
                          <p className="text-xs text-[#C8CFDE]/80">pts</p>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              </div>
            )}
          </>
        )}

        {/* Actions */}
        <div className="mt-10 flex flex-wrap items-center justify-center gap-3.5">
          {isHost && (
            <button
              type="button"
              onClick={handleDownloadPdf}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[#E5B454] px-6 py-3 text-sm font-semibold text-[#0D0F14] hover:bg-[#EEBF66] transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-lg"
            >
              {pdfDownloaded ? (
                <>
                  <Check className="h-4 w-4" aria-hidden="true" />
                  PDF Saved
                </>
              ) : (
                <>
                  <Download className="h-4 w-4" aria-hidden="true" />
                  Download Results
                </>
              )}
            </button>
          )}
          {participants.length > 0 && (
            <button
              type="button"
              onClick={runGrandCelebration}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-[#E5B454]/60 bg-[#2A1419]/90 px-5 py-3 text-sm font-semibold text-[#F5C55B] hover:border-[#F5C55B] hover:bg-[#3A1A22] transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-lg"
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              Replay Fireworks
            </button>
          )}
          <SoundToggle className="min-h-[48px] rounded-xl px-4 text-sm bg-[#160B0F]/90" />
          {isHost && (
            <button
              type="button"
              onClick={onHostNewQuiz}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-[#E5B454]/35 bg-[#160B0F]/90 px-6 py-3 text-sm font-semibold text-[#F4F1EA] hover:border-[#E5B454] transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-lg"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Host Another Quiz
            </button>
          )}
          <button
            type="button"
            onClick={onGoHome}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-[#E5B454]/35 bg-[#160B0F]/90 px-6 py-3 text-sm font-semibold text-[#F4F1EA] hover:border-[#E5B454] transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-lg"
          >
            <Home className="h-4 w-4" aria-hidden="true" />
            Back to Home
          </button>
        </div>
      </div>
    </section>
  );
};
