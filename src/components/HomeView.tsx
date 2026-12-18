import React, { useEffect, useState } from 'react';
import { ArrowRight, Clock, Flame, Gauge, Layers, PlusCircle, Users, Sparkles, X } from 'lucide-react';
import { FUNNY_AVATARS } from '../data/avatars';
import { AvatarImage } from './AvatarImage';
import { getActiveCustomQuestions } from '../utils/customQuestions';
import type { CreateQuizPayload, QuizDifficulty } from '../types/quiz';

const DIFFICULTY_OPTIONS: Array<{
  value: QuizDifficulty;
  label: string;
  hint: string;
}> = [
  {
    value: 'Easy',
    label: 'Easy',
    hint: 'Blockbusters & household favorites everyone knows',
  },
  {
    value: 'Normal',
    label: 'Normal',
    hint: 'Beloved classics & cinema hits for movie fans',
  },
  {
    value: 'Hard',
    label: 'Hard',
    hint: 'Deep cuts, cult cinema & cinephile challenges',
  },
];

interface GuideStep {
  step: string;
  title: string;
  description: string;
  imageSrc: string;
  imageAlt: string;
}

const HOW_TO_PLAY_STEPS: GuideStep[] = [
  {
    step: '01',
    title: 'Joining',
    description:
      'Scan the host QR code or enter the 6-character room code, type your name, and pick a cinema persona.',
    imageSrc: '/src/assets/images/guide_mobile_joining_1795273745159.jpg',
    imageAlt: 'Mobile screenshot of joining a PXMovie room and picking an avatar',
  },
  {
    step: '02',
    title: 'Answering Questions',
    description:
      'Race the clock across 13 movie formats—spot textless posters & famous scenes, check off characters played by stars, decode scripts & funny plots, rank films, match cast portraits, and survive the 2× Finale.',
    imageSrc: '/src/assets/images/guide_mobile_answering_1795273745646.jpg',
    imageAlt: 'Mobile screenshot of answering a live movie trivia question against the timer',
  },
  {
    step: '03',
    title: 'The Conclusion',
    description:
      'Celebrate on the live awards podium with final rankings, accuracy breakdowns, and shareable quiz results.',
    imageSrc: '/src/assets/images/guide_mobile_conclusion_1795273746129.jpg',
    imageAlt: 'Mobile screenshot of the final winner podium and ranked leaderboard',
  },
];

interface HomeViewProps {
  initialTab: 'host' | 'join';
  onCreateQuiz: (payload: CreateQuizPayload) => Promise<void>;
  onGoToJoin: (roomCode: string) => void;
  onOpenCustomQuestions: () => void;
  activeCustomQuestionCount: number;
  isCreating: boolean;
  errorMessage: string | null;
}

export const HomeView: React.FC<HomeViewProps> = ({
  initialTab,
  onCreateQuiz,
  onGoToJoin,
  onOpenCustomQuestions,
  activeCustomQuestionCount,
  isCreating,
  errorMessage,
}) => {
  const [tab, setTab] = useState<'host' | 'join'>(initialTab);
  const [quizName, setQuizName] = useState('Friday Night Film Buffs');
  const [questionCount, setQuestionCount] = useState(50);
  const [maxParticipants, setMaxParticipants] = useState(20);
  const [timeLimitSeconds, setTimeLimitSeconds] = useState(20);
  const [difficulty, setDifficulty] = useState<QuizDifficulty>('Normal');
  const [includeCustom, setIncludeCustom] = useState(true);
  const [joinCode, setJoinCode] = useState('');
  const [activeGuideStep, setActiveGuideStep] = useState<GuideStep | null>(null);

  const finaleCount = Math.max(1, Math.round(questionCount * 0.1));

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (!activeGuideStep) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveGuideStep(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeGuideStep]);

  const handleHostSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const localCustom = includeCustom ? getActiveCustomQuestions() : [];
    await onCreateQuiz({
      quizName: quizName.trim() || 'Cinema Trivia Night',
      questionCount,
      maxParticipants,
      timeLimitSeconds,
      difficulty,
      ...(localCustom.length > 0 ? { customQuestions: localCustom } : {}),
    });
  };

  const handleJoinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = joinCode.trim().toUpperCase();
    if (cleaned.length >= 4) {
      onGoToJoin(cleaned);
    }
  };

  return (
    <main className="relative min-h-[calc(100vh-3.5rem)] overflow-hidden">
      {/* Oscars & Cinema Premiere Background */}
      <div className="pointer-events-none fixed inset-0 z-0" aria-hidden="true">
        <img
          src="/src/assets/images/oscars_cinema_backdrop_1795177328198.jpg"
          alt=""
          width={1080}
          height={603}
          fetchPriority="high"
          decoding="async"
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover object-center opacity-45"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#0D0F14]/75 via-[#0D0F14]/65 to-[#0D0F14]/92" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0D0F14]/82 via-[#0D0F14]/45 to-[#0D0F14]/78" />
      </div>

      <div className="relative z-10 mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-14">
        <div className="flex flex-col gap-8 lg:grid lg:grid-cols-12 lg:items-start lg:gap-x-12 lg:gap-y-8">
          {/* Desktop Editorial Hero Heading (hidden on mobile so Host/Join card is right at the top) */}
          <div className="hidden lg:block lg:col-span-6 lg:col-start-1 lg:row-start-1">
            <h1 className="font-display text-4xl sm:text-5xl lg:text-[54px] font-bold leading-[1.08] tracking-tight text-[#F4F1EA]">
              Host a live movie quiz from any screen.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-[#C4CBD8]">
              Configure your room, share a single join link, and pace every round as Quiz Master.
              Play across 13 interactive cinema formats culminating in a blazing 2× Finale for the
              final 10% of questions.
            </p>
          </div>

          {/* 1 on Mobile (Top) / Right Column on Desktop: "Host a Quiz" & "Join with Code" Card */}
          <div className="order-1 lg:order-none lg:col-span-6 lg:col-start-7 lg:row-start-1 lg:row-span-3">
            <div className="h-full rounded-2xl border border-[#2C3446] bg-[#161A22]/90 backdrop-blur-md p-5 sm:p-8">
            {/* Interactive Mode Switcher */}
            <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-[#0D0F14] p-1.5">
              <button
                type="button"
                onClick={() => setTab('host')}
                className={`min-h-[44px] rounded-lg px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  tab === 'host'
                    ? 'bg-[#E5B454] text-[#0D0F14]'
                    : 'text-[#A4ACBC] hover:text-[#F4F1EA]'
                }`}
              >
                Host a Quiz
              </button>
              <button
                type="button"
                onClick={() => setTab('join')}
                className={`min-h-[44px] rounded-lg px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  tab === 'join'
                    ? 'bg-[#E5B454] text-[#0D0F14]'
                    : 'text-[#A4ACBC] hover:text-[#F4F1EA]'
                }`}
              >
                Join with Code
              </button>
            </div>

            {tab === 'host' ? (
              <form onSubmit={handleHostSubmit} className="mt-6 space-y-6">
                <div>
                  <label
                    htmlFor="quiz-name"
                    className="block text-sm font-medium text-[#F4F1EA]"
                  >
                    Quiz Name
                  </label>
                  <input
                    id="quiz-name"
                    type="text"
                    required
                    maxLength={60}
                    value={quizName}
                    onChange={(e) => setQuizName(e.target.value)}
                    placeholder="e.g. Oscar Night Showdown"
                    className="mt-2 min-h-[48px] w-full rounded-xl border border-[#2C3344] bg-[#0D0F14] px-4 text-base text-[#F4F1EA] placeholder:text-[#6E778B] focus:border-[#E5B454] focus:outline-none"
                  />
                </div>

                {/* Difficulty Selector */}
                <div>
                  <div className="flex items-center justify-between text-sm">
                    <span
                      id="difficulty-label"
                      className="flex items-center gap-2 font-medium text-[#F4F1EA]"
                    >
                      <Gauge className="h-4 w-4 text-[#E5B454]" aria-hidden="true" />
                      Difficulty
                    </span>
                    <span className="font-mono text-sm font-bold text-[#E5B454]">
                      {difficulty}
                    </span>
                  </div>
                  <div
                    role="radiogroup"
                    aria-labelledby="difficulty-label"
                    className="mt-2.5 grid grid-cols-3 gap-1.5 rounded-xl border border-[#2C3344] bg-[#0D0F14] p-1"
                  >
                    {DIFFICULTY_OPTIONS.map((opt) => {
                      const active = difficulty === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          onClick={() => setDifficulty(opt.value)}
                          className={`min-h-[42px] rounded-lg px-3 py-2 text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                            active
                              ? 'bg-[#E5B454] text-[#0D0F14]'
                              : 'text-[#A4ACBC] hover:bg-[#161A22] hover:text-[#F4F1EA]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                  <p className="mt-1.5 text-xs text-[#8D96AA]">
                    {DIFFICULTY_OPTIONS.find((o) => o.value === difficulty)?.hint}
                  </p>
                </div>

                {/* Number of Questions */}
                <div>
                  <div className="flex items-center justify-between text-sm">
                    <label
                      htmlFor="question-count"
                      className="flex items-center gap-2 font-medium text-[#F4F1EA]"
                    >
                      <Layers className="h-4 w-4 text-[#E5B454]" aria-hidden="true" />
                      Number of Questions
                    </label>
                    <span className="font-mono text-base font-bold text-[#E5B454] tabular-nums">
                      {questionCount}
                    </span>
                  </div>
                  <input
                    id="question-count"
                    type="range"
                    min={3}
                    max={200}
                    step={1}
                    value={questionCount}
                    onChange={(e) => setQuestionCount(Number(e.target.value))}
                    className="mt-2.5 w-full cursor-pointer"
                  />
                  <div className="mt-1 flex justify-between text-xs text-[#6E778B] tabular-nums">
                    <span>3 questions</span>
                    <span>100 questions</span>
                    <span>200 questions</span>
                  </div>
                  <p className="mt-2 flex items-center gap-1.5 text-xs text-orange-300/90 tabular-nums">
                    <Flame className="h-3.5 w-3.5 shrink-0 text-orange-400" aria-hidden="true" />
                    <span>
                      Finale: last {finaleCount}{' '}
                      {finaleCount === 1 ? 'question' : 'questions'} (2× points, -50% time)
                    </span>
                  </p>
                </div>

                {/* Max Participants */}
                <div>
                  <div className="flex items-center justify-between text-sm">
                    <label
                      htmlFor="max-participants"
                      className="flex items-center gap-2 font-medium text-[#F4F1EA]"
                    >
                      <Users className="h-4 w-4 text-[#E5B454]" aria-hidden="true" />
                      Maximum Participants
                    </label>
                    <span className="font-mono text-base font-bold text-[#E5B454] tabular-nums">
                      {maxParticipants}
                    </span>
                  </div>
                  <input
                    id="max-participants"
                    type="range"
                    min={2}
                    max={50}
                    step={1}
                    value={maxParticipants}
                    onChange={(e) => setMaxParticipants(Number(e.target.value))}
                    className="mt-2.5 w-full cursor-pointer"
                  />
                  <div className="mt-1 flex justify-between text-xs text-[#6E778B] tabular-nums">
                    <span>2 players</span>
                    <span>25 players</span>
                    <span>50 players</span>
                  </div>
                </div>

                {/* Timer per Question */}
                <div>
                  <div className="flex items-center justify-between text-sm">
                    <label
                      htmlFor="time-limit"
                      className="flex items-center gap-2 font-medium text-[#F4F1EA]"
                    >
                      <Clock className="h-4 w-4 text-[#E5B454]" aria-hidden="true" />
                      Answer Timer
                    </label>
                    <span className="font-mono text-base font-bold text-[#E5B454] tabular-nums">
                      {timeLimitSeconds}s
                    </span>
                  </div>
                  <input
                    id="time-limit"
                    type="range"
                    min={16}
                    max={60}
                    step={1}
                    value={timeLimitSeconds}
                    onChange={(e) => setTimeLimitSeconds(Number(e.target.value))}
                    className="mt-2.5 w-full cursor-pointer"
                  />
                  <div className="mt-1 flex justify-between text-xs text-[#6E778B] tabular-nums">
                    <span>16s fast</span>
                    <span>38s steady</span>
                    <span>60s relaxed</span>
                  </div>
                </div>

                {/* Host Local Custom Questions */}
                <div className="rounded-xl border border-[#2C3344] bg-[#0D0F14] px-4 py-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs font-semibold text-[#F4F1EA]">
                      <PlusCircle className="h-4 w-4 text-[#E5B454]" aria-hidden="true" />
                      <span>Host Custom Questions</span>
                    </div>
                    <button
                      type="button"
                      onClick={onOpenCustomQuestions}
                      className="text-xs font-semibold text-[#E5B454] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {activeCustomQuestionCount > 0 ? 'Add / Manage →' : 'Create Custom Questions →'}
                    </button>
                  </div>
                  {activeCustomQuestionCount > 0 ? (
                    <label className="mt-2.5 flex items-center gap-2.5 text-xs text-[#C8CFDE] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={includeCustom}
                        onChange={(e) => setIncludeCustom(e.target.checked)}
                        className="h-4 w-4 accent-[#E5B454] cursor-pointer"
                      />
                      <span className="tabular-nums">
                        Include my {activeCustomQuestionCount} saved local{' '}
                        {activeCustomQuestionCount === 1 ? 'question' : 'questions'} in this quiz
                      </span>
                    </label>
                  ) : (
                    <p className="mt-1.5 text-xs text-[#8D96AA]">
                      Add your own questions saved locally on this device to mix into quizzes you host.
                    </p>
                  )}
                </div>

                {errorMessage && (
                  <p role="alert" className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
                    {errorMessage}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={isCreating}
                  className="inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-[#E5B454] px-6 py-3.5 text-base font-semibold text-[#0D0F14] hover:bg-[#EEBF66] disabled:opacity-60 transition-colors cursor-pointer"
                >
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  {isCreating ? 'Generating Quiz Room...' : 'Generate Movie Quiz'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleJoinSubmit} className="mt-8 space-y-6">
                <div>
                  <label
                    htmlFor="room-code-input"
                    className="block text-sm font-medium text-[#F4F1EA]"
                  >
                    Enter 6-Character Room Code
                  </label>
                  <p className="mt-1 text-xs text-[#8D96AA]">
                    Ask your Quiz Master for the room code, or open the invite URL they shared.
                  </p>
                  <input
                    id="room-code-input"
                    type="text"
                    required
                    maxLength={8}
                    value={joinCode}
                    onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                    placeholder="e.g. A7K9P2"
                    className="mt-3 min-h-[56px] w-full rounded-xl border border-[#2C3344] bg-[#0D0F14] px-4 text-center font-mono text-2xl font-bold tracking-[0.25em] text-[#F4F1EA] uppercase placeholder:tracking-normal placeholder:text-[#6E778B] focus:border-[#E5B454] focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={joinCode.trim().length < 4}
                  className="inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-[#E5B454] px-6 py-3.5 text-base font-semibold text-[#0D0F14] hover:bg-[#EEBF66] disabled:opacity-50 transition-colors cursor-pointer"
                >
                  Continue to Profile Setup
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </form>
            )}
          </div>
          </div>

          {/* 2 on Mobile / Left Middle on Desktop: "How a Game Is Played" */}
          <section
            aria-labelledby="how-to-play-heading"
            className="order-2 lg:order-none lg:col-span-6 lg:col-start-1 lg:row-start-2 border-t border-[#2A3142]/80 pt-6"
          >
            <div className="flex items-baseline justify-between gap-3">
              <h2
                id="how-to-play-heading"
                className="font-display text-lg font-semibold text-[#F4F1EA]"
              >
                How a Game Is Played
              </h2>
              <span className="text-xs text-[#9BA4B8]">Tap a screen to zoom</span>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
              {HOW_TO_PLAY_STEPS.map((item) => (
                <div key={item.step} className="flex flex-col">
                  <button
                    type="button"
                    onClick={() => setActiveGuideStep(item)}
                    aria-label={`Inspect ${item.title} mobile screenshot`}
                    className="group relative mx-auto w-full max-w-[190px] sm:max-w-none overflow-hidden rounded-[22px] border-2 border-[#2F374A] bg-[#0A0C10] p-1.5 shadow-[0_12px_28px_rgba(0,0,0,0.45)] transition-transform duration-200 hover:-translate-y-0.5 hover:border-[#E5B454]/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5B454] cursor-pointer"
                  >
                    {/* Minimal Phone Speaker Notch */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute left-1/2 top-2.5 z-20 h-1.5 w-10 -translate-x-1/2 rounded-full bg-[#090B0F]/90 ring-1 ring-white/10"
                    />
                    <div className="relative aspect-[9/16] w-full overflow-hidden rounded-[15px] bg-[#0D0F14]">
                      <img
                        src={item.imageSrc}
                        alt={item.imageAlt}
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover object-top transition-transform duration-200 group-hover:scale-[1.02]"
                      />
                    </div>
                  </button>

                  <div className="mt-3">
                    <h3 className="text-sm font-semibold text-[#F4F1EA]">
                      <span className="mr-1.5 font-mono text-xs text-[#E5B454] tabular-nums">
                        {item.step}.
                      </span>
                      {item.title}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#A4ACBC]">
                      {item.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* 3 on Mobile (End) / Left Bottom on Desktop: "Pick a Persona" */}
          <section
            aria-label="Pick a Persona"
            className="order-3 lg:order-none lg:col-span-6 lg:col-start-1 lg:row-start-3 border-t border-[#2A3142]/80 pt-6"
          >
            <div className="flex items-center justify-between gap-4">
              <p className="text-xs font-medium text-[#C4CBD8]">
                Pick a Persona
              </p>
              <span className="text-xs text-[#8D96AA] tabular-nums">
                {FUNNY_AVATARS.length} animated characters
              </span>
            </div>
            <div className="mt-3.5 grid grid-cols-4 gap-3 sm:grid-cols-5">
              {FUNNY_AVATARS.map((av) => (
                <div key={av.id} className="flex flex-col items-center gap-1.5">
                  <AvatarImage avatarId={av.id} size="md" />
                  <span className="w-full truncate text-center text-[11px] text-[#A4ACBC]">
                    {av.label}
                  </span>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>

      {/* Mobile Screenshot Lightbox Modal */}
      {activeGuideStep && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${activeGuideStep.title} mobile screenshot preview`}
          onClick={() => setActiveGuideStep(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative flex w-full max-w-sm flex-col items-center rounded-2xl border border-[#2C3446] bg-[#161A22] p-5 shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setActiveGuideStep(null)}
              aria-label="Close preview"
              className="absolute right-3.5 top-3.5 flex h-9 w-9 items-center justify-center rounded-lg border border-[#2C3446] bg-[#0D0F14] text-[#C8CFDE] hover:border-[#E5B454] hover:text-[#F4F1EA] cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>

            <div className="w-[240px] sm:w-[260px] overflow-hidden rounded-[28px] border-[3px] border-[#343D52] bg-[#0A0C10] p-2 shadow-2xl">
              <div className="relative aspect-[9/16] w-full overflow-hidden rounded-[20px] bg-[#0D0F14]">
                <img
                  src={activeGuideStep.imageSrc}
                  alt={activeGuideStep.imageAlt}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover object-top"
                />
              </div>
            </div>

            <div className="mt-4 text-center">
              <h3 className="font-display text-lg font-bold text-[#F4F1EA]">
                {activeGuideStep.step}. {activeGuideStep.title}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[#A4ACBC]">
                {activeGuideStep.description}
              </p>
            </div>
          </div>
        </div>
      )}
    </main>
  );
};
