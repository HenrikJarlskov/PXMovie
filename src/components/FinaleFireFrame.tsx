import React from 'react';
import { Flame } from 'lucide-react';

interface FinaleFireFrameProps {
  active: boolean;
  finaleQuestionNumber?: number;
  finaleTotalQuestions?: number;
  className?: string;
  innerClassName?: string;
  children: React.ReactNode;
}

const EMBER_POSITIONS = [
  { left: '8%', delay: '0s' },
  { left: '22%', delay: '0.45s' },
  { left: '39%', delay: '0.9s' },
  { left: '58%', delay: '0.25s' },
  { left: '76%', delay: '0.7s' },
  { left: '91%', delay: '1.15s' },
];

/**
 * Wraps the question card in a blazing Ring of Fire frame during the Finale
 * (the last 10% of questions: 2x points and 50% less time).
 */
export const FinaleFireFrame: React.FC<FinaleFireFrameProps> = ({
  active,
  finaleQuestionNumber,
  finaleTotalQuestions,
  className = '',
  innerClassName = 'p-5 sm:p-6',
  children,
}) => {
  if (!active) {
    return (
      <div
        className={`rounded-2xl border border-[#232936] bg-[#161A22] ${innerClassName} ${className}`}
      >
        {children}
      </div>
    );
  }

  return (
    <div className={`relative ${className}`}>
      {/* Outer Radiant Fire Halo */}
      <div
        aria-hidden="true"
        className="finale-fire-aura pointer-events-none absolute -inset-2.5 rounded-[24px] bg-gradient-to-tr from-red-600/35 via-orange-500/30 to-amber-400/35 blur-xl"
      />

      {/* Rising Ember Sparks Along Top Rim */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-1 inset-x-4 z-20 flex justify-between"
      >
        {EMBER_POSITIONS.map((ember, idx) => (
          <span
            key={idx}
            style={{ left: ember.left, animationDelay: ember.delay }}
            className="finale-ember-dot absolute h-1.5 w-1.5 rounded-full bg-amber-300 shadow-[0_0_8px_rgba(251,146,60,0.95)]"
          />
        ))}
      </div>

      {/* Animated Rotating Ring of Fire Border */}
      <div className="relative overflow-hidden rounded-[20px] p-[3.5px] shadow-[0_0_32px_rgba(249,115,22,0.38),0_0_64px_rgba(220,38,38,0.18)]">
        <div aria-hidden="true" className="finale-fire-conic pointer-events-none" />
        <div
          aria-hidden="true"
          className="finale-fire-conic-counter pointer-events-none"
        />

        {/* Crisp High-Contrast Inner Question Surface */}
        <div className="relative z-10 overflow-hidden rounded-[17px] bg-[#161A22]">
          {/* Integrated Finale Header Strip */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-orange-500/35 bg-gradient-to-r from-red-950/90 via-orange-950/85 to-amber-950/80 px-5 py-2.5">
            <div className="flex items-center gap-2 text-xs sm:text-sm font-bold tracking-wide text-amber-200">
              <Flame
                className="h-4 w-4 text-orange-400 animate-fuse-spark"
                aria-hidden="true"
              />
              <span>
                The Finale
                {finaleQuestionNumber && finaleTotalQuestions && finaleTotalQuestions > 1
                  ? ` · Question ${finaleQuestionNumber} of ${finaleTotalQuestions}`
                  : ''}
              </span>
            </div>
            <div className="flex items-center gap-2 text-xs font-semibold text-orange-200 tabular-nums">
              <span className="text-amber-300">2× Points</span>
              <span aria-hidden="true" className="text-orange-400/60">
                ·
              </span>
              <span>-50% Time</span>
            </div>
          </div>

          {/* Inner Question Content */}
          <div className={innerClassName}>{children}</div>
        </div>
      </div>
    </div>
  );
};
