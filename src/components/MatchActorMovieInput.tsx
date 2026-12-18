import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  GripVertical,
  Link2,
  Lock,
  RotateCcw,
  X,
  XCircle,
} from 'lucide-react';
import type { StarredMatchData } from '../types/quiz';
import { ActorPortrait } from './ActorPortrait';

interface MatchActorMovieInputProps {
  questionKey: string;
  matchData: StarredMatchData;
  isReveal: boolean;
  locked: boolean;
  submittedMatches: number[] | null;
  onSubmitMatches: (matches: number[]) => void;
}

/**
 * assignments[movieIdx] = actorIdx (0..3) or null if empty
 */
type AssignmentState = [number | null, number | null, number | null, number | null];

const EMPTY_ASSIGNMENTS: AssignmentState = [null, null, null, null];

export const MatchActorMovieInput: React.FC<MatchActorMovieInputProps> = ({
  questionKey,
  matchData,
  isReveal,
  locked,
  submittedMatches,
  onSubmitMatches,
}) => {
  const [assignments, setAssignments] = useState<AssignmentState>(EMPTY_ASSIGNMENTS);
  const [selectedActorIdx, setSelectedActorIdx] = useState<number | null>(null);
  const [draggingActorIdx, setDraggingActorIdx] = useState<number | null>(null);
  const [dragOverMovieIdx, setDragOverMovieIdx] = useState<number | null>(null);
  const [touchGhost, setTouchGhost] = useState<{
    actorIdx: number;
    x: number;
    y: number;
  } | null>(null);

  const boardRef = useRef<HTMLDivElement | null>(null);
  const touchActorRef = useRef<number | null>(null);

  // Sync on question change or reconnect
  useEffect(() => {
    if (submittedMatches && submittedMatches.length === 4) {
      setAssignments([
        submittedMatches[0],
        submittedMatches[1],
        submittedMatches[2],
        submittedMatches[3],
      ]);
    } else {
      setAssignments(EMPTY_ASSIGNMENTS);
    }
    setSelectedActorIdx(null);
    setDraggingActorIdx(null);
    setDragOverMovieIdx(null);
    setTouchGhost(null);
  }, [questionKey, submittedMatches]);

  const placedCount = assignments.filter((v) => v !== null).length;
  const allMatched = placedCount === 4;

  // Allow pressing Enter to lock in once all 4 are matched
  useEffect(() => {
    if (isReveal || locked || !allMatched) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Enter' || e.repeat) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'BUTTON')
      ) {
        return;
      }
      e.preventDefault();
      onSubmitMatches(assignments as number[]);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isReveal, locked, allMatched, assignments, onSubmitMatches]);

  const assignActorToMovie = (actorIdx: number, movieIdx: number) => {
    if (locked || isReveal) return;
    setAssignments((prev) => {
      const next: AssignmentState = [...prev] as AssignmentState;
      const prevMovieOfActor = next.indexOf(actorIdx);
      const displacedActor = next[movieIdx];

      // If dragging between two occupied movie boxes, swap them smoothly
      if (prevMovieOfActor !== -1 && prevMovieOfActor !== movieIdx) {
        next[prevMovieOfActor] = displacedActor;
      } else if (prevMovieOfActor !== -1) {
        next[prevMovieOfActor] = null;
      }

      next[movieIdx] = actorIdx;
      return next;
    });
    setSelectedActorIdx(null);
  };

  const unassignMovie = (movieIdx: number) => {
    if (locked || isReveal) return;
    setAssignments((prev) => {
      const next: AssignmentState = [...prev] as AssignmentState;
      next[movieIdx] = null;
      return next;
    });
  };

  // HTML5 Desktop Drag & Drop
  const handleActorDragStart = (e: React.DragEvent, actorIdx: number) => {
    if (locked || isReveal) return;
    setDraggingActorIdx(actorIdx);
    setSelectedActorIdx(actorIdx);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', String(actorIdx));
  };

  const handleMovieDragOver = (e: React.DragEvent, movieIdx: number) => {
    if (locked || isReveal) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    setDragOverMovieIdx(movieIdx);
  };

  const handleMovieDrop = (e: React.DragEvent, movieIdx: number) => {
    if (locked || isReveal) return;
    e.preventDefault();
    const raw = e.dataTransfer.getData('text/plain');
    const parsed = raw !== '' ? Number(raw) : draggingActorIdx;
    if (parsed !== null && Number.isInteger(parsed) && parsed >= 0 && parsed <= 3) {
      assignActorToMovie(parsed, movieIdx);
    }
    setDraggingActorIdx(null);
    setDragOverMovieIdx(null);
  };

  const handleDragEnd = () => {
    setDraggingActorIdx(null);
    setDragOverMovieIdx(null);
  };

  // Touch Pointer Drag & Drop
  const findMovieIndexAtPoint = (clientX: number, clientY: number): number | null => {
    if (!boardRef.current) return null;
    const targets = Array.from(
      boardRef.current.querySelectorAll<HTMLElement>('[data-movie-drop]')
    );
    for (const el of targets) {
      const rect = el.getBoundingClientRect();
      if (
        clientX >= rect.left &&
        clientX <= rect.right &&
        clientY >= rect.top &&
        clientY <= rect.bottom
      ) {
        const idx = Number(el.dataset.movieDrop);
        if (Number.isInteger(idx) && idx >= 0 && idx <= 3) return idx;
      }
    }
    return null;
  };

  const handleTouchPointerDown = (e: React.PointerEvent, actorIdx: number) => {
    if (locked || isReveal || e.pointerType === 'mouse') return;
    e.preventDefault();
    touchActorRef.current = actorIdx;
    setDraggingActorIdx(actorIdx);
    setTouchGhost({ actorIdx, x: e.clientX, y: e.clientY });
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handleTouchPointerMove = (e: React.PointerEvent) => {
    if (touchActorRef.current === null) return;
    setTouchGhost({ actorIdx: touchActorRef.current, x: e.clientX, y: e.clientY });
    setDragOverMovieIdx(findMovieIndexAtPoint(e.clientX, e.clientY));
  };

  const handleTouchPointerUp = (e: React.PointerEvent) => {
    if (touchActorRef.current === null) return;
    const movieIdx = findMovieIndexAtPoint(e.clientX, e.clientY);
    if (movieIdx !== null) {
      assignActorToMovie(touchActorRef.current, movieIdx);
    }
    touchActorRef.current = null;
    setDraggingActorIdx(null);
    setDragOverMovieIdx(null);
    setTouchGhost(null);
  };

  // REVEAL VIEW: Show all 4 verified Movie <-> Actor portrait pairings
  if (isReveal && matchData.correctMatches) {
    const playerMatches = submittedMatches;
    return (
      <div className="mt-5">
        <div className="mb-2.5 flex items-center justify-between text-xs font-medium text-[#9BA4B8]">
          <span className="inline-flex items-center gap-1.5 text-emerald-300">
            <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
            Verified Cast Pairings
          </span>
          <span>4 Actors · 4 Movies</span>
        </div>

        <ul className="space-y-2.5">
          {matchData.movies.map((movieTitle, movieIdx) => {
            const correctActorIdx = matchData.correctMatches![movieIdx];
            const correctActor = matchData.actors[correctActorIdx];
            const playerActorIdx = playerMatches ? playerMatches[movieIdx] : null;
            const playerActor =
              playerActorIdx !== null && playerActorIdx >= 0 && playerActorIdx <= 3
                ? matchData.actors[playerActorIdx]
                : null;
            const matchedCorrectly =
              playerMatches !== null && playerActorIdx === correctActorIdx;

            return (
              <li
                key={movieTitle}
                className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-3 animate-answer-reveal ${
                  matchedCorrectly
                    ? 'border-emerald-400/75 bg-emerald-500/12 text-emerald-100'
                    : 'border-[#2C3344] bg-[#0D0F14] text-[#F4F1EA]'
                }`}
              >
                <div className="flex min-w-0 flex-1 items-start gap-3">
                  <ActorPortrait actor={correctActor} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="break-words whitespace-normal text-sm sm:text-base font-semibold leading-snug text-[#F4F1EA]">
                      {movieTitle}
                      {correctActor.movieYear ? (
                        <span className="ml-1.5 font-mono text-xs font-normal text-[#9BA4B8] tabular-nums">
                          ({correctActor.movieYear})
                        </span>
                      ) : null}
                    </p>
                    <p className="mt-0.5 break-words whitespace-normal text-xs leading-snug text-[#E5B454]">
                      {correctActor.name}
                      {correctActor.role ? (
                        <span className="text-[#9BA4B8]"> · {correctActor.role}</span>
                      ) : null}
                    </p>
                    {playerMatches && !matchedCorrectly && playerActor && (
                      <p className="mt-0.5 break-words whitespace-normal text-[11px] text-rose-300/90">
                        You matched: {playerActor.name}
                      </p>
                    )}
                  </div>
                </div>

                {playerMatches &&
                  (matchedCorrectly ? (
                    <CheckCircle2
                      className="h-5 w-5 shrink-0 text-emerald-400"
                      aria-label="Correct match"
                    />
                  ) : (
                    <XCircle
                      className="h-5 w-5 shrink-0 text-rose-400/80"
                      aria-label="Incorrect match"
                    />
                  ))}
              </li>
            );
          })}
        </ul>
      </div>
    );
  }

  // QUESTION VIEW: Left column of 4 Actor Portraits opposite Right column of 4 Movie Drop Boxes
  return (
    <div className="mt-5" ref={boardRef}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#9BA4B8]">
        <span>
          Drag each portrait onto its movie box{' '}
          <span className="hidden sm:inline">(or tap a portrait, then tap a movie)</span>
        </span>
        <div className="flex items-center gap-3">
          <span className="font-mono font-semibold text-[#E5B454] tabular-nums">
            {placedCount}/4 matched
          </span>
          {!locked && placedCount > 0 && (
            <button
              type="button"
              onClick={() => {
                setAssignments(EMPTY_ASSIGNMENTS);
                setSelectedActorIdx(null);
              }}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#9BA4B8] hover:text-[#F4F1EA] transition-colors cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Side-by-side Matching Board: Actors Left, Movie Boxes Right */}
      <div className="grid grid-cols-2 gap-2 sm:gap-4">
        {/* Left Column: 4 Actor / Actress Portraits */}
        <div>
          <p className="mb-2 text-xs font-semibold text-[#C8CFDE]">
            Actors &amp; Actresses
          </p>
          <div className="space-y-2.5">
            {matchData.actors.map((actor, actorIdx) => {
              const placedMovieIdx = assignments.indexOf(actorIdx);
              const isPlaced = placedMovieIdx !== -1;
              const isSelected = selectedActorIdx === actorIdx;
              const isDragging = draggingActorIdx === actorIdx;

              return (
                <div
                  key={actor.actorId}
                  draggable={!locked && !isReveal}
                  onDragStart={(e) => handleActorDragStart(e, actorIdx)}
                  onDragEnd={handleDragEnd}
                  onClick={() => {
                    if (locked || isReveal) return;
                    setSelectedActorIdx((prev) => (prev === actorIdx ? null : actorIdx));
                  }}
                  role="button"
                  tabIndex={locked ? -1 : 0}
                  onKeyDown={(e) => {
                    if (locked || isReveal) return;
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedActorIdx((prev) => (prev === actorIdx ? null : actorIdx));
                    }
                  }}
                  aria-pressed={isSelected}
                  className={`flex min-h-[82px] sm:min-h-[90px] items-center gap-2.5 sm:gap-3 rounded-xl border p-2 sm:p-2.5 transition-all select-none ${
                    locked
                      ? 'border-[#232936] bg-[#0D0F14]/60 opacity-65'
                      : isDragging
                        ? 'border-[#E5B454] bg-[#242A38] opacity-60 scale-[0.98]'
                        : isSelected
                          ? 'border-[#E5B454] bg-[#E5B454]/14 shadow-[0_0_18px_rgba(229,180,84,0.2)]'
                          : isPlaced
                            ? 'border-[#2A3142] bg-[#0D0F14]/45 opacity-55 hover:opacity-90 cursor-grab active:cursor-grabbing'
                            : 'border-[#2C3344] bg-[#0D0F14] hover:border-[#E5B454]/70 cursor-grab active:cursor-grabbing'
                  }`}
                >
                  <span
                    onPointerDown={(e) => handleTouchPointerDown(e, actorIdx)}
                    onPointerMove={handleTouchPointerMove}
                    onPointerUp={handleTouchPointerUp}
                    onPointerCancel={handleTouchPointerUp}
                    className={`flex h-10 w-5 shrink-0 items-center justify-center rounded touch-none ${
                      locked
                        ? 'text-[#545D72]'
                        : 'text-[#8D96AA] hover:text-[#E5B454] cursor-grab active:cursor-grabbing'
                    }`}
                    aria-hidden="true"
                  >
                    <GripVertical className="h-4 w-4" />
                  </span>

                  <ActorPortrait
                    actor={actor}
                    size="md"
                    className={isSelected ? 'ring-2 ring-[#E5B454]' : ''}
                  />

                  <div className="min-w-0 flex-1">
                    <p className="break-words whitespace-normal text-xs sm:text-sm font-semibold leading-snug text-[#F4F1EA]">
                      {actor.name}
                    </p>
                    <p className="mt-1 text-[11px] text-[#8D96AA]">
                      {isPlaced
                        ? `Matched → #${placedMovieIdx + 1}`
                        : isSelected
                          ? 'Tap a movie box →'
                          : 'Drag to movie →'}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column: 4 Movie Boxes (Drop Zones) */}
        <div>
          <p className="mb-2 text-xs font-semibold text-[#E5B454]">
            Movies (Drop Here)
          </p>
          <div className="space-y-2.5">
            {matchData.movies.map((movieTitle, movieIdx) => {
              const assignedActorIdx = assignments[movieIdx];
              const assignedActor =
                assignedActorIdx !== null ? matchData.actors[assignedActorIdx] : null;
              const isDropTarget = dragOverMovieIdx === movieIdx;
              const isTapReady = !locked && selectedActorIdx !== null;

              return (
                <div
                  key={movieTitle}
                  data-movie-drop={movieIdx}
                  onDragOver={(e) => handleMovieDragOver(e, movieIdx)}
                  onDragLeave={() => {
                    setDragOverMovieIdx((prev) => (prev === movieIdx ? null : prev));
                  }}
                  onDrop={(e) => handleMovieDrop(e, movieIdx)}
                  onClick={() => {
                    if (locked || isReveal) return;
                    if (selectedActorIdx !== null) {
                      assignActorToMovie(selectedActorIdx, movieIdx);
                    }
                  }}
                  className={`flex min-h-[82px] sm:min-h-[90px] flex-col justify-center rounded-xl border p-2 sm:p-3 transition-all ${
                    locked
                      ? 'border-[#E5B454]/45 bg-[#E5B454]/10'
                      : isDropTarget
                        ? 'border-[#E5B454] bg-[#E5B454]/18 scale-[1.01] shadow-[0_0_20px_rgba(229,180,84,0.22)]'
                        : assignedActor
                          ? 'border-emerald-500/45 bg-[#121722]'
                          : isTapReady
                            ? 'border-dashed border-[#E5B454]/75 bg-[#171C28] hover:bg-[#1E2434] cursor-pointer'
                            : 'border-dashed border-[#343D52] bg-[#0D0F14]/80'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="break-words whitespace-normal text-xs sm:text-sm font-semibold leading-snug text-[#F4F1EA]">
                        {movieTitle}
                      </p>
                      {assignedActor ? (
                        <div
                          draggable={!locked && !isReveal}
                          onDragStart={(e) =>
                            handleActorDragStart(e, assignedActorIdx!)
                          }
                          onDragEnd={handleDragEnd}
                          className="mt-1.5 flex items-center gap-1.5 sm:gap-2 rounded-lg border border-[#2C3448] bg-[#0D0F14] px-1.5 sm:px-2 py-1"
                        >
                          <ActorPortrait actor={assignedActor} size="xs" />
                          <span className="min-w-0 flex-1 break-words whitespace-normal text-[11px] sm:text-xs font-medium leading-tight text-[#E5B454]">
                            {assignedActor.name}
                          </span>
                          {!locked && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                unassignMovie(movieIdx);
                              }}
                              aria-label={`Remove ${assignedActor.name} from ${movieTitle}`}
                              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[#8D96AA] hover:bg-[#202634] hover:text-[#F4F1EA] transition-colors cursor-pointer"
                            >
                              <X className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      ) : (
                        <p className="mt-1.5 text-[11px] text-[#7E879B]">
                          {isDropTarget
                            ? 'Release to match'
                            : isTapReady
                              ? 'Tap here to match'
                              : 'Drop actor photo here'}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Floating Touch Drag Ghost */}
      {touchGhost && (
        <div
          className="pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-1/2 rounded-xl border border-[#E5B454] bg-[#161A22]/95 p-1.5 shadow-2xl"
          style={{ left: touchGhost.x, top: touchGhost.y }}
        >
          <ActorPortrait actor={matchData.actors[touchGhost.actorIdx]} size="sm" />
        </div>
      )}

      {!locked && (
        <button
          type="button"
          disabled={!allMatched}
          onClick={() => {
            if (allMatched) {
              onSubmitMatches(assignments as number[]);
            }
          }}
          className="mt-4 inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-[#E5B454] px-6 py-3.5 text-base font-semibold text-[#0D0F14] hover:bg-[#EEBF66] disabled:opacity-45 disabled:hover:bg-[#E5B454] active:scale-[0.99] transition-all cursor-pointer disabled:cursor-not-allowed"
        >
          <Lock className="h-4 w-4" aria-hidden="true" />
          {allMatched
            ? 'Lock In Matches'
            : `Match All 4 Actors to Lock In (${placedCount}/4)`}
        </button>
      )}
    </div>
  );
};
