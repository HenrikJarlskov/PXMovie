import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  Target,
  Scissors,
  Lock,
  ArrowRight,
  Flame,
  Ban,
  Keyboard,
  ArrowUpDown,
  Link2,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { FUNNY_AVATARS } from '../data/avatars';
import type {
  LobbyChatMessage,
  LobbyGameHitEvent,
  LobbyGameState,
  RoomPublicState,
} from '../types/quiz';
import { AvatarImage } from './AvatarImage';
import { SoundToggle } from './SoundToggle';
import { LobbyChat } from './LobbyChat';
import { LobbyPopcornGame } from './LobbyPopcornGame';
import { FuseTimerBar, ReadingTimerBar, StandardTimerBar } from './FuseTimerBar';
import { QuestionMediaStage } from './QuestionMediaStage';
import { QuoteStage } from './QuoteStage';
import { ScriptExcerptStage } from './ScriptExcerptStage';
import { PlotSummaryStage } from './PlotSummaryStage';
import { OrderQuestionInput } from './OrderQuestionInput';
import { MatchActorMovieInput } from './MatchActorMovieInput';
import { InCharacterActorBanner, InCharacterInput } from './InCharacterInput';
import { CharacterMovieInput, CharacterMoviePortraitStage } from './CharacterMovieInput';
import { FinaleFireFrame } from './FinaleFireFrame';
import { KickoffSequence } from './KickoffSequence';
import { quizAudio } from '../utils/sound';
import { triggerAnswerRevealEffects } from '../utils/effects';
import { useScreenWakeLock } from '../hooks/useScreenWakeLock';
import { usePreloadQuestionMedia } from '../hooks/usePreloadQuestionMedia';

const FinalPodium = lazy(() =>
  import('./FinalPodium').then((m) => ({ default: m.FinalPodium }))
);
const RaceStatusView = lazy(() =>
  import('./RaceStatusView').then((m) => ({ default: m.RaceStatusView }))
);

interface RoomPreviewInfo {
  roomCode: string;
  quizName: string;
  questionCount: number;
  maxParticipants: number;
  participantCount: number;
  timeLimitSeconds: number;
  status: string;
}

interface PlayerViewProps {
  roomCode: string;
  joined: boolean;
  participantId: string | null;
  roomState: RoomPublicState | null;
  connected: boolean;
  error: string | null;
  clockOffsetMs: number;
  eliminatedIndices: number[];
  selectedIndex: number | null;
  submittedOrder: number[] | null;
  submittedMatches: number[] | null;
  submittedCharacters: number[] | null;
  submittedCharacterIndex: number | null;
  submittedMovieIndex: number | null;
  lastMistake: boolean;
  chatMessages: LobbyChatMessage[];
  onSendChat: (text: string) => void;
  subscribeLobbyGame: (listener: (game: LobbyGameState) => void) => () => void;
  subscribeLobbyGameHit: (listener: (hit: LobbyGameHitEvent) => void) => () => void;
  onLobbyGameMove: (x: number, y: number) => void;
  onJoinSubmit: (name: string, avatarId: string) => void;
  onSelectAnswer: (optionIndex: number) => void;
  onEliminateOption: (optionIndex: number) => void;
  onSubmitOrder: (order: number[]) => void;
  onSubmitMatches: (matches: number[]) => void;
  onSubmitCharacters: (selectedIndices: number[]) => void;
  onSubmitCharacterMovie: (characterIndex: number, movieIndex: number) => void;
  onGoHome: () => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

export const PlayerView: React.FC<PlayerViewProps> = ({
  roomCode,
  joined,
  participantId,
  roomState,
  connected,
  error,
  clockOffsetMs,
  eliminatedIndices,
  selectedIndex,
  submittedOrder,
  submittedMatches,
  submittedCharacters,
  submittedCharacterIndex,
  submittedMovieIndex,
  lastMistake,
  chatMessages,
  onSendChat,
  subscribeLobbyGame,
  subscribeLobbyGameHit,
  onLobbyGameMove,
  onJoinSubmit,
  onSelectAnswer,
  onEliminateOption,
  onSubmitOrder,
  onSubmitMatches,
  onSubmitCharacters,
  onSubmitCharacterMovie,
  onGoHome,
}) => {
  const [name, setName] = useState('');
  const [avatarId, setAvatarId] = useState(FUNNY_AVATARS[0].id);
  const [preview, setPreview] = useState<RoomPreviewInfo | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [countdownSec, setCountdownSec] = useState(3);
  const lastCountdownSecRef = useRef<number | null>(null);
  const lastQuestionSecRef = useRef<number | null>(null);
  const lastRevealQuestionRef = useRef<number | null>(null);
  const prevMistakeRef = useRef(false);

  const me = roomState?.participants.find((p) => p.id === participantId) ?? null;
  const hasAnsweredRef = useRef(false);
  hasAnsweredRef.current = Boolean(me?.hasAnswered);

  // Prevent mobile screen from dimming/sleeping while participating in an active quiz
  useScreenWakeLock(joined && roomState?.status !== 'FINISHED');
  // Preload active question posters, stills, and portraits during the 3s COUNTDOWN phase
  usePreloadQuestionMedia(roomState?.currentQuestion);

  useEffect(() => {
    if (joined) return;
    let cancelled = false;
    setPreviewError(null);
    fetch(`/api/quizzes/${encodeURIComponent(roomCode)}`)
      .then(async (res) => {
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data.error || 'Quiz room not found.');
        }
        return res.json();
      })
      .then((data: RoomPreviewInfo) => {
        if (!cancelled) setPreview(data);
      })
      .catch((err: Error) => {
        if (!cancelled) setPreviewError(err.message);
      });
    return () => {
      cancelled = true;
    };
  }, [roomCode, joined]);

  // Zero-re-render audio ticks during QUESTION, and 1Hz countdownSec updates during COUNTDOWN
  useEffect(() => {
    if (
      !roomState?.phaseEndsAt ||
      (roomState.status !== 'COUNTDOWN' && roomState.status !== 'QUESTION')
    ) {
      lastCountdownSecRef.current = null;
      lastQuestionSecRef.current = null;
      return;
    }

    const update = () => {
      const nowServer = Date.now() + clockOffsetMs;
      const left = Math.max(0, (roomState.phaseEndsAt ?? 0) - nowServer);
      if (roomState.status === 'COUNTDOWN') {
        const sec = Math.max(1, Math.ceil(left / 1000));
        if (sec !== lastCountdownSecRef.current) {
          lastCountdownSecRef.current = sec;
          setCountdownSec(sec);
          quizAudio.countdownTick(sec);
        }
      } else if (roomState.status === 'QUESTION') {
        const sec = Math.ceil(left / 1000);
        if (sec > 0 && sec !== lastQuestionSecRef.current) {
          const isInitialTick = lastQuestionSecRef.current === null;
          lastQuestionSecRef.current = sec;
          if (
            !isInitialTick &&
            !hasAnsweredRef.current &&
            !roomState.currentQuestion?.isQuickRound
          ) {
            quizAudio.timerTick(sec);
          }
        }
      }
    };

    update();
    const id = setInterval(update, 120);
    return () => clearInterval(id);
  }, [
    roomState?.phaseEndsAt,
    roomState?.status,
    roomState?.currentQuestion?.isQuickRound,
    clockOffsetMs,
  ]);

  useEffect(() => {
    if (lastMistake && !prevMistakeRef.current) {
      quizAudio.wrong();
    }
    prevMistakeRef.current = lastMistake;
  }, [lastMistake]);

  // Finale & Quick Round countdown alerts + burning dynamite fuse audio
  useEffect(() => {
    if (roomState?.status === 'COUNTDOWN') {
      if (roomState.currentQuestion?.isFinale) {
        quizAudio.finaleAlert();
        return undefined;
      }
      if (roomState.currentQuestion?.isQuickRound) {
        quizAudio.quickRoundAlert();
        return undefined;
      }
    }

    if (
      roomState?.status === 'QUESTION' &&
      roomState.currentQuestion?.isQuickRound &&
      !me?.hasAnswered
    ) {
      return quizAudio.startFuseSound(
        roomState.currentQuestion.roundTimeLimitSeconds
      );
    }

    return undefined;
  }, [
    roomState?.status,
    roomState?.currentQuestionIndex,
    roomState?.currentQuestion?.isFinale,
    roomState?.currentQuestion?.isQuickRound,
    roomState?.currentQuestion?.roundTimeLimitSeconds,
    me?.hasAnswered,
  ]);

  useEffect(() => {
    if (roomState?.status === 'QUESTION' && !roomState.currentQuestion?.isQuickRound) {
      quizAudio.go();
    } else if (
      roomState?.status === 'REVEAL' &&
      roomState.currentQuestionIndex !== lastRevealQuestionRef.current
    ) {
      lastRevealQuestionRef.current = roomState.currentQuestionIndex;
      if (roomState.currentQuestion?.isQuickRound) {
        quizAudio.playDynamiteBoom();
      }
      if (me?.lastWasCorrect) {
        quizAudio.correct();
        return triggerAnswerRevealEffects('correct');
      } else {
        quizAudio.wrong();
        return triggerAnswerRevealEffects('subtle');
      }
    }
    return undefined;
  }, [
    roomState?.status,
    roomState?.currentQuestionIndex,
    roomState?.currentQuestion?.isQuickRound,
    me?.lastWasCorrect,
  ]);

  // Keyboard shortcuts (keys 1-4 or Numpad 1-4) for answering during QUESTION phase
  useEffect(() => {
    if (!joined || roomState?.status !== 'QUESTION') return;
    const activeQuestion = roomState.currentQuestion;
    if (
      !activeQuestion ||
      me?.hasAnswered ||
      activeQuestion.mode === 'ORDER_ITEMS' ||
      activeQuestion.mode === 'MATCH_ACTOR_MOVIE' ||
      activeQuestion.mode === 'MULTI_SELECT_CHARACTERS' ||
      activeQuestion.mode === 'GUESS_CHARACTER_MOVIE'
    ) {
      return;
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      let optionIndex = -1;
      if (e.key === '1' || e.code === 'Digit1' || e.code === 'Numpad1') optionIndex = 0;
      else if (e.key === '2' || e.code === 'Digit2' || e.code === 'Numpad2') optionIndex = 1;
      else if (e.key === '3' || e.code === 'Digit3' || e.code === 'Numpad3') optionIndex = 2;
      else if (e.key === '4' || e.code === 'Digit4' || e.code === 'Numpad4') optionIndex = 3;

      if (optionIndex < 0 || optionIndex >= activeQuestion.options.length) return;

      if (activeQuestion.mode === 'SELECT_RIGHT') {
        e.preventDefault();
        quizAudio.lockIn();
        onSelectAnswer(optionIndex);
      } else {
        if (eliminatedIndices.includes(optionIndex)) return;
        e.preventDefault();
        quizAudio.eliminate();
        onEliminateOption(optionIndex);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    joined,
    roomState?.status,
    roomState?.currentQuestion,
    me?.hasAnswered,
    eliminatedIndices,
    onSelectAnswer,
    onEliminateOption,
  ]);

  // JOIN PROFILE SETUP SCREEN
  if (!joined) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-8 sm:px-6 lg:py-12">
        <div className="rounded-2xl border border-[#232936] bg-[#161A22] p-5 sm:p-8">
          <div className="border-b border-[#232936] pb-5">
            <p className="text-xs text-[#9BA4B8] tabular-nums">
              Room {roomCode}
              {preview && (
                <>
                  {' '}
                  <span aria-hidden="true">·</span> {preview.questionCount} Questions{' '}
                  <span aria-hidden="true">·</span> {preview.participantCount}/
                  {preview.maxParticipants} Players
                </>
              )}
            </p>
            <h1 className="mt-1.5 font-display text-2xl sm:text-3xl font-bold text-[#F4F1EA]">
              {preview ? preview.quizName : 'Join Movie Quiz'}
            </h1>
          </div>

          {previewError ? (
            <div className="mt-6 text-center">
              <p role="alert" className="text-sm text-rose-200">
                {previewError}
              </p>
              <button
                type="button"
                onClick={onGoHome}
                className="mt-5 min-h-[44px] rounded-xl bg-[#E5B454] px-5 py-2.5 text-sm font-semibold text-[#0D0F14] cursor-pointer"
              >
                Back to Home
              </button>
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (name.trim()) {
                  onJoinSubmit(name.trim(), avatarId);
                }
              }}
              className="mt-6 space-y-6"
            >
              <div>
                <label
                  htmlFor="player-name"
                  className="block text-sm font-medium text-[#F4F1EA]"
                >
                  Your Display Name
                </label>
                <input
                  id="player-name"
                  type="text"
                  required
                  maxLength={28}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter your name"
                  className="mt-2 min-h-[48px] w-full rounded-xl border border-[#2C3344] bg-[#0D0F14] px-4 text-base text-[#F4F1EA] placeholder:text-[#6E778B] focus:border-[#E5B454] focus:outline-none"
                />
              </div>

              <div>
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-medium text-[#F4F1EA]">
                    Choose an Animated Movie Avatar
                  </p>
                  <span className="text-xs text-[#8D96AA] tabular-nums">
                    {FUNNY_AVATARS.length} personas
                  </span>
                </div>
                <div className="mt-3 grid grid-cols-3 gap-2.5 sm:grid-cols-4">
                  {FUNNY_AVATARS.map((av) => {
                    const isSelected = avatarId === av.id;
                    return (
                      <button
                        key={av.id}
                        type="button"
                        onClick={() => setAvatarId(av.id)}
                        aria-pressed={isSelected}
                        className={`flex min-h-[96px] flex-col items-center justify-center gap-2 rounded-xl border p-2.5 transition-colors cursor-pointer ${
                          isSelected
                            ? 'border-[#E5B454] bg-[#E5B454]/15'
                            : 'border-[#232936] bg-[#0D0F14] hover:border-[#3A4358]'
                        }`}
                      >
                        <AvatarImage
                          avatarId={av.id}
                          size="md"
                          className={isSelected ? 'ring-2 ring-[#E5B454]' : ''}
                        />
                        <span className="w-full truncate text-center text-[11px] font-medium text-[#C8CFDE]">
                          {av.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {error && (
                <p role="alert" className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={!name.trim()}
                className="inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-[#E5B454] px-6 py-3.5 text-base font-semibold text-[#0D0F14] hover:bg-[#EEBF66] disabled:opacity-50 transition-colors cursor-pointer"
              >
                Join Quiz
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </form>
          )}
        </div>
      </main>
    );
  }

  if (error) {
    return (
      <main className="mx-auto max-w-md px-4 py-16 text-center">
        <div className="rounded-2xl border border-rose-500/40 bg-[#161A22] p-6">
          <p className="text-sm text-rose-200">{error}</p>
          <button
            type="button"
            onClick={onGoHome}
            className="mt-5 min-h-[44px] rounded-xl bg-[#E5B454] px-5 py-2.5 text-sm font-semibold text-[#0D0F14] cursor-pointer"
          >
            Back to Home
          </button>
        </div>
      </main>
    );
  }

  if (!roomState) {
    return (
      <main className="mx-auto max-w-md px-4 py-20 text-center">
        <p className="text-sm text-[#9BA4B8]">Joining room {roomCode}...</p>
      </main>
    );
  }

  if (roomState.status === 'FINISHED') {
    return (
      <Suspense fallback={<main className="mx-auto max-w-md px-4 py-20 text-center text-sm text-[#9BA4B8]">Preparing Awards Podium...</main>}>
        <FinalPodium
          quizName={roomState.quizName}
          questionCount={roomState.questionCount}
          neutralizedCount={roomState.neutralizedCount}
          participants={roomState.participants}
          currentParticipantId={participantId}
          isHost={false}
          onHostNewQuiz={onGoHome}
          onGoHome={onGoHome}
        />
      </Suspense>
    );
  }

  if (roomState.status === 'STATUS' && roomState.raceStatus) {
    return (
      <Suspense fallback={<main className="mx-auto max-w-md px-4 py-20 text-center text-sm text-[#9BA4B8]">Loading Race Status...</main>}>
        <RaceStatusView
          quizName={roomState.quizName}
          raceStatus={roomState.raceStatus}
          isHost={false}
          currentParticipantId={participantId}
          connected={connected}
        />
      </Suspense>
    );
  }

  // WAITING ROOM (LOBBY)
  if (roomState.status === 'LOBBY') {
    return (
      <main className="mx-auto max-w-2xl px-4 py-6 sm:px-6 sm:py-8">
        <div className="rounded-2xl border border-[#232936] bg-[#161A22] px-5 py-4 sm:px-6 sm:py-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              {me && (
                <AvatarImage
                  avatarId={me.avatarId}
                  size="md"
                  className="ring-2 ring-[#E5B454]"
                />
              )}
              <div className="min-w-0">
                <h1 className="truncate font-display text-xl sm:text-2xl font-bold text-[#F4F1EA]">
                  {roomState.quizName}
                </h1>
                <p className="mt-0.5 text-xs sm:text-sm text-[#9BA4B8]">
                  {me ? `${me.name} · ` : ''}Waiting for the Quiz Master to start Question 1.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <SoundToggle className="min-h-[40px] rounded-xl px-3 text-xs bg-[#0D0F14]" />
            </div>
          </div>

          <div className="mt-3.5 border-t border-[#232936] pt-3 text-xs text-[#8D96AA] tabular-nums">
            {roomState.participants.length} of {roomState.maxParticipants} players joined{' '}
            <span aria-hidden="true">·</span> {roomState.questionCount} questions{' '}
            <span aria-hidden="true">·</span> {roomState.timeLimitSeconds}s timer
            {!connected && (
              <>
                {' '}
                <span aria-hidden="true">·</span>{' '}
                <span className="text-amber-300">Reconnecting...</span>
              </>
            )}
          </div>
        </div>

        <LobbyPopcornGame
          role="player"
          participantId={participantId}
          connected={connected}
          clockOffsetMs={clockOffsetMs}
          subscribeLobbyGame={subscribeLobbyGame}
          subscribeLobbyGameHit={subscribeLobbyGameHit}
          onMove={onLobbyGameMove}
          className="mt-5"
        />

        <LobbyChat
          messages={chatMessages}
          onSend={onSendChat}
          connected={connected}
          role="player"
          className="mt-5"
        />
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
        isHost={false}
        connected={connected}
      />
    );
  }

  const q = roomState.currentQuestion;
  const myRank =
    roomState.participants.findIndex((p) => p.id === participantId) + 1;

  // COUNTDOWN BEFORE QUESTION
  if (roomState.status === 'COUNTDOWN' && q) {
    return (
      <main
        className={`mx-auto flex min-h-[75vh] max-w-xl flex-col items-center justify-center px-4 py-10 text-center ${
          q.index === 0 ? 'animate-countdown-dissolve-in' : ''
        }`}
      >
        {q.isFinale ? (
          <div className="mb-3 inline-flex items-center gap-2 text-sm sm:text-base font-bold text-amber-200">
            <Flame className="h-5 w-5 text-orange-400 animate-fuse-spark" aria-hidden="true" />
            <span>
              The Finale
              {q.finaleQuestionNumber && q.finaleTotalQuestions && q.finaleTotalQuestions > 1
                ? ` (${q.finaleQuestionNumber}/${q.finaleTotalQuestions})`
                : ''}{' '}
              <span aria-hidden="true">·</span> 2× Points <span aria-hidden="true">·</span> -50%
              Time ({q.roundTimeLimitSeconds}s)
            </span>
          </div>
        ) : (
          q.isQuickRound && (
            <div className="mb-3 inline-flex items-center gap-2 text-sm sm:text-base font-bold text-orange-300">
              <Flame className="h-5 w-5 text-orange-400 animate-fuse-spark" aria-hidden="true" />
              <span>
                Quick Round <span aria-hidden="true">·</span> 2× Points{' '}
                <span aria-hidden="true">·</span> {q.roundTimeLimitSeconds}s Fuse
              </span>
            </div>
          )
        )}

        <p className="text-xs sm:text-sm text-[#9BA4B8] tabular-nums">
          Question {q.index + 1} of {q.total} <span aria-hidden="true">·</span> {q.category}{' '}
          <span aria-hidden="true">·</span> {q.difficulty}
        </p>

        <h1 className="mt-3 font-display text-2xl sm:text-3xl font-bold text-[#F4F1EA]">
          {q.mode === 'GUESS_CHARACTER_MOVIE'
            ? 'In Character · Character & Movie'
            : q.mode === 'MULTI_SELECT_CHARACTERS'
              ? 'Role Call · Check All Played'
              : q.mode === 'MATCH_ACTOR_MOVIE'
                ? 'Match Actor to Movie'
                : q.mode === 'ORDER_ITEMS'
                  ? 'Order from Top to Bottom'
                  : q.mode === 'SELECT_RIGHT'
                    ? 'Select the Right Option'
                    : 'Remove the 3 Wrong Answers'}
        </h1>
        <p className="mt-2 max-w-sm text-sm text-[#9BA4B8]">
          {q.isFinale
            ? `Double points on a half-time ${q.roundTimeLimitSeconds}s clock (-50% time) — finish strong!`
            : q.isQuickRound
              ? `Double points on a short ${q.roundTimeLimitSeconds}s dynamite fuse — react fast!`
              : q.mode === 'GUESS_CHARACTER_MOVIE'
                ? 'Study the character portrait, then pick both the character and the movie they come from!'
                : q.mode === 'MULTI_SELECT_CHARACTERS'
                  ? 'Check off every character this actor/actress has played (1 to 4 options can be right!).'
                  : q.mode === 'MATCH_ACTOR_MOVIE'
                    ? 'Drag each actor portrait on the left onto the movie they starred in on the right.'
                    : q.mode === 'ORDER_ITEMS' && q.orderData
                      ? `Drag the 4 options into order by ${q.orderData.criterionLabel.toLowerCase()} (${q.orderData.directionLabel.toLowerCase()}).`
                      : q.quoteData
                        ? 'Read the famous movie quote and pick the redacted word!'
                        : q.scriptData
                          ? 'Read the screenplay lines closely and identify the movie!'
                          : q.plotSummaryData
                            ? 'Decode the funny plot summary and pick the movie!'
                            : q.media?.type === 'sound'
                              ? 'Listen closely to the movie sound clip and identify the film!'
                              : q.media?.type === 'clip'
                                ? 'Watch the movie clip closely and guess the title!'
                                : q.category === 'Picture this'
                                  ? 'Picture this — study the famous movie scene still and guess the film!'
                                  : q.category === 'Posterchild'
                                    ? 'Posterchild — spot the movie from its text-free poster!'
                                    : q.media?.type === 'picture'
                                      ? 'Study the movie still and guess which film it is from!'
                                      : q.mode === 'SELECT_RIGHT'
                                        ? 'Tap the single correct answer as accurately and quickly as you can.'
                                        : 'Tap all 3 wrong answers to cross them out. Don’t tap the right one!'}
        </p>

        <div
          className={`mt-8 flex h-32 w-32 items-center justify-center rounded-full border-2 bg-[#161A22] ${
            q.isFinale
              ? 'border-orange-500 shadow-[0_0_36px_rgba(249,115,22,0.52),0_0_60px_rgba(220,38,38,0.28)]'
              : q.isQuickRound
                ? 'border-orange-400 shadow-[0_0_28px_rgba(249,115,22,0.35)]'
                : 'border-[#E5B454]'
          }`}
        >
          <span className="font-mono text-6xl font-bold text-[#F4F1EA] tabular-nums">
            {countdownSec}
          </span>
        </div>
      </main>
    );
  }

  // ACTIVE QUESTION & REVEAL
  const hasLocked = Boolean(me?.hasAnswered);

  return (
    <main className="mx-auto max-w-2xl px-4 py-5 sm:px-6 sm:py-8">
      {/* Compact Player HUD */}
      <div className="flex items-center justify-between gap-3 text-xs text-[#9BA4B8] tabular-nums">
        <span>
          Q{(q?.index ?? 0) + 1}/{q?.total ?? roomState.questionCount}{' '}
          <span aria-hidden="true">·</span> {q?.category} <span aria-hidden="true">·</span>{' '}
          {q?.difficulty}
          {q?.isFinale ? (
            <>
              {' '}
              <span aria-hidden="true">·</span>{' '}
              <span className="font-semibold text-orange-300">2× Finale</span>
            </>
          ) : (
            q?.isQuickRound && (
              <>
                {' '}
                <span aria-hidden="true">·</span>{' '}
                <span className="font-semibold text-orange-300">2× Quick Round</span>
              </>
            )
          )}
        </span>
        <div className="flex items-center gap-3">
          {me && (
            <span className="font-mono font-semibold text-[#F4F1EA]">
              {me.score.toLocaleString()} pts
            </span>
          )}
          <SoundToggle className="min-h-[36px] px-2.5 py-1.5" />
        </div>
      </div>

      {/* 5-Second Question Reading Preview Bar before Options & Timer Unlock */}
      {roomState.status === 'READING' && q && (
        <ReadingTimerBar
          phaseEndsAt={roomState.phaseEndsAt}
          clockOffsetMs={clockOffsetMs}
          durationSeconds={5}
          label="Read Carefully · Options & Timer Unlock In"
        />
      )}

      {/* Timer Bar (60fps RAF Burning Filmstrip on Quick Rounds, Compositor scaleX Bar otherwise) */}
      {roomState.status === 'QUESTION' &&
        q &&
        (q.isQuickRound ? (
          <div className="mt-3">
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5 font-semibold">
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
                      Order Top to Bottom{q.orderData ? ` · ${q.orderData.criterionLabel}` : ''}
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
                    <span className="text-rose-300">
                      Remove 3 Wrong Answers ({eliminatedIndices.length}/3 removed)
                    </span>
                  </>
                )}
              </span>
            </div>
            <FuseTimerBar
              phaseEndsAt={roomState.phaseEndsAt}
              clockOffsetMs={clockOffsetMs}
              roundTimeLimitSeconds={q.roundTimeLimitSeconds}
              isQuickRound={q.isQuickRound}
              isFinale={q.isFinale}
            />
          </div>
        ) : (
          <StandardTimerBar
            phaseEndsAt={roomState.phaseEndsAt}
            clockOffsetMs={clockOffsetMs}
            roundTimeLimitSeconds={q.roundTimeLimitSeconds}
            isFinale={q.isFinale}
            modeHeader={
              q.mode === 'GUESS_CHARACTER_MOVIE' ? (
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
                    Order Top to Bottom{q.orderData ? ` · ${q.orderData.criterionLabel}` : ''}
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
                  <span className="text-rose-300">
                    Remove 3 Wrong Answers ({eliminatedIndices.length}/3 removed)
                  </span>
                </>
              )
            }
          />
        ))}

      {/* Question Card (Ring of Fire frame during Finale) */}
      {q && (
        <FinaleFireFrame
          active={q.isFinale}
          finaleQuestionNumber={q.finaleQuestionNumber}
          finaleTotalQuestions={q.finaleTotalQuestions}
          className="mt-4"
          innerClassName="p-5 sm:p-6"
        >
          <h1 className="font-display text-xl sm:text-2xl font-bold leading-snug text-[#F4F1EA]">
            {q.prompt}
          </h1>

          {q.media && (
            <QuestionMediaStage
              media={q.media}
              category={q.category}
              autoPlay={roomState.status === 'QUESTION'}
              roundKey={`player-${q.index}-${q.id}-${roomState.status}`}
            />
          )}

          {q.quoteData && (
            <QuoteStage
              quoteData={q.quoteData}
              revealedWord={
                roomState.status === 'REVEAL' && typeof q.correctIndex === 'number'
                  ? q.options[q.correctIndex]
                  : null
              }
            />
          )}

          {q.scriptData && (
            <ScriptExcerptStage
              scriptData={q.scriptData}
              showCredits={roomState.status === 'REVEAL'}
            />
          )}

          {q.plotSummaryData && (
            <PlotSummaryStage
              plotSummaryData={q.plotSummaryData}
              showYear={roomState.status === 'REVEAL'}
            />
          )}

          {/* Reveal Feedback Banner */}
          {roomState.status === 'REVEAL' && me && (
            roomState.currentQuestionNeutralized ? (
              <div
                role="status"
                className="mt-4 rounded-xl border border-amber-500/50 bg-amber-500/12 p-4"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <Ban className="h-5 w-5 text-amber-400" aria-hidden="true" />
                    <span className="text-sm font-semibold text-amber-100">
                      Question Neutralized
                    </span>
                  </div>
                  <span className="font-mono text-base font-bold text-amber-200 tabular-nums">
                    0 pts
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-amber-100/85">
                  The Quiz Master neutralized this question. Scores and streaks were reverted to
                  before this round.
                </p>
              </div>
            ) : (
              <div
                className={`mt-4 rounded-xl border p-4 ${
                  me.lastWasCorrect
                    ? 'border-emerald-500/50 bg-emerald-500/10'
                    : me.lastPointsEarned > 0
                      ? 'border-amber-500/50 bg-amber-500/10'
                      : 'border-rose-500/40 bg-rose-500/10'
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    {me.lastWasCorrect ? (
                      <CheckCircle2 className="h-5 w-5 text-emerald-400" aria-hidden="true" />
                    ) : (
                      <XCircle className="h-5 w-5 text-rose-400" aria-hidden="true" />
                    )}
                    <span className="text-sm font-semibold text-[#F4F1EA]">
                      {me.lastWasCorrect
                        ? q.mode === 'GUESS_CHARACTER_MOVIE'
                          ? '2/2 Perfect Match — Character & Movie!'
                          : q.mode === 'MULTI_SELECT_CHARACTERS'
                            ? 'Spot On — All 4/4 Characters Right!'
                            : q.mode === 'MATCH_ACTOR_MOVIE'
                              ? 'All 4 Cast Matched (4/4)!'
                              : q.mode === 'ORDER_ITEMS'
                                ? 'Perfect Order (4/4)!'
                                : 'Correct!'
                        : me.lastPointsEarned > 0
                          ? q.mode === 'GUESS_CHARACTER_MOVIE' &&
                            typeof me.lastCharacterMovieHits === 'number'
                            ? `${me.lastCharacterMovieHits}/2 matched — Partial credit`
                            : q.mode === 'MULTI_SELECT_CHARACTERS' &&
                                typeof me.lastCharacterExactMatches === 'number'
                              ? `${me.lastCharacterExactMatches}/4 characters right — Partial credit`
                              : q.mode === 'MATCH_ACTOR_MOVIE' && typeof me.lastMatchCount === 'number'
                                ? `${me.lastMatchCount}/4 matched — Partial credit`
                                : q.mode === 'ORDER_ITEMS' && typeof me.lastOrderMatches === 'number'
                                  ? `${me.lastOrderMatches}/4 in position — Partial credit`
                                  : 'Time up — Partial credit'
                          : 'Incorrect'}
                    </span>
                  </div>
                  <span className="font-mono text-base font-bold text-[#F4F1EA] tabular-nums">
                    +{me.lastPointsEarned.toLocaleString()} pts
                  </span>
                </div>
                {me.lastWasCorrect && (
                  <p className="mt-1 text-xs text-emerald-200/90 tabular-nums">
                    +{me.lastAccuracyPoints.toLocaleString()} accuracy{' '}
                    <span aria-hidden="true">·</span> +{me.lastSpeedBonus} speed bonus{' '}
                    <span aria-hidden="true">·</span> Rank #{myRank}
                  </p>
                )}
              </div>
            )
          )}

          {/* 5-Second READING Preview: show visual clue/actor banner without revealing options yet */}
          {roomState.status === 'READING' ? (
            <>
              {q.mode === 'MULTI_SELECT_CHARACTERS' && q.inCharacterData && (
                <InCharacterActorBanner data={q.inCharacterData} />
              )}
              {q.mode === 'GUESS_CHARACTER_MOVIE' && q.characterMovieData && (
                <CharacterMoviePortraitStage
                  data={q.characterMovieData}
                  subtitle="Study the character portrait — options unlock in a moment"
                />
              )}
              {q.mode === 'ORDER_ITEMS' && q.orderData && (
                <div className="mt-4 rounded-xl border border-[#2C3344] bg-[#0D0F14] p-4">
                  <p className="text-xs font-semibold text-sky-300">
                    Ordering Criterion: {q.orderData.criterionLabel} ({q.orderData.directionLabel})
                  </p>
                </div>
              )}
              <div className="mt-5 flex items-center justify-center gap-2 rounded-xl border border-sky-400/35 bg-sky-500/[0.07] px-4 py-4 text-center text-xs sm:text-sm font-medium text-sky-100">
                <Lock className="h-4 w-4 shrink-0 text-sky-300" aria-hidden="true" />
                <span>
                  Take a moment to read the question — answer options &amp; timer unlock in a few
                  seconds!
                </span>
              </div>
            </>
          ) : q.mode === 'GUESS_CHARACTER_MOVIE' && q.characterMovieData ? (
            <CharacterMovieInput
              questionKey={`${q.index}-${q.id}`}
              characterOptions={q.options}
              characterMovieData={q.characterMovieData}
              correctCharacterIndex={q.correctIndex}
              isReveal={roomState.status === 'REVEAL'}
              locked={hasLocked}
              submittedCharacterIndex={
                submittedCharacterIndex ?? me?.lastSubmittedCharacterIndex ?? null
              }
              submittedMovieIndex={
                submittedMovieIndex ?? me?.lastSubmittedMovieIndex ?? null
              }
              onSubmitCharacterMovie={(charIdx, movieIdx) => {
                quizAudio.lockIn();
                onSubmitCharacterMovie(charIdx, movieIdx);
              }}
            />
          ) : q.mode === 'MULTI_SELECT_CHARACTERS' && q.inCharacterData ? (
            <InCharacterInput
              questionKey={`${q.index}-${q.id}`}
              options={q.options}
              inCharacterData={q.inCharacterData}
              isReveal={roomState.status === 'REVEAL'}
              locked={hasLocked}
              submittedCharacters={
                submittedCharacters ?? me?.lastSubmittedCharacters ?? null
              }
              onSubmitCharacters={(selectedIndices) => {
                quizAudio.lockIn();
                onSubmitCharacters(selectedIndices);
              }}
            />
          ) : q.mode === 'MATCH_ACTOR_MOVIE' && q.matchData ? (
            <MatchActorMovieInput
              questionKey={`${q.index}-${q.id}`}
              matchData={q.matchData}
              isReveal={roomState.status === 'REVEAL'}
              locked={hasLocked}
              submittedMatches={submittedMatches ?? me?.lastSubmittedMatches ?? null}
              onSubmitMatches={(nextMatches) => {
                quizAudio.lockIn();
                onSubmitMatches(nextMatches);
              }}
            />
          ) : q.mode === 'ORDER_ITEMS' && q.orderData ? (
            <OrderQuestionInput
              questionKey={`${q.index}-${q.id}`}
              options={q.options}
              orderData={q.orderData}
              isReveal={roomState.status === 'REVEAL'}
              locked={hasLocked}
              submittedOrder={submittedOrder ?? me?.lastSubmittedOrder ?? null}
              onSubmitOrder={(nextOrder) => {
                quizAudio.lockIn();
                onSubmitOrder(nextOrder);
              }}
            />
          ) : (
            <>
              <div className="mt-5 grid grid-cols-1 gap-3">
                {q.options.map((opt, idx) => {
                  const isEliminated = eliminatedIndices.includes(idx);
                  const isSelected = selectedIndex === idx;
                  const isCorrect = roomState.status === 'REVEAL' && q.correctIndex === idx;

                  let buttonClasses =
                    'border-[#2C3344] bg-[#0D0F14] text-[#F4F1EA] hover:border-[#E5B454] active:scale-[0.99]';

                  if (roomState.status === 'REVEAL') {
                    if (isCorrect) {
                      buttonClasses =
                        'border-emerald-400 bg-emerald-500/15 text-emerald-100 shadow-[0_0_24px_rgba(52,211,153,0.22)] animate-answer-reveal';
                    } else if (isSelected && !isCorrect) {
                      buttonClasses = 'border-rose-500/60 bg-rose-500/10 text-rose-200';
                    } else {
                      buttonClasses = 'border-[#232936] bg-[#0D0F14]/60 text-[#8D96AA]';
                    }
                  } else if (q.mode === 'REMOVE_WRONG') {
                    if (isEliminated) {
                      buttonClasses =
                        'border-[#232936] bg-[#0D0F14]/40 text-[#6E778B] line-through opacity-60';
                    } else if (hasLocked && !lastMistake) {
                      buttonClasses = 'border-emerald-500/70 bg-emerald-500/10 text-emerald-100';
                    } else if (hasLocked && lastMistake && isSelected) {
                      buttonClasses = 'border-rose-500 bg-rose-500/15 text-rose-200';
                    }
                  } else if (q.mode === 'SELECT_RIGHT' && isSelected) {
                    buttonClasses = 'border-[#E5B454] bg-[#E5B454]/15 text-[#F4F1EA]';
                  }

                  const disabled =
                    roomState.status !== 'QUESTION' ||
                    hasLocked ||
                    (q.mode === 'REMOVE_WRONG' && isEliminated);

                  return (
                    <button
                      key={opt}
                      type="button"
                      disabled={disabled}
                      aria-keyshortcuts={`${idx + 1}`}
                      onClick={() => {
                        if (q.mode === 'SELECT_RIGHT') {
                          quizAudio.lockIn();
                          onSelectAnswer(idx);
                        } else {
                          quizAudio.eliminate();
                          onEliminateOption(idx);
                        }
                      }}
                      className={`flex min-h-[60px] w-full items-center justify-between gap-3 rounded-xl border px-3.5 sm:px-4 py-3.5 text-left transition-all cursor-pointer disabled:cursor-default ${buttonClasses}`}
                    >
                      <div className="flex min-w-0 flex-1 items-start sm:items-center gap-3">
                        <span className="mt-0.5 sm:mt-0 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#202634] font-mono text-xs font-bold text-[#C8CFDE]">
                          {OPTION_LETTERS[idx]}
                        </span>
                        <span className="min-w-0 flex-1 break-words whitespace-normal text-sm sm:text-base font-medium leading-snug">
                          {opt}
                        </span>
                      </div>

                      {roomState.status === 'QUESTION' &&
                        q.mode === 'REMOVE_WRONG' &&
                        isEliminated && (
                          <span className="shrink-0 text-xs font-medium text-[#8D96AA]">
                            Removed
                          </span>
                        )}

                      {roomState.status === 'QUESTION' && !disabled && (
                        <kbd
                          aria-hidden="true"
                          className="hidden sm:inline-flex h-6 min-w-[24px] shrink-0 items-center justify-center rounded border border-[#323A4D] bg-[#161A22] px-1.5 font-mono text-[11px] font-semibold text-[#9BA4B8]"
                        >
                          {idx + 1}
                        </kbd>
                      )}

                      {roomState.status === 'REVEAL' && isCorrect && (
                        <CheckCircle2
                          className="h-5 w-5 shrink-0 text-emerald-400"
                          aria-label="Correct answer"
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              {roomState.status === 'QUESTION' && !hasLocked && (
                <p className="mt-3 hidden items-center justify-center gap-1.5 text-xs text-[#8D96AA] sm:flex">
                  <Keyboard className="h-3.5 w-3.5 text-[#E5B454]" aria-hidden="true" />
                  <span>
                    Keyboard shortcut: press <kbd className="font-mono font-semibold text-[#C8CFDE]">1</kbd>–
                    <kbd className="font-mono font-semibold text-[#C8CFDE]">4</kbd> to{' '}
                    {q.mode === 'SELECT_RIGHT' ? 'select your answer' : 'remove a wrong answer'}
                  </span>
                </p>
              )}
            </>
          )}

          {/* Lock-in Status During Question (InCharacterInput & CharacterMovieInput render their own locked bar) */}
          {roomState.status === 'QUESTION' &&
            hasLocked &&
            q.mode !== 'MULTI_SELECT_CHARACTERS' &&
            q.mode !== 'GUESS_CHARACTER_MOVIE' && (
              <div className="mt-4 flex items-center justify-center gap-2 rounded-xl border border-[#2C3344] bg-[#0D0F14] px-4 py-3 text-sm text-[#C8CFDE]">
                <Lock className="h-4 w-4 text-[#E5B454]" aria-hidden="true" />
                {q.mode === 'MATCH_ACTOR_MOVIE'
                  ? 'Matches locked in! Waiting for other players...'
                  : q.mode === 'ORDER_ITEMS'
                    ? 'Order locked in! Waiting for other players...'
                    : q.mode === 'REMOVE_WRONG' && lastMistake
                      ? 'Oops — you tapped the right answer! Waiting for reveal...'
                      : q.mode === 'REMOVE_WRONG'
                        ? 'All 3 wrong answers removed! Waiting for reveal...'
                        : 'Answer locked in! Waiting for other players...'}
              </div>
            )}

          {/* Cinema Fact & Waiting Message on Reveal */}
          {roomState.status === 'REVEAL' && (
            <div className="mt-5 space-y-3 border-t border-[#232936] pt-4">
              {q.fact && (
                <p className="text-sm leading-relaxed text-[#C8CFDE]">{q.fact}</p>
              )}
              <p className="text-xs text-[#8D96AA]">
                Waiting for the Quiz Master to start the next question...
              </p>
            </div>
          )}
        </FinaleFireFrame>
      )}
    </main>
  );
};
