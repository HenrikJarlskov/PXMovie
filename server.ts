import express from 'express';
import compression from 'compression';
import http from 'http';
import path from 'path';
import crypto from 'crypto';
import { WebSocketServer, WebSocket } from 'ws';
import { createServer as createViteServer } from 'vite';
import {
  QUESTIONS_BANK,
  sampleQuizQuestions,
  validateQuestionBank,
} from './src/data/questions.ts';
import { STARRED_MOVIE_PAIR_BY_ID } from './src/data/questionsStarredInMovie.ts';
import { IN_CHARACTER_ACTOR_BY_ID } from './src/data/questionsInCharacter.ts';
import type {
  CreateQuizPayload,
  CustomHostQuestion,
  LobbyChatMessage,
  LobbyGameHitEvent,
  LobbyGamePhase,
  LobbyGamePlayer,
  LobbyGameState,
  LobbyGameWinnerInfo,
  LobbyPopcornAsteroid,
  OptionDistribution,
  OrderCriterion,
  ParticipantPublicState,
  QuizCategory,
  QuizDifficulty,
  QuizQuestion,
  RaceStatusData,
  RaceStatusEntry,
  RoomPublicState,
  RoomStatus,
  SanitizedQuestion,
  ScriptLine,
} from './src/types/quiz.ts';

function resolvePort(): number {
  for (let i = 0; i < process.argv.length; i++) {
    const arg = process.argv[i];
    if (arg === '--port' && process.argv[i + 1]) {
      const parsed = Number(process.argv[i + 1]);
      if (Number.isInteger(parsed) && parsed > 0 && parsed < 65536) {
        return parsed;
      }
    } else if (arg.startsWith('--port=')) {
      const parsed = Number(arg.slice('--port='.length));
      if (Number.isInteger(parsed) && parsed > 0 && parsed < 65536) {
        return parsed;
      }
    }
  }
  for (const arg of process.argv.slice(2)) {
    if (/^\d+$/.test(arg)) {
      const parsed = Number(arg);
      if (Number.isInteger(parsed) && parsed > 0 && parsed < 65536) {
        return parsed;
      }
    }
  }
  if (process.env.DEFAULT_APP_PORT) {
    const parsed = Number(process.env.DEFAULT_APP_PORT);
    if (Number.isInteger(parsed) && parsed > 0 && parsed < 65536) {
      return parsed;
    }
  }
  if (process.env.PORT && process.env.PORT !== process.env.NGINX_PORT) {
    const parsed = Number(process.env.PORT);
    if (Number.isInteger(parsed) && parsed > 0 && parsed < 65536) {
      return parsed;
    }
  }
  return 3000;
}

const PORT = resolvePort();
const MAX_LOBBY_CHAT_MESSAGES = 60;
const MAX_ACTIVE_ROOMS = 500;
const MAX_PORTRAIT_BYTES = 2 * 1024 * 1024;
const MAX_WS_PAYLOAD_BYTES = 32 * 1024;
const CREATE_RATE_WINDOW_MS = 60_000;
const CREATE_RATE_MAX_PER_IP = 20;
const WS_MSG_WINDOW_MS = 10_000;
const WS_MSG_MAX_PER_WINDOW = 40;
const LOBBY_MOVE_WINDOW_MS = 1_000;
const LOBBY_MOVE_MAX_PER_WINDOW = 35;
const LOBBY_ARENA_W = 1000;
const LOBBY_ARENA_H = 560;
const LOBBY_PLAYER_RADIUS = 30;
const LOBBY_PLAYER_HIT_RADIUS = 24;
const LOBBY_TICK_MS = 50;
const LOBBY_SPAWN_SHIELD_MS = 1800;
const LOBBY_WINNER_HOLD_MS = 4500;
const LOBBY_SOLO_RESET_MS = 2200;
const LOBBY_MAX_POPCORNS = 60;
const LOBBY_SPAWN_STAGGER_MS = 220;
const KICKOFF_MS = 7200;
const COUNTDOWN_MS = 3000;
const READING_MS = 5000;
const ACCURACY_BASE_POINTS = 1000;
const MAX_SPEED_BONUS = 300;
const PARTIAL_ELIMINATION_POINTS = 100;
const PARTIAL_ORDER_SLOT_POINTS = 150;

const VALID_AVATAR_IDS = new Set([
  'popcorn-monster',
  'director-robot',
  'detective-penguin',
  'mad-scientist-badger',
  'usher-trex',
  'pirate-parrot',
  'detective-sloth',
  'oscar-chameleon',
  'alien-3d',
  'wizard-cat',
  'action-hamster',
  'astro-monkey',
  'film-owl',
  'zombie-3d',
  'critic-bulldog',
  'mime-raccoon',
  'super-squirrel',
  'scuba-shark',
  'knight-frog',
  'sound-koala',
]);

function tokensMatch(provided: unknown, expected: string): boolean {
  if (typeof provided !== 'string' || !expected) return false;
  const a = Buffer.from(provided, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

interface InternalParticipant {
  id: string;
  reconnectToken: string;
  name: string;
  avatarId: string;
  score: number;
  correctCount: number;
  streak: number;
  connected: boolean;
  socket: WebSocket | null;
  // Per-question state
  hasAnswered: boolean;
  eliminatedIndices: number[];
  selectedIndex: number | null;
  submittedOrder: number[] | null;
  lastOrderMatches: number | null;
  submittedMatches: number[] | null;
  lastMatchCount: number | null;
  submittedCharacters: number[] | null;
  lastCharacterExactMatches: number | null;
  submittedCharacterIndex: number | null;
  submittedMovieIndex: number | null;
  lastCharacterMovieHits: number | null;
  answeredAtMs: number | null;
  lastPointsEarned: number;
  lastAccuracyPoints: number;
  lastSpeedBonus: number;
  lastWasCorrect: boolean | null;
  // Snapshot captured immediately before each question for Quiz Master neutralization & rank delta
  preQuestionScore: number;
  preQuestionCorrectCount: number;
  preQuestionStreak: number;
  preQuestionRank: number | null;
  // Cached post-question outcome so host can undo neutralization before advancing
  postQuestionSnapshot: {
    score: number;
    correctCount: number;
    streak: number;
    lastPointsEarned: number;
    lastAccuracyPoints: number;
    lastSpeedBonus: number;
    lastWasCorrect: boolean | null;
    lastOrderMatches: number | null;
    lastMatchCount: number | null;
    lastCharacterExactMatches: number | null;
    lastCharacterMovieHits: number | null;
  } | null;
}

interface InternalLobbyGame {
  phase: LobbyGamePhase;
  roundNumber: number;
  roundStartedAt: number;
  roundContenders: number;
  targetPopcornCount: number;
  nextPopcornId: number;
  nextSpawnAt: number;
  lastTickAt: number;
  players: Map<string, LobbyGamePlayer>;
  popcorns: LobbyPopcornAsteroid[];
  winner: LobbyGameWinnerInfo | null;
  restartAt: number | null;
  oscarsByPlayer: Map<string, number>;
  tickHandle: ReturnType<typeof setInterval> | null;
}

interface QuizRoom {
  roomCode: string;
  hostToken: string;
  quizName: string;
  questionCount: number;
  maxParticipants: number;
  timeLimitSeconds: number;
  difficulty: QuizDifficulty;
  status: RoomStatus;
  questions: QuizQuestion[];
  currentQuestionIndex: number;
  phaseStartedAt: number | null;
  phaseEndsAt: number | null;
  timerHandle: ReturnType<typeof setTimeout> | null;
  hostSocket: WebSocket | null;
  participants: Map<string, InternalParticipant>;
  lobbyChat: LobbyChatMessage[];
  lobbyGame: InternalLobbyGame;
  currentQuestionNeutralized: boolean;
  neutralizedQuestionIndices: Set<number>;
  raceRankBaseline: {
    questionNumber: number;
    ranks: Map<string, number>;
  } | null;
  raceScoreBaseline: Map<string, number>;
  createdAt: number;
  lastActivityAt: number;
}

const rooms = new Map<string, QuizRoom>();

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars[crypto.randomInt(chars.length)];
  }
  return rooms.has(code) ? generateRoomCode() : code;
}

function safeSend(ws: WebSocket | null, payload: unknown) {
  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

function buildPublicParticipants(room: QuizRoom): ParticipantPublicState[] {
  const hideLiveRoundScore =
    room.status === 'COUNTDOWN' ||
    room.status === 'READING' ||
    room.status === 'QUESTION';
  const raw: Array<{ p: InternalParticipant; state: ParticipantPublicState }> = [];

  for (const p of room.participants.values()) {
    raw.push({
      p,
      state: {
        id: p.id,
        name: p.name,
        avatarId: p.avatarId,
        score: hideLiveRoundScore ? p.preQuestionScore : p.score,
        correctCount: hideLiveRoundScore ? p.preQuestionCorrectCount : p.correctCount,
        streak: hideLiveRoundScore ? p.preQuestionStreak : p.streak,
        connected: p.connected,
        hasAnswered: p.hasAnswered,
        eliminatedCount: p.eliminatedIndices.length,
        lastPointsEarned: hideLiveRoundScore ? 0 : p.lastPointsEarned,
        lastAccuracyPoints: hideLiveRoundScore ? 0 : p.lastAccuracyPoints,
        lastSpeedBonus: hideLiveRoundScore ? 0 : p.lastSpeedBonus,
        lastWasCorrect: hideLiveRoundScore ? null : p.lastWasCorrect,
        lastAnswerIndex: room.status === 'REVEAL' ? p.selectedIndex : null,
        lastSubmittedOrder: room.status === 'REVEAL' ? p.submittedOrder : null,
        lastOrderMatches: room.status === 'REVEAL' ? p.lastOrderMatches : null,
        lastSubmittedMatches: room.status === 'REVEAL' ? p.submittedMatches : null,
        lastMatchCount: room.status === 'REVEAL' ? p.lastMatchCount : null,
        lastSubmittedCharacters:
          room.status === 'REVEAL' ? p.submittedCharacters : null,
        lastCharacterExactMatches:
          room.status === 'REVEAL' ? p.lastCharacterExactMatches : null,
        lastSubmittedCharacterIndex:
          room.status === 'REVEAL' ? p.submittedCharacterIndex : null,
        lastSubmittedMovieIndex:
          room.status === 'REVEAL' ? p.submittedMovieIndex : null,
        lastCharacterMovieHits:
          room.status === 'REVEAL' ? p.lastCharacterMovieHits : null,
        rank: 1,
        previousRank: p.preQuestionRank,
        rankDelta: 0,
      },
    });
  }

  raw.sort((a, b) => {
    if (b.state.score !== a.state.score) return b.state.score - a.state.score;
    if (b.state.correctCount !== a.state.correctCount)
      return b.state.correctCount - a.state.correctCount;
    return a.state.name.localeCompare(b.state.name);
  });

  return raw.map((item, idx) => {
    const rank = idx + 1;
    const prevRank = item.p.preQuestionRank;
    const rankDelta =
      !hideLiveRoundScore &&
      !room.currentQuestionNeutralized &&
      prevRank !== null
        ? prevRank - rank
        : 0;
    return {
      ...item.state,
      rank,
      previousRank: prevRank,
      rankDelta,
    };
  });
}

function captureRaceRankBaseline(room: QuizRoom, questionNumber: number) {
  const ordered = buildPublicParticipants(room);
  const ranks = new Map<string, number>();
  ordered.forEach((p, idx) => {
    ranks.set(p.id, idx + 1);
  });
  room.raceRankBaseline = { questionNumber, ranks };
}

function captureRaceScoreBaseline(room: QuizRoom) {
  const scores = new Map<string, number>();
  for (const p of room.participants.values()) {
    scores.set(p.id, p.score);
  }
  room.raceScoreBaseline = scores;
}

function buildRaceStatus(room: QuizRoom): RaceStatusData | null {
  if (room.status !== 'STATUS') return null;
  const afterQuestionNumber = room.currentQuestionIndex + 1;
  const checkpointNumber = Math.max(1, Math.floor(afterQuestionNumber / 5));
  const comparedToQuestion = room.raceRankBaseline?.questionNumber ?? 0;
  const ordered = buildPublicParticipants(room);

  const entries: RaceStatusEntry[] = ordered.map((p, idx) => {
    const rank = idx + 1;
    const prevRank = room.raceRankBaseline?.ranks.get(p.id) ?? null;
    const rankDelta = prevRank !== null ? prevRank - rank : 0;
    const prevScore = room.raceScoreBaseline.get(p.id) ?? 0;
    const pointsGained = Math.max(0, p.score - prevScore);

    return {
      participantId: p.id,
      name: p.name,
      avatarId: p.avatarId,
      rank,
      previousRank: prevRank,
      rankDelta,
      score: p.score,
      pointsGained,
      correctCount: p.correctCount,
      streak: p.streak,
      connected: p.connected,
    };
  });

  const risers = entries
    .filter((e) => e.rankDelta > 0)
    .sort((a, b) => {
      if (b.rankDelta !== a.rankDelta) return b.rankDelta - a.rankDelta;
      if (b.pointsGained !== a.pointsGained) return b.pointsGained - a.pointsGained;
      return a.rank - b.rank;
    })
    .slice(0, 3);

  const slippers = entries
    .filter((e) => e.rankDelta < 0)
    .sort((a, b) => {
      if (a.rankDelta !== b.rankDelta) return a.rankDelta - b.rankDelta;
      if (a.pointsGained !== b.pointsGained) return a.pointsGained - b.pointsGained;
      return b.rank - a.rank;
    })
    .slice(0, 3);

  return {
    checkpointNumber,
    afterQuestionNumber,
    totalQuestions: room.questions.length,
    comparedToQuestion,
    entries,
    topRisers: risers,
    topSlippers: slippers,
  };
}

function buildDistribution(room: QuizRoom): OptionDistribution[] {
  const counts = [0, 0, 0, 0];
  if (room.status !== 'REVEAL' && room.status !== 'FINISHED') {
    return counts.map((count, optionIndex) => ({ optionIndex, count }));
  }
  for (const p of room.participants.values()) {
    if (p.selectedIndex !== null && p.selectedIndex >= 0 && p.selectedIndex <= 3) {
      counts[p.selectedIndex] += 1;
    }
  }
  return counts.map((count, optionIndex) => ({ optionIndex, count }));
}

function getFinaleQuestionCount(totalQuestions: number): number {
  if (totalQuestions <= 0) return 0;
  return Math.max(1, Math.round(totalQuestions * 0.1));
}

function isFinaleIndex(questionIndex: number, totalQuestions: number): boolean {
  if (questionIndex < 0 || totalQuestions <= 0) return false;
  const finaleCount = getFinaleQuestionCount(totalQuestions);
  return questionIndex >= totalQuestions - finaleCount;
}

function isQuickRoundIndex(questionIndex: number, totalQuestions: number): boolean {
  if (isFinaleIndex(questionIndex, totalQuestions)) return false;
  return questionIndex >= 0 && (questionIndex + 1) % 10 === 0;
}

function getRoundDurationMs(room: QuizRoom, questionIndex: number): number {
  const baseMs = room.timeLimitSeconds * 1000;
  const total = room.questions.length;
  if (isFinaleIndex(questionIndex, total)) {
    // Finale cuts available time by 50% (while providing 2x points)
    return Math.max(2500, Math.round(baseMs * 0.5));
  }
  if (isQuickRoundIndex(questionIndex, total)) {
    return Math.max(2500, Math.round(baseMs / 2));
  }
  return baseMs;
}

function getRoundPointMultiplier(questionIndex: number, totalQuestions: number): number {
  if (isFinaleIndex(questionIndex, totalQuestions)) return 2;
  return isQuickRoundIndex(questionIndex, totalQuestions) ? 2 : 1;
}

function buildSanitizedQuestion(
  room: QuizRoom,
  includeAnswer: boolean
): SanitizedQuestion | null {
  if (
    room.status === 'LOBBY' ||
    room.status === 'KICKOFF' ||
    room.status === 'STATUS' ||
    room.status === 'FINISHED' ||
    room.currentQuestionIndex < 0 ||
    room.currentQuestionIndex >= room.questions.length
  ) {
    return null;
  }
  const q = room.questions[room.currentQuestionIndex];
  const total = room.questions.length;
  const finale = isFinaleIndex(room.currentQuestionIndex, total);
  const finaleTotal = getFinaleQuestionCount(total);
  const finaleStartIdx = total - finaleTotal;
  const quick = isQuickRoundIndex(room.currentQuestionIndex, total);
  const roundDurationMs = getRoundDurationMs(room, room.currentQuestionIndex);
  const base: SanitizedQuestion = {
    id: q.id,
    index: room.currentQuestionIndex,
    total,
    category: q.category,
    difficulty: q.difficulty,
    mode: q.mode,
    prompt: q.prompt,
    options: q.options,
    isQuickRound: quick,
    isFinale: finale,
    ...(finale
      ? {
          finaleQuestionNumber: room.currentQuestionIndex - finaleStartIdx + 1,
          finaleTotalQuestions: finaleTotal,
        }
      : {}),
    pointMultiplier: getRoundPointMultiplier(room.currentQuestionIndex, total),
    roundTimeLimitSeconds: Number((roundDurationMs / 1000).toFixed(1)),
    media: q.media,
    quoteData: q.quoteData,
  };
  if (q.orderData) {
    base.orderData = {
      criterion: q.orderData.criterion,
      criterionLabel: q.orderData.criterionLabel,
      directionLabel: q.orderData.directionLabel,
      topLabel: q.orderData.topLabel,
      bottomLabel: q.orderData.bottomLabel,
      ...(includeAnswer
        ? {
            correctOrder: q.orderData.correctOrder,
            optionValues: q.orderData.optionValues,
          }
        : {}),
    };
  }
  if (q.matchData) {
    base.matchData = {
      actors: q.matchData.actors.map((a) => ({
        actorId: a.actorId,
        name: a.name,
        portraitUrl: a.portraitUrl,
        fallbackPalette: a.fallbackPalette,
        initials: a.initials,
        ...(includeAnswer
          ? {
              role: a.role,
              movieYear: a.movieYear,
            }
          : {}),
      })) as typeof q.matchData.actors,
      movies: q.matchData.movies,
      ...(includeAnswer
        ? {
            correctMatches: q.matchData.correctMatches,
          }
        : {}),
    };
  }
  if (q.inCharacterData) {
    base.inCharacterData = {
      actorId: q.inCharacterData.actorId,
      actorName: q.inCharacterData.actorName,
      portraitUrl: q.inCharacterData.portraitUrl,
      fallbackPalette: q.inCharacterData.fallbackPalette,
      initials: q.inCharacterData.initials,
      ...(includeAnswer
        ? {
            correctIndices: q.inCharacterData.correctIndices,
            characterNotes: q.inCharacterData.characterNotes,
          }
        : {}),
    };
  }
  if (q.scriptData) {
    base.scriptData = {
      lines: q.scriptData.lines,
      ...(includeAnswer
        ? {
            writer: q.scriptData.writer,
            year: q.scriptData.year,
          }
        : {}),
    };
  }
  if (q.plotSummaryData) {
    base.plotSummaryData = {
      summary: q.plotSummaryData.summary,
      toneLabel: q.plotSummaryData.toneLabel,
      ...(includeAnswer
        ? {
            year: q.plotSummaryData.year,
          }
        : {}),
    };
  }
  if (q.characterMovieData) {
    base.characterMovieData = {
      imageUrl: q.characterMovieData.imageUrl,
      imageAlt: q.characterMovieData.imageAlt,
      movieOptions: q.characterMovieData.movieOptions,
      ...(includeAnswer
        ? {
            correctMovieIndex: q.characterMovieData.correctMovieIndex,
            year: q.characterMovieData.year,
          }
        : {}),
    };
  }
  if (includeAnswer) {
    base.correctIndex = q.correctIndex;
    base.fact = q.fact;
  }
  return base;
}

function buildRoomState(room: QuizRoom): RoomPublicState {
  const includeAnswer = room.status === 'REVEAL';
  return {
    roomCode: room.roomCode,
    quizName: room.quizName,
    questionCount: room.questionCount,
    maxParticipants: room.maxParticipants,
    timeLimitSeconds: room.timeLimitSeconds,
    difficulty: room.difficulty,
    status: room.status,
    currentQuestionIndex: room.currentQuestionIndex,
    phaseEndsAt: room.phaseEndsAt,
    serverNow: Date.now(),
    participants: buildPublicParticipants(room),
    currentQuestion: buildSanitizedQuestion(room, includeAnswer),
    raceStatus: buildRaceStatus(room),
    optionDistribution: buildDistribution(room),
    lobbyChat: room.status === 'LOBBY' ? room.lobbyChat : [],
    hostConnected: Boolean(
      room.hostSocket && room.hostSocket.readyState === WebSocket.OPEN
    ),
    currentQuestionNeutralized: room.currentQuestionNeutralized,
    neutralizedCount: room.neutralizedQuestionIndices.size,
  };
}

function broadcastChatMessage(room: QuizRoom, message: LobbyChatMessage) {
  room.lastActivityAt = Date.now();
  const payload = { type: 'chat:message', message };
  safeSend(room.hostSocket, payload);
  for (const p of room.participants.values()) {
    safeSend(p.socket, payload);
  }
}

function broadcastRoomState(room: QuizRoom) {
  room.lastActivityAt = Date.now();
  const state = buildRoomState(room);
  safeSend(room.hostSocket, {
    type: 'room:state',
    role: 'host',
    state,
  });

  for (const p of room.participants.values()) {
    if (p.socket && p.socket.readyState === WebSocket.OPEN) {
      safeSend(p.socket, {
        type: 'room:state',
        role: 'player',
        participantId: p.id,
        eliminatedIndices: p.eliminatedIndices,
        selectedIndex: p.selectedIndex,
        submittedOrder: p.submittedOrder,
        submittedMatches: p.submittedMatches,
        submittedCharacters: p.submittedCharacters,
        submittedCharacterIndex: p.submittedCharacterIndex,
        submittedMovieIndex: p.submittedMovieIndex,
        state,
      });
    }
  }
}

function createInitialLobbyGame(): InternalLobbyGame {
  const now = Date.now();
  return {
    phase: 'WAITING',
    roundNumber: 0,
    roundStartedAt: now,
    roundContenders: 0,
    targetPopcornCount: 1,
    nextPopcornId: 1,
    nextSpawnAt: now + 900,
    lastTickAt: now,
    players: new Map(),
    popcorns: [],
    winner: null,
    restartAt: null,
    oscarsByPlayer: new Map(),
    tickHandle: null,
  };
}

function clampLobbyCoord(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return (min + max) / 2;
  return Math.max(min, Math.min(max, val));
}

function getConnectedLobbyParticipants(room: QuizRoom): InternalParticipant[] {
  return Array.from(room.participants.values()).filter(
    (p) => p.connected && p.socket && p.socket.readyState === WebSocket.OPEN
  );
}

function pickSpawnSlot(index: number, total: number): { x: number; y: number } {
  if (total <= 1) {
    return { x: LOBBY_ARENA_W * 0.5, y: LOBBY_ARENA_H * 0.52 };
  }
  const angle = (index / total) * Math.PI * 2 - Math.PI / 2;
  const rx = Math.min(260, 120 + total * 18);
  const ry = Math.min(155, 85 + total * 10);
  return {
    x: clampLobbyCoord(
      LOBBY_ARENA_W * 0.5 + Math.cos(angle) * rx,
      LOBBY_PLAYER_RADIUS + 40,
      LOBBY_ARENA_W - LOBBY_PLAYER_RADIUS - 40
    ),
    y: clampLobbyCoord(
      LOBBY_ARENA_H * 0.52 + Math.sin(angle) * ry,
      LOBBY_PLAYER_RADIUS + 40,
      LOBBY_ARENA_H - LOBBY_PLAYER_RADIUS - 40
    ),
  };
}

function spawnPopcornAsteroid(game: InternalLobbyGame, now: number) {
  const elapsedSec = Math.max(0, (now - game.roundStartedAt) / 1000);
  const speedScale = 1 + Math.min(0.38, elapsedSec * 0.011);
  const radius = 19 + Math.random() * 12; // 19..31 logical units

  // 78% spawn from left/right sides like slow floating cinema asteroids; 22% from top/bottom edges
  const sideRoll = Math.random();
  let x = 0;
  let y = 0;
  let targetX = LOBBY_ARENA_W * (0.22 + Math.random() * 0.56);
  let targetY = LOBBY_ARENA_H * (0.18 + Math.random() * 0.64);

  // Gently aim 45% of kernels toward a random alive player's neighborhood so dodging stays engaging
  const alivePlayers = Array.from(game.players.values()).filter((p) => p.alive);
  if (alivePlayers.length > 0 && Math.random() < 0.45) {
    const pick = alivePlayers[Math.floor(Math.random() * alivePlayers.length)];
    targetX = clampLobbyCoord(pick.x + (Math.random() - 0.5) * 140, 100, LOBBY_ARENA_W - 100);
    targetY = clampLobbyCoord(pick.y + (Math.random() - 0.5) * 120, 80, LOBBY_ARENA_H - 80);
  }

  if (sideRoll < 0.39) {
    // Left side -> drifts right
    x = -radius - 10;
    y = 55 + Math.random() * (LOBBY_ARENA_H - 110);
  } else if (sideRoll < 0.78) {
    // Right side -> drifts left
    x = LOBBY_ARENA_W + radius + 10;
    y = 55 + Math.random() * (LOBBY_ARENA_H - 110);
  } else if (sideRoll < 0.89) {
    // Top edge -> drifts diagonally downward
    x = 110 + Math.random() * (LOBBY_ARENA_W - 220);
    y = -radius - 10;
  } else {
    // Bottom edge -> drifts diagonally upward
    x = 110 + Math.random() * (LOBBY_ARENA_W - 220);
    y = LOBBY_ARENA_H + radius + 10;
  }

  const dx = targetX - x;
  const dy = targetY - y;
  const dist = Math.hypot(dx, dy) || 1;
  const speed = (78 + Math.random() * 68) * speedScale;

  game.popcorns.push({
    id: game.nextPopcornId++,
    x,
    y,
    vx: (dx / dist) * speed,
    vy: (dy / dist) * speed,
    radius,
    rotation: Math.random() * Math.PI * 2,
    spin: (Math.random() < 0.5 ? -1 : 1) * (0.55 + Math.random() * 1.25),
    seed: Math.floor(Math.random() * 10000),
  });
}

function buildLobbyGameState(room: QuizRoom, now = Date.now()): LobbyGameState {
  const g = room.lobbyGame;
  return {
    phase: g.phase,
    roundNumber: g.roundNumber,
    serverNow: now,
    arenaWidth: LOBBY_ARENA_W,
    arenaHeight: LOBBY_ARENA_H,
    players: Array.from(g.players.values()).map((p) => ({
      id: p.id,
      name: p.name,
      avatarId: p.avatarId,
      x: Math.round(p.x * 10) / 10,
      y: Math.round(p.y * 10) / 10,
      alive: p.alive,
      shieldUntil: p.shieldUntil,
      oscars: g.oscarsByPlayer.get(p.id) ?? p.oscars,
    })),
    popcorns: g.popcorns.map((k) => ({
      id: k.id,
      x: Math.round(k.x * 10) / 10,
      y: Math.round(k.y * 10) / 10,
      vx: Math.round(k.vx * 10) / 10,
      vy: Math.round(k.vy * 10) / 10,
      radius: Math.round(k.radius * 10) / 10,
      rotation: Math.round(k.rotation * 100) / 100,
      spin: Math.round(k.spin * 100) / 100,
      seed: k.seed,
    })),
    winner: g.winner,
    restartAt: g.restartAt,
  };
}

function broadcastLobbyGameState(room: QuizRoom, now = Date.now()) {
  if (room.status !== 'LOBBY') return;
  const payload = {
    type: 'lobby_game:state',
    game: buildLobbyGameState(room, now),
  };
  safeSend(room.hostSocket, payload);
  for (const p of room.participants.values()) {
    safeSend(p.socket, payload);
  }
}

function broadcastLobbyGameHit(room: QuizRoom, hit: LobbyGameHitEvent) {
  if (room.status !== 'LOBBY') return;
  const payload = { type: 'lobby_game:hit', hit };
  safeSend(room.hostSocket, payload);
  for (const p of room.participants.values()) {
    safeSend(p.socket, payload);
  }
}

function resetLobbyGameRound(room: QuizRoom, now = Date.now()) {
  const g = room.lobbyGame;
  const connected = getConnectedLobbyParticipants(room);
  g.players.clear();
  g.popcorns = [];
  g.winner = null;
  g.restartAt = null;
  g.roundStartedAt = now;
  g.lastTickAt = now;

  if (connected.length === 0) {
    g.phase = 'WAITING';
    g.roundContenders = 0;
    g.targetPopcornCount = 1;
    g.nextSpawnAt = now + 1100;
    return;
  }

  g.phase = 'PLAYING';
  g.roundNumber += 1;
  g.roundContenders = connected.length;
  g.targetPopcornCount = 1;
  g.nextSpawnAt = now + LOBBY_SPAWN_STAGGER_MS;

  connected.forEach((p, idx) => {
    const slot = pickSpawnSlot(idx, connected.length);
    g.players.set(p.id, {
      id: p.id,
      name: p.name,
      avatarId: p.avatarId,
      x: slot.x,
      y: slot.y,
      alive: true,
      shieldUntil: now + LOBBY_SPAWN_SHIELD_MS,
      oscars: g.oscarsByPlayer.get(p.id) ?? 0,
    });
  });

  // Start at 1 popcorn when the first player joins (and on every fresh round);
  // each kernel that exits the screen increases targetPopcornCount by +1.
  spawnPopcornAsteroid(g, now);
}

function syncLobbyGameParticipant(room: QuizRoom, participant: InternalParticipant) {
  if (room.status !== 'LOBBY') return;
  const now = Date.now();
  const g = room.lobbyGame;

  if (!participant.connected || !participant.socket || participant.socket.readyState !== WebSocket.OPEN) {
    g.players.delete(participant.id);
    return;
  }

  const existing = g.players.get(participant.id);
  if (existing) {
    existing.name = participant.name;
    existing.avatarId = participant.avatarId;
    existing.oscars = g.oscarsByPlayer.get(participant.id) ?? existing.oscars;
    return;
  }

  if (g.phase === 'WAITING') {
    resetLobbyGameRound(room, now);
    return;
  }

  if (g.phase === 'PLAYING') {
    const slot = pickSpawnSlot(g.players.size, g.players.size + 1);
    g.players.set(participant.id, {
      id: participant.id,
      name: participant.name,
      avatarId: participant.avatarId,
      x: slot.x,
      y: slot.y,
      alive: true,
      shieldUntil: now + LOBBY_SPAWN_SHIELD_MS,
      oscars: g.oscarsByPlayer.get(participant.id) ?? 0,
    });
    g.roundContenders = Math.max(g.roundContenders, g.players.size);
  }
}

function stopLobbyGame(room: QuizRoom) {
  if (room.lobbyGame.tickHandle) {
    clearInterval(room.lobbyGame.tickHandle);
    room.lobbyGame.tickHandle = null;
  }
}

function tickLobbyGame(room: QuizRoom) {
  if (room.status !== 'LOBBY') {
    stopLobbyGame(room);
    return;
  }

  const hasHost = Boolean(room.hostSocket && room.hostSocket.readyState === WebSocket.OPEN);
  const connectedPlayers = getConnectedLobbyParticipants(room);
  if (!hasHost && connectedPlayers.length === 0) {
    stopLobbyGame(room);
    return;
  }

  const now = Date.now();
  const g = room.lobbyGame;
  const dt = Math.min(0.12, Math.max(0.01, (now - g.lastTickAt) / 1000));
  g.lastTickAt = now;

  // Sync player metadata & remove disconnected sockets from active arena
  const connectedIds = new Set(connectedPlayers.map((p) => p.id));
  for (const pid of Array.from(g.players.keys())) {
    if (!connectedIds.has(pid)) {
      g.players.delete(pid);
    }
  }
  for (const p of connectedPlayers) {
    const existing = g.players.get(p.id);
    if (existing) {
      existing.name = p.name;
      existing.avatarId = p.avatarId;
    } else if (g.phase === 'WAITING') {
      resetLobbyGameRound(room, now);
      break;
    }
  }

  // Advance popcorn positions & cull kernels that leave the screen
  const exitMargin = 55;
  for (const kernel of g.popcorns) {
    kernel.x += kernel.vx * dt;
    kernel.y += kernel.vy * dt;
    kernel.rotation += kernel.spin * dt;
  }
  const beforeCount = g.popcorns.length;
  g.popcorns = g.popcorns.filter(
    (k) =>
      k.x >= -exitMargin &&
      k.x <= LOBBY_ARENA_W + exitMargin &&
      k.y >= -exitMargin &&
      k.y <= LOBBY_ARENA_H + exitMargin
  );
  const exitedCount = beforeCount - g.popcorns.length;

  if (g.phase === 'WAITING') {
    // Keep 2 slow ambient popcorn kernels floating on the empty waiting stage
    if (g.popcorns.length < 2 && now >= g.nextSpawnAt) {
      spawnPopcornAsteroid(g, now);
      g.nextSpawnAt = now + 2200;
    }
    broadcastLobbyGameState(room, now);
    return;
  }

  if (g.phase === 'WINNER') {
    if (g.restartAt !== null && now >= g.restartAt) {
      resetLobbyGameRound(room, now);
    }
    broadcastLobbyGameState(room, now);
    return;
  }

  // PLAYING phase
  if (connectedPlayers.length === 0) {
    g.phase = 'WAITING';
    g.players.clear();
    g.roundContenders = 0;
    g.targetPopcornCount = 1;
    broadcastLobbyGameState(room, now);
    return;
  }

  // Every popcorn that leaves the screen increases the active popcorn count by +1
  if (exitedCount > 0) {
    g.targetPopcornCount = Math.min(LOBBY_MAX_POPCORNS, g.targetPopcornCount + exitedCount);
  }

  if (g.popcorns.length < g.targetPopcornCount && now >= g.nextSpawnAt) {
    spawnPopcornAsteroid(g, now);
    g.nextSpawnAt = now + LOBBY_SPAWN_STAGGER_MS;
  }

  // Check collisions between popcorn asteroids and alive, unshielded players
  const consumedPopcornIds = new Set<number>();
  const hitsThisTick: LobbyGameHitEvent[] = [];

  for (const player of g.players.values()) {
    if (!player.alive || now < player.shieldUntil) continue;
    for (const kernel of g.popcorns) {
      if (consumedPopcornIds.has(kernel.id)) continue;
      const dx = player.x - kernel.x;
      const dy = player.y - kernel.y;
      const hitDist = LOBBY_PLAYER_HIT_RADIUS + kernel.radius * 0.82;
      if (dx * dx + dy * dy <= hitDist * hitDist) {
        player.alive = false;
        consumedPopcornIds.add(kernel.id);
        hitsThisTick.push({
          id: `${player.id}-${now}-${kernel.id}`,
          participantId: player.id,
          name: player.name,
          avatarId: player.avatarId,
          x: Math.round(player.x * 10) / 10,
          y: Math.round(player.y * 10) / 10,
          timestamp: now,
        });
        break;
      }
    }
  }

  if (consumedPopcornIds.size > 0) {
    g.popcorns = g.popcorns.filter((k) => !consumedPopcornIds.has(k.id));
    for (const hit of hitsThisTick) {
      broadcastLobbyGameHit(room, hit);
    }
  }

  const alivePlayers = Array.from(g.players.values()).filter((p) => p.alive);

  if (g.roundContenders >= 2 && alivePlayers.length <= 1) {
    g.phase = 'WINNER';
    if (alivePlayers.length === 1) {
      const champ = alivePlayers[0];
      const nextOscars = (g.oscarsByPlayer.get(champ.id) ?? 0) + 1;
      g.oscarsByPlayer.set(champ.id, nextOscars);
      champ.oscars = nextOscars;
      g.winner = {
        participantId: champ.id,
        name: champ.name,
        avatarId: champ.avatarId,
        oscars: nextOscars,
        isOscarAwarded: true,
      };
      g.restartAt = now + LOBBY_WINNER_HOLD_MS;
    } else {
      // Simultaneous last-second collision
      g.winner = null;
      g.restartAt = now + 2600;
    }
  } else if (g.roundContenders === 1 && alivePlayers.length === 0) {
    // Solo warm-up player got caught — brief pause then jump right back in!
    const solo = Array.from(g.players.values())[0] ?? null;
    g.phase = 'WINNER';
    g.winner = solo
      ? {
          participantId: solo.id,
          name: solo.name,
          avatarId: solo.avatarId,
          oscars: g.oscarsByPlayer.get(solo.id) ?? 0,
          isOscarAwarded: false,
        }
      : null;
    g.restartAt = now + LOBBY_SOLO_RESET_MS;
  }

  broadcastLobbyGameState(room, now);
}

function ensureLobbyGameRunning(room: QuizRoom) {
  if (room.status !== 'LOBBY') return;
  if (room.lobbyGame.tickHandle) return;
  room.lobbyGame.lastTickAt = Date.now();
  room.lobbyGame.tickHandle = setInterval(() => {
    tickLobbyGame(room);
  }, LOBBY_TICK_MS);
  room.lobbyGame.tickHandle.unref();
}

function clearRoomTimer(room: QuizRoom) {
  if (room.timerHandle) {
    clearTimeout(room.timerHandle);
    room.timerHandle = null;
  }
}

function resetPerQuestionState(room: QuizRoom) {
  room.currentQuestionNeutralized = false;
  // Snapshot pre-question rank order before the upcoming question begins
  const orderedBefore = Array.from(room.participants.values()).sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (b.correctCount !== a.correctCount) return b.correctCount - a.correctCount;
    return a.name.localeCompare(b.name);
  });
  const preRanks = new Map<string, number>();
  orderedBefore.forEach((p, idx) => {
    preRanks.set(p.id, idx + 1);
  });

  for (const p of room.participants.values()) {
    p.preQuestionScore = p.score;
    p.preQuestionCorrectCount = p.correctCount;
    p.preQuestionStreak = p.streak;
    p.preQuestionRank = preRanks.get(p.id) ?? null;
    p.postQuestionSnapshot = null;
    p.hasAnswered = false;
    p.eliminatedIndices = [];
    p.selectedIndex = null;
    p.submittedOrder = null;
    p.lastOrderMatches = null;
    p.submittedMatches = null;
    p.lastMatchCount = null;
    p.submittedCharacters = null;
    p.lastCharacterExactMatches = null;
    p.submittedCharacterIndex = null;
    p.submittedMovieIndex = null;
    p.lastCharacterMovieHits = null;
    p.answeredAtMs = null;
    p.lastPointsEarned = 0;
    p.lastAccuracyPoints = 0;
    p.lastSpeedBonus = 0;
    p.lastWasCorrect = null;
  }
}

function finishQuestionAndReveal(room: QuizRoom) {
  clearRoomTimer(room);
  if (room.status !== 'QUESTION') return;

  const q = room.questions[room.currentQuestionIndex];
  const multiplier = getRoundPointMultiplier(
    room.currentQuestionIndex,
    room.questions.length
  );
  // Award partial elimination credit for REMOVE_WRONG timeouts if they didn't hit the correct option
  for (const p of room.participants.values()) {
    if (!p.hasAnswered) {
      if (q.mode === 'REMOVE_WRONG' && p.eliminatedIndices.length > 0) {
        const partial =
          p.eliminatedIndices.length * PARTIAL_ELIMINATION_POINTS * multiplier;
        p.score += partial;
        p.lastPointsEarned = partial;
        p.lastAccuracyPoints = partial;
        p.lastSpeedBonus = 0;
        p.lastWasCorrect = false;
        p.streak = 0;
      } else {
        p.lastPointsEarned = 0;
        p.lastAccuracyPoints = 0;
        p.lastSpeedBonus = 0;
        p.lastWasCorrect = false;
        p.streak = 0;
      }
      p.hasAnswered = true;
    }
  }

  room.status = 'REVEAL';
  room.phaseStartedAt = Date.now();
  room.phaseEndsAt = null;
  broadcastRoomState(room);
}

function startQuestionPhase(room: QuizRoom) {
  clearRoomTimer(room);
  const now = Date.now();
  const durationMs = getRoundDurationMs(room, room.currentQuestionIndex);
  room.status = 'QUESTION';
  room.phaseStartedAt = now;
  room.phaseEndsAt = now + durationMs;
  broadcastRoomState(room);

  room.timerHandle = setTimeout(() => {
    finishQuestionAndReveal(room);
  }, durationMs);
}

function startKickoffPhase(room: QuizRoom) {
  clearRoomTimer(room);
  stopLobbyGame(room);
  resetPerQuestionState(room);
  // Ephemeral lobby chat is cleared as soon as the quiz starts
  if (room.lobbyChat.length > 0) {
    room.lobbyChat = [];
  }
  room.currentQuestionIndex = 0;
  const now = Date.now();
  room.status = 'KICKOFF';
  room.phaseStartedAt = now;
  room.phaseEndsAt = now + KICKOFF_MS;
  broadcastRoomState(room);

  room.timerHandle = setTimeout(() => {
    startCountdownForQuestion(room, 0);
  }, KICKOFF_MS);
}

function startReadingPhase(room: QuizRoom) {
  clearRoomTimer(room);
  const now = Date.now();
  room.status = 'READING';
  room.phaseStartedAt = now;
  room.phaseEndsAt = now + READING_MS;
  broadcastRoomState(room);

  room.timerHandle = setTimeout(() => {
    startQuestionPhase(room);
  }, READING_MS);
}

function startCountdownForQuestion(room: QuizRoom, nextIndex: number) {
  clearRoomTimer(room);
  resetPerQuestionState(room);
  // Ephemeral lobby chat is cleared as soon as the quiz starts
  if (room.lobbyChat.length > 0) {
    room.lobbyChat = [];
  }
  room.currentQuestionIndex = nextIndex;
  const now = Date.now();
  room.status = 'COUNTDOWN';
  room.phaseStartedAt = now;
  room.phaseEndsAt = now + COUNTDOWN_MS;
  broadcastRoomState(room);

  room.timerHandle = setTimeout(() => {
    startReadingPhase(room);
  }, COUNTDOWN_MS);
}

function checkAllConnectedAnswered(room: QuizRoom) {
  if (room.status !== 'QUESTION') return;
  const connectedPlayers = Array.from(room.participants.values()).filter(
    (p) => p.connected
  );
  if (connectedPlayers.length === 0) return;
  const allDone = connectedPlayers.every((p) => p.hasAnswered);
  if (allDone) {
    finishQuestionAndReveal(room);
  }
}

function awardCorrect(room: QuizRoom, participant: InternalParticipant, now: number) {
  const totalMs = getRoundDurationMs(room, room.currentQuestionIndex);
  const multiplier = getRoundPointMultiplier(
    room.currentQuestionIndex,
    room.questions.length
  );
  const remainingMs = Math.max(0, (room.phaseEndsAt ?? now) - now);
  const speedRatio = Math.min(1, Math.max(0, remainingMs / totalMs));
  const accuracyPoints = ACCURACY_BASE_POINTS * multiplier;
  const speedBonus = Math.round(MAX_SPEED_BONUS * multiplier * speedRatio);
  const totalEarned = accuracyPoints + speedBonus;

  participant.score += totalEarned;
  participant.correctCount += 1;
  participant.streak += 1;
  participant.lastPointsEarned = totalEarned;
  participant.lastAccuracyPoints = accuracyPoints;
  participant.lastSpeedBonus = speedBonus;
  participant.lastWasCorrect = true;
  participant.hasAnswered = true;
  participant.answeredAtMs = now;
}

function markWrong(participant: InternalParticipant, now: number) {
  participant.streak = 0;
  participant.lastPointsEarned = 0;
  participant.lastAccuracyPoints = 0;
  participant.lastSpeedBonus = 0;
  participant.lastWasCorrect = false;
  participant.hasAnswered = true;
  participant.answeredAtMs = now;
}

async function bootstrap() {
  const validation = validateQuestionBank(QUESTIONS_BANK);
  if (!validation.valid) {
    console.error('Question bank validation failed:', validation.errors);
  } else {
    console.log(`Validated ${validation.total} unique movie trivia questions.`);
  }

  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    next();
  });
  app.use(compression({ threshold: 1024 }));
  app.use(express.json({ limit: '512kb' }));

  // Cache optimized local cinema stills and avatars aggressively so repeat views are instant
  app.use('/src/assets/images', (_req, res, next) => {
    res.setHeader('Cache-Control', 'public, max-age=604800');
    next();
  });

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      questions: QUESTIONS_BANK.length,
      activeRooms: rooms.size,
      uptimeSec: Math.floor(process.uptime()),
    });
  });

  // Allowlisted, in-memory cached portrait proxy for the 40 "Starred in this Movie" actors
  const actorPortraitCache = new Map<
    string,
    { buffer: Buffer; contentType: string } | null
  >();
  const actorPortraitInFlight = new Map<
    string,
    Promise<{ buffer: Buffer; contentType: string } | null>
  >();

  async function resolveActorPortrait(
    actorId: string
  ): Promise<{ buffer: Buffer; contentType: string } | null> {
    if (actorPortraitCache.has(actorId)) {
      return actorPortraitCache.get(actorId) ?? null;
    }
    const existing = actorPortraitInFlight.get(actorId);
    if (existing) return existing;

    const pair = STARRED_MOVIE_PAIR_BY_ID.get(actorId);
    const inCharActor = IN_CHARACTER_ACTOR_BY_ID.get(actorId);
    const wikiSlug = pair?.wikiSlug ?? inCharActor?.wikiSlug;
    if (!wikiSlug) return null;

    const task = (async () => {
      try {
        const summaryRes = await fetch(
          `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(wikiSlug)}`,
          {
            headers: {
              'User-Agent': 'PXMovieQuiz/1.0 (https://pxmovie.app)',
              Accept: 'application/json',
            },
            redirect: 'error',
            signal: AbortSignal.timeout(4500),
          }
        );
        if (!summaryRes.ok) return null;
        const summary = (await summaryRes.json()) as {
          thumbnail?: { source?: string };
        };
        const thumbUrl = summary.thumbnail?.source;
        if (!thumbUrl) return null;

        const parsed = new URL(thumbUrl);
        if (
          parsed.protocol !== 'https:' ||
          !parsed.hostname.endsWith('.wikimedia.org')
        ) {
          return null;
        }

        const imgRes = await fetch(parsed.toString(), {
          headers: {
            'User-Agent': 'PXMovieQuiz/1.0 (https://pxmovie.app)',
          },
          redirect: 'error',
          signal: AbortSignal.timeout(5000),
        });
        if (!imgRes.ok) return null;
        const contentType = imgRes.headers.get('content-type') || 'image/jpeg';
        if (!contentType.startsWith('image/')) return null;
        const declaredLen = Number(imgRes.headers.get('content-length') || '0');
        if (declaredLen > MAX_PORTRAIT_BYTES) return null;

        const arrayBuf = await imgRes.arrayBuffer();
        if (arrayBuf.byteLength === 0 || arrayBuf.byteLength > MAX_PORTRAIT_BYTES) {
          return null;
        }
        const result = { buffer: Buffer.from(arrayBuf), contentType };
        actorPortraitCache.set(actorId, result);
        return result;
      } catch {
        return null;
      } finally {
        actorPortraitInFlight.delete(actorId);
      }
    })();

    actorPortraitInFlight.set(actorId, task);
    return task;
  }

  function prewarmRoomPortraits(questions: QuizQuestion[]) {
    const actorIds: string[] = [];
    const seen = new Set<string>();
    for (const q of questions) {
      if (q.inCharacterData?.actorId) {
        const id = q.inCharacterData.actorId;
        if (!seen.has(id) && IN_CHARACTER_ACTOR_BY_ID.has(id) && !actorPortraitCache.has(id)) {
          seen.add(id);
          actorIds.push(id);
        }
      }
      if (q.matchData?.actors) {
        for (const a of q.matchData.actors) {
          if (
            !seen.has(a.actorId) &&
            STARRED_MOVIE_PAIR_BY_ID.has(a.actorId) &&
            !actorPortraitCache.has(a.actorId)
          ) {
            seen.add(a.actorId);
            actorIds.push(a.actorId);
          }
        }
      }
    }
    if (actorIds.length === 0) return;

    // Fetch up to 3 portraits concurrently in the background without blocking room creation
    let cursor = 0;
    const workerCount = Math.min(3, actorIds.length);
    for (let w = 0; w < workerCount; w++) {
      void (async () => {
        while (cursor < actorIds.length) {
          const nextId = actorIds[cursor++];
          await resolveActorPortrait(nextId).catch(() => null);
        }
      })();
    }
  }

  app.get('/api/actor-portrait/:actorId', async (req, res) => {
    const actorId = String(req.params.actorId || '').trim().toLowerCase();
    if (!STARRED_MOVIE_PAIR_BY_ID.has(actorId) && !IN_CHARACTER_ACTOR_BY_ID.has(actorId)) {
      res.status(404).end();
      return;
    }
    const portrait = await resolveActorPortrait(actorId);
    if (!portrait) {
      res.status(404).end();
      return;
    }
    res.setHeader('Content-Type', portrait.contentType);
    res.setHeader('Cache-Control', 'public, max-age=604800, immutable');
    res.send(portrait.buffer);
  });

  const VALID_CATEGORIES = new Set<QuizCategory>([
    'Actors',
    'Movies',
    'Instructors',
    'Fun Facts',
    'Guess the Movie',
    'Order these by',
    'Finish this Quote',
    'Starred in this Movie',
    'Exempt from the Script',
    'Plot Summary',
    'Picture this',
    'Role Call',
    'In Character',
    'Posterchild',
  ]);
  const VALID_DIFFICULTIES = new Set<QuizDifficulty>(['Easy', 'Normal', 'Hard']);
  const VALID_SCRIPT_KINDS = new Set<ScriptLine['kind']>([
    'heading',
    'action',
    'character',
    'parenthetical',
    'dialogue',
  ]);
  const CUSTOM_PALETTES: Array<[string, string]> = [
    ['#4A3520', '#18130E'],
    ['#263A4D', '#0E151E'],
    ['#3D253E', '#160E18'],
    ['#203B2F', '#0D1713'],
  ];

  const ORDER_LABELS: Record<
    OrderCriterion,
    {
      criterionLabel: string;
      asc: { directionLabel: string; topLabel: string; bottomLabel: string };
      desc: { directionLabel: string; topLabel: string; bottomLabel: string };
    }
  > = {
    release_year: {
      criterionLabel: 'Release Year',
      asc: { directionLabel: 'Oldest to Newest', topLabel: 'Oldest', bottomLabel: 'Newest' },
      desc: { directionLabel: 'Newest to Oldest', topLabel: 'Newest', bottomLabel: 'Oldest' },
    },
    premiere_revenue: {
      criterionLabel: 'Premiere Revenue',
      asc: { directionLabel: 'Lowest to Highest Opening', topLabel: 'Lowest', bottomLabel: 'Highest' },
      desc: { directionLabel: 'Highest to Lowest Opening', topLabel: 'Highest', bottomLabel: 'Lowest' },
    },
    oscars: {
      criterionLabel: 'Number of Oscars',
      asc: { directionLabel: 'Fewest to Most Oscars', topLabel: 'Fewest', bottomLabel: 'Most' },
      desc: { directionLabel: 'Most to Fewest Oscars', topLabel: 'Most', bottomLabel: 'Fewest' },
    },
    series_count: {
      criterionLabel: 'Movies in the Series',
      asc: { directionLabel: 'Fewest to Most Movies', topLabel: 'Fewest', bottomLabel: 'Most' },
      desc: { directionLabel: 'Most to Fewest Movies', topLabel: 'Most', bottomLabel: 'Fewest' },
    },
  };

  function cleanText(value: unknown, maxLen: number): string {
    return String(value ?? '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, maxLen);
  }

  function sanitizeSafeUrl(raw: unknown): string | undefined {
    const str = String(raw ?? '').trim().slice(0, 500);
    if (!str) return undefined;
    if (str.startsWith('/')) {
      if (str.startsWith('//') || str.includes('\\') || str.includes('..')) {
        return undefined;
      }
      return str;
    }
    try {
      const u = new URL(str);
      if (u.protocol === 'https:') {
        return u.toString();
      }
      if (
        u.protocol === 'http:' &&
        (u.hostname === 'localhost' || u.hostname === '127.0.0.1')
      ) {
        return u.toString();
      }
    } catch {
      return undefined;
    }
    return undefined;
  }

  function makeInitials(name: string): string {
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return '??';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }

  function sanitizeCustomQuestions(rawList: unknown): QuizQuestion[] {
    if (!Array.isArray(rawList)) return [];
    const results: QuizQuestion[] = [];
    const capped = rawList.slice(0, 100);

    for (let i = 0; i < capped.length; i++) {
      const raw = capped[i] as Partial<CustomHostQuestion> | null;
      if (!raw || typeof raw !== 'object') continue;
      if (raw.enabled === false) continue;

      const category = VALID_CATEGORIES.has(raw.category as QuizCategory)
        ? (raw.category as QuizCategory)
        : 'Movies';
      const rawDiff = (raw.difficulty as string) === 'Medium' ? 'Normal' : raw.difficulty;
      const difficulty = VALID_DIFFICULTIES.has(rawDiff as QuizDifficulty)
        ? (rawDiff as QuizDifficulty)
        : 'Normal';
      const prompt = cleanText(raw.prompt, 240);
      if (!prompt) continue;
      const fact = cleanText(raw.fact, 320) || 'Custom host question.';
      const id = 10001 + results.length;

      // 1. Order these by
      if (category === 'Order these by' || raw.mode === 'ORDER_ITEMS') {
        const items = Array.isArray(raw.orderItems) ? raw.orderItems : [];
        if (items.length !== 4) continue;
        const cleaned = items.map((it) => ({
          label: cleanText(it?.label, 120),
          value: cleanText(it?.value, 40),
        }));
        if (cleaned.some((it) => !it.label)) continue;
        if (new Set(cleaned.map((it) => it.label.toLowerCase())).size !== 4) continue;

        const criterion: OrderCriterion =
          raw.orderCriterion && raw.orderCriterion in ORDER_LABELS
            ? raw.orderCriterion
            : 'release_year';
        const dir = raw.orderDirection === 'desc' ? 'desc' : 'asc';
        const meta = ORDER_LABELS[criterion];
        const dirMeta = meta[dir];

        const tagged = cleaned.map((it, rank) => ({ ...it, rank }));
        for (let k = tagged.length - 1; k > 0; k--) {
          const j = Math.floor(Math.random() * (k + 1));
          const tmp = tagged[k];
          tagged[k] = tagged[j];
          tagged[j] = tmp;
        }
        if (tagged.every((it, idx) => it.rank === idx)) {
          const tmp = tagged[0];
          tagged[0] = tagged[2];
          tagged[2] = tmp;
        }
        const correctOrder = [0, 1, 2, 3].map((rank) =>
          tagged.findIndex((it) => it.rank === rank)
        ) as [number, number, number, number];

        results.push({
          id,
          category: 'Order these by',
          difficulty,
          mode: 'ORDER_ITEMS',
          prompt,
          options: [tagged[0].label, tagged[1].label, tagged[2].label, tagged[3].label],
          correctIndex: correctOrder[0] as 0 | 1 | 2 | 3,
          fact,
          orderData: {
            criterion,
            criterionLabel: meta.criterionLabel,
            directionLabel: dirMeta.directionLabel,
            topLabel: dirMeta.topLabel,
            bottomLabel: dirMeta.bottomLabel,
            correctOrder,
            optionValues: [
              tagged[0].value || '#1',
              tagged[1].value || '#2',
              tagged[2].value || '#3',
              tagged[3].value || '#4',
            ],
          },
        });
        continue;
      }

      // 2. Starred in this Movie
      if (category === 'Starred in this Movie' || raw.mode === 'MATCH_ACTOR_MOVIE') {
        const pairs = Array.isArray(raw.matchPairs) ? raw.matchPairs : [];
        if (pairs.length !== 4) continue;
        const cleaned = pairs.map((p, idx) => ({
          actorId: `custom-${id}-${idx}`,
          actor: cleanText(p?.actor, 80),
          movie: cleanText(p?.movie, 100),
          portraitUrl: sanitizeSafeUrl(p?.portraitUrl) ?? '',
          role: cleanText(p?.role, 80) || undefined,
          year:
            typeof p?.year === 'number' && p.year >= 1880 && p.year <= 2100
              ? Math.floor(p.year)
              : undefined,
          fallbackPalette: CUSTOM_PALETTES[idx % CUSTOM_PALETTES.length],
        }));
        if (cleaned.some((p) => !p.actor || !p.movie)) continue;
        if (new Set(cleaned.map((p) => p.actor.toLowerCase())).size !== 4) continue;
        if (new Set(cleaned.map((p) => p.movie.toLowerCase())).size !== 4) continue;

        const actorOrder = [0, 1, 2, 3];
        for (let k = actorOrder.length - 1; k > 0; k--) {
          const j = Math.floor(Math.random() * (k + 1));
          const tmp = actorOrder[k];
          actorOrder[k] = actorOrder[j];
          actorOrder[j] = tmp;
        }
        const movieOrder = [0, 1, 2, 3];
        for (let k = movieOrder.length - 1; k > 0; k--) {
          const j = Math.floor(Math.random() * (k + 1));
          const tmp = movieOrder[k];
          movieOrder[k] = movieOrder[j];
          movieOrder[j] = tmp;
        }
        for (let pos = 0; pos < 4; pos++) {
          if (movieOrder[pos] === actorOrder[pos]) {
            const swapPos = (pos + 1) % 4;
            const tmp = movieOrder[pos];
            movieOrder[pos] = movieOrder[swapPos];
            movieOrder[swapPos] = tmp;
          }
        }

        const actors = actorOrder.map((pairIdx) => {
          const p = cleaned[pairIdx];
          return {
            actorId: p.actorId,
            name: p.actor,
            portraitUrl: p.portraitUrl,
            fallbackPalette: p.fallbackPalette,
            initials: makeInitials(p.actor),
            role: p.role,
            movieYear: p.year,
          };
        }) as [
          NonNullable<QuizQuestion['matchData']>['actors'][0],
          NonNullable<QuizQuestion['matchData']>['actors'][1],
          NonNullable<QuizQuestion['matchData']>['actors'][2],
          NonNullable<QuizQuestion['matchData']>['actors'][3],
        ];
        const movies = movieOrder.map((pairIdx) => cleaned[pairIdx].movie) as [
          string,
          string,
          string,
          string,
        ];
        const correctMatches = movieOrder.map((pairIdx) =>
          actorOrder.indexOf(pairIdx)
        ) as [number, number, number, number];

        results.push({
          id,
          category: 'Starred in this Movie',
          difficulty,
          mode: 'MATCH_ACTOR_MOVIE',
          prompt,
          options: movies,
          correctIndex: correctMatches[0] as 0 | 1 | 2 | 3,
          fact,
          matchData: {
            actors,
            movies,
            correctMatches,
          },
        });
        continue;
      }

      // 2b. "Role Call" multi-select checkbox questions (also supports legacy 'In Character' + MULTI_SELECT_CHARACTERS)
      if (category === 'Role Call' || raw.mode === 'MULTI_SELECT_CHARACTERS') {
        const actorName = cleanText(raw.inCharacterActorName, 80);
        const rawOpts = Array.isArray(raw.options) ? raw.options : [];
        const rawCorrectList = Array.isArray(raw.inCharacterCorrectIndices)
          ? raw.inCharacterCorrectIndices
              .map((v) => Number(v))
              .filter((v) => Number.isInteger(v) && v >= 0 && v <= 3)
          : [];
        const uniqueCorrect = Array.from(new Set(rawCorrectList)).sort((a, b) => a - b);
        if (!actorName || rawOpts.length !== 4 || uniqueCorrect.length < 1 || uniqueCorrect.length > 4) {
          continue;
        }
        const cleanedOpts = rawOpts.map((o) => cleanText(o, 120));
        if (cleanedOpts.some((o) => !o)) continue;
        if (new Set(cleanedOpts.map((o) => o.toLowerCase())).size !== 4) continue;

        const rawNotes = Array.isArray(raw.inCharacterNotes) ? raw.inCharacterNotes : [];
        const tagged = cleanedOpts.map((opt, idx) => ({
          text: opt,
          isCorrect: uniqueCorrect.includes(idx),
          note: cleanText(rawNotes[idx], 100) || (uniqueCorrect.includes(idx) ? `Played by ${actorName}` : `Not played by ${actorName}`),
        }));

        // Shuffle options so checked positions are randomized
        for (let k = tagged.length - 1; k > 0; k--) {
          const j = Math.floor(Math.random() * (k + 1));
          const tmp = tagged[k];
          tagged[k] = tagged[j];
          tagged[j] = tmp;
        }

        const options = tagged.map((t) => t.text) as [string, string, string, string];
        const characterNotes = tagged.map((t) => t.note) as [string, string, string, string];
        const correctIndices: number[] = [];
        tagged.forEach((t, idx) => {
          if (t.isCorrect) correctIndices.push(idx);
        });

        const safePortrait = sanitizeSafeUrl(raw.inCharacterPortraitUrl) ?? '';
        results.push({
          id,
          category: 'Role Call',
          difficulty,
          mode: 'MULTI_SELECT_CHARACTERS',
          prompt,
          options,
          correctIndex: (correctIndices[0] ?? 0) as 0 | 1 | 2 | 3,
          fact,
          inCharacterData: {
            actorId: `custom-ic-${id}`,
            actorName,
            portraitUrl: safePortrait,
            fallbackPalette: CUSTOM_PALETTES[results.length % CUSTOM_PALETTES.length],
            initials: makeInitials(actorName),
            correctIndices,
            characterNotes,
          },
        });
        continue;
      }

      // 2c. "In Character" portrait dual-guess (Character + Movie)
      if (category === 'In Character' || raw.mode === 'GUESS_CHARACTER_MOVIE') {
        const safeImg = sanitizeSafeUrl(raw.imageUrl);
        const rawCharOpts = Array.isArray(raw.options) ? raw.options : [];
        const rawMovieOpts = Array.isArray(raw.characterMovieOptions)
          ? raw.characterMovieOptions
          : [];
        const rawCharCorrect = Number(raw.correctIndex);
        const rawMovieCorrect = Number(raw.characterMovieCorrectIndex);
        if (
          !safeImg ||
          rawCharOpts.length !== 4 ||
          rawMovieOpts.length !== 4 ||
          !Number.isInteger(rawCharCorrect) ||
          rawCharCorrect < 0 ||
          rawCharCorrect > 3 ||
          !Number.isInteger(rawMovieCorrect) ||
          rawMovieCorrect < 0 ||
          rawMovieCorrect > 3
        ) {
          continue;
        }
        const cleanedChars = rawCharOpts.map((o) => cleanText(o, 120));
        const cleanedMovies = rawMovieOpts.map((o) => cleanText(o, 120));
        if (cleanedChars.some((o) => !o) || cleanedMovies.some((o) => !o)) continue;
        if (new Set(cleanedChars.map((o) => o.toLowerCase())).size !== 4) continue;
        if (new Set(cleanedMovies.map((o) => o.toLowerCase())).size !== 4) continue;

        const shuffleTagged = (list: string[], correctIdx: number) => {
          const tagged = list.map((text, idx) => ({ text, ok: idx === correctIdx }));
          for (let k = tagged.length - 1; k > 0; k--) {
            const j = Math.floor(Math.random() * (k + 1));
            const tmp = tagged[k];
            tagged[k] = tagged[j];
            tagged[j] = tmp;
          }
          return {
            items: [tagged[0].text, tagged[1].text, tagged[2].text, tagged[3].text] as [
              string,
              string,
              string,
              string,
            ],
            correct: tagged.findIndex((t) => t.ok) as 0 | 1 | 2 | 3,
          };
        };

        const charShuffled = shuffleTagged(cleanedChars, rawCharCorrect);
        const movieShuffled = shuffleTagged(cleanedMovies, rawMovieCorrect);

        results.push({
          id,
          category: 'In Character',
          difficulty,
          mode: 'GUESS_CHARACTER_MOVIE',
          prompt,
          options: charShuffled.items,
          correctIndex: charShuffled.correct,
          fact,
          characterMovieData: {
            imageUrl: safeImg,
            imageAlt: 'Custom character portrait clue',
            movieOptions: movieShuffled.items,
            correctMovieIndex: movieShuffled.correct,
            year:
              typeof raw.characterMovieYear === 'number' &&
              raw.characterMovieYear >= 1880 &&
              raw.characterMovieYear <= 2100
                ? Math.floor(raw.characterMovieYear)
                : undefined,
          },
        });
        continue;
      }

      // 3. Standard 4-option questions (Trivia, Guess the Movie, Picture this, Finish this Quote, Exempt from the Script, Plot Summary)
      const rawOpts = Array.isArray(raw.options) ? raw.options : [];
      if (rawOpts.length !== 4) continue;
      const cleanedOpts = rawOpts.map((o) => cleanText(o, 120));
      if (cleanedOpts.some((o) => !o)) continue;
      if (new Set(cleanedOpts.map((o) => o.toLowerCase())).size !== 4) continue;
      const rawCorrect = Number(raw.correctIndex);
      if (!Number.isInteger(rawCorrect) || rawCorrect < 0 || rawCorrect > 3) continue;

      // Shuffle options so host's authored correct option position is randomized
      const indexed = cleanedOpts.map((text, idx) => ({
        text,
        isCorrect: idx === rawCorrect,
      }));
      for (let k = indexed.length - 1; k > 0; k--) {
        const j = Math.floor(Math.random() * (k + 1));
        const tmp = indexed[k];
        indexed[k] = indexed[j];
        indexed[j] = tmp;
      }
      const options: [string, string, string, string] = [
        indexed[0].text,
        indexed[1].text,
        indexed[2].text,
        indexed[3].text,
      ];
      const correctIndex = indexed.findIndex((x) => x.isCorrect) as 0 | 1 | 2 | 3;

      const mode =
        raw.mode === 'REMOVE_WRONG' &&
        (category === 'Actors' ||
          category === 'Movies' ||
          category === 'Instructors' ||
          category === 'Fun Facts')
          ? 'REMOVE_WRONG'
          : 'SELECT_RIGHT';

      const built: QuizQuestion = {
        id,
        category,
        difficulty,
        mode,
        prompt,
        options,
        correctIndex,
        fact,
      };

      if (
        category === 'Guess the Movie' ||
        category === 'Picture this' ||
        category === 'Posterchild'
      ) {
        const safeImg = sanitizeSafeUrl(raw.imageUrl);
        if ((category === 'Picture this' || category === 'Posterchild') && !safeImg) {
          continue;
        }
        if (safeImg) {
          built.media = {
            type: 'picture',
            imageUrl: safeImg,
            imageAlt:
              category === 'Posterchild'
                ? 'Custom textless movie poster'
                : category === 'Picture this'
                  ? 'Custom famous movie scene still'
                  : 'Custom movie still clue',
          };
        }
      } else if (category === 'Finish this Quote' && raw.quoteData) {
        const before = cleanText(raw.quoteData.before, 200);
        const after = cleanText(raw.quoteData.after, 200);
        const movie = cleanText(raw.quoteData.movie, 100);
        if (!movie || (!before && !after)) continue;
        built.quoteData = {
          before,
          after,
          movie,
          character: cleanText(raw.quoteData.character, 60) || undefined,
          year:
            typeof raw.quoteData.year === 'number' &&
            raw.quoteData.year >= 1880 &&
            raw.quoteData.year <= 2100
              ? Math.floor(raw.quoteData.year)
              : undefined,
        };
      } else if (category === 'Exempt from the Script' && raw.scriptData) {
        const linesRaw = Array.isArray(raw.scriptData.lines)
          ? raw.scriptData.lines.slice(0, 12)
          : [];
        const lines: ScriptLine[] = linesRaw
          .map((l) => ({
            kind: VALID_SCRIPT_KINDS.has(l?.kind as ScriptLine['kind'])
              ? (l.kind as ScriptLine['kind'])
              : 'dialogue',
            text: cleanText(l?.text, 240),
          }))
          .filter((l) => Boolean(l.text));
        if (lines.length === 0) continue;
        built.scriptData = {
          lines,
          writer: cleanText(raw.scriptData.writer, 100) || undefined,
          year:
            typeof raw.scriptData.year === 'number' &&
            raw.scriptData.year >= 1880 &&
            raw.scriptData.year <= 2100
              ? Math.floor(raw.scriptData.year)
              : undefined,
        };
      } else if (category === 'Plot Summary' && raw.plotSummaryData) {
        const summary = cleanText(raw.plotSummaryData.summary, 420);
        if (!summary) continue;
        built.plotSummaryData = {
          summary,
          toneLabel: cleanText(raw.plotSummaryData.toneLabel, 60) || undefined,
          year:
            typeof raw.plotSummaryData.year === 'number' &&
            raw.plotSummaryData.year >= 1880 &&
            raw.plotSummaryData.year <= 2100
              ? Math.floor(raw.plotSummaryData.year)
              : undefined,
        };
      }

      results.push(built);
    }

    return results;
  }

  function buildQuizDeck(
    questionCount: number,
    customList: QuizQuestion[],
    difficulty: QuizDifficulty
  ): QuizQuestion[] {
    if (customList.length === 0) {
      return sampleQuizQuestions(questionCount, difficulty);
    }
    const shuffledCustom = [...customList];
    for (let i = shuffledCustom.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = shuffledCustom[i];
      shuffledCustom[i] = shuffledCustom[j];
      shuffledCustom[j] = tmp;
    }
    const chosenCustom = shuffledCustom.slice(0, questionCount);
    const remainingCount = Math.max(0, questionCount - chosenCustom.length);
    const builtInFill =
      remainingCount > 0 ? sampleQuizQuestions(remainingCount, difficulty) : [];
    const deck = [...chosenCustom, ...builtInFill];

    // Shuffle combined deck so custom questions blend naturally across the game
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = deck[i];
      deck[i] = deck[j];
      deck[j] = tmp;
    }

    // Keep sound-clip, drag-to-order, actor-matching, multi-select, and dual-guess questions off Quick Round slots (10, 20, ...)
    for (let i = 0; i < deck.length; i++) {
      const unsuitable =
        deck[i].media?.type === 'sound' ||
        deck[i].mode === 'ORDER_ITEMS' ||
        deck[i].mode === 'MATCH_ACTOR_MOVIE' ||
        deck[i].mode === 'MULTI_SELECT_CHARACTERS' ||
        deck[i].mode === 'GUESS_CHARACTER_MOVIE';
      if ((i + 1) % 10 === 0 && unsuitable) {
        const swapIdx = deck.findIndex(
          (q, idx) =>
            (idx + 1) % 10 !== 0 &&
            q.media?.type !== 'sound' &&
            q.mode !== 'ORDER_ITEMS' &&
            q.mode !== 'MATCH_ACTOR_MOVIE' &&
            q.mode !== 'MULTI_SELECT_CHARACTERS' &&
            q.mode !== 'GUESS_CHARACTER_MOVIE'
        );
        if (swapIdx !== -1) {
          const tmp = deck[i];
          deck[i] = deck[swapIdx];
          deck[swapIdx] = tmp;
        }
      }
    }

    return deck;
  }

  // Lightweight per-IP sliding window rate limiter for quiz creation
  const createQuizRateMap = new Map<string, number[]>();

  // REST API: Create Quiz
  app.post('/api/quizzes', (req, res) => {
    const now = Date.now();
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    const recent = (createQuizRateMap.get(clientIp) || []).filter(
      (ts) => now - ts < CREATE_RATE_WINDOW_MS
    );
    if (recent.length >= CREATE_RATE_MAX_PER_IP) {
      res.status(429).json({
        error: 'Too many quizzes created recently. Please wait a moment and try again.',
      });
      return;
    }
    recent.push(now);
    createQuizRateMap.set(clientIp, recent);

    if (rooms.size >= MAX_ACTIVE_ROOMS) {
      // Evict the oldest finished room with no active sockets before rejecting
      let evicted = false;
      let oldestCode: string | null = null;
      let oldestActivity = Infinity;
      for (const [code, existingRoom] of rooms.entries()) {
        if (existingRoom.status === 'FINISHED' && existingRoom.lastActivityAt < oldestActivity) {
          oldestActivity = existingRoom.lastActivityAt;
          oldestCode = code;
        }
      }
      if (oldestCode) {
        const victim = rooms.get(oldestCode);
        if (victim) clearRoomTimer(victim);
        rooms.delete(oldestCode);
        evicted = true;
      }
      if (!evicted) {
        res.status(503).json({
          error: 'Server is currently at room capacity. Please try again shortly.',
        });
        return;
      }
    }

    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Partial<CreateQuizPayload>;
    const quizName = cleanText(body.quizName, 60) || 'Cinema Trivia Night';
    const questionCount = Math.max(
      2,
      Math.min(200, Math.floor(Number(body.questionCount) || 50))
    );
    const maxParticipants = Math.max(
      2,
      Math.min(50, Math.floor(Number(body.maxParticipants) || 20))
    );
    const timeLimitSeconds = Math.max(
      16,
      Math.min(60, Math.floor(Number(body.timeLimitSeconds) || 20))
    );
    const difficulty: QuizDifficulty = VALID_DIFFICULTIES.has(
      body.difficulty as QuizDifficulty
    )
      ? (body.difficulty as QuizDifficulty)
      : 'Normal';

    const roomCode = generateRoomCode();
    const hostToken = crypto.randomBytes(16).toString('hex');
    const customQuestions = sanitizeCustomQuestions(body.customQuestions);
    const questions = buildQuizDeck(questionCount, customQuestions, difficulty);

    const room: QuizRoom = {
      roomCode,
      hostToken,
      quizName,
      questionCount: questions.length,
      maxParticipants,
      timeLimitSeconds,
      difficulty,
      status: 'LOBBY',
      questions,
      currentQuestionIndex: -1,
      phaseStartedAt: null,
      phaseEndsAt: null,
      timerHandle: null,
      hostSocket: null,
      participants: new Map(),
      lobbyChat: [],
      lobbyGame: createInitialLobbyGame(),
      currentQuestionNeutralized: false,
      neutralizedQuestionIndices: new Set(),
      raceRankBaseline: null,
      raceScoreBaseline: new Map(),
      createdAt: Date.now(),
      lastActivityAt: Date.now(),
    };

    rooms.set(roomCode, room);

    // Pre-warm actor portraits for this room's deck in the background
    prewarmRoomPortraits(questions);

    res.status(201).json({
      roomCode,
      hostToken,
      state: buildRoomState(room),
    });
  });

  // REST API: Check Quiz Room Info
  app.get('/api/quizzes/:code', (req, res) => {
    const code = (req.params.code || '').trim().toUpperCase();
    const room = rooms.get(code);
    if (!room) {
      res.status(404).json({ error: 'Quiz room not found. Check the code or link.' });
      return;
    }
    res.json({
      roomCode: room.roomCode,
      quizName: room.quizName,
      questionCount: room.questionCount,
      maxParticipants: room.maxParticipants,
      participantCount: room.participants.size,
      timeLimitSeconds: room.timeLimitSeconds,
      difficulty: room.difficulty,
      status: room.status,
    });
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({
    server,
    path: '/ws',
    maxPayload: MAX_WS_PAYLOAD_BYTES,
  });
  const aliveSockets = new WeakSet<WebSocket>();

  // 30s WebSocket heartbeat keeps connections alive behind cloud proxies and drops stale sockets
  const wsHeartbeatInterval = setInterval(() => {
    for (const client of wss.clients) {
      if (!aliveSockets.has(client)) {
        client.terminate();
        continue;
      }
      aliveSockets.delete(client);
      if (client.readyState === WebSocket.OPEN) {
        client.ping();
      }
    }
  }, 30_000);
  wsHeartbeatInterval.unref();

  // Periodically evict finished or abandoned rooms so long-running deployments stay lean
  const FINISHED_ROOM_TTL_MS = 60 * 60 * 1000; // 1 hour after last activity
  const ABANDONED_ROOM_TTL_MS = 4 * 60 * 60 * 1000; // 4 hours after last activity
  const roomCleanupInterval = setInterval(() => {
    const now = Date.now();
    for (const [code, room] of rooms.entries()) {
      const hasOpenHost =
        room.hostSocket !== null && room.hostSocket.readyState === WebSocket.OPEN;
      let hasOpenParticipant = false;
      for (const p of room.participants.values()) {
        if (p.socket !== null && p.socket.readyState === WebSocket.OPEN) {
          hasOpenParticipant = true;
          break;
        }
      }
      if (hasOpenHost || hasOpenParticipant) continue;

      const idleMs = now - room.lastActivityAt;
      if (
        (room.status === 'FINISHED' && idleMs > FINISHED_ROOM_TTL_MS) ||
        idleMs > ABANDONED_ROOM_TTL_MS
      ) {
        clearRoomTimer(room);
        stopLobbyGame(room);
        rooms.delete(code);
      }
    }
    // Prune stale rate-limiter buckets
    for (const [ip, timestamps] of createQuizRateMap.entries()) {
      const fresh = timestamps.filter((ts) => now - ts < CREATE_RATE_WINDOW_MS);
      if (fresh.length === 0) createQuizRateMap.delete(ip);
      else createQuizRateMap.set(ip, fresh);
    }
  }, 10 * 60 * 1000);
  roomCleanupInterval.unref();

  wss.on('connection', (ws) => {
    aliveSockets.add(ws);
    ws.on('pong', () => {
      aliveSockets.add(ws);
    });

    let boundRoomCode: string | null = null;
    let boundRole: 'host' | 'player' | null = null;
    let boundParticipantId: string | null = null;
    const recentMsgTimestamps: number[] = [];
    const recentMoveTimestamps: number[] = [];

    ws.on('message', (raw) => {
      const nowTs = Date.now();

      let msg: Record<string, unknown>;
      try {
        const parsed = JSON.parse(raw.toString());
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          throw new Error('Expected JSON object');
        }
        msg = parsed as Record<string, unknown>;
      } catch {
        while (
          recentMsgTimestamps.length > 0 &&
          nowTs - recentMsgTimestamps[0] > WS_MSG_WINDOW_MS
        ) {
          recentMsgTimestamps.shift();
        }
        recentMsgTimestamps.push(nowTs);
        if (recentMsgTimestamps.length >= WS_MSG_MAX_PER_WINDOW) {
          safeSend(ws, { type: 'error', message: 'Too many requests. Please slow down.' });
          return;
        }
        safeSend(ws, { type: 'error', message: 'Invalid message format.' });
        return;
      }

      const type = String(msg.type || '');

      // Dedicated lightweight rate bucket for smooth 20Hz lobby mini-game avatar dragging
      if (type === 'lobby_game:move') {
        while (
          recentMoveTimestamps.length > 0 &&
          nowTs - recentMoveTimestamps[0] > LOBBY_MOVE_WINDOW_MS
        ) {
          recentMoveTimestamps.shift();
        }
        if (recentMoveTimestamps.length >= LOBBY_MOVE_MAX_PER_WINDOW) {
          return;
        }
        recentMoveTimestamps.push(nowTs);
      } else {
        while (
          recentMsgTimestamps.length > 0 &&
          nowTs - recentMsgTimestamps[0] > WS_MSG_WINDOW_MS
        ) {
          recentMsgTimestamps.shift();
        }
        if (recentMsgTimestamps.length >= WS_MSG_MAX_PER_WINDOW) {
          safeSend(ws, { type: 'error', message: 'Too many requests. Please slow down.' });
          return;
        }
        recentMsgTimestamps.push(nowTs);
      }

      const code = String(msg.roomCode || '').trim().toUpperCase();
      const room = rooms.get(code);

      if (!room) {
        safeSend(ws, { type: 'error', message: 'Quiz room not found.' });
        return;
      }

      const resolveBoundPlayer = (): InternalParticipant | null => {
        if (boundRole !== 'player' || boundRoomCode !== room.roomCode || !boundParticipantId) {
          return null;
        }
        const p = room.participants.get(boundParticipantId);
        if (!p || p.socket !== ws) return null;
        return p;
      };

      if (type === 'lobby_game:move') {
        if (room.status !== 'LOBBY' || room.lobbyGame.phase !== 'PLAYING') return;
        const participant = resolveBoundPlayer();
        if (!participant) return;
        const gamePlayer = room.lobbyGame.players.get(participant.id);
        if (!gamePlayer || !gamePlayer.alive) return;
        const nextX = Number(msg.x);
        const nextY = Number(msg.y);
        if (!Number.isFinite(nextX) || !Number.isFinite(nextY)) return;
        const pad = LOBBY_PLAYER_RADIUS + 8;
        gamePlayer.x = clampLobbyCoord(nextX, pad, LOBBY_ARENA_W - pad);
        gamePlayer.y = clampLobbyCoord(nextY, pad, LOBBY_ARENA_H - pad);
        room.lastActivityAt = nowTs;
        return;
      }

      if (type === 'host:connect') {
        if (!tokensMatch(msg.hostToken, room.hostToken)) {
          safeSend(ws, { type: 'error', message: 'Invalid Quiz Master credentials.' });
          return;
        }
        room.hostSocket = ws;
        boundRoomCode = room.roomCode;
        boundRole = 'host';
        broadcastRoomState(room);
        if (room.status === 'LOBBY') {
          ensureLobbyGameRunning(room);
          safeSend(ws, { type: 'lobby_game:state', game: buildLobbyGameState(room) });
        }
        return;
      }

      if (type === 'host:start_next') {
        if (!tokensMatch(msg.hostToken, room.hostToken)) {
          safeSend(ws, { type: 'error', message: 'Unauthorized.' });
          return;
        }
        if (room.status === 'LOBBY') {
          startKickoffPhase(room);
        } else if (room.status === 'KICKOFF') {
          startCountdownForQuestion(room, 0);
        } else if (room.status === 'REVEAL') {
          const completedCount = room.currentQuestionIndex + 1;
          const nextIdx = completedCount;
          if (nextIdx >= room.questions.length) {
            clearRoomTimer(room);
            room.status = 'FINISHED';
            room.phaseEndsAt = null;
            broadcastRoomState(room);
          } else if (completedCount % 5 === 0) {
            // Every 5 questions (when more remain), pause on Race Status until Host advances
            clearRoomTimer(room);
            room.status = 'STATUS';
            room.phaseStartedAt = Date.now();
            room.phaseEndsAt = null;
            broadcastRoomState(room);
          } else {
            // Capture an early-block rank baseline after Q2 so the first checkpoint (Q5) shows true momentum
            if (completedCount === 2 && !room.raceRankBaseline) {
              captureRaceRankBaseline(room, 2);
            }
            startCountdownForQuestion(room, nextIdx);
          }
        } else if (room.status === 'STATUS') {
          const completedCount = room.currentQuestionIndex + 1;
          // Snapshot this checkpoint's ranks & scores as the baseline for the next 5-question checkpoint
          captureRaceRankBaseline(room, completedCount);
          captureRaceScoreBaseline(room);
          const nextIdx = completedCount;
          if (nextIdx >= room.questions.length) {
            clearRoomTimer(room);
            room.status = 'FINISHED';
            room.phaseEndsAt = null;
            broadcastRoomState(room);
          } else {
            startCountdownForQuestion(room, nextIdx);
          }
        }
        return;
      }

      if (type === 'host:reveal_now') {
        if (!tokensMatch(msg.hostToken, room.hostToken)) {
          safeSend(ws, { type: 'error', message: 'Unauthorized.' });
          return;
        }
        if (room.status === 'QUESTION') {
          finishQuestionAndReveal(room);
        }
        return;
      }

      if (type === 'host:neutralize_question') {
        if (!tokensMatch(msg.hostToken, room.hostToken)) {
          safeSend(ws, { type: 'error', message: 'Unauthorized.' });
          return;
        }
        if (
          (room.status === 'REVEAL' || room.status === 'QUESTION') &&
          !room.currentQuestionNeutralized
        ) {
          if (room.status === 'QUESTION') {
            clearRoomTimer(room);
            room.status = 'REVEAL';
            room.phaseStartedAt = Date.now();
            room.phaseEndsAt = null;
          }
          for (const p of room.participants.values()) {
            p.postQuestionSnapshot = {
              score: p.score,
              correctCount: p.correctCount,
              streak: p.streak,
              lastPointsEarned: p.lastPointsEarned,
              lastAccuracyPoints: p.lastAccuracyPoints,
              lastSpeedBonus: p.lastSpeedBonus,
              lastWasCorrect: p.lastWasCorrect,
              lastOrderMatches: p.lastOrderMatches,
              lastMatchCount: p.lastMatchCount,
              lastCharacterExactMatches: p.lastCharacterExactMatches,
              lastCharacterMovieHits: p.lastCharacterMovieHits,
            };
            p.score = p.preQuestionScore;
            p.correctCount = p.preQuestionCorrectCount;
            p.streak = p.preQuestionStreak;
            p.lastPointsEarned = 0;
            p.lastAccuracyPoints = 0;
            p.lastSpeedBonus = 0;
            p.lastWasCorrect = null;
            p.lastOrderMatches = null;
            p.lastMatchCount = null;
            p.lastCharacterExactMatches = null;
            p.lastCharacterMovieHits = null;
            p.hasAnswered = true;
          }
          room.currentQuestionNeutralized = true;
          room.neutralizedQuestionIndices.add(room.currentQuestionIndex);
          broadcastRoomState(room);
        }
        return;
      }

      if (type === 'host:restore_question') {
        if (!tokensMatch(msg.hostToken, room.hostToken)) {
          safeSend(ws, { type: 'error', message: 'Unauthorized.' });
          return;
        }
        if (room.status === 'REVEAL' && room.currentQuestionNeutralized) {
          for (const p of room.participants.values()) {
            if (p.postQuestionSnapshot) {
              p.score = p.postQuestionSnapshot.score;
              p.correctCount = p.postQuestionSnapshot.correctCount;
              p.streak = p.postQuestionSnapshot.streak;
              p.lastPointsEarned = p.postQuestionSnapshot.lastPointsEarned;
              p.lastAccuracyPoints = p.postQuestionSnapshot.lastAccuracyPoints;
              p.lastSpeedBonus = p.postQuestionSnapshot.lastSpeedBonus;
              p.lastWasCorrect = p.postQuestionSnapshot.lastWasCorrect;
              p.lastOrderMatches = p.postQuestionSnapshot.lastOrderMatches;
              p.lastMatchCount = p.postQuestionSnapshot.lastMatchCount;
              p.lastCharacterExactMatches =
                p.postQuestionSnapshot.lastCharacterExactMatches;
              p.lastCharacterMovieHits =
                p.postQuestionSnapshot.lastCharacterMovieHits;
              p.postQuestionSnapshot = null;
            }
          }
          room.currentQuestionNeutralized = false;
          room.neutralizedQuestionIndices.delete(room.currentQuestionIndex);
          broadcastRoomState(room);
        }
        return;
      }

      if (type === 'chat:send') {
        if (room.status !== 'LOBBY') return;
        const text = String(msg.text || '')
          .replace(/\s+/g, ' ')
          .trim()
          .slice(0, 240);
        if (!text) return;

        let chatMessage: LobbyChatMessage | null = null;

        if (
          boundRole === 'host' &&
          boundRoomCode === room.roomCode &&
          tokensMatch(msg.hostToken, room.hostToken)
        ) {
          chatMessage = {
            id: crypto.randomBytes(6).toString('hex'),
            senderName: 'Quiz Master',
            senderRole: 'host',
            text,
            timestamp: Date.now(),
          };
        } else {
          const participant = resolveBoundPlayer();
          if (participant) {
            chatMessage = {
              id: crypto.randomBytes(6).toString('hex'),
              senderName: participant.name,
              senderRole: 'player',
              avatarId: participant.avatarId,
              text,
              timestamp: Date.now(),
            };
          }
        }

        if (!chatMessage) return;

        room.lobbyChat.push(chatMessage);
        if (room.lobbyChat.length > MAX_LOBBY_CHAT_MESSAGES) {
          room.lobbyChat.splice(0, room.lobbyChat.length - MAX_LOBBY_CHAT_MESSAGES);
        }
        broadcastChatMessage(room, chatMessage);
        return;
      }

      if (type === 'player:join') {
        const incomingId = typeof msg.participantId === 'string' ? msg.participantId : '';
        const incomingReconnectToken =
          typeof msg.reconnectToken === 'string' ? msg.reconnectToken : '';
        const name = cleanText(msg.name, 28);
        const rawAvatarId = String(msg.avatarId || 'popcorn-monster');
        const avatarId = VALID_AVATAR_IDS.has(rawAvatarId)
          ? rawAvatarId
          : 'popcorn-monster';

        if (incomingId && room.participants.has(incomingId)) {
          const existing = room.participants.get(incomingId)!;
          if (!tokensMatch(incomingReconnectToken, existing.reconnectToken)) {
            safeSend(ws, {
              type: 'error',
              message: 'Could not verify your seat token. Please rejoin with your name.',
            });
            return;
          }
          existing.socket = ws;
          existing.connected = true;
          if (name) existing.name = name;
          existing.avatarId = avatarId;
          boundRoomCode = room.roomCode;
          boundRole = 'player';
          boundParticipantId = existing.id;

          safeSend(ws, {
            type: 'player:joined',
            participantId: existing.id,
            reconnectToken: existing.reconnectToken,
            eliminatedIndices: existing.eliminatedIndices,
            selectedIndex: existing.selectedIndex,
            submittedOrder: existing.submittedOrder,
            submittedMatches: existing.submittedMatches,
            submittedCharacters: existing.submittedCharacters,
            submittedCharacterIndex: existing.submittedCharacterIndex,
            submittedMovieIndex: existing.submittedMovieIndex,
            state: buildRoomState(room),
          });
          broadcastRoomState(room);
          if (room.status === 'LOBBY') {
            syncLobbyGameParticipant(room, existing);
            ensureLobbyGameRunning(room);
            broadcastLobbyGameState(room);
          }
          return;
        }

        if (!name) {
          safeSend(ws, { type: 'error', message: 'Please enter a display name.' });
          return;
        }

        if (room.participants.size >= room.maxParticipants) {
          safeSend(ws, {
            type: 'error',
            message: `This quiz room is full (${room.maxParticipants} max participants).`,
          });
          return;
        }

        if (room.status === 'FINISHED') {
          safeSend(ws, {
            type: 'error',
            message: 'This quiz has already finished.',
          });
          return;
        }

        const participantId = crypto.randomBytes(8).toString('hex');
        const reconnectToken = crypto.randomBytes(16).toString('hex');
        const participant: InternalParticipant = {
          id: participantId,
          reconnectToken,
          name,
          avatarId,
          score: 0,
          correctCount: 0,
          streak: 0,
          connected: true,
          socket: ws,
          hasAnswered: room.status === 'REVEAL' || room.status === 'STATUS',
          eliminatedIndices: [],
          selectedIndex: null,
          submittedOrder: null,
          lastOrderMatches: null,
          submittedMatches: null,
          lastMatchCount: null,
          submittedCharacters: null,
          lastCharacterExactMatches: null,
          submittedCharacterIndex: null,
          submittedMovieIndex: null,
          lastCharacterMovieHits: null,
          answeredAtMs: null,
          lastPointsEarned: 0,
          lastAccuracyPoints: 0,
          lastSpeedBonus: 0,
          lastWasCorrect: null,
          preQuestionScore: 0,
          preQuestionCorrectCount: 0,
          preQuestionStreak: 0,
          preQuestionRank: null,
          postQuestionSnapshot: null,
        };

        room.participants.set(participantId, participant);
        boundRoomCode = room.roomCode;
        boundRole = 'player';
        boundParticipantId = participantId;

        safeSend(ws, {
          type: 'player:joined',
          participantId,
          reconnectToken,
          eliminatedIndices: [],
          selectedIndex: null,
          submittedOrder: null,
          submittedMatches: null,
          submittedCharacters: null,
          submittedCharacterIndex: null,
          submittedMovieIndex: null,
          state: buildRoomState(room),
        });
        broadcastRoomState(room);
        if (room.status === 'LOBBY') {
          syncLobbyGameParticipant(room, participant);
          ensureLobbyGameRunning(room);
          broadcastLobbyGameState(room);
        }
        return;
      }

      if (type === 'player:submit_select') {
        const optionIndex = Number(msg.optionIndex);
        const participant = resolveBoundPlayer();
        if (!participant || room.status !== 'QUESTION' || participant.hasAnswered) return;

        const q = room.questions[room.currentQuestionIndex];
        if (!q || q.mode !== 'SELECT_RIGHT') return;
        if (!Number.isInteger(optionIndex) || optionIndex < 0 || optionIndex > 3) return;

        const now = Date.now();
        participant.selectedIndex = optionIndex;

        if (optionIndex === q.correctIndex) {
          awardCorrect(room, participant, now);
        } else {
          markWrong(participant, now);
        }

        broadcastRoomState(room);
        checkAllConnectedAnswered(room);
        return;
      }

      if (type === 'player:submit_order') {
        const rawOrder = Array.isArray(msg.order) ? msg.order : null;
        const participant = resolveBoundPlayer();
        if (!participant || room.status !== 'QUESTION' || participant.hasAnswered) return;

        const q = room.questions[room.currentQuestionIndex];
        const correctOrder = q?.orderData?.correctOrder;
        if (!q || q.mode !== 'ORDER_ITEMS' || !correctOrder) return;
        if (!rawOrder || rawOrder.length !== 4) return;

        const order = rawOrder.map((v) => Number(v));
        const validPermutation =
          order.every((v) => Number.isInteger(v) && v >= 0 && v <= 3) &&
          new Set(order).size === 4;
        if (!validPermutation) return;

        const now = Date.now();
        participant.submittedOrder = order;
        let matches = 0;
        for (let slot = 0; slot < 4; slot++) {
          if (order[slot] === correctOrder[slot]) {
            matches += 1;
          }
        }
        participant.lastOrderMatches = matches;

        if (matches === 4) {
          awardCorrect(room, participant, now);
        } else if (matches >= 2) {
          const multiplier = getRoundPointMultiplier(
            room.currentQuestionIndex,
            room.questions.length
          );
          const partial = matches * PARTIAL_ORDER_SLOT_POINTS * multiplier;
          participant.score += partial;
          participant.streak = 0;
          participant.lastPointsEarned = partial;
          participant.lastAccuracyPoints = partial;
          participant.lastSpeedBonus = 0;
          participant.lastWasCorrect = false;
          participant.hasAnswered = true;
          participant.answeredAtMs = now;
        } else {
          markWrong(participant, now);
        }

        broadcastRoomState(room);
        checkAllConnectedAnswered(room);
        return;
      }

      if (type === 'player:submit_matches') {
        const rawMatches = Array.isArray(msg.matches) ? msg.matches : null;
        const participant = resolveBoundPlayer();
        if (!participant || room.status !== 'QUESTION' || participant.hasAnswered) return;

        const q = room.questions[room.currentQuestionIndex];
        const correctMatches = q?.matchData?.correctMatches;
        if (!q || q.mode !== 'MATCH_ACTOR_MOVIE' || !correctMatches) return;
        if (!rawMatches || rawMatches.length !== 4) return;

        const matches = rawMatches.map((v) => Number(v));
        const validPermutation =
          matches.every((v) => Number.isInteger(v) && v >= 0 && v <= 3) &&
          new Set(matches).size === 4;
        if (!validPermutation) return;

        const now = Date.now();
        participant.submittedMatches = matches;
        let matchCount = 0;
        for (let movieIdx = 0; movieIdx < 4; movieIdx++) {
          if (matches[movieIdx] === correctMatches[movieIdx]) {
            matchCount += 1;
          }
        }
        participant.lastMatchCount = matchCount;

        if (matchCount === 4) {
          awardCorrect(room, participant, now);
        } else if (matchCount >= 2) {
          const multiplier = getRoundPointMultiplier(
            room.currentQuestionIndex,
            room.questions.length
          );
          const partial = matchCount * PARTIAL_ORDER_SLOT_POINTS * multiplier;
          participant.score += partial;
          participant.streak = 0;
          participant.lastPointsEarned = partial;
          participant.lastAccuracyPoints = partial;
          participant.lastSpeedBonus = 0;
          participant.lastWasCorrect = false;
          participant.hasAnswered = true;
          participant.answeredAtMs = now;
        } else {
          markWrong(participant, now);
        }

        broadcastRoomState(room);
        checkAllConnectedAnswered(room);
        return;
      }

      if (type === 'player:submit_characters') {
        const rawSelected = Array.isArray(msg.selectedIndices) ? msg.selectedIndices : null;
        const participant = resolveBoundPlayer();
        if (!participant || room.status !== 'QUESTION' || participant.hasAnswered) return;

        const q = room.questions[room.currentQuestionIndex];
        const correctIndices = q?.inCharacterData?.correctIndices;
        if (!q || q.mode !== 'MULTI_SELECT_CHARACTERS' || !correctIndices) return;
        if (!rawSelected || rawSelected.length < 1 || rawSelected.length > 4) return;

        const selected = Array.from(
          new Set(
            rawSelected
              .map((v) => Number(v))
              .filter((v) => Number.isInteger(v) && v >= 0 && v <= 3)
          )
        ).sort((a, b) => a - b);
        if (selected.length < 1 || selected.length > 4) return;

        const now = Date.now();
        participant.submittedCharacters = selected;

        const selectedSet = new Set(selected);
        const correctSet = new Set(correctIndices);
        let rightDecisions = 0;
        for (let idx = 0; idx < 4; idx++) {
          if (selectedSet.has(idx) === correctSet.has(idx)) {
            rightDecisions += 1;
          }
        }
        participant.lastCharacterExactMatches = rightDecisions;

        if (rightDecisions === 4) {
          awardCorrect(room, participant, now);
        } else if (rightDecisions === 3) {
          const multiplier = getRoundPointMultiplier(
            room.currentQuestionIndex,
            room.questions.length
          );
          const partial = 3 * PARTIAL_ORDER_SLOT_POINTS * multiplier;
          participant.score += partial;
          participant.streak = 0;
          participant.lastPointsEarned = partial;
          participant.lastAccuracyPoints = partial;
          participant.lastSpeedBonus = 0;
          participant.lastWasCorrect = false;
          participant.hasAnswered = true;
          participant.answeredAtMs = now;
        } else {
          markWrong(participant, now);
        }

        broadcastRoomState(room);
        checkAllConnectedAnswered(room);
        return;
      }

      if (type === 'player:submit_character_movie') {
        const characterIndex = Number(msg.characterIndex);
        const movieIndex = Number(msg.movieIndex);
        const participant = resolveBoundPlayer();
        if (!participant || room.status !== 'QUESTION' || participant.hasAnswered) return;

        const q = room.questions[room.currentQuestionIndex];
        const correctMovieIndex = q?.characterMovieData?.correctMovieIndex;
        if (!q || q.mode !== 'GUESS_CHARACTER_MOVIE' || typeof correctMovieIndex !== 'number') {
          return;
        }
        if (
          !Number.isInteger(characterIndex) ||
          characterIndex < 0 ||
          characterIndex > 3 ||
          !Number.isInteger(movieIndex) ||
          movieIndex < 0 ||
          movieIndex > 3
        ) {
          return;
        }

        const now = Date.now();
        participant.submittedCharacterIndex = characterIndex;
        participant.submittedMovieIndex = movieIndex;
        participant.selectedIndex = characterIndex;

        const hits =
          (characterIndex === q.correctIndex ? 1 : 0) +
          (movieIndex === correctMovieIndex ? 1 : 0);
        participant.lastCharacterMovieHits = hits;

        if (hits === 2) {
          awardCorrect(room, participant, now);
        } else if (hits === 1) {
          const multiplier = getRoundPointMultiplier(
            room.currentQuestionIndex,
            room.questions.length
          );
          const partial = Math.round(ACCURACY_BASE_POINTS * 0.5) * multiplier;
          participant.score += partial;
          participant.streak = 0;
          participant.lastPointsEarned = partial;
          participant.lastAccuracyPoints = partial;
          participant.lastSpeedBonus = 0;
          participant.lastWasCorrect = false;
          participant.hasAnswered = true;
          participant.answeredAtMs = now;
        } else {
          markWrong(participant, now);
        }

        broadcastRoomState(room);
        checkAllConnectedAnswered(room);
        return;
      }

      if (type === 'player:eliminate_option') {
        const optionIndex = Number(msg.optionIndex);
        const participant = resolveBoundPlayer();
        if (!participant || room.status !== 'QUESTION' || participant.hasAnswered) return;

        const q = room.questions[room.currentQuestionIndex];
        if (!q || q.mode !== 'REMOVE_WRONG') return;
        if (!Number.isInteger(optionIndex) || optionIndex < 0 || optionIndex > 3) return;
        if (participant.eliminatedIndices.includes(optionIndex)) return;

        const now = Date.now();
        if (optionIndex === q.correctIndex) {
          // Player accidentally eliminated the correct answer
          participant.selectedIndex = optionIndex;
          markWrong(participant, now);
          safeSend(ws, {
            type: 'player:eliminated',
            eliminatedIndices: participant.eliminatedIndices,
            locked: true,
            wasMistake: true,
          });
          broadcastRoomState(room);
          checkAllConnectedAnswered(room);
          return;
        }

        // Valid elimination of a wrong answer
        participant.eliminatedIndices.push(optionIndex);

        if (participant.eliminatedIndices.length === 3) {
          // All 3 wrong answers eliminated — remaining option is the correct answer!
          participant.selectedIndex = q.correctIndex;
          awardCorrect(room, participant, now);
          safeSend(ws, {
            type: 'player:eliminated',
            eliminatedIndices: participant.eliminatedIndices,
            locked: true,
            wasMistake: false,
          });
          broadcastRoomState(room);
          checkAllConnectedAnswered(room);
          return;
        }

        safeSend(ws, {
          type: 'player:eliminated',
          eliminatedIndices: participant.eliminatedIndices,
          locked: false,
          wasMistake: false,
        });
        broadcastRoomState(room);
        return;
      }
    });

    ws.on('close', () => {
      if (!boundRoomCode) return;
      const room = rooms.get(boundRoomCode);
      if (!room) return;

      if (boundRole === 'host' && room.hostSocket === ws) {
        room.hostSocket = null;
        broadcastRoomState(room);
      } else if (boundRole === 'player' && boundParticipantId) {
        const p = room.participants.get(boundParticipantId);
        if (p && p.socket === ws) {
          p.connected = false;
          p.socket = null;
          if (room.status === 'LOBBY') {
            syncLobbyGameParticipant(room, p);
          }
          broadcastRoomState(room);
          checkAllConnectedAnswered(room);
        }
      }
    });
  });

  let viteServer: Awaited<ReturnType<typeof createViteServer>> | null = null;

  if (process.env.NODE_ENV !== 'production') {
    viteServer = await createViteServer({
      server: {
        middlewareMode: true,
        ws: false,
        hmr: false,
        allowedHosts: true,
        watch: process.env.DISABLE_HMR === 'true' ? null : undefined,
      },
      appType: 'spa',
    });
    app.use(viteServer.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(
      '/assets',
      express.static(path.join(distPath, 'assets'), {
        maxAge: '1y',
        immutable: true,
      })
    );
    app.use(
      '/src/assets',
      express.static(path.join(distPath, 'src/assets'), {
        maxAge: '7d',
      })
    );
    app.use(
      express.static(distPath, {
        maxAge: '1h',
        setHeaders(res, filePath) {
          if (filePath.endsWith('.html')) {
            res.setHeader('Cache-Control', 'no-cache');
          }
        },
      })
    );
    app.get('*', (_req, res) => {
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  wss.on('error', (err) => {
    if ((err as NodeJS.ErrnoException).code === 'EADDRINUSE') {
      return;
    }
    console.error('WebSocket server error:', err);
  });

  let listenAttempts = 0;
  const MAX_LISTEN_ATTEMPTS = 6;

  server.on('error', (err: NodeJS.ErrnoException) => {
    if (err.code === 'EADDRINUSE' && listenAttempts < MAX_LISTEN_ATTEMPTS) {
      listenAttempts += 1;
      setTimeout(() => {
        server.listen(PORT);
      }, 300);
      return;
    }
    console.error('HTTP server error:', err);
    process.exit(1);
  });

  server.listen(PORT, () => {
    console.log(`PXMovie server running on http://localhost:${PORT}`);
  });

  let shuttingDown = false;
  const shutdown = () => {
    if (shuttingDown) return;
    shuttingDown = true;
    clearInterval(wsHeartbeatInterval);
    clearInterval(roomCleanupInterval);
    for (const room of rooms.values()) {
      clearRoomTimer(room);
    }
    for (const client of wss.clients) {
      try {
        client.terminate();
      } catch {
        // ignore
      }
    }
    wss.close();
    viteServer?.close().catch(() => {});
    server.close(() => {
      process.exit(0);
    });
    if (typeof server.closeAllConnections === 'function') {
      server.closeAllConnections();
    }
    setTimeout(() => process.exit(0), 250).unref();
  };

  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

bootstrap().catch((err) => {
  console.error('Failed to start PXMovie server:', err);
  process.exit(1);
});
