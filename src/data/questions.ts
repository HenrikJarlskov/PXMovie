import type { QuizCategory, QuizDifficulty, QuizQuestion } from '../types/quiz.ts';
import { ACTORS_QUESTIONS, type RawQuestion } from './questionsActors.ts';
import { MOVIES_QUESTIONS } from './questionsMovies.ts';
import { INSTRUCTORS_QUESTIONS } from './questionsInstructors.ts';
import { FUN_FACTS_QUESTIONS } from './questionsFunFacts.ts';
import {
  GUESS_MOVIE_QUESTIONS,
  type RawMediaQuestion,
} from './questionsGuessMovie.ts';
import {
  ORDER_BY_QUESTIONS,
  type RawOrderQuestion,
} from './questionsOrderBy.ts';
import {
  FINISH_QUOTE_QUESTIONS,
  type RawQuoteQuestion,
} from './questionsFinishQuote.ts';
import {
  STARRED_IN_MOVIE_QUESTIONS,
  STARRED_MOVIE_PAIRS,
  STARRED_MOVIE_PAIR_BY_ID,
  type RawStarredQuestion,
} from './questionsStarredInMovie.ts';
import {
  SCRIPT_EXCERPT_QUESTIONS,
  type RawScriptQuestion,
} from './questionsScriptExcerpt.ts';
import {
  PLOT_SUMMARY_QUESTIONS,
  type RawPlotSummaryQuestion,
} from './questionsPlotSummary.ts';
import { PICTURE_THIS_QUESTIONS } from './questionsPictureThis.ts';
import {
  IN_CHARACTER_QUESTIONS,
  IN_CHARACTER_ACTOR_BY_ID,
  type RawInCharacterQuestion,
} from './questionsInCharacter.ts';
import { POSTERCHILD_QUESTIONS } from './questionsPosterchild.ts';
import {
  CHARACTER_MOVIE_QUESTIONS,
  type RawCharacterMovieQuestion,
} from './questionsCharacterMovie.ts';

// Deterministic option permutation so correctIndex is evenly distributed across 0, 1, 2, 3
function permuteOptions(
  raw:
    | RawQuestion
    | RawMediaQuestion
    | RawQuoteQuestion
    | RawScriptQuestion
    | RawPlotSummaryQuestion,
  seed: number
): { options: [string, string, string, string]; correctIndex: 0 | 1 | 2 | 3 } {
  const indexed = raw.options.map((text, idx) => ({
    text,
    isCorrect: idx === raw.correctIndex,
  }));

  // Deterministic Fisher-Yates using LCG
  let s = (seed * 1664525 + 1013904223) >>> 0;
  for (let i = indexed.length - 1; i > 0; i--) {
    s = (s * 1664525 + 1013904223) >>> 0;
    const j = s % (i + 1);
    const tmp = indexed[i];
    indexed[i] = indexed[j];
    indexed[j] = tmp;
  }

  const newCorrect = indexed.findIndex((item) => item.isCorrect) as 0 | 1 | 2 | 3;
  return {
    options: [indexed[0].text, indexed[1].text, indexed[2].text, indexed[3].text],
    correctIndex: newCorrect,
  };
}

function buildCategoryQuestions(
  category: QuizCategory,
  rawList: Array<RawQuestion | RawMediaQuestion>,
  startId: number
): QuizQuestion[] {
  return rawList.map((raw, i) => {
    const id = startId + i;
    const { options, correctIndex } = permuteOptions(raw, id * 7919);
    const base: QuizQuestion = {
      id,
      category,
      difficulty: raw.difficulty,
      mode: raw.mode,
      prompt: raw.prompt,
      options,
      correctIndex,
      fact: raw.fact,
    };
    if ('media' in raw && raw.media) {
      base.media = raw.media;
    }
    return base;
  });
}

function buildOrderByQuestions(
  rawList: RawOrderQuestion[],
  startId: number
): QuizQuestion[] {
  return rawList.map((raw, i) => {
    const id = startId + i;
    // Tag each item with its true top-to-bottom rank (0..3)
    const tagged = raw.orderedItems.map((item, rank) => ({
      ...item,
      rank,
    }));

    // Deterministic Fisher-Yates shuffle
    let s = (id * 7919 * 1664525 + 1013904223) >>> 0;
    for (let k = tagged.length - 1; k > 0; k--) {
      s = (s * 1664525 + 1013904223) >>> 0;
      const j = s % (k + 1);
      const tmp = tagged[k];
      tagged[k] = tagged[j];
      tagged[j] = tmp;
    }

    // Guarantee the starting order is never already completely solved [0, 1, 2, 3]
    if (tagged.every((item, idx) => item.rank === idx)) {
      const tmp = tagged[0];
      tagged[0] = tagged[2];
      tagged[2] = tmp;
    }

    // correctOrder[rank] = index inside `options` where that ranked item sits
    const correctOrder: [number, number, number, number] = [0, 1, 2, 3].map((rank) =>
      tagged.findIndex((item) => item.rank === rank)
    ) as [number, number, number, number];

    const options: [string, string, string, string] = [
      tagged[0].label,
      tagged[1].label,
      tagged[2].label,
      tagged[3].label,
    ];
    const optionValues: [string, string, string, string] = [
      tagged[0].value,
      tagged[1].value,
      tagged[2].value,
      tagged[3].value,
    ];

    return {
      id,
      category: 'Order these by',
      difficulty: raw.difficulty,
      mode: 'ORDER_ITEMS',
      prompt: raw.prompt,
      options,
      correctIndex: correctOrder[0] as 0 | 1 | 2 | 3,
      fact: raw.fact,
      orderData: {
        criterion: raw.criterion,
        criterionLabel: raw.criterionLabel,
        directionLabel: raw.directionLabel,
        topLabel: raw.topLabel,
        bottomLabel: raw.bottomLabel,
        correctOrder,
        optionValues,
      },
    };
  });
}

function buildFinishQuoteQuestions(
  rawList: RawQuoteQuestion[],
  startId: number
): QuizQuestion[] {
  return rawList.map((raw, i) => {
    const id = startId + i;
    const { options, correctIndex } = permuteOptions(raw, id * 7919);
    return {
      id,
      category: 'Finish this Quote',
      difficulty: raw.difficulty,
      mode: 'SELECT_RIGHT',
      prompt: raw.prompt,
      options,
      correctIndex,
      fact: raw.fact,
      quoteData: raw.quoteData,
    };
  });
}

function buildStarredInMovieQuestions(
  rawList: RawStarredQuestion[],
  startId: number
): QuizQuestion[] {
  return rawList.map((raw, i) => {
    const id = startId + i;
    const pairs = raw.pairIds.map((pairId) => {
      const found = STARRED_MOVIE_PAIR_BY_ID.get(pairId);
      if (!found) {
        throw new Error(`Missing StarredMoviePair for actorId: ${pairId}`);
      }
      return found;
    });

    // Deterministically shuffle actor order on the left side
    const actorOrder = [0, 1, 2, 3];
    let s = (id * 7919 * 1664525 + 1013904223) >>> 0;
    for (let k = actorOrder.length - 1; k > 0; k--) {
      s = (s * 1664525 + 1013904223) >>> 0;
      const j = s % (k + 1);
      const tmp = actorOrder[k];
      actorOrder[k] = actorOrder[j];
      actorOrder[j] = tmp;
    }

    const actors = actorOrder.map((pairIdx) => {
      const p = pairs[pairIdx];
      return {
        actorId: p.actorId,
        name: p.actor,
        portraitUrl: `/api/actor-portrait/${encodeURIComponent(p.actorId)}`,
        fallbackPalette: p.fallbackPalette,
        initials: p.initials,
        role: p.role,
        movieYear: p.year,
      };
    }) as [
      {
        actorId: string;
        name: string;
        portraitUrl: string;
        fallbackPalette: [string, string];
        initials: string;
        role: string;
        movieYear: number;
      },
      {
        actorId: string;
        name: string;
        portraitUrl: string;
        fallbackPalette: [string, string];
        initials: string;
        role: string;
        movieYear: number;
      },
      {
        actorId: string;
        name: string;
        portraitUrl: string;
        fallbackPalette: [string, string];
        initials: string;
        role: string;
        movieYear: number;
      },
      {
        actorId: string;
        name: string;
        portraitUrl: string;
        fallbackPalette: [string, string];
        initials: string;
        role: string;
        movieYear: number;
      },
    ];

    // Deterministically shuffle movies on the right side and guarantee it is a derangement
    // (no actor sits directly across from their own movie at start)
    const moviePairOrder = [0, 1, 2, 3];
    for (let k = moviePairOrder.length - 1; k > 0; k--) {
      s = (s * 1664525 + 1013904223) >>> 0;
      const j = s % (k + 1);
      const tmp = moviePairOrder[k];
      moviePairOrder[k] = moviePairOrder[j];
      moviePairOrder[j] = tmp;
    }

    // Ensure at least a cyclic shift if any movie sits directly across from its matching actor
    for (let pos = 0; pos < 4; pos++) {
      if (moviePairOrder[pos] === actorOrder[pos]) {
        const swapPos = (pos + 1) % 4;
        const tmp = moviePairOrder[pos];
        moviePairOrder[pos] = moviePairOrder[swapPos];
        moviePairOrder[swapPos] = tmp;
      }
    }

    const movies = moviePairOrder.map((pairIdx) => pairs[pairIdx].movie) as [
      string,
      string,
      string,
      string,
    ];

    // correctMatches[movieIdx] = actorIdx in `actors` who starred in `movies[movieIdx]`
    const correctMatches = moviePairOrder.map((pairIdx) =>
      actorOrder.indexOf(pairIdx)
    ) as [number, number, number, number];

    return {
      id,
      category: 'Starred in this Movie',
      difficulty: raw.difficulty,
      mode: 'MATCH_ACTOR_MOVIE',
      prompt: raw.prompt,
      options: movies,
      correctIndex: correctMatches[0] as 0 | 1 | 2 | 3,
      fact: raw.fact,
      matchData: {
        actors,
        movies,
        correctMatches,
      },
    };
  });
}

function buildScriptExcerptQuestions(
  rawList: RawScriptQuestion[],
  startId: number
): QuizQuestion[] {
  return rawList.map((raw, i) => {
    const id = startId + i;
    const { options, correctIndex } = permuteOptions(raw, id * 7919);
    return {
      id,
      category: 'Exempt from the Script',
      difficulty: raw.difficulty,
      mode: 'SELECT_RIGHT',
      prompt: raw.prompt,
      options,
      correctIndex,
      fact: raw.fact,
      scriptData: raw.scriptData,
    };
  });
}

function buildPlotSummaryQuestions(
  rawList: RawPlotSummaryQuestion[],
  startId: number
): QuizQuestion[] {
  return rawList.map((raw, i) => {
    const id = startId + i;
    const { options, correctIndex } = permuteOptions(raw, id * 7919);
    return {
      id,
      category: 'Plot Summary',
      difficulty: raw.difficulty,
      mode: 'SELECT_RIGHT',
      prompt: raw.prompt,
      options,
      correctIndex,
      fact: raw.fact,
      plotSummaryData: raw.plotSummaryData,
    };
  });
}

function buildInCharacterQuestions(
  rawList: RawInCharacterQuestion[],
  startId: number
): QuizQuestion[] {
  return rawList.map((raw, i) => {
    const id = startId + i;
    const tagged = raw.items.map((item) => ({ ...item }));

    // Deterministic Fisher-Yates shuffle so correct characters aren't always grouped at top
    let s = (id * 7919 * 1664525 + 1013904223) >>> 0;
    for (let k = tagged.length - 1; k > 0; k--) {
      s = (s * 1664525 + 1013904223) >>> 0;
      const j = s % (k + 1);
      const tmp = tagged[k];
      tagged[k] = tagged[j];
      tagged[j] = tmp;
    }

    const options: [string, string, string, string] = [
      tagged[0].character,
      tagged[1].character,
      tagged[2].character,
      tagged[3].character,
    ];
    const characterNotes: [string, string, string, string] = [
      tagged[0].note,
      tagged[1].note,
      tagged[2].note,
      tagged[3].note,
    ];
    const correctIndices: number[] = [];
    tagged.forEach((item, idx) => {
      if (item.playedByActor) correctIndices.push(idx);
    });

    return {
      id,
      category: 'Role Call',
      difficulty: raw.difficulty,
      mode: 'MULTI_SELECT_CHARACTERS',
      prompt: raw.prompt,
      options,
      correctIndex: (correctIndices[0] ?? 0) as 0 | 1 | 2 | 3,
      fact: raw.fact,
      inCharacterData: {
        actorId: raw.actorId,
        actorName: raw.actorName,
        portraitUrl: `/api/actor-portrait/${encodeURIComponent(raw.actorId)}`,
        fallbackPalette: raw.fallbackPalette,
        initials: raw.initials,
        correctIndices,
        characterNotes,
      },
    };
  });
}

function permuteFourStrings(
  items: [string, string, string, string],
  correctIdx: 0 | 1 | 2 | 3,
  seed: number
): { list: [string, string, string, string]; correctIndex: 0 | 1 | 2 | 3 } {
  const indexed = items.map((text, idx) => ({
    text,
    isCorrect: idx === correctIdx,
  }));
  let s = (seed * 1664525 + 1013904223) >>> 0;
  for (let i = indexed.length - 1; i > 0; i--) {
    s = (s * 1664525 + 1013904223) >>> 0;
    const j = s % (i + 1);
    const tmp = indexed[i];
    indexed[i] = indexed[j];
    indexed[j] = tmp;
  }
  const newCorrect = indexed.findIndex((item) => item.isCorrect) as 0 | 1 | 2 | 3;
  return {
    list: [indexed[0].text, indexed[1].text, indexed[2].text, indexed[3].text],
    correctIndex: newCorrect,
  };
}

function buildCharacterMovieQuestions(
  rawList: RawCharacterMovieQuestion[],
  startId: number
): QuizQuestion[] {
  return rawList.map((raw, i) => {
    const id = startId + i;
    const charPerm = permuteFourStrings(raw.characterOptions, 0, id * 7919);
    const moviePerm = permuteFourStrings(raw.movieOptions, 0, id * 104729 + 31);
    return {
      id,
      category: 'In Character',
      difficulty: raw.difficulty,
      mode: 'GUESS_CHARACTER_MOVIE',
      prompt: raw.prompt,
      options: charPerm.list,
      correctIndex: charPerm.correctIndex,
      fact: raw.fact,
      characterMovieData: {
        imageUrl: raw.imageUrl,
        imageAlt: raw.imageAlt,
        movieOptions: moviePerm.list,
        correctMovieIndex: moviePerm.correctIndex,
        year: raw.year,
      },
    };
  });
}

export { IN_CHARACTER_ACTOR_BY_ID };

export const QUESTIONS_BANK: QuizQuestion[] = [
  ...buildCategoryQuestions('Actors', ACTORS_QUESTIONS, 1),
  ...buildCategoryQuestions('Movies', MOVIES_QUESTIONS, 76),
  ...buildCategoryQuestions('Instructors', INSTRUCTORS_QUESTIONS, 151),
  ...buildCategoryQuestions('Fun Facts', FUN_FACTS_QUESTIONS, 226),
  ...buildCategoryQuestions('Guess the Movie', GUESS_MOVIE_QUESTIONS, 301),
  ...buildOrderByQuestions(ORDER_BY_QUESTIONS, 351),
  ...buildFinishQuoteQuestions(FINISH_QUOTE_QUESTIONS, 376),
  ...buildStarredInMovieQuestions(STARRED_IN_MOVIE_QUESTIONS, 401),
  ...buildScriptExcerptQuestions(SCRIPT_EXCERPT_QUESTIONS, 411),
  ...buildPlotSummaryQuestions(PLOT_SUMMARY_QUESTIONS, 431),
  ...buildCategoryQuestions('Picture this', PICTURE_THIS_QUESTIONS, 451),
  ...buildInCharacterQuestions(IN_CHARACTER_QUESTIONS, 476),
  ...buildCategoryQuestions('Posterchild', POSTERCHILD_QUESTIONS, 501),
  ...buildCharacterMovieQuestions(CHARACTER_MOVIE_QUESTIONS, 526),
];

export function validateQuestionBank(questions: QuizQuestion[]): {
  valid: boolean;
  total: number;
  errors: string[];
} {
  const errors: string[] = [];
  if (questions.length !== 550) {
    errors.push(`Expected 550 questions, found ${questions.length}`);
  }
  if (STARRED_MOVIE_PAIRS.length !== 40) {
    errors.push(`Expected 40 unique actor-movie pairs, found ${STARRED_MOVIE_PAIRS.length}`);
  }
  const uniquePoolActors = new Set(STARRED_MOVIE_PAIRS.map((p) => p.actor.trim().toLowerCase()));
  const uniquePoolMovies = new Set(STARRED_MOVIE_PAIRS.map((p) => p.movie.trim().toLowerCase()));
  if (uniquePoolActors.size !== STARRED_MOVIE_PAIRS.length) {
    errors.push('Duplicate actor found in STARRED_MOVIE_PAIRS');
  }
  if (uniquePoolMovies.size !== STARRED_MOVIE_PAIRS.length) {
    errors.push('Duplicate movie found in STARRED_MOVIE_PAIRS');
  }
  const seenPrompts = new Set<string>();
  const seenIds = new Set<number>();

  for (const q of questions) {
    if (seenIds.has(q.id)) {
      errors.push(`Duplicate question ID: ${q.id}`);
    }
    seenIds.add(q.id);

    const normalizedPrompt = q.prompt.trim().toLowerCase();
    if (seenPrompts.has(normalizedPrompt)) {
      errors.push(`Duplicate prompt on ID ${q.id}: ${q.prompt}`);
    }
    seenPrompts.add(normalizedPrompt);

    if (q.options.length !== 4) {
      errors.push(`Question ${q.id} does not have 4 options`);
    }
    const distinctOptions = new Set(q.options.map((o) => o.trim().toLowerCase()));
    if (distinctOptions.size !== 4) {
      errors.push(`Question ${q.id} has duplicate options`);
    }
    if (q.correctIndex < 0 || q.correctIndex > 3) {
      errors.push(`Question ${q.id} has invalid correctIndex: ${q.correctIndex}`);
    }
    if (q.mode === 'ORDER_ITEMS') {
      const co = q.orderData?.correctOrder;
      const vals = q.orderData?.optionValues;
      if (!co || co.length !== 4 || new Set(co).size !== 4) {
        errors.push(`Order question ${q.id} has invalid correctOrder`);
      } else if (co.every((v, idx) => v === idx)) {
        errors.push(`Order question ${q.id} starts already solved`);
      }
      if (!vals || vals.length !== 4) {
        errors.push(`Order question ${q.id} missing optionValues`);
      }
    }
    if (q.category === 'Finish this Quote' && !q.quoteData) {
      errors.push(`Finish this Quote question ${q.id} missing quoteData`);
    }
    if (q.mode === 'MATCH_ACTOR_MOVIE') {
      const md = q.matchData;
      if (!md || md.actors.length !== 4 || md.movies.length !== 4) {
        errors.push(`Match question ${q.id} missing valid matchData`);
      } else {
        const distinctActorIds = new Set(md.actors.map((a) => a.actorId));
        const distinctActorNames = new Set(md.actors.map((a) => a.name.trim().toLowerCase()));
        if (distinctActorIds.size !== 4 || distinctActorNames.size !== 4) {
          errors.push(`Match question ${q.id} has duplicate actor`);
        }
        const cm = md.correctMatches;
        if (!cm || cm.length !== 4 || new Set(cm).size !== 4) {
          errors.push(`Match question ${q.id} has invalid correctMatches`);
        }
      }
    }
    if (q.category === 'Exempt from the Script') {
      if (!q.scriptData || q.scriptData.lines.length < 2) {
        errors.push(`Exempt from the Script question ${q.id} missing valid scriptData`);
      }
    }
    if (q.category === 'Plot Summary') {
      if (!q.plotSummaryData || !q.plotSummaryData.summary.trim()) {
        errors.push(`Plot Summary question ${q.id} missing valid plotSummaryData`);
      }
    }
    if (q.category === 'Picture this' || q.category === 'Posterchild') {
      if (!q.media || q.media.type !== 'picture' || !q.media.imageUrl?.trim()) {
        errors.push(`${q.category} question ${q.id} missing valid picture media`);
      }
    }
    if (!['Easy', 'Normal', 'Hard'].includes(q.difficulty)) {
      errors.push(`Question ${q.id} has invalid difficulty: ${q.difficulty}`);
    }
    if (q.mode === 'MULTI_SELECT_CHARACTERS') {
      const ic = q.inCharacterData;
      const ci = ic?.correctIndices;
      if (!ic || !ic.actorName.trim() || !ic.portraitUrl.trim()) {
        errors.push(`Role Call question ${q.id} missing valid inCharacterData`);
      }
      if (
        !ci ||
        ci.length < 1 ||
        ci.length > 4 ||
        new Set(ci).size !== ci.length ||
        ci.some((v) => !Number.isInteger(v) || v < 0 || v > 3)
      ) {
        errors.push(`Role Call question ${q.id} has invalid correctIndices`);
      }
    }
    if (q.mode === 'GUESS_CHARACTER_MOVIE') {
      const cm = q.characterMovieData;
      if (!cm || !cm.imageUrl.trim() || cm.movieOptions.length !== 4) {
        errors.push(`In Character question ${q.id} missing valid characterMovieData`);
      } else {
        const distinctMovies = new Set(cm.movieOptions.map((m) => m.trim().toLowerCase()));
        if (distinctMovies.size !== 4) {
          errors.push(`In Character question ${q.id} has duplicate movieOptions`);
        }
        if (
          typeof cm.correctMovieIndex !== 'number' ||
          cm.correctMovieIndex < 0 ||
          cm.correctMovieIndex > 3
        ) {
          errors.push(`In Character question ${q.id} has invalid correctMovieIndex`);
        }
      }
    }
  }

  return { valid: errors.length === 0, total: questions.length, errors };
}

/**
 * Randomly samples `count` unique questions from the validated 550-question bank,
 * filtered to the host's chosen difficulty tier (`Easy`, `Normal`, or `Hard`) with
 * clean spillover to adjacent tiers only if `count` exceeds that tier's size.
 * Guarantees zero duplicates, ensures interactive variety across all 13 categories,
 * and keeps sound clips, drag-to-order, actor-matching, and multi-select off half-time Quick Round slots.
 */
export function sampleQuizQuestions(
  count: number,
  difficulty: QuizDifficulty = 'Normal'
): QuizQuestion[] {
  const safeCount = Math.max(1, Math.min(count, QUESTIONS_BANK.length));

  const shuffleInPlace = <T,>(arr: T[]): T[] => {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  };

  const tierOrder: QuizDifficulty[] =
    difficulty === 'Easy'
      ? ['Easy', 'Normal', 'Hard']
      : difficulty === 'Hard'
        ? ['Hard', 'Normal', 'Easy']
        : ['Normal', 'Easy', 'Hard'];

  // Build prioritized pool: chosen difficulty tier first (shuffled), then adjacent tiers as fallback
  const pool: QuizQuestion[] = [];
  for (const tier of tierOrder) {
    const tierQuestions = shuffleInPlace(
      QUESTIONS_BANK.filter((q) => q.difficulty === tier)
    );
    pool.push(...tierQuestions);
  }

  const selected = pool.slice(0, safeCount);
  const remainder = pool.slice(safeCount);

  const ensurePredicate = (
    predicate: (q: QuizQuestion) => boolean,
    preferredSlot: number,
    protectedSlots: Set<number>
  ) => {
    if (selected.some(predicate)) return;
    // Prefer matching within the requested difficulty tier first
    let remIdx = remainder.findIndex(
      (q) => q.difficulty === difficulty && predicate(q)
    );
    if (remIdx === -1) {
      remIdx = remainder.findIndex(predicate);
    }
    if (remIdx === -1) return;
    let slot = Math.min(preferredSlot, safeCount - 1);
    while (protectedSlots.has(slot) && slot < safeCount - 1) {
      slot += 1;
    }
    const [replacement] = remainder.splice(remIdx, 1);
    remainder.push(selected[slot]);
    selected[slot] = replacement;
    protectedSlots.add(slot);
  };

  const protectedSlots = new Set<number>();

  if (safeCount >= 2) {
    ensurePredicate((q) => q.mode === 'SELECT_RIGHT', 0, protectedSlots);
    ensurePredicate((q) => q.mode === 'REMOVE_WRONG', safeCount - 1, protectedSlots);
  }
  if (safeCount >= 3) {
    ensurePredicate((q) => q.category === 'In Character', 1, protectedSlots);
  }
  if (safeCount >= 4) {
    ensurePredicate((q) => q.category === 'Posterchild', 2, protectedSlots);
  }
  if (safeCount >= 5) {
    ensurePredicate((q) => q.category === 'Guess the Movie', 3, protectedSlots);
  }
  if (safeCount >= 6) {
    ensurePredicate((q) => q.category === 'Order these by', 4, protectedSlots);
  }
  if (safeCount >= 7) {
    ensurePredicate((q) => q.category === 'Finish this Quote', 5, protectedSlots);
  }
  if (safeCount >= 8) {
    ensurePredicate((q) => q.category === 'Starred in this Movie', 6, protectedSlots);
  }
  if (safeCount >= 9) {
    ensurePredicate((q) => q.category === 'Exempt from the Script', 7, protectedSlots);
  }
  if (safeCount >= 10) {
    ensurePredicate((q) => q.category === 'Plot Summary', 8, protectedSlots);
  }
  if (safeCount >= 11) {
    ensurePredicate((q) => q.category === 'Picture this', 9, protectedSlots);
  }
  if (safeCount >= 12) {
    ensurePredicate((q) => q.category === 'Role Call', 10, protectedSlots);
  }

  // Shuffle selected order so guaranteed category slots don't always appear in the same fixed sequence
  shuffleInPlace(selected);

  // Keep sound-clip, drag-to-order, actor-matching, multi-select, and dual-guess questions off Quick Round indices (10, 20, 30, ...)
  for (let i = 0; i < selected.length; i++) {
    const unsuitableForQuickRound =
      selected[i].media?.type === 'sound' ||
      selected[i].mode === 'ORDER_ITEMS' ||
      selected[i].mode === 'MATCH_ACTOR_MOVIE' ||
      selected[i].mode === 'MULTI_SELECT_CHARACTERS' ||
      selected[i].mode === 'GUESS_CHARACTER_MOVIE';
    if ((i + 1) % 10 === 0 && unsuitableForQuickRound) {
      const swapIdx = selected.findIndex(
        (q, idx) =>
          (idx + 1) % 10 !== 0 &&
          q.media?.type !== 'sound' &&
          q.mode !== 'ORDER_ITEMS' &&
          q.mode !== 'MATCH_ACTOR_MOVIE' &&
          q.mode !== 'MULTI_SELECT_CHARACTERS' &&
          q.mode !== 'GUESS_CHARACTER_MOVIE'
      );
      if (swapIdx !== -1) {
        const tmp = selected[i];
        selected[i] = selected[swapIdx];
        selected[swapIdx] = tmp;
      }
    }
  }

  return selected;
}
