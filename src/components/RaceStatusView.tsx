import React, { useEffect, useRef } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  Crown,
  Flag,
  Flame,
  Minus,
  SkipForward,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import type { RaceStatusData, RaceStatusEntry } from '../types/quiz';
import { AvatarImage } from './AvatarImage';
import { SoundToggle } from './SoundToggle';
import { quizAudio } from '../utils/sound';

interface RaceStatusViewProps {
  quizName: string;
  raceStatus: RaceStatusData;
  isHost: boolean;
  currentParticipantId?: string | null;
  connected?: boolean;
  onContinueNext?: () => void;
}

function formatOrdinal(n: number): string {
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${n}th`;
  switch (n % 10) {
    case 1:
      return `${n}st`;
    case 2:
      return `${n}nd`;
    case 3:
      return `${n}rd`;
    default:
      return `${n}th`;
  }
}

function renderDeltaLabel(entry: RaceStatusEntry): React.ReactNode {
  if (entry.previousRank === null) {
    return (
      <span className="font-mono text-xs font-semibold text-[#9BA4B8]">New</span>
    );
  }
  if (entry.rankDelta > 0) {
    return (
      <span className="inline-flex items-center gap-0.5 font-mono text-xs font-bold text-emerald-400 tabular-nums">
        <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />+
        {entry.rankDelta}
      </span>
    );
  }
  if (entry.rankDelta < 0) {
    return (
      <span className="inline-flex items-center gap-0.5 font-mono text-xs font-bold text-rose-400 tabular-nums">
        <ArrowDownRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        {entry.rankDelta}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-0.5 font-mono text-xs text-[#6E778B]">
      <Minus className="h-3 w-3 shrink-0" aria-hidden="true" />
      <span>0</span>
    </span>
  );
}

export const RaceStatusView: React.FC<RaceStatusViewProps> = ({
  quizName,
  raceStatus,
  isHost,
  currentParticipantId = null,
  connected = true,
  onContinueNext,
}) => {
  const lastChimeCheckpointRef = useRef<number | null>(null);

  useEffect(() => {
    if (lastChimeCheckpointRef.current !== raceStatus.checkpointNumber) {
      lastChimeCheckpointRef.current = raceStatus.checkpointNumber;
      quizAudio.checkpointChime();
    }
  }, [raceStatus.checkpointNumber]);

  const {
    checkpointNumber,
    afterQuestionNumber,
    totalQuestions,
    comparedToQuestion,
    entries,
    topRisers,
    topSlippers,
  } = raceStatus;

  const nextQuestionNumber = afterQuestionNumber + 1;
  const remainingQuestions = Math.max(0, totalQuestions - afterQuestionNumber);
  const progressPercent = Math.round((afterQuestionNumber / Math.max(1, totalQuestions)) * 100);
  const leaderScore = entries.length > 0 ? Math.max(1, entries[0].score) : 1;
  const me = currentParticipantId
    ? entries.find((e) => e.participantId === currentParticipantId) ?? null
    : null;
  const pointsBehindLeader =
    me && entries.length > 0 ? Math.max(0, entries[0].score - me.score) : 0;

  // Fallback highlight when everyone held their rank (e.g., 1 player or unchanged order):
  // show who scored the most points during this 5-question stretch.
  const topStretchScorer =
    entries.length > 0
      ? [...entries].sort((a, b) => {
          if (b.pointsGained !== a.pointsGained) return b.pointsGained - a.pointsGained;
          return a.rank - b.rank;
        })[0]
      : null;

  const baselineLabel =
    comparedToQuestion > 0 ? `vs. Q${comparedToQuestion}` : 'opening stretch';

  return (
    <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      {/* Top Header Strip */}
      <div className="flex flex-col gap-4 border-b border-[#232936] pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="inline-flex items-center gap-2 text-xs font-semibold text-[#E5B454] tabular-nums">
            <Flag className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              Race Checkpoint #{checkpointNumber} <span aria-hidden="true">·</span> After Question{' '}
              {afterQuestionNumber} of {totalQuestions}
            </span>
          </p>
          <div className="mt-1.5 flex flex-wrap items-center gap-3">
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#F4F1EA]">
              Race Status
            </h1>
            <span className="inline-flex items-center gap-2 rounded-xl border-2 border-[#E5B454] bg-[#E5B454]/15 px-3.5 py-1.5 font-mono text-base sm:text-lg font-bold text-[#F5C55B] tabular-nums shadow-sm">
              <span>{remainingQuestions}</span>
              <span>{remainingQuestions === 1 ? 'Question Left' : 'Questions Left'}</span>
            </span>
          </div>
          <p className="mt-1.5 text-sm text-[#9BA4B8] tabular-nums">
            {quizName} <span aria-hidden="true">·</span> {afterQuestionNumber} answered{' '}
            <span aria-hidden="true">·</span> {remainingQuestions}{' '}
            {remainingQuestions === 1 ? 'question' : 'questions'} remaining ({progressPercent}% complete)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <SoundToggle className={isHost ? 'min-h-[44px] rounded-xl px-3.5 text-xs' : ''} />

          {isHost && onContinueNext && (
            <button
              type="button"
              onClick={onContinueNext}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#E5B454] px-5 py-2.5 text-sm font-semibold text-[#0D0F14] hover:bg-[#EEBF66] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <SkipForward className="h-4 w-4" aria-hidden="true" />
              Next Question (Q{nextQuestionNumber})
            </button>
          )}
        </div>
      </div>

      {/* Prominent Host / Shared-Screen Race Progress & Questions Left Banner */}
      <section
        aria-label="Quiz progress and questions remaining"
        className="mt-5 rounded-2xl border border-[#E5B454]/40 bg-[#161A22] p-4 sm:p-5"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-14 min-w-[4.5rem] flex-col items-center justify-center rounded-xl border border-[#E5B454]/60 bg-[#0D0F14] px-3 py-1.5 text-center">
              <span className="font-mono text-2xl sm:text-3xl font-extrabold leading-none text-[#E5B454] tabular-nums">
                {remainingQuestions}
              </span>
              <span className="mt-1 font-mono text-[10px] font-bold uppercase tracking-wider text-[#C8CFDE]">
                {remainingQuestions === 1 ? 'Q Left' : 'Qs Left'}
              </span>
            </div>
            <div>
              <p className="font-display text-lg sm:text-xl font-bold text-[#F4F1EA] tabular-nums">
                {remainingQuestions}{' '}
                {remainingQuestions === 1 ? 'Question Left' : 'Questions Left'} in the Quiz
              </p>
              <p className="mt-0.5 text-xs sm:text-sm text-[#9BA4B8] tabular-nums">
                Completed {afterQuestionNumber} of {totalQuestions} questions ({progressPercent}% done) · Up next: Question {nextQuestionNumber}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 border-t border-[#232936] pt-3 sm:border-t-0 sm:pt-0">
            <div className="text-left sm:text-right">
              <p className="text-xs font-medium text-[#8D96AA]">Completed</p>
              <p className="font-mono text-lg font-bold text-[#F4F1EA] tabular-nums">
                {afterQuestionNumber} / {totalQuestions}
              </p>
            </div>
            <div className="h-8 w-px bg-[#232936]" aria-hidden="true" />
            <div className="text-left sm:text-right">
              <p className="text-xs font-medium text-[#E5B454]">Remaining</p>
              <p className="font-mono text-lg font-bold text-[#E5B454] tabular-nums">
                {remainingQuestions} left
              </p>
            </div>
          </div>
        </div>

        <div className="mt-3.5 h-2 w-full overflow-hidden rounded-full bg-[#0D0F14]">
          <div
            className="h-full bg-gradient-to-r from-[#E5B454] to-amber-300 transition-all duration-500"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </section>

      {/* Participant Personal Position Card */}
      {!isHost && me && (
        <section
          aria-label="Your current race position"
          className="mt-6 rounded-2xl border border-[#E5B454]/45 bg-[#161A22] p-5 sm:p-6"
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <AvatarImage
                avatarId={me.avatarId}
                size="lg"
                className="ring-2 ring-[#E5B454]"
              />
              <div>
                <p className="text-xs font-medium text-[#9BA4B8]">Your Place in the Race</p>
                <div className="mt-0.5 flex flex-wrap items-baseline gap-2.5">
                  <span className="font-display text-3xl font-bold text-[#E5B454] tabular-nums">
                    {formatOrdinal(me.rank)}
                  </span>
                  <span className="text-sm text-[#9BA4B8] tabular-nums">
                    of {entries.length} {entries.length === 1 ? 'player' : 'players'}
                  </span>
                  <span className="ml-1">{renderDeltaLabel(me)}</span>
                </div>
                <p className="mt-1 text-xs text-[#C8CFDE] tabular-nums">
                  {me.rank === 1
                    ? 'You are leading the race!'
                    : `${pointsBehindLeader.toLocaleString()} pts behind #1 ${entries[0]?.name ?? ''}`}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-6 border-t border-[#232936] pt-3 sm:border-t-0 sm:pt-0">
              <div>
                <p className="text-xs text-[#8D96AA]">Total Points</p>
                <p className="mt-0.5 font-mono text-2xl font-bold text-[#F4F1EA] tabular-nums">
                  {me.score.toLocaleString()}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#8D96AA]">Last 5 Qs</p>
                <p className="mt-0.5 font-mono text-xl font-bold text-emerald-300 tabular-nums">
                  +{me.pointsGained.toLocaleString()}
                </p>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Rising & Slipping Momentum Spotlight */}
      <section
        aria-label="Rising and slipping in the race"
        className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2"
      >
        {/* Rising in the Race */}
        <div className="rounded-2xl border border-emerald-500/35 bg-[#161A22] p-5">
          <div className="flex items-center justify-between gap-2 border-b border-[#232936] pb-3">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-emerald-400" aria-hidden="true" />
              <h2 className="font-display text-lg font-semibold text-[#F4F1EA]">
                Rising in the Race
              </h2>
            </div>
            <span className="font-mono text-xs text-emerald-300/90">{baselineLabel}</span>
          </div>

          {topRisers.length > 0 ? (
            <ul className="mt-3.5 space-y-2.5">
              {topRisers.map((entry) => (
                <li
                  key={entry.participantId}
                  className="flex items-center justify-between gap-3 rounded-xl border border-emerald-500/25 bg-[#0D0F14] px-3.5 py-2.5"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <AvatarImage avatarId={entry.avatarId} size="sm" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#F4F1EA]">
                        {entry.name}
                      </p>
                      <p className="text-xs text-[#9BA4B8] tabular-nums">
                        #{entry.previousRank} → #{entry.rank}{' '}
                        <span aria-hidden="true">·</span> +{entry.pointsGained.toLocaleString()} pts
                      </p>
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="inline-flex items-center gap-1 font-mono text-sm font-bold text-emerald-400 tabular-nums">
                      <ArrowUpRight className="h-4 w-4" aria-hidden="true" />+
                      {entry.rankDelta} {entry.rankDelta === 1 ? 'place' : 'places'}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          ) : topStretchScorer && topStretchScorer.pointsGained > 0 ? (
            <div className="mt-3.5 rounded-xl border border-[#232936] bg-[#0D0F14] px-4 py-3">
              <p className="text-xs text-[#9BA4B8]">
                No rank swaps yet — hottest scorer over the last 5 questions:
              </p>
              <div className="mt-2.5 flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <AvatarImage avatarId={topStretchScorer.avatarId} size="sm" />
                  <p className="truncate text-sm font-semibold text-[#F4F1EA]">
                    {topStretchScorer.name}
                  </p>
                </div>
                <span className="shrink-0 font-mono text-sm font-bold text-emerald-400 tabular-nums">
                  +{topStretchScorer.pointsGained.toLocaleString()} pts
                </span>
              </div>
            </div>
          ) : (
            <p className="mt-4 text-sm text-[#8D96AA]">
              Everyone is holding position — big moves are still up for grabs.
            </p>
          )}
        </div>

        {/* Slipping in the Race */}
        <div className="rounded-2xl border border-rose-500/30 bg-[#161A22] p-5">
          <div className="flex items-center justify-between gap-2 border-b border-[#232936] pb-3">
            <div className="flex items-center gap-2">
              <TrendingDown className="h-4 w-4 text-rose-400" aria-hidden="true" />
              <h2 className="font-display text-lg font-semibold text-[#F4F1EA]">
                Slipping in the Race
              </h2>
            </div>
            <span className="font-mono text-xs text-rose-300/90">{baselineLabel}</span>
          </div>

          {topSlippers.length > 0 ? (
            <ul className="mt-3.5 space-y-2.5">
              {topSlippers.map((entry) => (
                <li
                  key={entry.participantId}
                  className="flex items-center justify-between gap-3 rounded-xl border border-rose-500/20 bg-[#0D0F14] px-3.5 py-2.5"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <AvatarImage avatarId={entry.avatarId} size="sm" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#F4F1EA]">
                        {entry.name}
                      </p>
                      <p className="text-xs text-[#9BA4B8] tabular-nums">
                        #{entry.previousRank} → #{entry.rank}{' '}
                        <span aria-hidden="true">·</span> +{entry.pointsGained.toLocaleString()} pts
                      </p>
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="inline-flex items-center gap-1 font-mono text-sm font-bold text-rose-400 tabular-nums">
                      <ArrowDownRight className="h-4 w-4" aria-hidden="true" />
                      {entry.rankDelta}{' '}
                      {Math.abs(entry.rankDelta) === 1 ? 'place' : 'places'}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-sm text-[#8D96AA]">
              Nobody has slipped in the standings yet — the pack is holding tight.
            </p>
          )}
        </div>
      </section>

      {/* Full Live Race Standings */}
      <section
        aria-label="Full race standings"
        className="mt-6 rounded-2xl border border-[#232936] bg-[#161A22] p-5 sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#232936] pb-3.5">
          <h2 className="font-display text-xl font-semibold text-[#F4F1EA]">
            Current Standings
          </h2>
          <span className="text-xs text-[#8D96AA] tabular-nums">
            {entries.length} {entries.length === 1 ? 'participant' : 'participants'} · Move{' '}
            {baselineLabel}
          </span>
        </div>

        {entries.length === 0 ? (
          <p className="py-8 text-center text-sm text-[#8D96AA]">
            No participants joined yet.
          </p>
        ) : (
          <ol className="mt-4 space-y-2.5">
            {entries.map((entry) => {
              const isMe = entry.participantId === currentParticipantId;
              const barWidth = Math.max(
                entry.score > 0 ? 6 : 0,
                Math.round((entry.score / leaderScore) * 100)
              );

              return (
                <li
                  key={entry.participantId}
                  className={`rounded-xl border px-4 py-3 transition-colors ${
                    isMe
                      ? 'border-[#E5B454] bg-[#E5B454]/10'
                      : entry.rank === 1
                        ? 'border-[#E5B454]/40 bg-[#0D0F14]'
                        : 'border-[#232936] bg-[#0D0F14]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg font-mono text-xs font-bold tabular-nums ${
                          entry.rank === 1
                            ? 'bg-[#E5B454]/20 text-[#E5B454]'
                            : entry.rank === 2
                              ? 'bg-[#C8CFDE]/15 text-[#D7DCE8]'
                              : entry.rank === 3
                                ? 'bg-amber-700/25 text-amber-300'
                                : 'bg-[#1B202C] text-[#9BA4B8]'
                        }`}
                      >
                        {entry.rank === 1 ? (
                          <Crown className="h-3.5 w-3.5" aria-label="1st place" />
                        ) : (
                          `#${entry.rank}`
                        )}
                      </span>

                      <AvatarImage avatarId={entry.avatarId} size="sm" />

                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="truncate text-sm font-semibold text-[#F4F1EA]">
                            {entry.name}
                            {isMe && (
                              <span className="ml-1.5 text-xs font-medium text-[#E5B454]">
                                (You)
                              </span>
                            )}
                          </p>
                          {entry.streak >= 2 && (
                            <span className="inline-flex items-center gap-0.5 font-mono text-[11px] font-semibold text-orange-300 tabular-nums">
                              <Flame className="h-3 w-3 text-orange-400" aria-hidden="true" />
                              {entry.streak}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[#8D96AA] tabular-nums">
                          {entry.correctCount} correct <span aria-hidden="true">·</span> +
                          {entry.pointsGained.toLocaleString()} last 5 Qs
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-4">
                      <div className="w-12 text-right">{renderDeltaLabel(entry)}</div>
                      <div className="min-w-[76px] text-right">
                        <p className="font-mono text-base font-bold text-[#F4F1EA] tabular-nums">
                          {entry.score.toLocaleString()}
                        </p>
                        <p className="text-[11px] text-[#8D96AA]">pts</p>
                      </div>
                    </div>
                  </div>

                  {/* Relative Race Track Bar */}
                  <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[#181D27]">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        entry.rank === 1
                          ? 'bg-[#E5B454]'
                          : entry.rankDelta > 0
                            ? 'bg-emerald-400/80'
                            : entry.rankDelta < 0
                              ? 'bg-rose-400/70'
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
      </section>

      {/* Bottom Host / Player Status Footer */}
      {isHost && onContinueNext ? (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#232936] bg-[#161A22] px-5 py-4">
          <p className="text-sm text-[#9BA4B8] tabular-nums">
            Quiz paused on Race Status ·{' '}
            <strong className="font-semibold text-[#E5B454]">
              {remainingQuestions}{' '}
              {remainingQuestions === 1 ? 'question left' : 'questions left'}
            </strong>{' '}
            ({afterQuestionNumber} of {totalQuestions} completed). Continue whenever your room is
            ready for Question {nextQuestionNumber}.
          </p>
          <button
            type="button"
            onClick={onContinueNext}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#E5B454] px-5 py-2.5 text-sm font-semibold text-[#0D0F14] hover:bg-[#EEBF66] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <SkipForward className="h-4 w-4" aria-hidden="true" />
            Next Question (Q{nextQuestionNumber} · {remainingQuestions} left)
          </button>
        </div>
      ) : (
        <div className="mt-6 text-center">
          <p className="text-sm text-[#9BA4B8]">
            Waiting for the Quiz Master to continue to Question {nextQuestionNumber}...
          </p>
          {!connected && (
            <p className="mt-1 text-xs text-amber-300">Reconnecting...</p>
          )}
        </div>
      )}
    </main>
  );
};
