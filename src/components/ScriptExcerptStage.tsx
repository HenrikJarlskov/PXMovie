import React from 'react';
import { FileText } from 'lucide-react';
import type { ScriptExcerptData } from '../types/quiz';

interface ScriptExcerptStageProps {
  scriptData: ScriptExcerptData;
  showCredits?: boolean;
  compact?: boolean;
}

export const ScriptExcerptStage: React.FC<ScriptExcerptStageProps> = ({
  scriptData,
  showCredits = false,
  compact = false,
}) => {
  return (
    <div
      className={`mt-4 overflow-hidden rounded-2xl border border-[#2C3446] bg-[#0B0D12] ${
        compact ? 'p-4' : 'p-5 sm:p-6'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#232936] pb-2.5 text-xs text-[#9BA4B8]">
        <span className="inline-flex items-center gap-1.5 font-semibold text-[#E5B454]">
          <FileText className="h-3.5 w-3.5" aria-hidden="true" />
          Screenplay Excerpt
        </span>
        {showCredits && (scriptData.writer || scriptData.year) ? (
          <span className="truncate font-mono text-[11px] text-[#C8CFDE] tabular-nums">
            {scriptData.writer ? `Written by ${scriptData.writer}` : ''}
            {scriptData.writer && scriptData.year ? ' · ' : ''}
            {scriptData.year ?? ''}
          </span>
        ) : (
          <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#6E778B]">
            DRAFT PAGE
          </span>
        )}
      </div>

      <div
        className={`mt-3.5 font-mono ${
          compact ? 'space-y-1.5 text-xs' : 'space-y-2 text-[13px] sm:text-sm'
        }`}
      >
        {scriptData.lines.map((line, index) => {
          if (line.kind === 'heading') {
            return (
              <p
                key={`${line.kind}-${index}`}
                className="font-bold uppercase tracking-[0.08em] text-[#E5B454]"
              >
                {line.text}
              </p>
            );
          }

          if (line.kind === 'action') {
            return (
              <p
                key={`${line.kind}-${index}`}
                className="leading-relaxed text-[#A4ACBC]"
              >
                {line.text}
              </p>
            );
          }

          if (line.kind === 'character') {
            return (
              <p
                key={`${line.kind}-${index}`}
                className={`text-center font-bold uppercase tracking-[0.14em] text-[#F4F1EA] ${
                  index > 0 ? 'pt-1.5' : ''
                }`}
              >
                {line.text}
              </p>
            );
          }

          if (line.kind === 'parenthetical') {
            return (
              <p
                key={`${line.kind}-${index}`}
                className="text-center italic text-[#9BA4B8]"
              >
                {line.text}
              </p>
            );
          }

          return (
            <p
              key={`${line.kind}-${index}`}
              className={`mx-auto leading-relaxed text-[#ECE8DF] ${
                compact ? 'max-w-[92%]' : 'max-w-[86%]'
              }`}
            >
              {line.text}
            </p>
          );
        })}
      </div>
    </div>
  );
};
