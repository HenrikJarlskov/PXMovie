export type QuizCategory =
  | 'Actors'
  | 'Movies'
  | 'Instructors'
  | 'Fun Facts'
  | 'Guess the Movie'
  | 'Order these by'
  | 'Finish this Quote'
  | 'Starred in this Movie'
  | 'Exempt from the Script'
  | 'Plot Summary'
  | 'Picture this'
  | 'Role Call'
  | 'In Character'
  | 'Posterchild';

export type QuizDifficulty = 'Easy' | 'Normal' | 'Hard';

export type QuestionMode =
  | 'SELECT_RIGHT'
  | 'REMOVE_WRONG'
  | 'ORDER_ITEMS'
  | 'MATCH_ACTOR_MOVIE'
  | 'MULTI_SELECT_CHARACTERS'
  | 'GUESS_CHARACTER_MOVIE';

type QuestionMediaType = 'picture' | 'clip' | 'sound';

export type OrderCriterion =
  | 'release_year'
  | 'premiere_revenue'
  | 'oscars'
  | 'series_count';

export interface OrderQuestionData {
  criterion: OrderCriterion;
  criterionLabel: string;
  directionLabel: string;
  topLabel: string;
  bottomLabel: string;
  /** Correct top-to-bottom order expressed as indices into `options` (0..3). Only revealed on REVEAL/preview. */
  correctOrder?: [number, number, number, number];
  /** Verified values parallel to `options` (e.g. "1977", "$357.1M", "11 Oscars", "8 movies"). Only revealed on REVEAL/preview. */
  optionValues?: [string, string, string, string];
}

export interface QuoteQuestionData {
  before: string;
  after: string;
  movie: string;
  character?: string;
  year?: number;
}

export interface StarredActorCard {
  actorId: string;
  name: string;
  portraitUrl: string;
  fallbackPalette: [string, string];
  initials: string;
  /** Revealed only on REVEAL / Host preview */
  role?: string;
  movieYear?: number;
}

export interface StarredMatchData {
  /** 4 unique actor/actress portrait cards lined up on the left side (indices 0..3) */
  actors: [StarredActorCard, StarredActorCard, StarredActorCard, StarredActorCard];
  /** 4 movie boxes lined up on the right side (indices 0..3) */
  movies: [string, string, string, string];
  /**
   * Correct pairing: correctMatches[movieIndex] = actorIndex (0..3).
   * Only populated during REVEAL or Host preview/peek.
   */
  correctMatches?: [number, number, number, number];
}

export interface ScriptLine {
  kind: 'heading' | 'action' | 'character' | 'parenthetical' | 'dialogue';
  text: string;
}

export interface ScriptExcerptData {
  lines: ScriptLine[];
  /** Revealed only on REVEAL / Host preview */
  writer?: string;
  year?: number;
}

export interface PlotSummaryData {
  summary: string;
  /** Subtle genre/era cue visible during play */
  toneLabel?: string;
  /** Revealed only on REVEAL / Host preview */
  year?: number;
}

export interface InCharacterData {
  actorId: string;
  actorName: string;
  portraitUrl: string;
  fallbackPalette: [string, string];
  initials: string;
  /** Indices (0..3) of characters actually played by this actor (length 1..4). Revealed only on REVEAL/preview. */
  correctIndices?: number[];
  /** Movie/credits note parallel to `options` (0..3). Revealed only on REVEAL/preview. */
  characterNotes?: [string, string, string, string];
}

export interface CharacterMovieData {
  imageUrl: string;
  imageAlt: string;
  /** 4 distinct movie title options (0..3); character choices live in `options` (0..3). */
  movieOptions: [string, string, string, string];
  /** Correct movie option index (0..3). Revealed only on REVEAL / Host preview. */
  correctMovieIndex?: 0 | 1 | 2 | 3;
  /** Verified theatrical release year revealed on REVEAL / Host preview. */
  year?: number;
}

export interface QuestionMedia {
  type: QuestionMediaType;
  /** Generated 16:9 cinema still URL for type === 'picture' */
  imageUrl?: string;
  imageAlt?: string;
  /** Animated 24fps canvas clip identifier for type === 'clip' */
  clipId?: string;
  /** Short director/scene visual tag shown on clip player */
  clipLabel?: string;
  /** Synthesized iconic movie motif identifier for type === 'sound' */
  soundId?: string;
  /** Subtle non-spoiler audio cue descriptor */
  soundLabel?: string;
  /** Duration in seconds for clip or sound cue */
  durationSec?: number;
}

export interface QuizQuestion {
  id: number;
  category: QuizCategory;
  difficulty: QuizDifficulty;
  mode: QuestionMode;
  prompt: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  fact: string;
  media?: QuestionMedia;
  orderData?: OrderQuestionData;
  quoteData?: QuoteQuestionData;
  matchData?: StarredMatchData;
  scriptData?: ScriptExcerptData;
  plotSummaryData?: PlotSummaryData;
  inCharacterData?: InCharacterData;
  characterMovieData?: CharacterMovieData;
}

export interface SanitizedQuestion {
  id: number;
  index: number;
  total: number;
  category: QuizCategory;
  difficulty: QuizDifficulty;
  mode: QuestionMode;
  prompt: string;
  options: [string, string, string, string];
  isQuickRound: boolean;
  isFinale: boolean;
  finaleQuestionNumber?: number;
  finaleTotalQuestions?: number;
  pointMultiplier: number;
  roundTimeLimitSeconds: number;
  media?: QuestionMedia;
  orderData?: OrderQuestionData;
  quoteData?: QuoteQuestionData;
  matchData?: StarredMatchData;
  scriptData?: ScriptExcerptData;
  plotSummaryData?: PlotSummaryData;
  inCharacterData?: InCharacterData;
  characterMovieData?: CharacterMovieData;
  // Only populated during REVEAL phase or for Quiz Master preview
  correctIndex?: 0 | 1 | 2 | 3;
  fact?: string;
}

export type RoomStatus =
  | 'LOBBY'
  | 'KICKOFF'
  | 'COUNTDOWN'
  | 'READING'
  | 'QUESTION'
  | 'REVEAL'
  | 'STATUS'
  | 'FINISHED';

export interface RaceStatusEntry {
  participantId: string;
  name: string;
  avatarId: string;
  rank: number;
  previousRank: number | null;
  /** Positive means moved up (e.g. +2 = climbed 2 places); negative means slipped down. */
  rankDelta: number;
  score: number;
  /** Points earned during the last 5-question stretch. */
  pointsGained: number;
  correctCount: number;
  streak: number;
  connected: boolean;
}

export interface RaceStatusData {
  checkpointNumber: number;
  afterQuestionNumber: number;
  totalQuestions: number;
  /** Question number that rankDelta is compared against (e.g. Q2 for first checkpoint, Q5/Q10/... thereafter). */
  comparedToQuestion: number;
  entries: RaceStatusEntry[];
  topRisers: RaceStatusEntry[];
  topSlippers: RaceStatusEntry[];
}

export interface ParticipantPublicState {
  id: string;
  name: string;
  avatarId: string;
  score: number;
  correctCount: number;
  streak: number;
  connected: boolean;
  hasAnswered: boolean;
  eliminatedCount: number;
  lastPointsEarned: number;
  lastAccuracyPoints: number;
  lastSpeedBonus: number;
  lastWasCorrect: boolean | null;
  lastAnswerIndex: number | null;
  lastSubmittedOrder?: number[] | null;
  lastOrderMatches?: number | null;
  lastSubmittedMatches?: number[] | null;
  lastMatchCount?: number | null;
  lastSubmittedCharacters?: number[] | null;
  lastCharacterExactMatches?: number | null;
  lastSubmittedCharacterIndex?: number | null;
  lastSubmittedMovieIndex?: number | null;
  lastCharacterMovieHits?: number | null;
  rank: number;
  previousRank: number | null;
  rankDelta: number;
}

export interface OptionDistribution {
  optionIndex: number;
  count: number;
}

export interface LobbyChatMessage {
  id: string;
  senderName: string;
  senderRole: 'host' | 'player';
  avatarId?: string;
  text: string;
  timestamp: number;
}

export type LobbyGamePhase = 'WAITING' | 'PLAYING' | 'WINNER';

export interface LobbyGamePlayer {
  id: string;
  name: string;
  avatarId: string;
  /** Normalized arena coordinates: x in [0..1000], y in [0..560] */
  x: number;
  y: number;
  alive: boolean;
  /** Server timestamp (ms) until which this player has spawn protection */
  shieldUntil: number;
  /** Number of Oscar trophies won in the lobby mini-game */
  oscars: number;
}

export interface LobbyPopcornAsteroid {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  rotation: number;
  spin: number;
  /** Deterministic shape seed for multi-lobe organic popcorn kernel silhouette */
  seed: number;
}

export interface LobbyGameHitEvent {
  id: string;
  participantId: string;
  name: string;
  avatarId: string;
  x: number;
  y: number;
  timestamp: number;
}

export interface LobbyGameWinnerInfo {
  participantId: string;
  name: string;
  avatarId: string;
  oscars: number;
  /** null if solo practice reset or tie */
  isOscarAwarded: boolean;
}

export interface LobbyGameState {
  phase: LobbyGamePhase;
  roundNumber: number;
  serverNow: number;
  arenaWidth: number;
  arenaHeight: number;
  players: LobbyGamePlayer[];
  popcorns: LobbyPopcornAsteroid[];
  winner: LobbyGameWinnerInfo | null;
  restartAt: number | null;
}

export interface RoomPublicState {
  roomCode: string;
  quizName: string;
  questionCount: number;
  maxParticipants: number;
  timeLimitSeconds: number;
  difficulty: QuizDifficulty;
  status: RoomStatus;
  currentQuestionIndex: number;
  phaseEndsAt: number | null;
  serverNow: number;
  participants: ParticipantPublicState[];
  currentQuestion: SanitizedQuestion | null;
  raceStatus: RaceStatusData | null;
  optionDistribution: OptionDistribution[];
  lobbyChat: LobbyChatMessage[];
  hostConnected: boolean;
  currentQuestionNeutralized: boolean;
  neutralizedCount: number;
}

export interface CustomOrderItem {
  label: string;
  value: string;
}

export interface CustomMatchPair {
  actor: string;
  movie: string;
  portraitUrl?: string;
  role?: string;
  year?: number;
}

export interface CustomHostQuestion {
  uid: string;
  createdAt: number;
  enabled: boolean;
  category: QuizCategory;
  difficulty: QuizDifficulty;
  mode: QuestionMode;
  prompt: string;
  /** Used by standard trivia, Guess the Movie, Finish this Quote, Exempt from the Script, Plot Summary */
  options?: [string, string, string, string];
  correctIndex?: 0 | 1 | 2 | 3;
  fact?: string;
  /** Guess the Movie picture clue */
  imageUrl?: string;
  /** Order these by: 4 items entered in their TRUE top-to-bottom order */
  orderCriterion?: OrderCriterion;
  orderDirection?: 'asc' | 'desc';
  orderItems?: [CustomOrderItem, CustomOrderItem, CustomOrderItem, CustomOrderItem];
  /** Finish this Quote */
  quoteData?: QuoteQuestionData;
  /** Exempt from the Script */
  scriptData?: ScriptExcerptData;
  /** Plot Summary */
  plotSummaryData?: PlotSummaryData;
  /** Starred in this Movie: 4 unique Actor <-> Movie pairs */
  matchPairs?: [CustomMatchPair, CustomMatchPair, CustomMatchPair, CustomMatchPair];
  /** Role Call (actor checklist): actor name, optional portrait URL, and 1..4 checked correct character indices */
  inCharacterActorName?: string;
  inCharacterPortraitUrl?: string;
  inCharacterCorrectIndices?: number[];
  inCharacterNotes?: [string, string, string, string];
  /** In Character (portrait dual-guess): 4 movie options, correct movie index, and optional release year */
  characterMovieOptions?: [string, string, string, string];
  characterMovieCorrectIndex?: 0 | 1 | 2 | 3;
  characterMovieYear?: number;
}

export interface CreateQuizPayload {
  quizName: string;
  questionCount: number;
  maxParticipants: number;
  timeLimitSeconds: number;
  difficulty?: QuizDifficulty;
  customQuestions?: CustomHostQuestion[];
}

export interface CreateQuizResponse {
  roomCode: string;
  hostToken: string;
  state: RoomPublicState;
}
