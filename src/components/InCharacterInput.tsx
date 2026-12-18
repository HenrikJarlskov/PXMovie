import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  CheckSquare,
  Lock,
  Square,
  UserCheck,
  XCircle,
} from 'lucide-react';
import type { InCharacterData } from '../types/quiz';

interface InCharacterActorBannerProps {
  data: InCharacterData;
  /** Compact layout for host preview or tighter spaces */
  compact?: boolean;
}

/**
 * Displays the featured actor/actress portrait and name for "In Character"
 * without spoiling any answers. Used on both the Host shared screen and Player device.
 */
export const InCharacterActorBanner: React.FC<InCharacterActorBannerProps> = ({
  data,
  compact = false,
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [data.portraitUrl, data.actorId]);

  const [c1, c2] = data.fallbackPalette;

  return (
    <div
      className={`mt-4 flex items-center gap-4 rounded-2xl border border-[#2C3344] bg-[#0D0F14] ${
        compact ? 'p-3.5' : 'p-4 sm:p-5'
      }`}
    >
      <div
        className={`relative shrink-0 overflow-hidden rounded-xl border-2 border-[#E5B454]/60 shadow-lg ${
          compact ? 'h-20 w-20' : 'h-24 w-24 sm:h-28 sm:w-28'
        }`}
        style={{
          backgroundImage: `linear-gradient(135deg, ${c1}, ${c2})`,
        }}
      >
        {data.portraitUrl && !imgFailed ? (
          <img
            src={data.portraitUrl}
            alt={data.actorName}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover object-top"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center">
            <span className="font-display text-2xl sm:text-3xl font-bold text-[#F4F1EA]/90">
              {data.initials}
            </span>
          </div>
        )}
      </div>

      <div className="min-w-0 flex-1">
        <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#E5B454]">
          <UserCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Role Call</span>
        </p>
        <p
          className={`mt-1 font-display font-bold leading-tight text-[#F4F1EA] ${
            compact ? 'text-xl sm:text-2xl' : 'text-2xl sm:text-3xl'
          }`}
        >
          {data.actorName}
        </p>
        <p className="mt-1 text-xs text-[#9BA4B8]">
          Check every character played by this performer (1 to 4 options may be correct)
        </p>
      </div>
    </div>
  );
};

interface InCharacterInputProps {
  questionKey: string;
  options: [string, string, string, string];
  inCharacterData: InCharacterData;
  isReveal: boolean;
  locked: boolean;
  submittedCharacters: number[] | null;
  onSubmitCharacters: (selectedIndices: number[]) => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

export const InCharacterInput: React.FC<InCharacterInputProps> = ({
  questionKey,
  options,
  inCharacterData,
  isReveal,
  locked,
  submittedCharacters,
  onSubmitCharacters,
}) => {
  const [checked, setChecked] = useState<number[]>([]);

  useEffect(() => {
    if (Array.isArray(submittedCharacters)) {
      setChecked(submittedCharacters);
    } else {
      setChecked([]);
    }
  }, [questionKey, submittedCharacters]);

  const toggleIndex = (idx: number) => {
    if (locked || isReveal) return;
    setChecked((prev) =>
      prev.includes(idx)
        ? prev.filter((item) => item !== idx)
        : [...prev, idx].sort((a, b) => a - b)
    );
  };

  // Keyboard shortcuts: 1-4 or A-D toggle checkboxes; Enter locks in if >= 1 checked
  useEffect(() => {
    if (isReveal || locked) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT')
      ) {
        return;
      }
      const key = e.key.toLowerCase();
      const map: Record<string, number> = {
        '1': 0,
        '2': 1,
        '3': 2,
        '4': 3,
        a: 0,
        b: 1,
        c: 2,
        d: 3,
      };
      if (key in map) {
        e.preventDefault();
        toggleIndex(map[key]);
      } else if (key === 'enter' && checked.length > 0 && target?.tagName !== 'BUTTON') {
        e.preventDefault();
        onSubmitCharacters(checked);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isReveal, locked, checked, onSubmitCharacters]);

  const activeSet = new Set(
    Array.isArray(submittedCharacters) ? submittedCharacters : checked
  );
  const correctSet = new Set(inCharacterData.correctIndices ?? []);
  const notes = inCharacterData.characterNotes;

  return (
    <div className="mt-4">
      <InCharacterActorBanner data={inCharacterData} />

      <div className="mt-4 flex items-center justify-between text-xs text-[#9BA4B8]">
        <span>
          {isReveal
            ? `${correctSet.size} of 4 ${correctSet.size === 1 ? 'character was' : 'characters were'} played by ${inCharacterData.actorName}`
            : 'Tap to check all characters they have played:'}
        </span>
        {!isReveal && (
          <span className="font-mono font-semibold text-[#E5B454] tabular-nums">
            {activeSet.size} / 4 checked
          </span>
        )}
      </div>

      <div className="mt-2.5 grid grid-cols-1 gap-2.5" role="group" aria-label="Character checklist">
        {options.map((characterName, idx) => {
          const isChecked = activeSet.has(idx);
          const isCorrectChar = isReveal && correctSet.has(idx);
          const noteText = isReveal && notes ? notes[idx] : null;

          let cardClass =
            'border-[#2C3344] bg-[#0D0F14] text-[#F4F1EA] hover:border-[#E5B454]/80';

          if (isReveal) {
            if (isCorrectChar && isChecked) {
              cardClass =
                'border-emerald-400 bg-emerald-500/15 text-emerald-100 shadow-[0_0_20px_rgba(52,211,153,0.18)] animate-answer-reveal';
            } else if (isCorrectChar && !isChecked) {
              cardClass =
                'border-amber-400/80 border-dashed bg-amber-500/10 text-amber-100';
            } else if (!isCorrectChar && isChecked) {
              cardClass = 'border-rose-500/70 bg-rose-500/15 text-rose-200';
            } else {
              cardClass = 'border-[#232936] bg-[#0D0F14]/60 text-[#8D96AA]';
            }
          } else if (isChecked) {
            cardClass =
              'border-[#E5B454] bg-[#E5B454]/15 text-[#FFFBEB] shadow-[0_0_16px_rgba(229,180,84,0.16)]';
          } else if (locked) {
            cardClass = 'border-[#232936] bg-[#0D0F14]/50 text-[#7F889C] opacity-75';
          }

          return (
            <button
              key={idx}
              type="button"
              role="checkbox"
              aria-checked={isChecked}
              disabled={locked || isReveal}
              onClick={() => toggleIndex(idx)}
              className={`flex min-h-[60px] w-full items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left transition-all ${cardClass} ${
                locked || isReveal ? 'cursor-default' : 'cursor-pointer active:scale-[0.99]'
              }`}
            >
              <div className="flex min-w-0 flex-1 items-start sm:items-center gap-3">
                {isChecked ? (
                  <CheckSquare
                    className={`mt-0.5 sm:mt-0 h-5 w-5 shrink-0 ${
                      isReveal
                        ? isCorrectChar
                          ? 'text-emerald-400'
                          : 'text-rose-400'
                        : 'text-[#E5B454]'
                    }`}
                    aria-hidden="true"
                  />
                ) : (
                  <Square
                    className={`mt-0.5 sm:mt-0 h-5 w-5 shrink-0 ${
                      isReveal && isCorrectChar ? 'text-amber-300' : 'text-[#6E778B]'
                    }`}
                    aria-hidden="true"
                  />
                )}

                <div className="min-w-0 flex-1">
                  <p className="break-words whitespace-normal text-sm sm:text-base font-semibold leading-snug">
                    {characterName}
                  </p>
                  {noteText && (
                    <p
                      className={`mt-0.5 break-words whitespace-normal text-xs leading-snug ${
                        isCorrectChar ? 'text-emerald-200/85' : 'text-[#9BA4B8]'
                      }`}
                    >
                      {noteText}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                {isReveal ? (
                  isCorrectChar && isChecked ? (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-300">
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      Played
                    </span>
                  ) : isCorrectChar && !isChecked ? (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-300">
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      Missed
                    </span>
                  ) : !isCorrectChar && isChecked ? (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-300">
                      <XCircle className="h-4 w-4" aria-hidden="true" />
                      Not played
                    </span>
                  ) : (
                    <span className="text-xs font-medium text-[#6E778B]">Decoy</span>
                  )
                ) : (
                  <span className="hidden sm:inline-flex h-6 min-w-[24px] items-center justify-center rounded border border-[#323A4D] bg-[#161A22] px-1.5 font-mono text-[11px] font-semibold text-[#9BA4B8]">
                    {OPTION_LETTERS[idx]}
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Lock In Action Button */}
      {!isReveal && (
        <div className="mt-4">
          {locked ? (
            <div className="flex items-center justify-center gap-2 rounded-xl border border-[#2C3344] bg-[#0D0F14] px-4 py-3 text-sm font-medium text-[#9BA4B8]">
              <Lock className="h-4 w-4 text-[#E5B454]" aria-hidden="true" />
              <span>
                Locked in {activeSet.size}{' '}
                {activeSet.size === 1 ? 'character' : 'characters'} — waiting for reveal...
              </span>
            </div>
          ) : (
            <button
              type="button"
              disabled={checked.length === 0}
              onClick={() => onSubmitCharacters(checked)}
              className="inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-xl bg-[#E5B454] px-5 py-3 text-sm sm:text-base font-semibold text-[#0D0F14] hover:bg-[#EEBF66] transition-colors disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
            >
              <Lock className="h-4 w-4" aria-hidden="true" />
              {checked.length === 0
                ? 'Select 1 to 4 Characters to Lock In'
                : `Lock In ${checked.length} ${checked.length === 1 ? 'Character' : 'Characters'}`}
            </button>
          )}
        </div>
      )}
    </div>
  );
};
