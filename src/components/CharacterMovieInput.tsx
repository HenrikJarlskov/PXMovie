import React, { useEffect, useState } from 'react';
import { CheckCircle2, Film, Lock, Sparkles, User, XCircle } from 'lucide-react';
import type { CharacterMovieData } from '../types/quiz';

const CHAR_LETTERS = ['A', 'B', 'C', 'D'];
const MOVIE_NUMBERS = ['1', '2', '3', '4'];

interface CharacterMoviePortraitStageProps {
  data: CharacterMovieData;
  subtitle?: string;
}

/**
 * Framed 3:4 cinema character portrait shown on Host screen and during Player READING phase.
 */
export const CharacterMoviePortraitStage: React.FC<CharacterMoviePortraitStageProps> = ({
  data,
  subtitle,
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [data.imageUrl]);

  return (
    <div className="mt-4 flex flex-col items-center">
      <div className="relative w-full max-w-[235px] sm:max-w-[265px] overflow-hidden rounded-2xl border-2 border-[#E5B454]/45 bg-[#090B10] shadow-[0_18px_48px_rgba(0,0,0,0.65)]">
        <div className="aspect-[3/4] w-full overflow-hidden bg-[#10141E]">
          {!imgFailed ? (
            <img
              src={data.imageUrl}
              alt={data.imageAlt}
              loading="eager"
              decoding="async"
              onError={() => setImgFailed(true)}
              className="h-full w-full object-cover object-top"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-2 p-6 text-center text-[#9BA4B8]">
              <Sparkles className="h-8 w-8 text-[#E5B454]" aria-hidden="true" />
              <p className="text-xs leading-relaxed">{data.imageAlt}</p>
            </div>
          )}
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-2xl ring-1 ring-inset ring-white/10"
        />
      </div>
      {subtitle && (
        <p className="mt-2.5 text-center text-xs text-[#9BA4B8]">{subtitle}</p>
      )}
    </div>
  );
};

interface CharacterMovieInputProps {
  questionKey: string;
  characterOptions: [string, string, string, string];
  characterMovieData: CharacterMovieData;
  correctCharacterIndex?: 0 | 1 | 2 | 3;
  isReveal: boolean;
  locked: boolean;
  submittedCharacterIndex: number | null;
  submittedMovieIndex: number | null;
  onSubmitCharacterMovie: (characterIndex: number, movieIndex: number) => void;
}

/**
 * Interactive dual-pick UI for "In Character":
 * Shows the AI character portrait and lets participants pick BOTH the Character (A-D)
 * and the Movie (1-4), then lock both in together.
 */
export const CharacterMovieInput: React.FC<CharacterMovieInputProps> = ({
  questionKey,
  characterOptions,
  characterMovieData,
  correctCharacterIndex,
  isReveal,
  locked,
  submittedCharacterIndex,
  submittedMovieIndex,
  onSubmitCharacterMovie,
}) => {
  const [pickedChar, setPickedChar] = useState<number | null>(submittedCharacterIndex);
  const [pickedMovie, setPickedMovie] = useState<number | null>(submittedMovieIndex);

  useEffect(() => {
    setPickedChar(submittedCharacterIndex);
    setPickedMovie(submittedMovieIndex);
  }, [questionKey, submittedCharacterIndex, submittedMovieIndex]);

  const activeChar = submittedCharacterIndex ?? pickedChar;
  const activeMovie = submittedMovieIndex ?? pickedMovie;
  const canSubmit = !locked && !isReveal && activeChar !== null && activeMovie !== null;
  const selectedCount = (activeChar !== null ? 1 : 0) + (activeMovie !== null ? 1 : 0);

  const correctMovieIdx = characterMovieData.correctMovieIndex;

  return (
    <div className="mt-4 space-y-5">
      <CharacterMoviePortraitStage
        data={characterMovieData}
        subtitle={
          isReveal &&
          typeof correctCharacterIndex === 'number' &&
          typeof correctMovieIdx === 'number'
            ? `${characterOptions[correctCharacterIndex]} · ${characterMovieData.movieOptions[correctMovieIdx]}${
                characterMovieData.year ? ` (${characterMovieData.year})` : ''
              }`
            : 'Identify both the character and the movie they belong to'
        }
      />

      {/* Part 1: Pick the Character */}
      <div className="rounded-xl border border-[#232936] bg-[#0D0F14]/80 p-3.5 sm:p-4">
        <div className="flex items-center justify-between gap-2">
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#E5B454]">
            <User className="h-3.5 w-3.5" aria-hidden="true" />
            1. Who is this character?
          </p>
          {activeChar !== null && !isReveal && (
            <span className="font-mono text-[11px] font-semibold text-emerald-300">
              Picked {CHAR_LETTERS[activeChar]}
            </span>
          )}
        </div>

        <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
          {characterOptions.map((charName, idx) => {
            const isPicked = activeChar === idx;
            const isCorrect = isReveal && correctCharacterIndex === idx;
            const isWrongPick = isReveal && isPicked && !isCorrect;

            let classes =
              'border-[#2C3344] bg-[#141822] text-[#F4F1EA] hover:border-[#E5B454]';
            if (isReveal) {
              if (isCorrect) {
                classes =
                  'border-emerald-400 bg-emerald-500/15 text-emerald-100 shadow-[0_0_18px_rgba(52,211,153,0.18)]';
              } else if (isWrongPick) {
                classes = 'border-rose-500/70 bg-rose-500/12 text-rose-200';
              } else {
                classes = 'border-[#232936] bg-[#0D0F14]/60 text-[#7E879B]';
              }
            } else if (isPicked) {
              classes =
                'border-[#E5B454] bg-[#E5B454]/18 text-[#FFFBEB] shadow-[0_0_16px_rgba(229,180,84,0.2)]';
            }

            return (
              <button
                key={`char-${idx}-${charName}`}
                type="button"
                disabled={locked || isReveal}
                aria-pressed={isPicked}
                onClick={() => setPickedChar(idx)}
                className={`flex min-h-[52px] w-full items-center justify-between gap-2.5 rounded-xl border px-3 py-2.5 text-left transition-all cursor-pointer disabled:cursor-default ${classes}`}
              >
                <div className="flex min-w-0 flex-1 items-start sm:items-center gap-2.5">
                  <span
                    className={`mt-0.5 sm:mt-0 flex h-6 w-6 shrink-0 items-center justify-center rounded-md font-mono text-[11px] font-bold ${
                      isPicked && !isReveal
                        ? 'bg-[#E5B454] text-[#0D0F14]'
                        : isCorrect
                          ? 'bg-emerald-500/30 text-emerald-200'
                          : 'bg-[#202634] text-[#C8CFDE]'
                    }`}
                  >
                    {CHAR_LETTERS[idx]}
                  </span>
                  <span className="min-w-0 flex-1 break-words whitespace-normal text-sm font-medium leading-snug">
                    {charName}
                  </span>
                </div>

                {isReveal && isCorrect && (
                  <CheckCircle2
                    className="h-4 w-4 shrink-0 text-emerald-400"
                    aria-label="Correct character"
                  />
                )}
                {isReveal && isWrongPick && (
                  <XCircle
                    className="h-4 w-4 shrink-0 text-rose-400"
                    aria-label="Incorrect pick"
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Part 2: Pick the Movie */}
      <div className="rounded-xl border border-[#232936] bg-[#0D0F14]/80 p-3.5 sm:p-4">
        <div className="flex items-center justify-between gap-2">
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-sky-300">
            <Film className="h-3.5 w-3.5" aria-hidden="true" />
            2. Which movie are they from?
          </p>
          {activeMovie !== null && !isReveal && (
            <span className="font-mono text-[11px] font-semibold text-emerald-300">
              Picked #{MOVIE_NUMBERS[activeMovie]}
            </span>
          )}
        </div>

        <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
          {characterMovieData.movieOptions.map((movieTitle, idx) => {
            const isPicked = activeMovie === idx;
            const isCorrect = isReveal && correctMovieIdx === idx;
            const isWrongPick = isReveal && isPicked && !isCorrect;

            let classes =
              'border-[#2C3344] bg-[#141822] text-[#F4F1EA] hover:border-sky-400';
            if (isReveal) {
              if (isCorrect) {
                classes =
                  'border-emerald-400 bg-emerald-500/15 text-emerald-100 shadow-[0_0_18px_rgba(52,211,153,0.18)]';
              } else if (isWrongPick) {
                classes = 'border-rose-500/70 bg-rose-500/12 text-rose-200';
              } else {
                classes = 'border-[#232936] bg-[#0D0F14]/60 text-[#7E879B]';
              }
            } else if (isPicked) {
              classes =
                'border-sky-400 bg-sky-500/18 text-[#FFFBEB] shadow-[0_0_16px_rgba(56,189,248,0.2)]';
            }

            return (
              <button
                key={`movie-${idx}-${movieTitle}`}
                type="button"
                disabled={locked || isReveal}
                aria-pressed={isPicked}
                onClick={() => setPickedMovie(idx)}
                className={`flex min-h-[52px] w-full items-center justify-between gap-2.5 rounded-xl border px-3 py-2.5 text-left transition-all cursor-pointer disabled:cursor-default ${classes}`}
              >
                <div className="flex min-w-0 flex-1 items-start sm:items-center gap-2.5">
                  <span
                    className={`mt-0.5 sm:mt-0 flex h-6 w-6 shrink-0 items-center justify-center rounded-md font-mono text-[11px] font-bold ${
                      isPicked && !isReveal
                        ? 'bg-sky-400 text-[#0D0F14]'
                        : isCorrect
                          ? 'bg-emerald-500/30 text-emerald-200'
                          : 'bg-[#202634] text-[#C8CFDE]'
                    }`}
                  >
                    {MOVIE_NUMBERS[idx]}
                  </span>
                  <span className="min-w-0 flex-1 break-words whitespace-normal text-sm font-medium leading-snug">
                    {movieTitle}
                  </span>
                </div>

                {isReveal && isCorrect && (
                  <CheckCircle2
                    className="h-4 w-4 shrink-0 text-emerald-400"
                    aria-label="Correct movie"
                  />
                )}
                {isReveal && isWrongPick && (
                  <XCircle
                    className="h-4 w-4 shrink-0 text-rose-400"
                    aria-label="Incorrect pick"
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Submit or Locked Bar */}
      {!isReveal &&
        (locked ? (
          <div className="flex items-center justify-center gap-2 rounded-xl border border-[#2C3344] bg-[#0D0F14] px-4 py-3 text-sm text-[#C8CFDE]">
            <Lock className="h-4 w-4 text-[#E5B454]" aria-hidden="true" />
            <span>Character &amp; movie locked in! Waiting for reveal...</span>
          </div>
        ) : (
          <button
            type="button"
            disabled={!canSubmit}
            onClick={() => {
              if (activeChar !== null && activeMovie !== null) {
                onSubmitCharacterMovie(activeChar, activeMovie);
              }
            }}
            className="inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-[#E5B454] px-5 py-3 text-sm sm:text-base font-semibold text-[#0D0F14] hover:bg-[#EEBF66] disabled:bg-[#232936] disabled:text-[#7E879B] transition-colors cursor-pointer disabled:cursor-not-allowed"
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            {canSubmit
              ? 'Lock In Character & Movie'
              : `Select both a character and a movie (${selectedCount}/2)`}
          </button>
        ))}
    </div>
  );
};
