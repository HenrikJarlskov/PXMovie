import React from 'react';
import {
  ArrowRight,
  ArrowUpDown,
  Camera,
  CheckSquare,
  Clapperboard,
  Film,
  Flame,
  Image as ImageIcon,
  Layers,
  MessageSquareQuote,
  ScrollText,
  Sparkles,
  Star,
  UserCheck,
  Users,
  Zap,
} from 'lucide-react';
import type { QuizDifficulty } from '../types/quiz';

interface HostBriefingViewProps {
  quizName: string;
  roomCode: string;
  questionCount: number;
  timeLimitSeconds: number;
  difficulty: QuizDifficulty;
  participantCount: number;
  onContinue: () => void;
}

interface PopcornSpec {
  id: string;
  side: 'left' | 'right';
  top: string;
  offset: string;
  size: number;
  variant: 0 | 1 | 2 | 3;
  anim: 'popcorn-jump-a' | 'popcorn-jump-b' | 'popcorn-pop-burst';
  duration: string;
  delay: string;
  opacity?: string;
}

const SIDE_POPCORNS: PopcornSpec[] = [
  // Left side jumping popcorn
  { id: 'l1', side: 'left', top: '12%', offset: '2.2%', size: 48, variant: 0, anim: 'popcorn-jump-a', duration: '3.6s', delay: '0s' },
  { id: 'l2', side: 'left', top: '24%', offset: '7.8%', size: 38, variant: 1, anim: 'popcorn-pop-burst', duration: '3.2s', delay: '-0.9s' },
  { id: 'l3', side: 'left', top: '37%', offset: '1.8%', size: 54, variant: 2, anim: 'popcorn-jump-b', duration: '4.1s', delay: '-1.7s' },
  { id: 'l4', side: 'left', top: '50%', offset: '8.6%', size: 42, variant: 3, anim: 'popcorn-jump-a', duration: '3.4s', delay: '-2.3s' },
  { id: 'l5', side: 'left', top: '63%', offset: '2.8%', size: 50, variant: 1, anim: 'popcorn-pop-burst', duration: '3.9s', delay: '-0.5s' },
  { id: 'l6', side: 'left', top: '76%', offset: '7.2%', size: 44, variant: 0, anim: 'popcorn-jump-b', duration: '3.5s', delay: '-1.4s' },
  { id: 'l7', side: 'left', top: '87%', offset: '2.4%', size: 46, variant: 2, anim: 'popcorn-jump-a', duration: '4.2s', delay: '-2.8s' },
  { id: 'l8', side: 'left', top: '43%', offset: '12.5%', size: 32, variant: 3, anim: 'popcorn-pop-burst', duration: '3.1s', delay: '-1.1s', opacity: 'opacity-80' },
  // Right side jumping popcorn
  { id: 'r1', side: 'right', top: '10%', offset: '2.6%', size: 50, variant: 2, anim: 'popcorn-jump-b', duration: '3.7s', delay: '-0.4s' },
  { id: 'r2', side: 'right', top: '22%', offset: '8.4%', size: 40, variant: 0, anim: 'popcorn-pop-burst', duration: '3.3s', delay: '-1.5s' },
  { id: 'r3', side: 'right', top: '35%', offset: '2.0%', size: 54, variant: 3, anim: 'popcorn-jump-a', duration: '4.0s', delay: '-2.1s' },
  { id: 'r4', side: 'right', top: '48%', offset: '9.0%', size: 38, variant: 1, anim: 'popcorn-jump-b', duration: '3.5s', delay: '-0.8s' },
  { id: 'r5', side: 'right', top: '61%', offset: '2.5%', size: 48, variant: 0, anim: 'popcorn-pop-burst', duration: '3.8s', delay: '-2.6s' },
  { id: 'r6', side: 'right', top: '74%', offset: '7.8%', size: 44, variant: 2, anim: 'popcorn-jump-a', duration: '3.6s', delay: '-1.2s' },
  { id: 'r7', side: 'right', top: '86%', offset: '2.2%', size: 52, variant: 1, anim: 'popcorn-jump-b', duration: '4.3s', delay: '-1.9s' },
  { id: 'r8', side: 'right', top: '30%', offset: '12.2%', size: 32, variant: 0, anim: 'popcorn-pop-burst', duration: '3.0s', delay: '-0.2s', opacity: 'opacity-80' },
];

const PopcornKernelSvg: React.FC<{ variant: 0 | 1 | 2 | 3; size: number }> = ({
  variant,
  size,
}) => {
  const rotateOffset = variant * 28;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className="drop-shadow-[0_8px_14px_rgba(0,0,0,0.65)]"
      style={{ transform: `rotate(${rotateOffset}deg)` }}
    >
      {/* Fluffy puffed cream-butter popcorn lobes */}
      {variant % 2 === 0 ? (
        <>
          <circle cx="24" cy="24" r="14" fill="#FFF7DC" stroke="#D9A84E" strokeWidth="1.6" />
          <circle cx="40" cy="23" r="13" fill="#FFF2C6" stroke="#D9A84E" strokeWidth="1.6" />
          <circle cx="33" cy="39" r="14" fill="#FCE6A2" stroke="#C99236" strokeWidth="1.6" />
          <circle cx="19" cy="37" r="11" fill="#FFF6D6" stroke="#D9A84E" strokeWidth="1.5" />
          <circle cx="45" cy="36" r="11" fill="#FDE9AE" stroke="#C99236" strokeWidth="1.5" />
          {/* Warm buttered core & roasted kernel hull pocket */}
          <path
            d="M27 29C30 26 36 26 38 30C40 34 36 39 31 39C26 39 24 33 27 29Z"
            fill="#E5A235"
          />
          <path
            d="M29 31C31 29.5 34.5 30 35.5 32.5C36 34.5 33.5 36.5 31 36C28.5 35.5 27.5 32.5 29 31Z"
            fill="#9C5718"
          />
          {/* Specular highlights */}
          <circle cx="20" cy="19" r="4" fill="#FFFFFF" fillOpacity="0.82" />
          <circle cx="43" cy="19" r="3.2" fill="#FFFFFF" fillOpacity="0.7" />
        </>
      ) : (
        <>
          <circle cx="32" cy="18" r="13" fill="#FFF8E1" stroke="#D9A84E" strokeWidth="1.6" />
          <circle cx="19" cy="31" r="12.5" fill="#FDEBB2" stroke="#C99236" strokeWidth="1.6" />
          <circle cx="45" cy="32" r="12.5" fill="#FFF3CA" stroke="#D9A84E" strokeWidth="1.6" />
          <circle cx="31" cy="43" r="12" fill="#FCE294" stroke="#C99236" strokeWidth="1.6" />
          <path
            d="M25 27C28 24 37 24 40 28C42 32 38 38 32 38C26 38 22 31 25 27Z"
            fill="#E29B2B"
          />
          <path
            d="M28.5 29.5C31 28 35 28.5 36 31.5C36.8 34 34 35.8 31.5 35.5C29 35.2 27 31 28.5 29.5Z"
            fill="#8F4C14"
          />
          <circle cx="29" cy="14" r="3.8" fill="#FFFFFF" fillOpacity="0.85" />
          <circle cx="47" cy="27" r="3" fill="#FFFFFF" fillOpacity="0.72" />
        </>
      )}
    </svg>
  );
};

/** Repeating architectural 35mm filmstrip outline rail */
const FilmstripRail: React.FC<{ side: 'left' | 'right' }> = ({ side }) => {
  const frames = Array.from({ length: 14 });
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none fixed top-0 bottom-0 z-[1] w-[62px] sm:w-[92px] lg:w-[126px] overflow-hidden opacity-45 ${
        side === 'left' ? 'left-0' : 'right-0'
      }`}
    >
      <div className="filmstrip-rail-drift flex flex-col">
        {frames.map((_, idx) => (
          <div
            key={idx}
            className="relative h-[144px] w-full border-x border-[#E5B454]/30 bg-transparent"
          >
            {/* Inner cinema frame outline */}
            <div className="absolute inset-y-2 left-[14px] right-[14px] sm:left-[20px] sm:right-[20px] lg:left-[26px] lg:right-[26px] rounded-[4px] border border-[#F4F1EA]/18" />
            {/* Left sprocket holes */}
            <div className="absolute inset-y-0 left-[3px] sm:left-[5px] lg:left-[7px] flex flex-col justify-around py-2">
              <span className="h-[14px] w-[7px] sm:w-[9px] lg:w-[11px] rounded-[2px] border border-[#E5B454]/40" />
              <span className="h-[14px] w-[7px] sm:w-[9px] lg:w-[11px] rounded-[2px] border border-[#E5B454]/40" />
              <span className="h-[14px] w-[7px] sm:w-[9px] lg:w-[11px] rounded-[2px] border border-[#E5B454]/40" />
              <span className="h-[14px] w-[7px] sm:w-[9px] lg:w-[11px] rounded-[2px] border border-[#E5B454]/40" />
            </div>
            {/* Right sprocket holes */}
            <div className="absolute inset-y-0 right-[3px] sm:right-[5px] lg:right-[7px] flex flex-col justify-around py-2">
              <span className="h-[14px] w-[7px] sm:w-[9px] lg:w-[11px] rounded-[2px] border border-[#E5B454]/40" />
              <span className="h-[14px] w-[7px] sm:w-[9px] lg:w-[11px] rounded-[2px] border border-[#E5B454]/40" />
              <span className="h-[14px] w-[7px] sm:w-[9px] lg:w-[11px] rounded-[2px] border border-[#E5B454]/40" />
              <span className="h-[14px] w-[7px] sm:w-[9px] lg:w-[11px] rounded-[2px] border border-[#E5B454]/40" />
            </div>
            {/* Subtle frame divider & celluloid code */}
            <div className="absolute inset-x-0 bottom-0 h-px bg-[#E5B454]/25" />
            <span className="hidden lg:block absolute bottom-2.5 right-8 font-mono text-[9px] tracking-widest text-[#E5B454]/35">
              {String((idx % 12) + 1).padStart(2, '0')}A
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

interface QuestionTypeItem {
  title: string;
  description: string;
  icon: React.ReactNode;
  accent?: boolean;
}

const QUESTION_TYPE_GUIDE: QuestionTypeItem[] = [
  {
    title: 'In Character',
    description:
      'Study an AI-generated portrait of an iconic film character and identify BOTH the character and their movie.',
    icon: <Star className="h-4 w-4 text-[#E5B454]" aria-hidden="true" />,
    accent: true,
  },
  {
    title: 'Posterchild',
    description:
      'Guess the movie from a text-free AI reimagining of its famous theatrical poster — no titles or actor names shown.',
    icon: <Sparkles className="h-4 w-4 text-[#E5B454]" aria-hidden="true" />,
    accent: true,
  },
  {
    title: 'Picture this',
    description:
      'Spot the blockbuster from an iconic scene still and pick the right film from 4 options.',
    icon: <ImageIcon className="h-4 w-4 text-[#E5B454]" aria-hidden="true" />,
  },
  {
    title: 'Role Call',
    description:
      'See a famous actor or actress and check off every character they have played — anywhere from 1 to all 4 options!',
    icon: <CheckSquare className="h-4 w-4 text-[#E5B454]" aria-hidden="true" />,
  },
  {
    title: 'Guess the Movie',
    description:
      'Decode visual stills, animated cinema clips, and iconic musical themes to name the film.',
    icon: <Film className="h-4 w-4 text-[#E5B454]" aria-hidden="true" />,
  },
  {
    title: 'Starred in this Movie',
    description:
      'Drag or tap to pair 4 celebrity portraits with the 4 classic movies they headlined.',
    icon: <UserCheck className="h-4 w-4 text-[#E5B454]" aria-hidden="true" />,
  },
  {
    title: 'Order these by',
    description:
      'Rank 4 movies from top to bottom by release year, opening revenue, Oscars won, or series count.',
    icon: <ArrowUpDown className="h-4 w-4 text-[#E5B454]" aria-hidden="true" />,
  },
  {
    title: 'Finish this Quote',
    description:
      'Complete a legendary cinema quote by choosing the exact missing word.',
    icon: <MessageSquareQuote className="h-4 w-4 text-[#E5B454]" aria-hidden="true" />,
  },
  {
    title: 'Exempt from the Script',
    description:
      'Read a formatted Hollywood screenplay excerpt and identify which film it comes from.',
    icon: <ScrollText className="h-4 w-4 text-[#E5B454]" aria-hidden="true" />,
  },
  {
    title: 'Plot Summary',
    description:
      'Laugh and guess the movie from a cheeky, overly literal one-line plot summary.',
    icon: <Clapperboard className="h-4 w-4 text-[#E5B454]" aria-hidden="true" />,
  },
  {
    title: 'Movies, Actors, Instructors & Fun Facts',
    description:
      'Classic trivia rounds — plus “Remove 3 Wrong Answers” twists where you knock out decoys to leave the true answer standing.',
    icon: <Layers className="h-4 w-4 text-[#E5B454]" aria-hidden="true" />,
  },
];

export const HostBriefingView: React.FC<HostBriefingViewProps> = ({
  quizName,
  roomCode,
  questionCount,
  timeLimitSeconds,
  difficulty,
  participantCount,
  onContinue,
}) => {
  const finaleCount = Math.max(1, Math.round(questionCount * 0.1));
  const finaleSec = Math.max(5, Math.round(timeLimitSeconds * 0.5));

  return (
    <main className="relative min-h-[calc(100vh-3.5rem)] overflow-hidden bg-[#06080D]">
      {/* Deep Cinema Darkness + Subtle Warm Center Projector Falloff */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0"
        style={{
          backgroundImage:
            'radial-gradient(ellipse 64% 52% at 50% 18%, rgba(229, 180, 84, 0.11) 0%, rgba(16, 20, 30, 0.45) 55%, #06080D 100%)',
        }}
      />

      {/* Left & Right 35mm Filmstrip Outlines */}
      <FilmstripRail side="left" />
      <FilmstripRail side="right" />

      {/* Subtle Horizontal Filmstrip Outline Accent Bars Top & Bottom */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-14 z-[1] h-[18px] border-y border-[#E5B454]/18 opacity-55"
        style={{
          backgroundImage:
            'repeating-linear-gradient(90deg, transparent 0px, transparent 14px, rgba(229,180,84,0.22) 14px, rgba(229,180,84,0.22) 24px, transparent 24px, transparent 42px)',
        }}
      />

      {/* Animated Jumping Popcorn Kernels on Both Sides */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[2] overflow-hidden"
      >
        {SIDE_POPCORNS.map((p) => (
          <div
            key={p.id}
            className={`absolute ${p.anim} ${p.opacity ?? ''} hidden sm:block`}
            style={{
              top: p.top,
              ...(p.side === 'left' ? { left: p.offset } : { right: p.offset }),
              animationDuration: p.duration,
              animationDelay: p.delay,
            }}
          >
            <PopcornKernelSvg variant={p.variant} size={p.size} />
          </div>
        ))}
        {/* Compact mobile edge popcorn kernels so phones also see jumping popcorn in the margins */}
        {SIDE_POPCORNS.filter((_, idx) => idx % 3 === 0).map((p) => (
          <div
            key={`m-${p.id}`}
            className={`absolute ${p.anim} opacity-75 sm:hidden`}
            style={{
              top: p.top,
              ...(p.side === 'left' ? { left: '-6px' } : { right: '-6px' }),
              animationDuration: p.duration,
              animationDelay: p.delay,
            }}
          >
            <PopcornKernelSvg variant={p.variant} size={Math.round(p.size * 0.65)} />
          </div>
        ))}
      </div>

      {/* Centered Content Column */}
      <div className="relative z-10 mx-auto max-w-3xl px-5 sm:px-10 lg:px-6 py-10 sm:py-12">
        <div className="rounded-3xl border border-[#E5B454]/25 bg-[#0B0E15]/92 backdrop-blur-md p-6 sm:p-9 shadow-[0_24px_80px_rgba(0,0,0,0.75)]">
          {/* Header */}
          <div className="flex flex-col gap-4 border-b border-[#252C3B] pb-6 sm:flex-row sm:items-end sm:justify-between">
            <div className="min-w-0">
              <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#E5B454]">
                Quiz Briefing · Room {roomCode}
              </p>
              <h1 className="mt-1.5 font-display text-3xl sm:text-4xl font-bold text-[#F4F1EA] leading-tight break-words">
                {quizName}
              </h1>
              <p className="mt-2 text-xs sm:text-sm text-[#A4ACBC] tabular-nums">
                {difficulty} Difficulty <span aria-hidden="true">·</span> {questionCount}{' '}
                Questions <span aria-hidden="true">·</span> {timeLimitSeconds}s per
                Question
                {participantCount > 0 && (
                  <>
                    {' '}
                    <span aria-hidden="true">·</span>{' '}
                    <span className="font-semibold text-emerald-300">
                      {participantCount} joined
                    </span>
                  </>
                )}
              </p>
            </div>

            <button
              type="button"
              onClick={onContinue}
              className="inline-flex min-h-[48px] shrink-0 items-center justify-center gap-2 rounded-xl bg-[#E5B454] px-5 py-3 text-sm font-semibold text-[#0D0F14] hover:bg-[#EEBF66] transition-colors cursor-pointer"
            >
              <Camera className="h-4 w-4" aria-hidden="true" />
              Open Red Carpet Lobby
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {/* Section 1: How to Play */}
          <section aria-labelledby="briefing-how-to-play" className="mt-7">
            <h2
              id="briefing-how-to-play"
              className="font-display text-xl sm:text-2xl font-bold text-[#F4F1EA]"
            >
              How to Play
            </h2>
            <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div className="rounded-2xl border border-[#232A39] bg-[#111520]/90 p-4">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#F4F1EA]">
                  <Users className="h-4 w-4 text-[#E5B454]" aria-hidden="true" />
                  1. Join on Your Phone
                </div>
                <p className="mt-1.5 text-xs sm:text-sm leading-relaxed text-[#A4ACBC]">
                  On the next screen, players scan the QR code or enter room code{' '}
                  <span className="font-mono font-semibold text-[#F4F1EA]">{roomCode}</span>,
                  pick a movie persona, and strut across the red carpet.
                </p>
              </div>

              <div className="rounded-2xl border border-[#232A39] bg-[#111520]/90 p-4">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#F4F1EA]">
                  <Zap className="h-4 w-4 text-[#E5B454]" aria-hidden="true" />
                  2. Speed + Accuracy Score
                </div>
                <p className="mt-1.5 text-xs sm:text-sm leading-relaxed text-[#A4ACBC]">
                  Each question appears for 5 seconds to read before options unlock and the
                  burning filmstrip timer ({timeLimitSeconds}s) starts. Faster correct answers
                  earn bigger speed bonuses!
                </p>
              </div>

              <div className="rounded-2xl border border-[#232A39] bg-[#111520]/90 p-4">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#F4F1EA]">
                  <Clapperboard className="h-4 w-4 text-[#E5B454]" aria-hidden="true" />
                  3. Race Checkpoints & 2× Quick Rounds
                </div>
                <p className="mt-1.5 text-xs sm:text-sm leading-relaxed text-[#A4ACBC]">
                  Every 5 questions triggers a live Race Status checkpoint showing risers,
                  slippers, and questions left. Every 10th question is a 2× points Quick
                  Round!
                </p>
              </div>

              <div className="rounded-2xl border border-orange-500/30 bg-orange-500/[0.06] p-4">
                <div className="flex items-center gap-2 text-sm font-semibold text-orange-200">
                  <Flame className="h-4 w-4 text-orange-400" aria-hidden="true" />
                  4. The Blazing 2× Finale
                </div>
                <p className="mt-1.5 text-xs sm:text-sm leading-relaxed text-orange-100/80 tabular-nums">
                  The final {finaleCount} {finaleCount === 1 ? 'question cuts' : 'questions cut'}{' '}
                  the timer by 50% ({finaleSec}s) while awarding double points before the
                  red-curtain Oscars podium.
                </p>
              </div>
            </div>
          </section>

          {/* Section 2: Question Types You Will Meet */}
          <section aria-labelledby="briefing-question-types" className="mt-8 border-t border-[#252C3B] pt-7">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2
                id="briefing-question-types"
                className="font-display text-xl sm:text-2xl font-bold text-[#F4F1EA]"
              >
                Question Types You Will Meet
              </h2>
              <span className="text-xs text-[#9BA4B8]">14 cinema formats</span>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {QUESTION_TYPE_GUIDE.map((item) => (
                <div
                  key={item.title}
                  className={`rounded-2xl border p-3.5 ${
                    item.accent
                      ? 'border-[#E5B454]/45 bg-[#E5B454]/[0.07]'
                      : 'border-[#232A39] bg-[#10141E]/85'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    {item.icon}
                    <h3 className="text-sm font-semibold text-[#F4F1EA]">
                      {item.title}
                    </h3>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[#A4ACBC]">
                    {item.description}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* Bottom Continue CTA */}
          <div className="mt-8 flex flex-col items-center justify-between gap-3 border-t border-[#252C3B] pt-6 sm:flex-row">
            <p className="text-xs text-[#9BA4B8]">
              Ready to invite everyone onto the red carpet?
            </p>
            <button
              type="button"
              onClick={onContinue}
              className="inline-flex min-h-[52px] w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-[#E5B454] px-7 py-3 text-base font-semibold text-[#0D0F14] hover:bg-[#EEBF66] transition-colors cursor-pointer"
            >
              Continue to the Premiere
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </main>
  );
};
