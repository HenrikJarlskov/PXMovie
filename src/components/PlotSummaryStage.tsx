import React from 'react';
import { Clapperboard } from 'lucide-react';
import type { PlotSummaryData } from '../types/quiz';

interface PlotSummaryStageProps {
  plotSummaryData: PlotSummaryData;
  showYear?: boolean;
  compact?: boolean;
}

export const PlotSummaryStage: React.FC<PlotSummaryStageProps> = ({
  plotSummaryData,
  showYear = false,
  compact = false,
}) => {
  return (
    <div
      className={`mt-4 rounded-2xl border border-[#2C3446] bg-[#0D0F14] ${
        compact ? 'p-4' : 'p-5 sm:p-6'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#232936] pb-2.5 text-xs text-[#9BA4B8]">
        <span className="inline-flex items-center gap-1.5 font-semibold text-[#E5B454]">
          <Clapperboard className="h-3.5 w-3.5" aria-hidden="true" />
          {plotSummaryData.toneLabel || 'Comedic Plot Summary'}
        </span>
        {showYear && plotSummaryData.year ? (
          <span className="font-mono text-[11px] font-semibold text-[#C8CFDE] tabular-nums">
            Released {plotSummaryData.year}
          </span>
        ) : (
          <span className="text-[11px] text-[#6E778B]">Unofficial Synopsis</span>
        )}
      </div>

      <p
        className={`mt-3.5 font-display font-semibold leading-relaxed text-[#F4F1EA] ${
          compact ? 'text-base sm:text-lg' : 'text-lg sm:text-xl'
        }`}
      >
        “{plotSummaryData.summary}”
      </p>
    </div>
  );
};
