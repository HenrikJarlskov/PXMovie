import React, { Suspense, lazy, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  ArrowDownRight,
  ArrowUpDown,
  ArrowUpRight,
  Ban,
  BookOpen,
  Camera,
  Check,
  CheckCircle2,
  Copy,
  Crown,
  ExternalLink,
  Flag,
  Flame,
  Link2,
  Lock,
  Minus,
  Monitor,
  Play,
  RotateCcw,
  Scissors,
  SkipForward,
  Sparkles,
  Target,
  TrendingDown,
  TrendingUp,
  Trophy,
  UserCheck,
  Users,
  XCircle,
} from 'lucide-react';
import type {
  LobbyChatMessage,
  LobbyGameHitEvent,
  LobbyGameState,
  ParticipantPublicState,
  RoomPublicState,
} from '../types/quiz';
import { AvatarImage } from './AvatarImage';
import { SoundToggle } from './SoundToggle';
import { LobbyChat } from './LobbyChat';
import { LobbyPopcornGame } from './LobbyPopcornGame';
import { FuseTimerBar, ReadingTimerBar } from './FuseTimerBar';
import { QuestionMediaStage } from './QuestionMediaStage';
import { QuoteStage } from './QuoteStage';
import { ScriptExcerptStage } from './ScriptExcerptStage';
import { PlotSummaryStage } from './PlotSummaryStage';
import { InCharacterActorBanner } from './InCharacterInput';
import { CharacterMoviePortraitStage } from './CharacterMovieInput';
import { FinaleFireFrame } from './FinaleFireFrame';
import { KickoffSequence } from './KickoffSequence';
import { HostBriefingView } from './HostBriefingView';
import { quizAudio, unlockAudio } from '../utils/sound';
import { triggerAnswerRevealEffects } from '../utils/effects';
import { useScreenWakeLock } from '../hooks/useScreenWakeLock';
import { usePreloadQuestionMedia } from '../hooks/usePreloadQuestionMedia';

const FinalPodium = lazy(() =>
  import('./FinalPodium').then((m) => ({ default: m.FinalPodium }))
);
const RaceStatusView = lazy(() =>
  import('./RaceStatusView').then((m) => ({ default: m.RaceStatusView }))
);

interface HostViewProps {
  roomState: RoomPublicState | null;
  connected: boolean;
  error: string | null;
  clockOffsetMs: number;
  chatMessages: LobbyChatMessage[];
  onSendChat: (text: string) => void;
  subscribeLobbyGame: (listener: (game: LobbyGameState) => void) => () => void;
  subscribeLobbyGameHit: (listener: (hit: LobbyGameHitEvent) => void) => () => void;
  onStartNext: () => void;
  onRevealNow: () => void;
  onNeutralizeQuestion: () => void;
  onRestoreQuestion: () => void;
  onHostNewQuiz: () => void;
  onGoHome: () => void;
}

export const HostView: React.FC<HostViewProps> = ({
  roomState,
  connected,
  error,
  clockOffsetMs,
  chatMessages,
  onSendChat,
  subscribeLobbyGame,
  subscribeLobbyGameHit,
  onStartNext,
  onRevealNow,
  onNeutralizeQuestion,
  onRestoreQuestion,
  onHostNewQuiz,
  onGoHome,
}) => {
  const [copied, setCopied] = useState(false);
  const [countdownSec, setCountdownSec] = useState(3);
  const [confirmNeutralize, setConfirmNeutralize] = useState(false);
  const [briefingDismissedRoomCode, setBriefingDismissedRoomCode] = useState<string | null>(
    null
  );
  const [carpetWalkers, setCarpetWalkers] = useState<
    Array<{ walkKey: string; id: string; name: string; avatarId: string; offsetMs: number }>
  >([]);
  const [recentArrivalIds, setRecentArrivalIds] = useState<string[]>([]);
  const knownLobbyIdsRef = useRef<Set<string>>(new Set());
  const lastCountdownSecRef = useRef<number | null>(null);
  const lastRevealKeyRef = useRef<string | null>(null);

  // Refs for smooth FLIP row reordering animations when standings change after each question
  const rowElementsRef = useRef<Map<string, HTMLLIElement>>(new Map());
  const prevRowTopsRef = useRef<Map<string, number>>(new Map());

  // Prevent host monitor/laptop/tablet screen from sleeping while running a live quiz
  useScreenWakeLock(roomState !== null && roomState.status !== 'FINISHED');
  // Preload active question posters, stills, and portraits during the 3s COUNTDOWN phase
  usePreloadQuestionMedia(roomState?.currentQuestion);

  // Detect newly joined participants in the Lobby and animate their character crossing the Red Carpet into Joined Participants
  useEffect(() => {
    if (!roomState || roomState.status !== 'LOBBY') {
      knownLobbyIdsRef.current.clear();
      setCarpetWalkers([]);
      return;
    }

    const currentIds = new Set(roomState.participants.map((p) => p.id));
    // Remove any IDs that left
    for (const oldId of Array.from(knownLobbyIdsRef.current)) {
      if (!currentIds.has(oldId)) {
        knownLobbyIdsRef.current.delete(oldId);
      }
    }

    const newlyJoined = roomState.participants.filter(
      (p) => !knownLobbyIdsRef.current.has(p.id)
    );

    if (newlyJoined.length === 0) return;

    const now = Date.now();
    const addedWalkers = newlyJoined.map((p, idx) => {
      knownLobbyIdsRef.current.add(p.id);
      return {
        walkKey: `${p.id}-${now}-${idx}`,
        id: p.id,
        name: p.name,
        avatarId: p.avatarId,
        offsetMs: idx * 450,
      };
    });

    setCarpetWalkers((prev) => [...prev, ...addedWalkers]);

    const timers: Array<ReturnType<typeof setTimeout>> = [];
    addedWalkers.forEach((walker) => {
      // Trigger golden VIP entrance glow as they finish crossing the carpet into Joined Participants
      timers.push(
        setTimeout(() => {
          setRecentArrivalIds((prev) =>
            prev.includes(walker.id) ? prev : [...prev, walker.id]
          );
        }, 2600 + walker.offsetMs)
      );
      timers.push(
        setTimeout(() => {
          setCarpetWalkers((prev) => prev.filter((w) => w.walkKey !== walker.walkKey));
        }, 3550 + walker.offsetMs)
      );
      timers.push(
        setTimeout(() => {
          setRecentArrivalIds((prev) => prev.filter((id) => id !== walker.id));
        }, 4200 + walker.offsetMs)
      );
    });

    return () => {
      timers.forEach((t) => clearTimeout(t));
    };
  }, [roomState]);

  // Only update React state during 3-2-1 COUNTDOWN (1 update/sec instead of 12.5/sec across entire quiz)
  useEffect(() => {
    if (roomState?.status !== 'COUNTDOWN' || !roomState?.phaseEndsAt) {
      lastCountdownSecRef.current = null;
      return;
    }

    const updateCountdown = () => {
      const nowServer = Date.now() + clockOffsetMs;
      const left = Math.max(0, (roomState.phaseEndsAt ?? 0) - nowServer);
      const sec = Math.max(1, Math.ceil(left / 1000));
      if (sec !== lastCountdownSecRef.current) {
        lastCountdownSecRef.current = sec;
        setCountdownSec(sec);
        quizAudio.countdownTick(sec);
      }
    };

    updateCountdown();
    const id = setInterval(updateCountdown, 100);
    return () => clearInterval(id);
  }, [roomState?.phaseEndsAt, roomState?.status, clockOffsetMs]);

  // Countdown alerts + Burning Fuse audio on EVERY active question
  useEffect(() => {
    setConfirmNeutralize(false);

    if (roomState?.status === 'COUNTDOWN') {
      if (roomState.currentQuestion?.isFinale) {
        quizAudio.finaleAlert();
      } else if (roomState.currentQuestion?.isQuickRound) {
        quizAudio.quickRoundAlert();
      }
      return undefined;
    }

    if (roomState?.status === 'QUESTION' && roomState.currentQuestion) {
      return quizAudio.startFuseSound(
        roomState.currentQuestion.roundTimeLimitSeconds
      );
    }

    return undefined;
  }, [
    roomState?.status,
    roomState?.currentQuestionIndex,
    roomState?.currentQuestion?.id,
    roomState?.currentQuestion?.isFinale,
    roomState?.currentQuestion?.isQuickRound,
    roomState?.currentQuestion?.roundTimeLimitSeconds,
  ]);

  useEffect(() => {
    if (roomState?.currentQuestionNeutralized) {
      setConfirmNeutralize(false);
    }
  }, [roomState?.currentQuestionNeutralized]);

  useEffect(() => {
    const revealKey = `${roomState?.currentQuestionIndex ?? -1}-${roomState?.status ?? ''}`;
    if (
      roomState?.status === 'REVEAL' &&
      revealKey !== lastRevealKeyRef.current
    ) {
      lastRevealKeyRef.current = revealKey;
      if (!roomState.currentQuestionNeutralized) {
        quizAudio.playDynamiteBoom();
        quizAudio.revealFanfare();
        return triggerAnswerRevealEffects('host');
      }
    }
    return undefined;
  }, [
    roomState?.status,
    roomState?.currentQuestionIndex,
    roomState?.currentQuestionNeutralized,
  ]);

  // FLIP animation: smoothly glide participant rows to their new Y positions when rankings change
  const participantOrderSignature = roomState
    ? `${roomState.status}:${roomState.currentQuestionIndex}:${roomState.currentQuestionNeutralized}:${roomState.participants
        .map((p) => `${p.id}:${p.rank}:${p.score}`)
        .join('|')}`
    : '';

  useLayoutEffect(() => {
    if (!roomState || roomState.status === 'LOBBY' || roomState.status === 'FINISHED') {
      prevRowTopsRef.current.clear();
      return;
    }

    const nextTops = new Map<string, number>();
    roomState.participants.forEach((p) => {
      const el = rowElementsRef.current.get(p.id);
      if (!el) return;
      const rect = el.getBoundingClientRect();
      nextTops.set(p.id, rect.top);

      const prevTop = prevRowTopsRef.current.get(p.id);
      if (prevTop !== undefined) {
        const deltaY = prevTop - rect.top;
        if (Math.abs(deltaY) > 3 && typeof el.animate === 'function') {
          try {
            el.animate(
              [
                { transform: `translateY(${deltaY}px)` },
                { transform: 'translateY(0px)' },
              ],
              {
                duration: 680,
                easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
              }
            );
          } catch {
            // Ignore if Web Animations API is unavailable
          }
        }
      }
    });

    prevRowTopsRef.current = nextTops;
  }, [participantOrderSignature, roomState]);

  if (error) {
    return (
      <main className="mx-auto max-w-xl px-4 py-16 text-center">
        <div className="rounded-2xl border border-rose-500/40 bg-[#161A22] p-8">
          <h1 className="font-display text-2xl font-bold text-[#F4F1EA]">
            Unable to Connect to Room
          </h1>
          <p className="mt-2 text-sm text-rose-200">{error}</p>
          <button
            type="button"
            onClick={onGoHome}
            className="mt-6 min-h-[44px] rounded-xl bg-[#E5B454] px-5 py-2.5 text-sm font-semibold text-[#0D0F14] cursor-pointer"
          >
            Return Home
          </button>
        </div>
      </main>
    );
  }

  if (!roomState) {
    return (
      <main className="mx-auto max-w-xl px-4 py-20 text-center">
        <p className="text-sm text-[#9BA4B8]">Connecting to Quiz Master control room...</p>
      </main>
    );
  }

  if (roomState.status === 'FINISHED') {
    return (
      <Suspense fallback={<main className="mx-auto max-w-xl px-4 py-20 text-center text-sm text-[#9BA4B8]">Preparing Awards Podium...</main>}>
        <FinalPodium
          quizName={roomState.quizName}
          roomCode={roomState.roomCode}
          questionCount={roomState.questionCount}
          neutralizedCount={roomState.neutralizedCount}
          participants={roomState.participants}
          isHost={true}
          onHostNewQuiz={onHostNewQuiz}
          onGoHome={onGoHome}
        />
      </Suspense>
    );
  }

  const joinUrl = `${window.location.origin}/?join=${roomState.roomCode}`;

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(joinUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // Fallback if clipboard blocked
    }
  };

  // PRE-LOBBY BRIEFING SCREEN (Dark filmstrip & jumping popcorn How-to-Play guide)
  if (
    roomState.status === 'LOBBY' &&
    briefingDismissedRoomCode !== roomState.roomCode
  ) {
    return (
      <HostBriefingView
        quizName={roomState.quizName}
        roomCode={roomState.roomCode}
        questionCount={roomState.questionCount}
        timeLimitSeconds={roomState.timeLimitSeconds}
        difficulty={roomState.difficulty}
        participantCount={roomState.participants.length}
        onContinue={() => setBriefingDismissedRoomCode(roomState.roomCode)}
      />
    );
  }

  // LOBBY VIEW WITH RED CARPET & PHOTOGRAPHERS' FLASHES
  if (roomState.status === 'LOBBY') {
    const PAPARAZZI_FLASH_SPOTS = [
      { top: '8%', left: '7%', delay: '0s', duration: '2.8s', size: 'h-24 w-24' },
      { top: '14%', left: '24%', delay: '1.1s', duration: '3.4s', size: 'h-20 w-20' },
      { top: '10%', left: '52%', delay: '0.55s', duration: '2.6s', size: 'h-28 w-28' },
      { top: '16%', left: '76%', delay: '1.75s', duration: '3.1s', size: 'h-24 w-24' },
      { top: '9%', left: '91%', delay: '0.3s', duration: '2.9s', size: 'h-20 w-20' },
      { top: '38%', left: '4%', delay: '1.4s', duration: '3.2s', size: 'h-24 w-24' },
      { top: '44%', left: '94%', delay: '0.85s', duration: '2.7s', size: 'h-24 w-24' },
      { top: '72%', left: '11%', delay: '2.05s', duration: '3.5s', size: 'h-28 w-28' },
      { top: '68%', left: '48%', delay: '0.15s', duration: '2.5s', size: 'h-24 w-24' },
      { top: '76%', left: '86%', delay: '1.3s', duration: '3.0s', size: 'h-28 w-28' },
    ];

    return (
      <main className="relative min-h-[calc(100vh-3.5rem)] overflow-hidden">
        {/* Premiere Red Carpet & Paparazzi Flashes Full-Screen Background */}
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#0B0609]"
        >
          {/* Ambient Premiere Searchlights & Velvet Stage Glow */}
          <div
            className="absolute inset-0"
            style={{
              backgroundImage:
                'radial-gradient(ellipse 85% 50% at 50% 0%, rgba(229, 180, 84, 0.20) 0%, rgba(153, 17, 36, 0.24) 45%, transparent 80%), radial-gradient(ellipse 95% 65% at 50% 100%, rgba(185, 18, 40, 0.55) 0%, rgba(110, 10, 24, 0.38) 50%, rgba(11, 6, 9, 0.95) 100%)',
            }}
          />

          {/* Perspective Red Carpet Floor Runner Spanning the Background */}
          <div
            className="absolute inset-x-0 bottom-0 h-[62%] opacity-90"
            style={{
              backgroundImage:
                'linear-gradient(180deg, rgba(84, 8, 19, 0.15) 0%, rgba(145, 14, 32, 0.55) 35%, rgba(178, 19, 41, 0.78) 70%, rgba(118, 10, 25, 0.92) 100%)',
            }}
          />
          {/* Gold Carpet Trim Borders & Velvet Stanchion Lines */}
          <div
            className="absolute inset-x-6 sm:inset-x-16 bottom-0 h-[56%] border-x-2 border-[#E5B454]/35 opacity-75"
            style={{
              backgroundImage:
                'repeating-linear-gradient(90deg, rgba(229,180,84,0.06) 0px, rgba(229,180,84,0.06) 2px, transparent 2px, transparent 64px)',
            }}
          />

          {/* Randomized Photographers' Camera Flash Bursts */}
          {PAPARAZZI_FLASH_SPOTS.map((spot, idx) => (
            <div
              key={idx}
              className={`animate-paparazzi-flash absolute ${spot.size} flex items-center justify-center`}
              style={{
                top: spot.top,
                left: spot.left,
                animationDelay: spot.delay,
                animationDuration: spot.duration,
              }}
            >
              <div className="absolute inset-0 rounded-full bg-[radial-gradient(circle,rgba(255,253,240,0.92)_0%,rgba(245,197,91,0.45)_38%,transparent_72%)]" />
              <div className="h-[2px] w-full bg-gradient-to-r from-transparent via-white to-transparent opacity-90" />
              <div className="absolute h-full w-[2px] bg-gradient-to-b from-transparent via-white to-transparent opacity-90" />
            </div>
          ))}
        </div>

        <div className="relative z-10 mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
          <div className="flex flex-col gap-4 border-b border-[#E5B454]/25 pb-6 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="inline-flex items-center gap-2 text-xs font-medium text-[#F5C55B] tabular-nums">
                <Camera className="h-3.5 w-3.5 text-[#E5B454]" aria-hidden="true" />
                <span>
                  Red Carpet Premiere Lobby <span aria-hidden="true">·</span>{' '}
                  {roomState.difficulty} Difficulty <span aria-hidden="true">·</span>{' '}
                  {roomState.questionCount} Questions <span aria-hidden="true">·</span>{' '}
                  {roomState.timeLimitSeconds}s per Question <span aria-hidden="true">·</span> Max{' '}
                  {roomState.maxParticipants} Players
                </span>
              </p>
              <h1 className="mt-1.5 font-display text-3xl sm:text-4xl font-bold text-[#F4F1EA] drop-shadow">
                {roomState.quizName}
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setBriefingDismissedRoomCode(null)}
                className="inline-flex min-h-[50px] items-center gap-2 rounded-xl border border-[#3A2830] bg-[#161015]/90 px-4 py-2.5 text-sm font-medium text-[#F4F1EA] hover:border-[#E5B454]/60 hover:text-[#F5C55B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <BookOpen className="h-4 w-4 text-[#E5B454]" aria-hidden="true" />
                How to Play
              </button>
              <SoundToggle className="min-h-[50px] rounded-xl px-4 text-sm bg-[#161015]/90" />
              <button
                type="button"
                onClick={() => {
                  unlockAudio();
                  onStartNext();
                }}
                className="inline-flex min-h-[50px] items-center justify-center gap-2.5 rounded-xl bg-[#E5B454] px-7 py-3 text-base font-semibold text-[#0D0F14] hover:bg-[#EEBF66] transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-lg"
              >
                <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                Start Quiz
              </button>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
            {/* Invite & QR Column */}
            <div className="lg:col-span-5">
              <div className="rounded-2xl border border-[#E5B454]/35 bg-[#161015]/90 backdrop-blur-md p-6 shadow-2xl">
                <p className="text-xs font-medium text-[#D5C3C8]">Room Code</p>
                <p className="mt-1 font-mono text-4xl sm:text-5xl font-bold tracking-[0.18em] text-[#E5B454] tabular-nums">
                  {roomState.roomCode}
                </p>

                <div className="mt-6 flex flex-col items-center rounded-xl bg-white p-4 shadow-inner">
                  <QRCodeSVG value={joinUrl} size={184} level="M" />
                </div>

                <div className="mt-6">
                  <label htmlFor="invite-url" className="block text-xs font-medium text-[#D5C3C8]">
                    Participant Join URL
                  </label>
                  <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                    <input
                      id="invite-url"
                      type="text"
                      readOnly
                      value={joinUrl}
                      className="min-h-[44px] flex-1 truncate rounded-xl border border-[#3B222A] bg-[#0D080B] px-3.5 font-mono text-xs text-[#F4F1EA] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleCopyLink}
                      className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#E5B454]/40 bg-[#26141B] px-4 py-2 text-xs font-semibold text-[#F4F1EA] hover:border-[#E5B454] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {copied ? (
                        <>
                          <Check className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-4 w-4" aria-hidden="true" />
                          Copy Link
                        </>
                      )}
                    </button>
                  </div>

                  <a
                    href={joinUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-[#E5B454] hover:underline"
                  >
                    Open participant join screen in a new tab
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </div>
              </div>
            </div>

            {/* Red Carpet Arrival Runway + Joined Participants Roster + Ephemeral Lobby Chat */}
            <div className="space-y-6 lg:col-span-7">
              <div className="rounded-2xl border border-[#E5B454]/40 bg-[#161015]/90 backdrop-blur-md p-6 shadow-2xl">
                {/* Interactive Red Carpet Runway Leading Into Joined Participants */}
                <div
                  aria-label="Red Carpet Arrivals"
                  className="relative mb-6 overflow-hidden rounded-2xl border-2 border-[#E5B454]/60 bg-[#24050C] shadow-[0_12px_32px_rgba(0,0,0,0.65)]"
                >
                  {/* Red Carpet Arrivals Headline */}
                  <div className="relative z-10 flex items-center border-b border-[#E5B454]/35 bg-[#130408]/90 px-4 py-2 text-[11px] font-semibold text-[#F5C55B]">
                    <span className="inline-flex items-center gap-1.5">
                      <Camera className="h-3.5 w-3.5 text-[#E5B454]" aria-hidden="true" />
                      Red Carpet Arrivals
                    </span>
                  </div>

                  {/* Plush Crimson Red Carpet Track */}
                  <div
                    className="relative h-28 w-full overflow-hidden px-4 py-3"
                    style={{
                      backgroundImage:
                        'linear-gradient(180deg, #580815 0%, #991126 22%, #B8162E 50%, #991126 78%, #4F0712 100%)',
                    }}
                  >
                    {/* Top & Bottom Golden Velvet Ropes & Brass Stanchions */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 top-1.5 h-1.5 border-y border-[#E5B454]/80 bg-gradient-to-r from-[#8A621C] via-[#F5C55B] to-[#8A621C]"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 bottom-1.5 h-1.5 border-y border-[#E5B454]/80 bg-gradient-to-r from-[#8A621C] via-[#F5C55B] to-[#8A621C]"
                    />

                    {/* Subtle Gold Carpet Pattern & Center Runner Lines */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-4 inset-y-4 border-y border-dashed border-[#F5C55B]/40"
                    />

                    {/* Runway Paparazzi Flash Bursts Along the Carpet Edges */}
                    {[
                      { left: '14%', top: '8%', delay: '0.1s' },
                      { left: '34%', top: '62%', delay: '0.7s' },
                      { left: '54%', top: '12%', delay: '0.35s' },
                      { left: '72%', top: '58%', delay: '1.05s' },
                      { left: '86%', top: '15%', delay: '0.5s' },
                    ].map((flash, i) => (
                      <div
                        key={i}
                        aria-hidden="true"
                        className="animate-paparazzi-flash pointer-events-none absolute h-14 w-14"
                        style={{
                          left: flash.left,
                          top: flash.top,
                          animationDelay: flash.delay,
                          animationDuration: carpetWalkers.length > 0 ? '1.3s' : '2.8s',
                        }}
                      >
                        <div className="h-full w-full rounded-full bg-[radial-gradient(circle,rgba(255,255,255,0.95)_0%,rgba(245,197,91,0.55)_40%,transparent_72%)]" />
                      </div>
                    ))}

                    {/* Animated Characters Crossing the Red Carpet When They Join */}
                    <div className="relative z-20 mx-4 h-full">
                      {carpetWalkers.map((walker) => (
                        <div
                          key={walker.walkKey}
                          className="animate-carpet-walk absolute inset-x-0 top-1/2 -translate-y-1/2 flex items-center"
                          style={{ animationDelay: `${walker.offsetMs}ms` }}
                        >
                          <div className="inline-flex items-center gap-2.5 rounded-full border-2 border-[#F5C55B] bg-[#120408]/95 py-1 pl-1.5 pr-3.5 shadow-[0_0_24px_rgba(245,197,91,0.75)]">
                            <AvatarImage
                              avatarId={walker.avatarId}
                              size="md"
                              className="ring-2 ring-[#F5C55B]"
                            />
                            <div className="text-left">
                              <p className="max-w-[130px] truncate text-xs font-bold text-[#FFFBEB]">
                                {walker.name}
                              </p>
                              <p className="text-[10px] font-medium text-[#F5C55B]">
                                Walking the Red Carpet!
                              </p>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Joined Participants Section */}
                <div className="flex items-center justify-between border-b border-[#382128] pb-4">
                  <div className="flex items-center gap-2.5">
                    <Users className="h-5 w-5 text-[#E5B454]" aria-hidden="true" />
                    <h2 className="font-display text-xl font-semibold text-[#F4F1EA]">
                      Joined Participants
                    </h2>
                  </div>
                  <span className="font-mono text-sm font-semibold text-[#F5C55B] tabular-nums">
                    {roomState.participants.length} / {roomState.maxParticipants}
                  </span>
                </div>

                {roomState.participants.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-8 text-center">
                    <p className="text-base font-medium text-[#F4F1EA]">
                      Waiting for players to step onto the Red Carpet
                    </p>
                    <p className="mt-1.5 max-w-sm text-sm text-[#C8B8BE]">
                      Share the URL or QR code on the left. Each player’s animated character will
                      cross the red carpet under the photographers’ flashes and enter here!
                    </p>
                  </div>
                ) : (
                  <ul className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {roomState.participants.map((p) => {
                      const isRecentArrival = recentArrivalIds.includes(p.id);
                      return (
                        <li
                          key={p.id}
                          className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 transition-colors ${
                            isRecentArrival
                              ? 'animate-vip-arrival border-[#F5C55B] bg-[#2B1018]'
                              : 'border-[#382128] bg-[#0D080B]'
                          }`}
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <AvatarImage avatarId={p.avatarId} size="md" />
                            <div className="min-w-0">
                              <p className="truncate text-sm font-semibold text-[#F4F1EA]">
                                {p.name}
                              </p>
                              <p className="text-xs text-[#E5B454]">
                                {p.connected ? 'On the Red Carpet · Ready' : 'Reconnecting'}
                              </p>
                            </div>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}

                {!connected && (
                  <p className="mt-4 text-xs text-amber-300">
                    Reconnecting to live server...
                  </p>
                )}
              </div>

              <LobbyPopcornGame
                role="host"
                connected={connected}
                clockOffsetMs={clockOffsetMs}
                subscribeLobbyGame={subscribeLobbyGame}
                subscribeLobbyGameHit={subscribeLobbyGameHit}
              />

              <LobbyChat
                messages={chatMessages}
                onSend={onSendChat}
                connected={connected}
                role="host"
              />
            </div>
          </div>
        </div>
      </main>
    );
  }

  // OSCARS PREMIERE KICKOFF ANIMATION BEFORE QUESTION 1 COUNTDOWN
  if (roomState.status === 'KICKOFF') {
    return (
      <KickoffSequence
        quizName={roomState.quizName}
        questionCount={roomState.questionCount}
        participants={roomState.participants}
        phaseEndsAt={roomState.phaseEndsAt}
        clockOffsetMs={clockOffsetMs}
        isHost={true}
        connected={connected}
        onSkip={onStartNext}
      />
    );
  }

  // 5-QUESTION RACE STATUS CHECKPOINT VIEW
  if (roomState.status === 'STATUS' && roomState.raceStatus) {
    return (
      <Suspense fallback={<main className="mx-auto max-w-xl px-4 py-20 text-center text-sm text-[#9BA4B8]">Loading Race Status...</main>}>
        <RaceStatusView
          quizName={roomState.quizName}
          raceStatus={roomState.raceStatus}
          isHost={true}
          connected={connected}
          onContinueNext={onStartNext}
        />
      </Suspense>
    );
  }

  // RUNNING GAME SHARED-SCREEN MONITOR VIEW (COUNTDOWN, QUESTION, REVEAL)
  const q = roomState.currentQuestion;

  const answeredCount = roomState.participants.filter((p) => p.hasAnswered).length;
  const scoredCount = roomState.participants.filter((p) => p.lastPointsEarned > 0).length;
  const isLastQuestion = q !== null && q.index + 1 >= q.total;
  const entersRaceStatusNext = q !== null && !isLastQuestion && (q.index + 1) % 5 === 0;
  const leaderScore =
    roomState.participants.length > 0
      ? Math.max(1, roomState.participants[0].score)
      : 1;

  // Per-question risers & slippers during REVEAL
  const risers: ParticipantPublicState[] =
    roomState.status === 'REVEAL' && !roomState.currentQuestionNeutralized
      ? roomState.participants
          .filter((p) => p.rankDelta > 0)
          .sort((a, b) => {
            if (b.rankDelta !== a.rankDelta) return b.rankDelta - a.rankDelta;
            if (b.lastPointsEarned !== a.lastPointsEarned)
              return b.lastPointsEarned - a.lastPointsEarned;
            return a.rank - b.rank;
          })
      : [];

  const slippers: ParticipantPublicState[] =
    roomState.status === 'REVEAL' && !roomState.currentQuestionNeutralized
      ? roomState.participants
          .filter((p) => p.rankDelta < 0)
          .sort((a, b) => {
            if (a.rankDelta !== b.rankDelta) return a.rankDelta - b.rankDelta;
            return a.lastPointsEarned - b.lastPointsEarned;
          })
      : [];

  const topRoundScorer: ParticipantPublicState | null =
    roomState.status === 'REVEAL' &&
    !roomState.currentQuestionNeutralized &&
    roomState.participants.length > 0
      ? [...roomState.participants].sort((a, b) => {
          if (b.lastPointsEarned !== a.lastPointsEarned)
            return b.lastPointsEarned - a.lastPointsEarned;
          return a.rank - b.rank;
        })[0]
      : null;

  const renderNextQuestionButton = (large = false) => (
    <button
      type="button"
      onClick={onStartNext}
      className={`inline-flex items-center justify-center gap-2 rounded-xl bg-[#E5B454] font-semibold text-[#0D0F14] hover:bg-[#EEBF66] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
        large ? 'min-h-[48px] px-6 py-3 text-base' : 'min-h-[44px] px-5 py-2.5 text-sm'
      }`}
    >
      {isLastQuestion ? (
        <>
          <Trophy className="h-4 w-4" aria-hidden="true" />
          Show Final Podium
        </>
      ) : entersRaceStatusNext ? (
        <>
          <Flag className="h-4 w-4" aria-hidden="true" />
          5-Question Race Status
        </>
      ) : (
        <>
          <SkipForward className="h-4 w-4" aria-hidden="true" />
          Start Next Question
        </>
      )}
    </button>
  );

  const renderNullifyControls = () => {
    if (roomState.status !== 'QUESTION' && roomState.status !== 'REVEAL') {
      return null;
    }

    if (roomState.currentQuestionNeutralized) {
      return (
        <button
          type="button"
          onClick={onRestoreQuestion}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-amber-400/60 bg-amber-500/15 px-4 py-2.5 text-sm font-semibold text-amber-200 hover:bg-amber-500/25 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          Restore Question &amp; Points
        </button>
      );
    }

    if (confirmNeutralize) {
      return (
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              onNeutralizeQuestion();
              setConfirmNeutralize(false);
            }}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-amber-500 px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-[#0D0F14] hover:bg-amber-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Ban className="h-4 w-4" aria-hidden="true" />
            Confirm Nullify (0 pts)
          </button>
          <button
            type="button"
            onClick={() => setConfirmNeutralize(false)}
            className="inline-flex min-h-[44px] items-center rounded-xl border border-[#323A4D] bg-[#161A22] px-3 py-2.5 text-xs sm:text-sm font-medium text-[#C8CFDE] hover:border-[#E5B454] hover:text-[#F4F1EA] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Cancel
          </button>
        </div>
      );
    }

    return (
      <button
        type="button"
        onClick={() => setConfirmNeutralize(true)}
        className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-amber-500/45 bg-[#161A22] px-4 py-2.5 text-sm font-semibold text-amber-300 hover:border-amber-400 hover:bg-amber-500/10 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
      >
        <Ban className="h-4 w-4" aria-hidden="true" />
        Nullify Question
      </button>
    );
  };

  return (
    <main
      className={`mx-auto max-w-7xl px-4 py-5 sm:px-6 lg:px-8 lg:py-7 ${
        roomState.status === 'COUNTDOWN' && q?.index === 0
          ? 'animate-countdown-dissolve-in'
          : ''
      }`}
    >
      {/* Shared Screen Top Control Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#232936] bg-[#161A22] px-5 py-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#9BA4B8] tabular-nums">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#E5B454]">
              <Monitor className="h-3.5 w-3.5" aria-hidden="true" />
              Shared Screen
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Room Code:{' '}
              <strong className="font-mono font-bold tracking-wider text-[#F4F1EA]">
                {roomState.roomCode}
              </strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Question {(q?.index ?? 0) + 1} of {q?.total ?? roomState.questionCount}
            </span>
            {q && (
              <>
                <span aria-hidden="true">·</span>
                <span>{q.category}</span>
                <span aria-hidden="true">·</span>
                <span>{q.difficulty}</span>
                {q.isFinale ? (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-semibold text-orange-300">The Finale (2×)</span>
                  </>
                ) : (
                  q.isQuickRound && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-semibold text-orange-300">Quick Round (2×)</span>
                    </>
                  )
                )}
              </>
            )}
          </div>
          <h1 className="mt-1 truncate font-display text-xl sm:text-2xl font-bold text-[#F4F1EA]">
            {roomState.quizName}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <SoundToggle className="min-h-[44px]" />

          {renderNullifyControls()}

          {roomState.status === 'QUESTION' && (
            <button
              type="button"
              onClick={onRevealNow}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#E5B454] px-4 py-2.5 text-sm font-semibold text-[#0D0F14] hover:bg-[#EEBF66] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <SkipForward className="h-4 w-4" aria-hidden="true" />
              End Timer &amp; Update Standings
            </button>
          )}

          {roomState.status === 'REVEAL' && renderNextQuestionButton(false)}
        </div>
      </div>

      {/* Shared Screen 2-Column Stage: Left = Countdown / Question + Burning Fuse (No Answers), Right = Animated Standings */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* LEFT COLUMN: COUNTDOWN OR ACTIVE QUESTION (WITHOUT ANSWERS) + BURNING FUSE COUNTER */}
        <div className="lg:col-span-5">
          <FinaleFireFrame
            active={Boolean(q?.isFinale)}
            finaleQuestionNumber={q?.finaleQuestionNumber}
            finaleTotalQuestions={q?.finaleTotalQuestions}
            innerClassName="p-6 sm:p-7"
          >
            {roomState.status === 'COUNTDOWN' && q ? (
              <div className="flex flex-col items-center py-6 text-center">
                {q.isFinale ? (
                  <div className="mb-3 inline-flex items-center gap-2 text-sm sm:text-base font-bold text-amber-200">
                    <Flame
                      className="h-5 w-5 text-orange-400 animate-fuse-spark"
                      aria-hidden="true"
                    />
                    <span>
                      The Finale
                      {q.finaleQuestionNumber &&
                      q.finaleTotalQuestions &&
                      q.finaleTotalQuestions > 1
                        ? ` (${q.finaleQuestionNumber}/${q.finaleTotalQuestions})`
                        : ''}{' '}
                      · 2× Points · {q.roundTimeLimitSeconds}s Filmstrip
                    </span>
                  </div>
                ) : (
                  q.isQuickRound && (
                    <div className="mb-3 inline-flex items-center gap-2 text-sm sm:text-base font-bold text-orange-300">
                      <Flame
                        className="h-5 w-5 text-orange-400 animate-fuse-spark"
                        aria-hidden="true"
                      />
                      <span>
                        Quick Round · 2× Points · {q.roundTimeLimitSeconds}s Filmstrip
                      </span>
                    </div>
                  )
                )}

                <p className="text-xs font-semibold uppercase tracking-wider text-[#9BA4B8] tabular-nums">
                  Up Next · Question {q.index + 1} of {q.total} · {q.category}
                </p>

                <div className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-[#E5B454]">
                  {q.mode === 'GUESS_CHARACTER_MOVIE' ? (
                    <>
                      <Sparkles className="h-4 w-4 text-[#E5B454]" aria-hidden="true" />
                      <span className="text-[#E5B454]">In Character · Character &amp; Movie</span>
                    </>
                  ) : q.mode === 'MULTI_SELECT_CHARACTERS' ? (
                    <>
                      <UserCheck className="h-4 w-4 text-teal-400" aria-hidden="true" />
                      <span className="text-teal-300">Role Call · Check 1–4 Played</span>
                    </>
                  ) : q.mode === 'MATCH_ACTOR_MOVIE' ? (
                    <>
                      <Link2 className="h-4 w-4 text-violet-400" aria-hidden="true" />
                      <span className="text-violet-300">Match Actor to Movie</span>
                    </>
                  ) : q.mode === 'ORDER_ITEMS' ? (
                    <>
                      <ArrowUpDown className="h-4 w-4 text-sky-400" aria-hidden="true" />
                      <span className="text-sky-300">
                        Order Top to Bottom
                        {q.orderData ? ` · ${q.orderData.criterionLabel}` : ''}
                      </span>
                    </>
                  ) : q.mode === 'SELECT_RIGHT' ? (
                    <>
                      <Target className="h-4 w-4" aria-hidden="true" />
                      <span>Select the Right Option</span>
                    </>
                  ) : (
                    <>
                      <Scissors className="h-4 w-4 text-rose-400" aria-hidden="true" />
                      <span className="text-rose-300">Remove 3 Wrong Answers</span>
                    </>
                  )}
                </div>

                <div
                  className={`mt-7 flex h-32 w-32 items-center justify-center rounded-full border-2 bg-[#0D0F14] ${
                    q.isFinale
                      ? 'border-orange-500 shadow-[0_0_40px_rgba(249,115,22,0.55),0_0_70px_rgba(220,38,38,0.28)]'
                      : q.isQuickRound
                        ? 'border-orange-400 shadow-[0_0_32px_rgba(249,115,22,0.35)]'
                        : 'border-[#E5B454] shadow-[0_0_28px_rgba(229,180,84,0.2)]'
                  }`}
                >
                  <span className="font-mono text-6xl font-bold text-[#F4F1EA] tabular-nums">
                    {countdownSec}
                  </span>
                </div>

                <p className="mt-6 text-sm text-[#C8CFDE]">
                  Get your device ready — 5-second question reading preview starts in{' '}
                  <strong className="font-mono text-[#E5B454]">{countdownSec}s</strong>!
                </p>
              </div>
            ) : (
              q && (
                <div>
                  {/* Question Header Row */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold">
                      {q.mode === 'GUESS_CHARACTER_MOVIE' ? (
                        <>
                          <Sparkles className="h-4 w-4 text-[#E5B454]" aria-hidden="true" />
                          <span className="text-[#E5B454]">In Character · Character &amp; Movie</span>
                        </>
                      ) : q.mode === 'MULTI_SELECT_CHARACTERS' ? (
                        <>
                          <UserCheck className="h-4 w-4 text-teal-400" aria-hidden="true" />
                          <span className="text-teal-300">Role Call · Check 1–4 Played</span>
                        </>
                      ) : q.mode === 'MATCH_ACTOR_MOVIE' ? (
                        <>
                          <Link2 className="h-4 w-4 text-violet-400" aria-hidden="true" />
                          <span className="text-violet-300">Match Actor to Movie</span>
                        </>
                      ) : q.mode === 'ORDER_ITEMS' ? (
                        <>
                          <ArrowUpDown className="h-4 w-4 text-sky-400" aria-hidden="true" />
                          <span className="text-sky-300">
                            Order Top to Bottom
                            {q.orderData ? ` · ${q.orderData.criterionLabel}` : ''}
                          </span>
                        </>
                      ) : q.mode === 'SELECT_RIGHT' ? (
                        <>
                          <Target className="h-4 w-4 text-[#E5B454]" aria-hidden="true" />
                          <span className="text-[#E5B454]">Select the Right Option</span>
                        </>
                      ) : (
                        <>
                          <Scissors className="h-4 w-4 text-rose-400" aria-hidden="true" />
                          <span className="text-rose-300">Remove 3 Wrong Answers</span>
                        </>
                      )}
                    </div>

                    {roomState.status === 'READING' ? (
                      <span className="font-mono text-xs font-semibold text-sky-300 tabular-nums">
                        Reading Preview · Options Locked
                      </span>
                    ) : roomState.status === 'QUESTION' ? (
                      <span className="font-mono text-xs font-semibold text-amber-300 tabular-nums">
                        Filmstrip Burning · {answeredCount}/{roomState.participants.length} locked
                      </span>
                    ) : roomState.currentQuestionNeutralized ? (
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-300">
                        <Ban className="h-3.5 w-3.5" aria-hidden="true" />
                        Question Nullified · 0 pts
                      </span>
                    ) : (
                      <span className="text-xs font-semibold text-emerald-400 tabular-nums">
                        Round Complete · {scoredCount}/{roomState.participants.length} scored
                      </span>
                    )}
                  </div>

                  {/* 5-Second Reading Preview Bar before Answer Options & Timer Start */}
                  {roomState.status === 'READING' && (
                    <ReadingTimerBar
                      phaseEndsAt={roomState.phaseEndsAt}
                      clockOffsetMs={clockOffsetMs}
                      durationSeconds={5}
                      label="Read the Question · Options & Burning Filmstrip Start In"
                    />
                  )}

                  {/* Counter as a Burning Filmstrip with Audio (60fps RAF, zero parent re-renders) */}
                  {roomState.status === 'QUESTION' && (
                    <FuseTimerBar
                      phaseEndsAt={roomState.phaseEndsAt}
                      clockOffsetMs={clockOffsetMs}
                      roundTimeLimitSeconds={q.roundTimeLimitSeconds}
                      isQuickRound={q.isQuickRound}
                      isFinale={q.isFinale}
                    />
                  )}

                  {/* Nullified Question Notice Banner */}
                  {roomState.status === 'REVEAL' && roomState.currentQuestionNeutralized && (
                    <div
                      role="status"
                      className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/45 bg-amber-500/10 px-4 py-3.5"
                    >
                      <div className="flex items-start gap-2.5">
                        <Ban className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
                        <div>
                          <p className="text-sm font-semibold text-amber-200">
                            Question Nullified by Quiz Master
                          </p>
                          <p className="mt-0.5 text-xs text-amber-100/80">
                            All points, streaks, and rank changes from this question were reverted.
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={onRestoreQuestion}
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-amber-400/50 bg-[#0D0F14]/70 px-3 py-1.5 text-xs font-semibold text-amber-200 hover:bg-amber-500/20 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                        Restore
                      </button>
                    </div>
                  )}

                  {/* Active Question Prompt (Shown Without Answers) */}
                  <h2 className="mt-5 font-display text-2xl sm:text-3xl font-bold leading-snug text-[#F4F1EA]">
                    {q.prompt}
                  </h2>

                  {/* Visual/Audio/Text Clue Stages — Strictly Without Revealing Answers */}
                  {q.media && (
                    <QuestionMediaStage
                      media={q.media}
                      category={q.category}
                      autoPlay={roomState.status === 'QUESTION'}
                      roundKey={`host-${q.index}-${q.id}-${roomState.status}`}
                    />
                  )}

                  {q.quoteData && (
                    <QuoteStage quoteData={q.quoteData} revealedWord={null} />
                  )}

                  {q.scriptData && (
                    <ScriptExcerptStage scriptData={q.scriptData} showCredits={false} />
                  )}

                  {q.plotSummaryData && (
                    <PlotSummaryStage plotSummaryData={q.plotSummaryData} showYear={false} />
                  )}

                  {q.mode === 'ORDER_ITEMS' && q.orderData && (
                    <div className="mt-4 rounded-xl border border-[#2C3344] bg-[#0D0F14] p-4">
                      <p className="text-xs font-semibold text-sky-300">
                        Ordering Criterion: {q.orderData.criterionLabel} (
                        {q.orderData.directionLabel})
                      </p>
                      <div className="mt-2 flex items-center justify-between text-xs text-[#9BA4B8]">
                        <span>Top (#1): {q.orderData.topLabel}</span>
                        <span>Bottom (#4): {q.orderData.bottomLabel}</span>
                      </div>
                    </div>
                  )}

                  {q.mode === 'MATCH_ACTOR_MOVIE' && (
                    <div className="mt-4 rounded-xl border border-[#2C3344] bg-[#0D0F14] p-4">
                      <p className="text-xs font-semibold text-violet-300">
                        Cast Matching Challenge · 4 Actors ↔ 4 Movies
                      </p>
                      <p className="mt-1 text-xs text-[#9BA4B8]">
                        Drag each actor portrait onto their matching movie box on your device.
                      </p>
                    </div>
                  )}

                  {q.mode === 'MULTI_SELECT_CHARACTERS' && q.inCharacterData && (
                    <InCharacterActorBanner data={q.inCharacterData} />
                  )}

                  {q.mode === 'GUESS_CHARACTER_MOVIE' && q.characterMovieData && (
                    <CharacterMoviePortraitStage
                      data={q.characterMovieData}
                      subtitle="Guess both the character and their movie on your device"
                    />
                  )}

                  {/* Device Answer Progress / Reading Preview / Host Next Step Box (No Answers Shown) */}
                  {roomState.status === 'READING' ? (
                    <div className="mt-6 rounded-xl border border-sky-400/35 bg-sky-500/[0.06] p-4">
                      <p className="text-xs font-medium text-sky-200">
                        Giving participants 5 seconds to read the question — answer options and
                        the burning filmstrip will start automatically.
                      </p>
                    </div>
                  ) : roomState.status === 'QUESTION' ? (
                    <div className="mt-6 rounded-xl border border-[#232936] bg-[#0D0F14] p-4">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-[#C8CFDE]">
                          Answer choices are displayed on participants’ devices
                        </span>
                        <span className="font-mono font-semibold text-[#E5B454] tabular-nums">
                          {answeredCount} / {roomState.participants.length} locked
                        </span>
                      </div>
                      <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[#161A22]">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#E5B454] to-emerald-400 transition-all duration-300"
                          style={{
                            width: `${
                              roomState.participants.length > 0
                                ? Math.round(
                                    (answeredCount / roomState.participants.length) * 100
                                  )
                                : 0
                            }%`,
                          }}
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="mt-6 flex flex-col gap-3 rounded-xl border border-[#2C3344] bg-[#0D0F14] p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#9BA4B8]">
                        <span>
                          {roomState.currentQuestionNeutralized
                            ? 'Question nullified — scores reverted to pre-question totals.'
                            : 'Filmstrip burned out — standings and rank movements updated on the right!'}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
                        {renderNullifyControls()}
                        {renderNextQuestionButton(true)}
                      </div>
                    </div>
                  )}
                </div>
              )
            )}
          </FinaleFireFrame>
        </div>

        {/* RIGHT COLUMN: LIVE CURRENT STANDINGS & ANIMATED RANK MOVEMENTS */}
        <div className="lg:col-span-7">
          <div className="rounded-2xl border border-[#232936] bg-[#161A22] p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#232936] pb-4">
              <div className="flex items-center gap-2.5">
                <Trophy className="h-5 w-5 text-[#E5B454]" aria-hidden="true" />
                <div>
                  <h2 className="font-display text-xl sm:text-2xl font-bold text-[#F4F1EA]">
                    Current Standings
                  </h2>
                  <p className="text-xs text-[#9BA4B8] tabular-nums">
                    {roomState.status === 'REVEAL'
                      ? roomState.currentQuestionNeutralized
                        ? `Question ${(q?.index ?? 0) + 1} Nullified · Scores Reverted`
                        : `After Question ${(q?.index ?? 0) + 1} of ${
                            q?.total ?? roomState.questionCount
                          } · Live Rank Movements`
                      : roomState.status === 'READING'
                        ? `Question ${(q?.index ?? 0) + 1} of ${
                            q?.total ?? roomState.questionCount
                          } · 5s Reading Preview`
                        : roomState.status === 'QUESTION'
                          ? `Question ${(q?.index ?? 0) + 1} in Progress · ${answeredCount}/${
                              roomState.participants.length
                            } Locked In`
                          : `Entering Question ${(q?.index ?? 0) + 1} of ${
                              q?.total ?? roomState.questionCount
                            }`}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 text-xs font-mono text-[#C8CFDE] tabular-nums">
                <span className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-emerald-300">
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  Moving Up
                </span>
                <span className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1 text-rose-300">
                  <ArrowDownRight className="h-3.5 w-3.5" aria-hidden="true" />
                  Moving Down
                </span>
              </div>
            </div>

            {/* Post-Question Animated Moving Up / Moving Down Spotlight Cards */}
            {roomState.status === 'REVEAL' &&
              !roomState.currentQuestionNeutralized &&
              roomState.participants.length > 0 && (
                <div
                  aria-label="Rank movement spotlight"
                  className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2"
                >
                  {/* Moving Up Card */}
                  <div className="rounded-xl border border-emerald-500/35 bg-[#0D0F14] p-3.5">
                    <div className="flex items-center justify-between border-b border-[#232936] pb-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
                        <TrendingUp className="h-4 w-4 text-emerald-400 animate-arrow-up" aria-hidden="true" />
                        Moving Up in Ranking
                      </span>
                      <span className="font-mono text-[11px] text-emerald-300/80 tabular-nums">
                        Q{(q?.index ?? 0) + 1}
                      </span>
                    </div>

                    {risers.length > 0 ? (
                      <ul className="mt-2.5 space-y-2">
                        {risers.slice(0, 3).map((p) => (
                          <li
                            key={p.id}
                            className="animate-rank-up-row flex items-center justify-between gap-2 rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-3 py-2"
                          >
                            <div className="flex min-w-0 items-center gap-2.5">
                              <AvatarImage avatarId={p.avatarId} size="sm" />
                              <div className="min-w-0">
                                <p className="truncate text-xs font-semibold text-[#F4F1EA]">
                                  {p.name}
                                </p>
                                <p className="font-mono text-[11px] text-emerald-200/90 tabular-nums">
                                  #{p.previousRank} → #{p.rank} · +
                                  {p.lastPointsEarned.toLocaleString()} pts
                                </p>
                              </div>
                            </div>
                            <span className="inline-flex shrink-0 items-center gap-0.5 rounded-md bg-emerald-500/20 px-2 py-1 font-mono text-xs font-bold text-emerald-300 tabular-nums">
                              <ArrowUpRight
                                className="h-3.5 w-3.5 animate-arrow-up"
                                aria-hidden="true"
                              />
                              +{p.rankDelta}
                            </span>
                          </li>
                        ))}
                      </ul>
                    ) : topRoundScorer && topRoundScorer.lastPointsEarned > 0 ? (
                      <div className="mt-2.5 flex items-center justify-between gap-2 rounded-lg border border-[#232936] bg-[#161A22] px-3 py-2.5">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <AvatarImage avatarId={topRoundScorer.avatarId} size="sm" />
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-[#F4F1EA]">
                              {topRoundScorer.name}
                            </p>
                            <p className="text-[11px] text-[#9BA4B8]">
                              Top round scorer · Held #{topRoundScorer.rank}
                            </p>
                          </div>
                        </div>
                        <span className="shrink-0 font-mono text-xs font-bold text-emerald-300 tabular-nums">
                          +{topRoundScorer.lastPointsEarned.toLocaleString()} pts
                        </span>
                      </div>
                    ) : (
                      <p className="mt-2.5 text-xs text-[#8D96AA]">
                        No upward rank swaps on this question.
                      </p>
                    )}
                  </div>

                  {/* Moving Down Card */}
                  <div className="rounded-xl border border-rose-500/35 bg-[#0D0F14] p-3.5">
                    <div className="flex items-center justify-between border-b border-[#232936] pb-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-300">
                        <TrendingDown
                          className="h-4 w-4 text-rose-400 animate-arrow-down"
                          aria-hidden="true"
                        />
                        Moving Down in Ranking
                      </span>
                      <span className="font-mono text-[11px] text-rose-300/80 tabular-nums">
                        Q{(q?.index ?? 0) + 1}
                      </span>
                    </div>

                    {slippers.length > 0 ? (
                      <ul className="mt-2.5 space-y-2">
                        {slippers.slice(0, 3).map((p) => (
                          <li
                            key={p.id}
                            className="animate-rank-down-row flex items-center justify-between gap-2 rounded-lg border border-rose-500/25 bg-rose-500/10 px-3 py-2"
                          >
                            <div className="flex min-w-0 items-center gap-2.5">
                              <AvatarImage avatarId={p.avatarId} size="sm" />
                              <div className="min-w-0">
                                <p className="truncate text-xs font-semibold text-[#F4F1EA]">
                                  {p.name}
                                </p>
                                <p className="font-mono text-[11px] text-rose-200/90 tabular-nums">
                                  #{p.previousRank} → #{p.rank} · +
                                  {p.lastPointsEarned.toLocaleString()} pts
                                </p>
                              </div>
                            </div>
                            <span className="inline-flex shrink-0 items-center gap-0.5 rounded-md bg-rose-500/20 px-2 py-1 font-mono text-xs font-bold text-rose-300 tabular-nums">
                              <ArrowDownRight
                                className="h-3.5 w-3.5 animate-arrow-down"
                                aria-hidden="true"
                              />
                              {p.rankDelta}
                            </span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="mt-2.5 text-xs text-[#8D96AA]">
                        No participants dropped in ranking on this question.
                      </p>
                    )}
                  </div>
                </div>
              )}

            {/* Main Animated Leaderboard Rows */}
            {roomState.participants.length === 0 ? (
              <p className="py-12 text-center text-sm text-[#8D96AA]">
                No participants in this quiz room yet.
              </p>
            ) : (
              <ol className="mt-4 space-y-2.5">
                {roomState.participants.map((p, idx) => {
                  const rank = p.rank ?? idx + 1;
                  const delta =
                    roomState.status === 'REVEAL' && !roomState.currentQuestionNeutralized
                      ? p.rankDelta
                      : 0;
                  const barWidth = Math.max(
                    p.score > 0 ? 6 : 0,
                    Math.round((p.score / leaderScore) * 100)
                  );

                  const rowAnimationClass =
                    roomState.status === 'REVEAL' && !roomState.currentQuestionNeutralized
                      ? delta > 0
                        ? 'animate-rank-up-row border-emerald-400/65 bg-emerald-500/[0.08] shadow-[0_0_22px_rgba(52,211,153,0.14)]'
                        : delta < 0
                          ? 'animate-rank-down-row border-rose-400/55 bg-rose-500/[0.07]'
                          : rank === 1
                            ? 'border-[#E5B454]/50 bg-[#0D0F14]'
                            : 'border-[#232936] bg-[#0D0F14]'
                      : rank === 1
                        ? 'border-[#E5B454]/50 bg-[#0D0F14]'
                        : 'border-[#232936] bg-[#0D0F14]';

                  return (
                    <li
                      key={p.id}
                      ref={(el) => {
                        if (el) {
                          rowElementsRef.current.set(p.id, el);
                        } else {
                          rowElementsRef.current.delete(p.id);
                        }
                      }}
                      className={`rounded-xl border px-4 py-3 transition-colors duration-300 ${rowAnimationClass}`}
                    >
                      <div className="flex items-center justify-between gap-3">
                        {/* Left: Rank Badge + Avatar + Name + Status/Points */}
                        <div className="flex min-w-0 items-center gap-3">
                          <span
                            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg font-mono text-xs font-bold tabular-nums ${
                              rank === 1
                                ? 'bg-[#E5B454]/20 text-[#E5B454]'
                                : rank === 2
                                  ? 'bg-[#C8CFDE]/15 text-[#D7DCE8]'
                                  : rank === 3
                                    ? 'bg-amber-700/25 text-amber-300'
                                    : 'bg-[#1B202C] text-[#9BA4B8]'
                            }`}
                          >
                            {rank === 1 ? (
                              <Crown className="h-4 w-4" aria-label="1st place" />
                            ) : (
                              `#${rank}`
                            )}
                          </span>

                          <AvatarImage avatarId={p.avatarId} size="md" />

                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="truncate text-base font-semibold text-[#F4F1EA]">
                                {p.name}
                              </p>
                              {p.streak >= 2 && (
                                <span className="inline-flex items-center gap-0.5 rounded-md bg-orange-500/15 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-orange-300 tabular-nums">
                                  <Flame className="h-3 w-3 text-orange-400" aria-hidden="true" />
                                  {p.streak}
                                </span>
                              )}
                            </div>

                            {/* Per-phase participant status line */}
                            {roomState.status === 'COUNTDOWN' ? (
                              <p className="text-xs text-[#8D96AA] tabular-nums">
                                {p.correctCount} correct so far
                              </p>
                            ) : roomState.status === 'READING' ? (
                              <p className="mt-0.5 text-xs text-sky-300/90">
                                Reading question...
                              </p>
                            ) : roomState.status === 'QUESTION' ? (
                              <p className="mt-0.5 flex items-center gap-1.5 text-xs">
                                {p.hasAnswered ? (
                                  <span className="inline-flex items-center gap-1 font-medium text-emerald-300">
                                    <Lock className="h-3 w-3" aria-hidden="true" />
                                    Answer locked in
                                  </span>
                                ) : q?.mode === 'REMOVE_WRONG' && p.eliminatedCount > 0 ? (
                                  <span className="text-amber-300 tabular-nums">
                                    Removed {p.eliminatedCount}/3 wrong...
                                  </span>
                                ) : (
                                  <span className="text-[#9BA4B8]">Answering...</span>
                                )}
                              </p>
                            ) : roomState.currentQuestionNeutralized ? (
                              <p className="mt-0.5 flex items-center gap-1 text-xs text-amber-300 tabular-nums">
                                <Ban className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                <span>Question Nullified · 0 pts</span>
                              </p>
                            ) : (
                              <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs tabular-nums">
                                {p.lastWasCorrect ? (
                                  <span className="animate-score-pop inline-flex items-center gap-1 font-semibold text-emerald-300">
                                    <CheckCircle2
                                      className="h-3.5 w-3.5 text-emerald-400"
                                      aria-hidden="true"
                                    />
                                    +{p.lastPointsEarned.toLocaleString()} pts
                                  </span>
                                ) : p.lastPointsEarned > 0 ? (
                                  <span className="animate-score-pop inline-flex items-center gap-1 font-semibold text-amber-300">
                                    +{p.lastPointsEarned.toLocaleString()} pts (partial)
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 text-[#8D96AA]">
                                    <XCircle
                                      className="h-3.5 w-3.5 text-rose-400/80"
                                      aria-hidden="true"
                                    />
                                    +0 pts
                                  </span>
                                )}
                                <span className="text-[#6E778B]" aria-hidden="true">
                                  ·
                                </span>
                                <span className="text-[#9BA4B8]">{p.correctCount} correct</span>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Right: Animated Rank Movement Indicator + Total Score */}
                        <div className="flex shrink-0 items-center gap-3 sm:gap-4">
                          {/* Rank Change Pill */}
                          <div className="text-right">
                            {delta > 0 ? (
                              <div className="inline-flex flex-col items-end">
                                <span className="inline-flex items-center gap-1 rounded-lg border border-emerald-400/50 bg-emerald-500/20 px-2.5 py-1 font-mono text-xs font-bold text-emerald-300 tabular-nums">
                                  <ArrowUpRight
                                    className="h-3.5 w-3.5 animate-arrow-up"
                                    aria-hidden="true"
                                  />
                                  +{delta}
                                </span>
                                {p.previousRank !== null && (
                                  <span className="mt-0.5 font-mono text-[10px] text-emerald-300/80 tabular-nums">
                                    #{p.previousRank} → #{rank}
                                  </span>
                                )}
                              </div>
                            ) : delta < 0 ? (
                              <div className="inline-flex flex-col items-end">
                                <span className="inline-flex items-center gap-1 rounded-lg border border-rose-400/50 bg-rose-500/20 px-2.5 py-1 font-mono text-xs font-bold text-rose-300 tabular-nums">
                                  <ArrowDownRight
                                    className="h-3.5 w-3.5 animate-arrow-down"
                                    aria-hidden="true"
                                  />
                                  {delta}
                                </span>
                                {p.previousRank !== null && (
                                  <span className="mt-0.5 font-mono text-[10px] text-rose-300/80 tabular-nums">
                                    #{p.previousRank} → #{rank}
                                  </span>
                                )}
                              </div>
                            ) : (
                              <span
                                className="inline-flex items-center gap-0.5 rounded-lg border border-[#232936] bg-[#161A22] px-2 py-1 font-mono text-xs text-[#6E778B] tabular-nums"
                                title="Rank unchanged"
                              >
                                <Minus className="h-3 w-3" aria-hidden="true" />
                                <span>0</span>
                              </span>
                            )}
                          </div>

                          {/* Total Score */}
                          <div className="min-w-[82px] text-right">
                            <p className="font-mono text-lg font-bold text-[#F4F1EA] tabular-nums">
                              {p.score.toLocaleString()}
                            </p>
                            <p className="text-[11px] text-[#8D96AA]">pts</p>
                          </div>
                        </div>
                      </div>

                      {/* Relative Score Progress Bar */}
                      <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[#181D27]">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${
                            rank === 1
                              ? 'bg-[#E5B454]'
                              : delta > 0
                                ? 'bg-emerald-400'
                                : delta < 0
                                  ? 'bg-rose-400/80'
                                  : 'bg-[#4B5670]'
                          }`}
                          style={{ width: `${barWidth}%` }}
                        />
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}
          </div>
        </div>
      </div>
    </main>
  );
};
