import React from 'react';
import { Quote } from 'lucide-react';
import type { QuoteQuestionData } from '../types/quiz';

interface QuoteStageProps {
  quoteData: QuoteQuestionData;
  revealedWord?: string | null;
  compact?: boolean;
}

export const QuoteStage: React.FC<QuoteStageProps> = ({
  quoteData,
  revealedWord = null,
  compact = false,
}) => {
  return (
    <div
      className={`mt-4 rounded-2xl border border-[#2C3446] bg-[#0D0F14] ${
        compact ? 'p-4' : 'p-5 sm:p-6'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs text-[#9BA4B8]">
        <span className="inline-flex shrink-0 items-center gap-1.5 font-semibold text-[#E5B454]">
          <Quote className="h-3.5 w-3.5" aria-hidden="true" />
          Famous Movie Quote
        </span>
        <span className="break-words font-medium text-[#C8CFDE]">
          {quoteData.movie}
          {quoteData.year ? ` (${quoteData.year})` : ''}
        </span>
      </div>

      <blockquote
        className={`mt-3 font-display font-semibold leading-snug text-[#F4F1EA] ${
          compact ? 'text-base sm:text-lg' : 'text-xl sm:text-2xl'
        }`}
      >
        <span aria-hidden="true" className="text-[#E5B454]/80">
          “
        </span>
        <span>{quoteData.before}</span>
        {revealedWord ? (
          <span className="mx-0.5 inline-block rounded-lg border border-emerald-400/70 bg-emerald-500/20 px-2.5 py-0.5 font-display font-bold text-emerald-200 shadow-[0_0_18px_rgba(52,211,153,0.22)] animate-answer-reveal">
            {revealedWord}
          </span>
        ) : (
          <span
            aria-label="redacted word"
            className="mx-1 inline-flex items-center justify-center rounded-md border border-[#E5B454]/55 bg-[#202634] px-3 py-0.5 align-baseline font-mono text-xs sm:text-sm font-bold tracking-[0.2em] text-[#E5B454] uppercase select-none"
          >
            ██████
          </span>
        )}
        <span>{quoteData.after}</span>
        <span aria-hidden="true" className="text-[#E5B454]/80">
          ”
        </span>
      </blockquote>

      {quoteData.character && (
        <p className="mt-2.5 text-xs text-[#8D96AA]">
          — {quoteData.character}, <span className="italic">{quoteData.movie}</span>
        </p>
      )}
    </div>
  );
};
