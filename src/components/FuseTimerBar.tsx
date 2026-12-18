import React, { useEffect, useRef, useState } from 'react';
import { Clock, Film, Flame } from 'lucide-react';

interface FuseTimerBarProps {
  phaseEndsAt: number | null;
  clockOffsetMs: number;
  roundTimeLimitSeconds: number;
  isQuickRound?: boolean;
  isFinale?: boolean;
}

/**
 * Self-driving 60fps Burning 35mm Filmstrip Timer.
 * Animates via requestAnimationFrame directly on DOM refs (clip-path + transform)
 * so parent views experience ZERO timer re-renders and zero layout reflows.
 */
export const FuseTimerBar: React.FC<FuseTimerBarProps> = React.memo(
  ({
    phaseEndsAt,
    clockOffsetMs,
    roundTimeLimitSeconds,
    isQuickRound = false,
    isFinale = false,
  }) => {
    const stripRef = useRef<HTMLDivElement | null>(null);
    const flameTrackRef = useRef<HTMLDivElement | null>(null);
    const flameRef = useRef<HTMLSpanElement | null>(null);
    const secTextRef = useRef<HTMLSpanElement | null>(null);

    const [isCritical, setIsCritical] = useState(false);
    const [hasRemaining, setHasRemaining] = useState(true);
    const criticalRef = useRef(false);
    const hasRemainingRef = useRef(true);
    const lastSecRef = useRef<number>(-1);

    useEffect(() => {
      const totalMs = Math.max(1000, roundTimeLimitSeconds * 1000);
      let rafId = 0;

      const applyFrame = () => {
        const nowServer = Date.now() + clockOffsetMs;
        const leftMs = phaseEndsAt ? Math.max(0, phaseEndsAt - nowServer) : 0;
        const pct = Math.max(0, Math.min(100, (leftMs / totalMs) * 100));
        const sec = Math.ceil(leftMs / 1000);

        if (sec !== lastSecRef.current) {
          lastSecRef.current = sec;
          if (secTextRef.current) {
            secTextRef.current.textContent = `${sec}s`;
          }
        }

        const nextCritical = pct < 35;
        if (nextCritical !== criticalRef.current) {
          criticalRef.current = nextCritical;
          setIsCritical(nextCritical);
        }

        const nextHasRemaining = pct > 0.2;
        if (nextHasRemaining !== hasRemainingRef.current) {
          hasRemainingRef.current = nextHasRemaining;
          setHasRemaining(nextHasRemaining);
        }

        // Compositor-friendly clip-path keeps 35mm sprocket frames crisp while burning right-to-left
        if (stripRef.current) {
          stripRef.current.style.clipPath = `inset(0 ${100 - pct}% 0 0)`;
        }

        // Move the burning flame tip smoothly using translate3d along the track width
        if (flameRef.current && flameTrackRef.current) {
          const trackW = flameTrackRef.current.clientWidth;
          const xPx = (trackW * pct) / 100;
          flameRef.current.style.transform = `translate3d(${xPx}px, -50%, 0)`;
          flameRef.current.style.opacity = pct > 0.2 ? '1' : '0';
        }

        if (leftMs > 0) {
          rafId = requestAnimationFrame(applyFrame);
        }
      };

      applyFrame();
      return () => {
        if (rafId) cancelAnimationFrame(rafId);
      };
    }, [phaseEndsAt, clockOffsetMs, roundTimeLimitSeconds]);

    return (
      <div
        className={`mt-3 rounded-xl border p-3.5 ${
          isFinale
            ? 'border-orange-500/60 bg-[#1F120D]'
            : isQuickRound
              ? 'border-amber-500/45 bg-[#1C140F]'
              : 'border-amber-500/35 bg-[#161310]'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 font-semibold text-amber-300">
            <Film className="h-4 w-4 text-[#E5B454]" aria-hidden="true" />
            <Flame
              className={`h-4 w-4 text-orange-400 ${
                isCritical || isQuickRound || isFinale ? 'animate-fuse-spark' : ''
              }`}
              aria-hidden="true"
            />
            {isFinale ? (
              <span>
                The Finale <span aria-hidden="true">·</span> 2× Points{' '}
                <span aria-hidden="true">·</span> Burning Filmstrip ({roundTimeLimitSeconds}s)
              </span>
            ) : isQuickRound ? (
              <span>
                Quick Round <span aria-hidden="true">·</span> 2× Points{' '}
                <span aria-hidden="true">·</span> Fast-Burning Filmstrip ({roundTimeLimitSeconds}s)
              </span>
            ) : (
              <span>
                Burning Filmstrip Counter <span aria-hidden="true">·</span>{' '}
                {roundTimeLimitSeconds}s Round
              </span>
            )}
          </div>
          <span
            ref={secTextRef}
            className={`font-mono text-base font-bold tabular-nums ${
              isCritical ? 'text-rose-400' : 'text-amber-300'
            }`}
          >
            {roundTimeLimitSeconds}s
          </span>
        </div>

        {/* 35mm Cinema Reel + Shortening Burning Filmstrip Track */}
        <div className="mt-3 flex items-center gap-2.5">
          {/* Rotating 35mm Cinema Reel Spool (left anchor) */}
          <div
            aria-hidden="true"
            className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-[#E5B454]/80 bg-[#0D0F14] shadow-[0_0_12px_rgba(229,180,84,0.28)]"
          >
            <svg
              viewBox="0 0 36 36"
              className={`h-7 w-7 ${hasRemaining ? 'av-spin' : ''}`}
            >
              <circle
                cx="18"
                cy="18"
                r="14"
                fill="#1C1813"
                stroke="#E5B454"
                strokeWidth="1.5"
              />
              <circle cx="18" cy="8.5" r="2.6" fill="#0D0F14" stroke="#E5B454" strokeWidth="1" />
              <circle cx="18" cy="27.5" r="2.6" fill="#0D0F14" stroke="#E5B454" strokeWidth="1" />
              <circle cx="8.5" cy="18" r="2.6" fill="#0D0F14" stroke="#E5B454" strokeWidth="1" />
              <circle cx="27.5" cy="18" r="2.6" fill="#0D0F14" stroke="#E5B454" strokeWidth="1" />
              <circle cx="18" cy="18" r="3.4" fill="#E5B454" />
            </svg>
            {(isFinale || isQuickRound) && (
              <span className="absolute -bottom-1 -right-1 rounded bg-orange-600 px-1 font-mono text-[8px] font-bold leading-tight text-amber-100 shadow">
                2×
              </span>
            )}
          </div>

          {/* Filmstrip Track Container */}
          <div
            ref={flameTrackRef}
            className="relative h-7 flex-1 rounded-md border border-[#2C231D] bg-[#090A0E] p-0.5 overflow-visible"
          >
            {/* Smoke / Ash trail left behind in the empty track */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-md opacity-25"
              style={{
                backgroundImage:
                  'repeating-linear-gradient(90deg, transparent 0px, transparent 18px, rgba(255,255,255,0.06) 18px, rgba(255,255,255,0.06) 20px)',
              }}
            />

            {/* Full-width 35mm Celluloid Filmstrip smoothly clipped right-to-left at 60fps */}
            <div
              ref={stripRef}
              className="relative h-full w-full rounded-sm flex flex-col justify-between overflow-hidden bg-[#1C140C]"
              style={{
                clipPath: 'inset(0 0% 0 0)',
                willChange: 'clip-path',
                boxShadow:
                  'inset 0 0 8px rgba(229, 180, 84, 0.25), 0 0 10px rgba(249, 115, 22, 0.22)',
              }}
            >
              {/* Top 35mm Sprocket Perforations */}
              <div
                aria-hidden="true"
                className="h-[3.5px] w-full overflow-hidden opacity-90"
                style={{
                  backgroundImage:
                    'repeating-linear-gradient(90deg, transparent 0px, transparent 3px, #F4F1EA 3px, #F4F1EA 8px, transparent 8px, transparent 12px)',
                }}
              />

              {/* Middle Illuminated Cinema Frames + Frame Dividers */}
              <div
                aria-hidden="true"
                className="my-[1.5px] flex-1 w-full overflow-hidden"
                style={{
                  backgroundImage:
                    'repeating-linear-gradient(90deg, rgba(229,180,84,0.42) 0px, rgba(245,197,91,0.68) 11px, rgba(194,120,45,0.48) 21px, #120D09 21px, #120D09 24px)',
                }}
              />

              {/* Bottom 35mm Sprocket Perforations */}
              <div
                aria-hidden="true"
                className="h-[3.5px] w-full overflow-hidden opacity-90"
                style={{
                  backgroundImage:
                    'repeating-linear-gradient(90deg, transparent 0px, transparent 3px, #F4F1EA 3px, #F4F1EA 8px, transparent 8px, transparent 12px)',
                }}
              />
            </div>

            {/* Charred Melting Celluloid Edge + Burning Flame Tracking the Tip via GPU translate3d */}
            <span
              ref={flameRef}
              aria-hidden="true"
              className="pointer-events-none absolute left-0 top-1/2 -ml-3.5 flex h-8 w-7 items-center justify-center"
              style={{
                transform: 'translate3d(0px, -50%, 0)',
                willChange: 'transform, opacity',
              }}
            >
              <span className="animate-fuse-spark relative flex h-8 w-7 items-center justify-center">
                {/* Charred dark curl where film melts into flame */}
                <span className="absolute left-1.5 h-6 w-2 rounded-r-sm bg-gradient-to-r from-[#2A1205] via-orange-700 to-amber-300" />
                {/* Outer orange fire glow */}
                <span className="absolute inset-0 rounded-full bg-orange-500/80 blur-[5px]" />
                {/* Inner bright celluloid flame tongue */}
                <span className="relative flex h-6 w-4 items-center justify-center">
                  <span className="absolute h-6 w-3.5 rotate-12 rounded-full bg-gradient-to-t from-red-600 via-orange-400 to-yellow-200 shadow-[0_0_14px_#F97316]" />
                  <span className="relative h-3.5 w-2 rounded-full bg-[#FFFBEB] shadow-[0_0_10px_#FDE047]" />
                </span>
              </span>
            </span>
          </div>
        </div>
      </div>
    );
  }
);

FuseTimerBar.displayName = 'FuseTimerBar';

interface StandardTimerBarProps {
  phaseEndsAt: number | null;
  clockOffsetMs: number;
  roundTimeLimitSeconds: number;
  isFinale?: boolean;
  modeHeader: React.ReactNode;
}

/**
 * Smooth 60fps compositor-only (scaleX) question timer bar for Participant screens.
 * Eliminates parent component re-renders during the question countdown.
 */
export const StandardTimerBar: React.FC<StandardTimerBarProps> = React.memo(
  ({
    phaseEndsAt,
    clockOffsetMs,
    roundTimeLimitSeconds,
    isFinale = false,
    modeHeader,
  }) => {
    const fillRef = useRef<HTMLDivElement | null>(null);
    const secTextRef = useRef<HTMLSpanElement | null>(null);
    const [isLow, setIsLow] = useState(false);
    const isLowRef = useRef(false);
    const lastSecRef = useRef(-1);

    useEffect(() => {
      const totalMs = Math.max(1000, roundTimeLimitSeconds * 1000);
      let rafId = 0;

      const tick = () => {
        const nowServer = Date.now() + clockOffsetMs;
        const leftMs = phaseEndsAt ? Math.max(0, phaseEndsAt - nowServer) : 0;
        const ratio = Math.max(0, Math.min(1, leftMs / totalMs));
        const sec = Math.ceil(leftMs / 1000);

        if (sec !== lastSecRef.current) {
          lastSecRef.current = sec;
          if (secTextRef.current) {
            secTextRef.current.textContent = `${sec}s`;
          }
        }

        const nextLow = ratio < 0.3;
        if (nextLow !== isLowRef.current) {
          isLowRef.current = nextLow;
          setIsLow(nextLow);
        }

        if (fillRef.current) {
          fillRef.current.style.transform = `scaleX(${ratio})`;
        }

        if (leftMs > 0) {
          rafId = requestAnimationFrame(tick);
        }
      };

      tick();
      return () => {
        if (rafId) cancelAnimationFrame(rafId);
      };
    }, [phaseEndsAt, clockOffsetMs, roundTimeLimitSeconds]);

    return (
      <div className="mt-3">
        <div className="flex items-center justify-between text-xs">
          <span className="flex items-center gap-1.5 font-semibold">{modeHeader}</span>
          <span className="flex items-center gap-1 font-mono text-sm font-bold text-[#F4F1EA] tabular-nums">
            <Clock className="h-3.5 w-3.5 text-[#E5B454]" aria-hidden="true" />
            <span ref={secTextRef}>{roundTimeLimitSeconds}s</span>
          </span>
        </div>

        <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#161A22]">
          <div
            ref={fillRef}
            className={`h-full w-full origin-left ${
              isFinale
                ? 'bg-gradient-to-r from-red-500 via-orange-500 to-amber-400'
                : isLow
                  ? 'bg-rose-500'
                  : 'bg-[#E5B454]'
            }`}
            style={{
              transform: 'scaleX(1)',
              willChange: 'transform',
            }}
          />
        </div>
      </div>
    );
  }
);

StandardTimerBar.displayName = 'StandardTimerBar';

interface ReadingTimerBarProps {
  phaseEndsAt: number | null;
  clockOffsetMs: number;
  durationSeconds?: number;
  label?: string;
}

/**
 * Smooth 60fps compositor-only (scaleX) 5-second reading preview bar shown
 * right after the 3-2-1 countdown so participants can read the question before
 * answer options unlock and the round timer starts.
 */
export const ReadingTimerBar: React.FC<ReadingTimerBarProps> = React.memo(
  ({
    phaseEndsAt,
    clockOffsetMs,
    durationSeconds = 5,
    label = 'Read the Question · Options & Timer Unlock In',
  }) => {
    const fillRef = useRef<HTMLDivElement | null>(null);
    const secTextRef = useRef<HTMLSpanElement | null>(null);
    const lastSecRef = useRef(-1);

    useEffect(() => {
      const totalMs = Math.max(1000, durationSeconds * 1000);
      let rafId = 0;

      const tick = () => {
        const nowServer = Date.now() + clockOffsetMs;
        const leftMs = phaseEndsAt ? Math.max(0, phaseEndsAt - nowServer) : 0;
        const ratio = Math.max(0, Math.min(1, leftMs / totalMs));
        const sec = Math.max(1, Math.ceil(leftMs / 1000));

        if (sec !== lastSecRef.current) {
          lastSecRef.current = sec;
          if (secTextRef.current) {
            secTextRef.current.textContent = `${sec}s`;
          }
        }

        if (fillRef.current) {
          fillRef.current.style.transform = `scaleX(${ratio})`;
        }

        if (leftMs > 0) {
          rafId = requestAnimationFrame(tick);
        }
      };

      tick();
      return () => {
        if (rafId) cancelAnimationFrame(rafId);
      };
    }, [phaseEndsAt, clockOffsetMs, durationSeconds]);

    return (
      <div className="mt-3 rounded-xl border border-sky-400/40 bg-sky-500/[0.08] p-3.5">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="flex items-center gap-1.5 font-semibold text-sky-200">
            <Clock className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
            <span>{label}</span>
          </span>
          <span
            ref={secTextRef}
            className="font-mono text-sm sm:text-base font-bold text-sky-200 tabular-nums"
          >
            {durationSeconds}s
          </span>
        </div>

        <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#101622]">
          <div
            ref={fillRef}
            className="h-full w-full origin-left bg-gradient-to-r from-sky-400 via-[#E5B454] to-amber-300"
            style={{
              transform: 'scaleX(1)',
              willChange: 'transform',
            }}
          />
        </div>
      </div>
    );
  }
);

ReadingTimerBar.displayName = 'ReadingTimerBar';
