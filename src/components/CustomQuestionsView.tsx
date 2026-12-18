import React, { useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Pencil,
  Play,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type {
  CustomHostQuestion,
  CustomMatchPair,
  CustomOrderItem,
  OrderCriterion,
  QuestionMode,
  QuizCategory,
  QuizDifficulty,
  ScriptLine,
} from '../types/quiz';
import {
  ORDER_CRITERION_META,
  createCustomUid,
  loadCustomQuestions,
  sanitizeClientImageUrl,
  saveCustomQuestions,
} from '../utils/customQuestions';
import { QuoteStage } from './QuoteStage';
import { ScriptExcerptStage } from './ScriptExcerptStage';
import { PlotSummaryStage } from './PlotSummaryStage';

interface CustomQuestionsViewProps {
  onHostWithQuestions: () => void;
  onQuestionsChanged?: (activeCount: number) => void;
}

const QUESTION_TYPES: QuizCategory[] = [
  'Movies',
  'Actors',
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
];

const STANDARD_TRIVIA_CATEGORIES = new Set<QuizCategory>([
  'Movies',
  'Actors',
  'Instructors',
  'Fun Facts',
]);

const DIFFICULTIES: QuizDifficulty[] = ['Easy', 'Normal', 'Hard'];

const SCRIPT_KINDS: Array<{ value: ScriptLine['kind']; label: string }> = [
  { value: 'heading', label: 'Scene Heading' },
  { value: 'action', label: 'Action' },
  { value: 'character', label: 'Character' },
  { value: 'parenthetical', label: 'Parenthetical' },
  { value: 'dialogue', label: 'Dialogue' },
];

const DEFAULT_OPTIONS: [string, string, string, string] = ['', '', '', ''];
const DEFAULT_ORDER_ITEMS: [
  CustomOrderItem,
  CustomOrderItem,
  CustomOrderItem,
  CustomOrderItem,
] = [
  { label: '', value: '' },
  { label: '', value: '' },
  { label: '', value: '' },
  { label: '', value: '' },
];
const DEFAULT_MATCH_PAIRS: [
  CustomMatchPair,
  CustomMatchPair,
  CustomMatchPair,
  CustomMatchPair,
] = [
  { actor: '', movie: '', portraitUrl: '' },
  { actor: '', movie: '', portraitUrl: '' },
  { actor: '', movie: '', portraitUrl: '' },
  { actor: '', movie: '', portraitUrl: '' },
];
const DEFAULT_SCRIPT_LINES: ScriptLine[] = [
  { kind: 'heading', text: 'INT. LOCATION - NIGHT' },
  { kind: 'character', text: 'CHARACTER' },
  { kind: 'dialogue', text: '' },
];

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

export const CustomQuestionsView: React.FC<CustomQuestionsViewProps> = ({
  onHostWithQuestions,
  onQuestionsChanged,
}) => {
  const [savedList, setSavedList] = useState<CustomHostQuestion[]>(() =>
    loadCustomQuestions()
  );
  const [editingUid, setEditingUid] = useState<string | null>(null);

  // Form fields
  const [category, setCategory] = useState<QuizCategory>('Movies');
  const [difficulty, setDifficulty] = useState<QuizDifficulty>('Normal');
  const [standardMode, setStandardMode] = useState<'SELECT_RIGHT' | 'REMOVE_WRONG'>(
    'SELECT_RIGHT'
  );
  const [prompt, setPrompt] = useState('');
  const [options, setOptions] = useState<[string, string, string, string]>([
    ...DEFAULT_OPTIONS,
  ]);
  const [correctIndex, setCorrectIndex] = useState<0 | 1 | 2 | 3>(0);
  const [fact, setFact] = useState('');

  // Guess the Movie image URL
  const [imageUrl, setImageUrl] = useState('');

  // Order these by fields
  const [orderCriterion, setOrderCriterion] = useState<OrderCriterion>('release_year');
  const [orderDirection, setOrderDirection] = useState<'asc' | 'desc'>('asc');
  const [orderItems, setOrderItems] = useState<
    [CustomOrderItem, CustomOrderItem, CustomOrderItem, CustomOrderItem]
  >(DEFAULT_ORDER_ITEMS.map((item) => ({ ...item })) as typeof DEFAULT_ORDER_ITEMS);

  // Finish this Quote fields
  const [quoteBefore, setQuoteBefore] = useState('');
  const [quoteAnswerWord, setQuoteAnswerWord] = useState('');
  const [quoteAfter, setQuoteAfter] = useState('');
  const [quoteDecoys, setQuoteDecoys] = useState<[string, string, string]>(['', '', '']);
  const [quoteMovie, setQuoteMovie] = useState('');
  const [quoteCharacter, setQuoteCharacter] = useState('');
  const [quoteYear, setQuoteYear] = useState('');

  // Exempt from the Script fields
  const [scriptLines, setScriptLines] = useState<ScriptLine[]>(
    DEFAULT_SCRIPT_LINES.map((l) => ({ ...l }))
  );
  const [scriptWriter, setScriptWriter] = useState('');
  const [scriptYear, setScriptYear] = useState('');

  // Plot Summary fields
  const [plotSummary, setPlotSummary] = useState('');
  const [plotToneLabel, setPlotToneLabel] = useState('');
  const [plotYear, setPlotYear] = useState('');

  // Starred in this Movie fields
  const [matchPairs, setMatchPairs] = useState<
    [CustomMatchPair, CustomMatchPair, CustomMatchPair, CustomMatchPair]
  >(DEFAULT_MATCH_PAIRS.map((p) => ({ ...p })) as typeof DEFAULT_MATCH_PAIRS);

  // Role Call (actor checklist) fields
  const [inCharActorName, setInCharActorName] = useState('');
  const [inCharPortraitUrl, setInCharPortraitUrl] = useState('');
  const [inCharCorrectIndices, setInCharCorrectIndices] = useState<number[]>([0, 1]);

  // In Character (portrait dual-guess: Character + Movie) fields
  const [charMovieOptions, setCharMovieOptions] = useState<[string, string, string, string]>([
    ...DEFAULT_OPTIONS,
  ]);
  const [charMovieCorrectIndex, setCharMovieCorrectIndex] = useState<0 | 1 | 2 | 3>(0);
  const [charMovieYear, setCharMovieYear] = useState('');

  const [formError, setFormError] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const persistList = (next: CustomHostQuestion[]) => {
    setSavedList(next);
    saveCustomQuestions(next);
    onQuestionsChanged?.(next.filter((q) => q.enabled).length);
  };

  const resetForm = (keepCategory = true) => {
    setEditingUid(null);
    if (!keepCategory) setCategory('Movies');
    setDifficulty('Normal');
    setStandardMode('SELECT_RIGHT');
    setPrompt('');
    setOptions(['', '', '', '']);
    setCorrectIndex(0);
    setFact('');
    setImageUrl('');
    setOrderCriterion('release_year');
    setOrderDirection('asc');
    setOrderItems(
      DEFAULT_ORDER_ITEMS.map((item) => ({ ...item })) as typeof DEFAULT_ORDER_ITEMS
    );
    setQuoteBefore('');
    setQuoteAnswerWord('');
    setQuoteAfter('');
    setQuoteDecoys(['', '', '']);
    setQuoteMovie('');
    setQuoteCharacter('');
    setQuoteYear('');
    setScriptLines(DEFAULT_SCRIPT_LINES.map((l) => ({ ...l })));
    setScriptWriter('');
    setScriptYear('');
    setPlotSummary('');
    setPlotToneLabel('');
    setPlotYear('');
    setMatchPairs(
      DEFAULT_MATCH_PAIRS.map((p) => ({ ...p })) as typeof DEFAULT_MATCH_PAIRS
    );
    setInCharActorName('');
    setInCharPortraitUrl('');
    setInCharCorrectIndices([0, 1]);
    setCharMovieOptions(['', '', '', '']);
    setCharMovieCorrectIndex(0);
    setCharMovieYear('');
    setFormError(null);
  };

  const loadIntoEditor = (q: CustomHostQuestion) => {
    setEditingUid(q.uid);
    setCategory(q.category);
    setDifficulty(q.difficulty);
    setStandardMode(q.mode === 'REMOVE_WRONG' ? 'REMOVE_WRONG' : 'SELECT_RIGHT');
    setPrompt(q.prompt);
    setFact(q.fact ?? '');
    setImageUrl(q.imageUrl ?? '');

    if (q.options && q.options.length === 4) {
      setOptions([...q.options] as [string, string, string, string]);
      setCorrectIndex(q.correctIndex ?? 0);
    } else {
      setOptions(['', '', '', '']);
      setCorrectIndex(0);
    }

    if (q.category === 'Order these by' && q.orderItems) {
      setOrderCriterion(q.orderCriterion ?? 'release_year');
      setOrderDirection(q.orderDirection ?? 'asc');
      setOrderItems(
        q.orderItems.map((it) => ({ ...it })) as typeof DEFAULT_ORDER_ITEMS
      );
    }

    if (q.category === 'Finish this Quote' && q.quoteData) {
      setQuoteBefore(q.quoteData.before);
      setQuoteAfter(q.quoteData.after);
      setQuoteMovie(q.quoteData.movie);
      setQuoteCharacter(q.quoteData.character ?? '');
      setQuoteYear(q.quoteData.year ? String(q.quoteData.year) : '');
      const correctWord = q.options?.[q.correctIndex ?? 0] ?? '';
      const decoys = (q.options ?? ['', '', '', '']).filter(
        (_, idx) => idx !== (q.correctIndex ?? 0)
      );
      setQuoteAnswerWord(correctWord);
      setQuoteDecoys([decoys[0] ?? '', decoys[1] ?? '', decoys[2] ?? '']);
    }

    if (q.category === 'Exempt from the Script' && q.scriptData) {
      setScriptLines(q.scriptData.lines.map((l) => ({ ...l })));
      setScriptWriter(q.scriptData.writer ?? '');
      setScriptYear(q.scriptData.year ? String(q.scriptData.year) : '');
    }

    if (q.category === 'Plot Summary' && q.plotSummaryData) {
      setPlotSummary(q.plotSummaryData.summary);
      setPlotToneLabel(q.plotSummaryData.toneLabel ?? '');
      setPlotYear(q.plotSummaryData.year ? String(q.plotSummaryData.year) : '');
    }

    if (q.category === 'Starred in this Movie' && q.matchPairs) {
      setMatchPairs(
        q.matchPairs.map((p) => ({
          actor: p.actor,
          movie: p.movie,
          portraitUrl: p.portraitUrl ?? '',
          role: p.role,
          year: p.year,
        })) as typeof DEFAULT_MATCH_PAIRS
      );
    }

    if (q.category === 'Role Call') {
      setInCharActorName(q.inCharacterActorName ?? '');
      setInCharPortraitUrl(q.inCharacterPortraitUrl ?? '');
      setInCharCorrectIndices(
        Array.isArray(q.inCharacterCorrectIndices) && q.inCharacterCorrectIndices.length > 0
          ? [...q.inCharacterCorrectIndices]
          : [0]
      );
    }

    if (q.category === 'In Character') {
      if (q.characterMovieOptions && q.characterMovieOptions.length === 4) {
        setCharMovieOptions([...q.characterMovieOptions] as [string, string, string, string]);
        setCharMovieCorrectIndex(q.characterMovieCorrectIndex ?? 0);
      } else {
        setCharMovieOptions(['', '', '', '']);
        setCharMovieCorrectIndex(0);
      }
      setCharMovieYear(q.characterMovieYear ? String(q.characterMovieYear) : '');
    }

    setFormError(null);
    setStatusNotice(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveQuestion = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setStatusNotice(null);

    const cleanPrompt = prompt.trim();
    if (!cleanPrompt) {
      setFormError('Please enter a question prompt.');
      return;
    }

    const existingItem = editingUid
      ? savedList.find((item) => item.uid === editingUid) ?? null
      : null;

    const base: CustomHostQuestion = {
      uid: existingItem ? existingItem.uid : createCustomUid(),
      createdAt: existingItem ? existingItem.createdAt : Date.now(),
      enabled: existingItem ? existingItem.enabled : true,
      category,
      difficulty,
      mode: 'SELECT_RIGHT' as QuestionMode,
      prompt: cleanPrompt,
      fact: fact.trim() || undefined,
    };

    if (category === 'Order these by') {
      const cleaned = orderItems.map((it) => ({
        label: it.label.trim(),
        value: it.value.trim(),
      })) as [CustomOrderItem, CustomOrderItem, CustomOrderItem, CustomOrderItem];
      if (cleaned.some((it) => !it.label)) {
        setFormError('Please fill in all 4 items in their correct top-to-bottom order.');
        return;
      }
      if (new Set(cleaned.map((it) => it.label.toLowerCase())).size !== 4) {
        setFormError('All 4 items to order must be unique.');
        return;
      }
      base.mode = 'ORDER_ITEMS';
      base.orderCriterion = orderCriterion;
      base.orderDirection = orderDirection;
      base.orderItems = cleaned;
    } else if (category === 'Starred in this Movie') {
      const cleaned = matchPairs.map((p) => ({
        actor: p.actor.trim(),
        movie: p.movie.trim(),
        portraitUrl: p.portraitUrl?.trim() || undefined,
      })) as [CustomMatchPair, CustomMatchPair, CustomMatchPair, CustomMatchPair];
      if (cleaned.some((p) => !p.actor || !p.movie)) {
        setFormError('Please enter all 4 Actor/Actress names and their matching Movies.');
        return;
      }
      if (new Set(cleaned.map((p) => p.actor.toLowerCase())).size !== 4) {
        setFormError('Each Actor/Actress in a question must be unique.');
        return;
      }
      if (new Set(cleaned.map((p) => p.movie.toLowerCase())).size !== 4) {
        setFormError('Each Movie in a question must be unique.');
        return;
      }
      base.mode = 'MATCH_ACTOR_MOVIE';
      base.matchPairs = cleaned;
    } else if (category === 'Finish this Quote') {
      const ans = quoteAnswerWord.trim();
      const d = quoteDecoys.map((x) => x.trim());
      if (!quoteMovie.trim()) {
        setFormError('Please enter the movie title for this quote.');
        return;
      }
      if (!quoteBefore.trim() && !quoteAfter.trim()) {
        setFormError('Please enter the quote text before and/or after the missing word.');
        return;
      }
      if (!ans || d.some((x) => !x)) {
        setFormError('Please enter the redacted word and 3 decoy words.');
        return;
      }
      const allOpts: [string, string, string, string] = [ans, d[0], d[1], d[2]];
      if (new Set(allOpts.map((o) => o.toLowerCase())).size !== 4) {
        setFormError('The redacted word and the 3 decoy options must all be distinct.');
        return;
      }
      const parsedYear = Number(quoteYear);
      base.mode = 'SELECT_RIGHT';
      base.options = allOpts;
      base.correctIndex = 0;
      base.quoteData = {
        before: quoteBefore.trim(),
        after: quoteAfter.trim(),
        movie: quoteMovie.trim(),
        character: quoteCharacter.trim() || undefined,
        year:
          Number.isInteger(parsedYear) && parsedYear >= 1880 && parsedYear <= 2100
            ? parsedYear
            : undefined,
      };
    } else if (category === 'Role Call') {
      const actor = inCharActorName.trim();
      const cleanedOpts = options.map((o) => o.trim()) as [
        string,
        string,
        string,
        string,
      ];
      if (!actor) {
        setFormError('Please enter the Actor/Actress name.');
        return;
      }
      if (cleanedOpts.some((o) => !o)) {
        setFormError('Please enter all 4 character names.');
        return;
      }
      if (new Set(cleanedOpts.map((o) => o.toLowerCase())).size !== 4) {
        setFormError('All 4 character names must be unique.');
        return;
      }
      if (inCharCorrectIndices.length < 1 || inCharCorrectIndices.length > 4) {
        setFormError('Check at least 1 (and up to 4) characters this actor has played.');
        return;
      }
      const trimmedPortrait = inCharPortraitUrl.trim();
      if (trimmedPortrait && !/^https?:\/\/|^\//i.test(trimmedPortrait)) {
        setFormError('Portrait URL must start with https:// or /.');
        return;
      }
      const sortedCorrect = [...inCharCorrectIndices].sort((a, b) => a - b);
      base.mode = 'MULTI_SELECT_CHARACTERS';
      base.options = cleanedOpts;
      base.correctIndex = (sortedCorrect[0] ?? 0) as 0 | 1 | 2 | 3;
      base.inCharacterActorName = actor;
      base.inCharacterPortraitUrl = trimmedPortrait || undefined;
      base.inCharacterCorrectIndices = sortedCorrect;
    } else if (category === 'In Character') {
      const trimmedImg = imageUrl.trim();
      if (!trimmedImg) {
        setFormError('Please provide a character portrait image URL for this In Character question.');
        return;
      }
      if (!/^https?:\/\/|^\//i.test(trimmedImg)) {
        setFormError('Character portrait URL must start with https:// or /.');
        return;
      }
      const cleanedChars = options.map((o) => o.trim()) as [string, string, string, string];
      const cleanedMovies = charMovieOptions.map((o) => o.trim()) as [
        string,
        string,
        string,
        string,
      ];
      if (cleanedChars.some((o) => !o)) {
        setFormError('Please enter all 4 character options.');
        return;
      }
      if (new Set(cleanedChars.map((o) => o.toLowerCase())).size !== 4) {
        setFormError('All 4 character options must be unique.');
        return;
      }
      if (cleanedMovies.some((o) => !o)) {
        setFormError('Please enter all 4 movie options.');
        return;
      }
      if (new Set(cleanedMovies.map((o) => o.toLowerCase())).size !== 4) {
        setFormError('All 4 movie options must be unique.');
        return;
      }
      const parsedYear = Number(charMovieYear);
      base.mode = 'GUESS_CHARACTER_MOVIE';
      base.imageUrl = trimmedImg;
      base.options = cleanedChars;
      base.correctIndex = correctIndex;
      base.characterMovieOptions = cleanedMovies;
      base.characterMovieCorrectIndex = charMovieCorrectIndex;
      base.characterMovieYear =
        Number.isInteger(parsedYear) && parsedYear >= 1880 && parsedYear <= 2100
          ? parsedYear
          : undefined;
    } else {
      // Standard 4-option categories: Trivia, Guess the Movie, Exempt from the Script, Plot Summary
      const cleanedOpts = options.map((o) => o.trim()) as [
        string,
        string,
        string,
        string,
      ];
      if (cleanedOpts.some((o) => !o)) {
        setFormError('Please fill in all 4 answer options.');
        return;
      }
      if (new Set(cleanedOpts.map((o) => o.toLowerCase())).size !== 4) {
        setFormError('All 4 answer options must be unique.');
        return;
      }
      base.options = cleanedOpts;
      base.correctIndex = correctIndex;
      base.mode = STANDARD_TRIVIA_CATEGORIES.has(category)
        ? standardMode
        : 'SELECT_RIGHT';

      if (
        category === 'Guess the Movie' ||
        category === 'Picture this' ||
        category === 'Posterchild'
      ) {
        const trimmedImg = imageUrl.trim();
        if (
          (category === 'Picture this' || category === 'Posterchild') &&
          !trimmedImg
        ) {
          setFormError(
            category === 'Posterchild'
              ? 'Please provide a text-free poster image URL for this Posterchild question.'
              : 'Please provide an image URL for this famous movie scene.'
          );
          return;
        }
        if (trimmedImg) {
          if (!/^https?:\/\/|^\//i.test(trimmedImg)) {
            setFormError('Image URL must start with https:// or /.');
            return;
          }
          base.imageUrl = trimmedImg;
        }
      } else if (category === 'Exempt from the Script') {
        const cleanedLines = scriptLines
          .map((l) => ({ kind: l.kind, text: l.text.trim() }))
          .filter((l) => Boolean(l.text));
        if (cleanedLines.length < 2) {
          setFormError('Please add at least 2 screenplay lines for the excerpt.');
          return;
        }
        const parsedYear = Number(scriptYear);
        base.scriptData = {
          lines: cleanedLines,
          writer: scriptWriter.trim() || undefined,
          year:
            Number.isInteger(parsedYear) && parsedYear >= 1880 && parsedYear <= 2100
              ? parsedYear
              : undefined,
        };
      } else if (category === 'Plot Summary') {
        if (!plotSummary.trim()) {
          setFormError('Please enter the funny plot summary.');
          return;
        }
        const parsedYear = Number(plotYear);
        base.plotSummaryData = {
          summary: plotSummary.trim(),
          toneLabel: plotToneLabel.trim() || undefined,
          year:
            Number.isInteger(parsedYear) && parsedYear >= 1880 && parsedYear <= 2100
              ? parsedYear
              : undefined,
        };
      }
    }

    const next = existingItem
      ? savedList.map((item) => (item.uid === existingItem.uid ? base : item))
      : [base, ...savedList];

    persistList(next);
    resetForm(true);
    setStatusNotice(
      existingItem
        ? 'Custom question updated locally.'
        : 'Custom question saved locally! It is ready to include in your next quiz.'
    );
  };

  const handleToggleEnabled = (uid: string) => {
    const next = savedList.map((item) =>
      item.uid === uid ? { ...item, enabled: !item.enabled } : item
    );
    persistList(next);
  };

  const handleDelete = (uid: string) => {
    const next = savedList.filter((item) => item.uid !== uid);
    if (editingUid === uid) resetForm(true);
    persistList(next);
  };

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(savedList, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'pxmovie-custom-questions.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!Array.isArray(parsed)) {
        setFormError('Invalid JSON file: expected an array of questions.');
        return;
      }
      const validIncoming = parsed
        .filter(
          (item): item is CustomHostQuestion =>
            Boolean(item) &&
            typeof item === 'object' &&
            typeof item.category === 'string' &&
            typeof item.prompt === 'string'
        )
        .map((item) => ({
          ...item,
          uid: createCustomUid(),
          createdAt: typeof item.createdAt === 'number' ? item.createdAt : Date.now(),
          enabled: item.enabled !== false,
          imageUrl: sanitizeClientImageUrl(item.imageUrl),
          inCharacterPortraitUrl: sanitizeClientImageUrl(item.inCharacterPortraitUrl),
          matchPairs: Array.isArray(item.matchPairs)
            ? (item.matchPairs.map((p) => ({
                ...p,
                portraitUrl: sanitizeClientImageUrl(p?.portraitUrl),
              })) as CustomHostQuestion['matchPairs'])
            : undefined,
        }));
      if (validIncoming.length === 0) {
        setFormError('No valid custom questions found in that file.');
        return;
      }
      persistList([...validIncoming, ...savedList]);
      setFormError(null);
      setStatusNotice(`Imported ${validIncoming.length} custom question(s) locally.`);
    } catch {
      setFormError('Could not read JSON file.');
    }
  };

  const activeCount = savedList.filter((q) => q.enabled).length;
  const criterionMeta = ORDER_CRITERION_META[orderCriterion];

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      {/* Header */}
      <div className="flex flex-col gap-4 border-b border-[#232936] pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs text-[#9BA4B8] tabular-nums">
            Host Studio <span aria-hidden="true">·</span> Saved Locally in This Browser{' '}
            <span aria-hidden="true">·</span> {activeCount} Active for Hosting
          </p>
          <h1 className="mt-1.5 font-display text-3xl sm:text-4xl font-bold text-[#F4F1EA]">
            Custom Questions
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-[#9BA4B8]">
            Write your own movie trivia across any format and save them locally on your device.
            Built-in quiz questions stay hidden on the server so participants can never peek at
            answers.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            onChange={handleImportFile}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#323A4D] bg-[#161A22] px-3.5 py-2 text-xs font-semibold text-[#C8CFDE] hover:border-[#E5B454] hover:text-[#F4F1EA] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            Import JSON
          </button>
          {savedList.length > 0 && (
            <button
              type="button"
              onClick={handleExport}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#323A4D] bg-[#161A22] px-3.5 py-2 text-xs font-semibold text-[#C8CFDE] hover:border-[#E5B454] hover:text-[#F4F1EA] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Export JSON
            </button>
          )}
          <button
            type="button"
            onClick={onHostWithQuestions}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#E5B454] px-4 py-2 text-xs font-semibold text-[#0D0F14] hover:bg-[#EEBF66] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
            Host Quiz
          </button>
        </div>
      </div>

      {/* Main 2-Column Studio */}
      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left: Question Authoring Form */}
        <section
          aria-label="Create custom question"
          className="lg:col-span-7 rounded-2xl border border-[#232936] bg-[#161A22] p-5 sm:p-7"
        >
          <div className="flex items-center justify-between gap-3 border-b border-[#232936] pb-4">
            <h2 className="font-display text-xl font-semibold text-[#F4F1EA]">
              {editingUid ? 'Edit Custom Question' : 'Add a New Question'}
            </h2>
            {editingUid && (
              <button
                type="button"
                onClick={() => resetForm(true)}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#9BA4B8] hover:text-[#F4F1EA] cursor-pointer"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                Cancel edit
              </button>
            )}
          </div>

          <form onSubmit={handleSaveQuestion} className="mt-5 space-y-5">
            {/* Category / Question Type Selector */}
            <div>
              <label className="block text-xs font-semibold text-[#C8CFDE]">
                Question Type
              </label>
              <div className="mt-2 grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                {QUESTION_TYPES.map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => {
                      setCategory(type);
                      setFormError(null);
                    }}
                    className={`min-h-[38px] rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors text-left cursor-pointer ${
                      category === type
                        ? 'border-[#E5B454] bg-[#E5B454]/15 text-[#F4F1EA]'
                        : 'border-[#232936] bg-[#0D0F14] text-[#9BA4B8] hover:border-[#323A4D] hover:text-[#F4F1EA]'
                    }`}
                  >
                    {type}
                  </button>
                ))}
              </div>
            </div>

            {/* Difficulty & Standard Mode */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-[#C8CFDE]">
                  Difficulty
                </label>
                <div className="mt-2 grid grid-cols-3 gap-1.5 rounded-xl bg-[#0D0F14] p-1">
                  {DIFFICULTIES.map((diff) => (
                    <button
                      key={diff}
                      type="button"
                      onClick={() => setDifficulty(diff)}
                      className={`min-h-[36px] rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                        difficulty === diff
                          ? 'bg-[#252C3B] text-[#F4F1EA]'
                          : 'text-[#9BA4B8] hover:text-[#F4F1EA]'
                      }`}
                    >
                      {diff}
                    </button>
                  ))}
                </div>
              </div>

              {STANDARD_TRIVIA_CATEGORIES.has(category) && (
                <div>
                  <label className="block text-xs font-semibold text-[#C8CFDE]">
                    Answer Interaction
                  </label>
                  <div className="mt-2 grid grid-cols-2 gap-1.5 rounded-xl bg-[#0D0F14] p-1">
                    <button
                      type="button"
                      onClick={() => setStandardMode('SELECT_RIGHT')}
                      className={`min-h-[36px] rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                        standardMode === 'SELECT_RIGHT'
                          ? 'bg-[#252C3B] text-[#F4F1EA]'
                          : 'text-[#9BA4B8] hover:text-[#F4F1EA]'
                      }`}
                    >
                      Select Right
                    </button>
                    <button
                      type="button"
                      onClick={() => setStandardMode('REMOVE_WRONG')}
                      className={`min-h-[36px] rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                        standardMode === 'REMOVE_WRONG'
                          ? 'bg-[#252C3B] text-[#F4F1EA]'
                          : 'text-[#9BA4B8] hover:text-[#F4F1EA]'
                      }`}
                    >
                      Remove 3 Wrong
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Question Prompt */}
            <div>
              <label
                htmlFor="custom-prompt"
                className="block text-xs font-semibold text-[#C8CFDE]"
              >
                Question Prompt
              </label>
              <textarea
                id="custom-prompt"
                rows={2}
                maxLength={240}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder={
                  category === 'Order these by'
                    ? 'e.g. Arrange these sci-fi movies from oldest to newest release year:'
                    : category === 'Finish this Quote'
                      ? 'e.g. Complete this iconic line from The Godfather:'
                      : category === 'Starred in this Movie'
                        ? 'e.g. Match each lead star to the movie they headlined:'
                        : category === 'Exempt from the Script'
                          ? 'e.g. Which film features this tense screenplay exchange?'
                          : category === 'Plot Summary'
                            ? 'e.g. Which famous movie is jokingly summarized below?'
                            : category === 'Picture this'
                              ? 'e.g. Picture this: Which famous movie is this iconic scene from?'
                              : category === 'Posterchild'
                                ? 'e.g. Posterchild: Identify this movie from its textless poster:'
                                : category === 'Role Call'
                                  ? 'e.g. Check every character that Tom Hanks has played on screen:'
                                  : category === 'In Character'
                                    ? 'e.g. In Character: Identify both this famous film character and their movie:'
                                    : 'Write your movie trivia question...'
                }
                className="mt-2 w-full rounded-xl border border-[#2C3344] bg-[#0D0F14] px-3.5 py-2.5 text-sm text-[#F4F1EA] placeholder:text-[#6E778B] focus:border-[#E5B454] focus:outline-none"
              />
            </div>

            {/* FORMAT-SPECIFIC FIELDS */}
            {(category === 'Guess the Movie' ||
              category === 'Picture this' ||
              category === 'Posterchild') && (
              <div>
                <label
                  htmlFor="custom-image-url"
                  className="block text-xs font-semibold text-[#C8CFDE]"
                >
                  {category === 'Posterchild'
                    ? 'Textless Movie Poster Image URL (required, https:// or /)'
                    : category === 'Picture this'
                      ? 'Famous Movie Scene Image URL (required, https:// or /)'
                      : 'Movie Still Image URL (optional, https://)'}
                </label>
                <input
                  id="custom-image-url"
                  type="text"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="https://example.com/movie-scene.jpg"
                  className="mt-2 min-h-[44px] w-full rounded-xl border border-[#2C3344] bg-[#0D0F14] px-3.5 text-sm text-[#F4F1EA] placeholder:text-[#6E778B] focus:border-[#E5B454] focus:outline-none"
                />
              </div>
            )}

            {category === 'Order these by' && (
              <div className="space-y-4 rounded-xl border border-[#232936] bg-[#0D0F14] p-4">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="order-criterion"
                      className="block text-xs font-semibold text-[#C8CFDE]"
                    >
                      Order By Criterion
                    </label>
                    <select
                      id="order-criterion"
                      value={orderCriterion}
                      onChange={(e) =>
                        setOrderCriterion(e.target.value as OrderCriterion)
                      }
                      className="mt-1.5 min-h-[40px] w-full rounded-lg border border-[#2C3344] bg-[#161A22] px-3 text-xs text-[#F4F1EA] focus:border-[#E5B454] focus:outline-none"
                    >
                      <option value="release_year">Release Year</option>
                      <option value="premiere_revenue">Premiere Revenue</option>
                      <option value="oscars">Number of Oscars</option>
                      <option value="series_count">Movies in the Series</option>
                    </select>
                  </div>
                  <div>
                    <label
                      htmlFor="order-direction"
                      className="block text-xs font-semibold text-[#C8CFDE]"
                    >
                      Top-to-Bottom Direction
                    </label>
                    <select
                      id="order-direction"
                      value={orderDirection}
                      onChange={(e) =>
                        setOrderDirection(e.target.value as 'asc' | 'desc')
                      }
                      className="mt-1.5 min-h-[40px] w-full rounded-lg border border-[#2C3344] bg-[#161A22] px-3 text-xs text-[#F4F1EA] focus:border-[#E5B454] focus:outline-none"
                    >
                      <option value="asc">{criterionMeta.asc.directionLabel}</option>
                      <option value="desc">{criterionMeta.desc.directionLabel}</option>
                    </select>
                  </div>
                </div>

                <div>
                  <p className="text-xs font-medium text-[#9BA4B8]">
                    Enter the 4 items in their <strong className="text-[#F4F1EA]">correct top-to-bottom order</strong> (players will receive them shuffled):
                  </p>
                  <div className="mt-2.5 space-y-2">
                    {orderItems.map((item, idx) => (
                      <div key={idx} className="grid grid-cols-12 items-center gap-2">
                        <span className="col-span-1 font-mono text-xs font-bold text-[#E5B454]">
                          #{idx + 1}
                        </span>
                        <input
                          type="text"
                          value={item.label}
                          onChange={(e) => {
                            const next = [...orderItems] as typeof orderItems;
                            next[idx] = { ...next[idx], label: e.target.value };
                            setOrderItems(next);
                          }}
                          placeholder={`Movie / item #${idx + 1}`}
                          className="col-span-7 min-h-[40px] rounded-lg border border-[#2C3344] bg-[#161A22] px-3 text-xs text-[#F4F1EA] placeholder:text-[#6E778B] focus:border-[#E5B454] focus:outline-none"
                        />
                        <input
                          type="text"
                          value={item.value}
                          onChange={(e) => {
                            const next = [...orderItems] as typeof orderItems;
                            next[idx] = { ...next[idx], value: e.target.value };
                            setOrderItems(next);
                          }}
                          placeholder={criterionMeta.valuePlaceholder}
                          className="col-span-4 min-h-[40px] rounded-lg border border-[#2C3344] bg-[#161A22] px-3 font-mono text-xs text-[#E5B454] placeholder:text-[#6E778B] focus:border-[#E5B454] focus:outline-none"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {category === 'Finish this Quote' && (
              <div className="space-y-4 rounded-xl border border-[#232936] bg-[#0D0F14] p-4">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <input
                    type="text"
                    value={quoteMovie}
                    onChange={(e) => setQuoteMovie(e.target.value)}
                    placeholder="Movie Title *"
                    className="min-h-[40px] rounded-lg border border-[#2C3344] bg-[#161A22] px-3 text-xs text-[#F4F1EA] placeholder:text-[#6E778B] focus:border-[#E5B454] focus:outline-none"
                  />
                  <input
                    type="text"
                    value={quoteCharacter}
                    onChange={(e) => setQuoteCharacter(e.target.value)}
                    placeholder="Character (optional)"
                    className="min-h-[40px] rounded-lg border border-[#2C3344] bg-[#161A22] px-3 text-xs text-[#F4F1EA] placeholder:text-[#6E778B] focus:border-[#E5B454] focus:outline-none"
                  />
                  <input
                    type="number"
                    value={quoteYear}
                    onChange={(e) => setQuoteYear(e.target.value)}
                    placeholder="Year (e.g. 1994)"
                    className="min-h-[40px] rounded-lg border border-[#2C3344] bg-[#161A22] px-3 text-xs text-[#F4F1EA] placeholder:text-[#6E778B] focus:border-[#E5B454] focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <input
                    type="text"
                    value={quoteBefore}
                    onChange={(e) => setQuoteBefore(e.target.value)}
                    placeholder="Text before blank..."
                    className="min-h-[40px] rounded-lg border border-[#2C3344] bg-[#161A22] px-3 text-xs text-[#F4F1EA] placeholder:text-[#6E778B] focus:border-[#E5B454] focus:outline-none"
                  />
                  <input
                    type="text"
                    value={quoteAnswerWord}
                    onChange={(e) => setQuoteAnswerWord(e.target.value)}
                    placeholder="Redacted Word (Correct) *"
                    className="min-h-[40px] rounded-lg border border-emerald-500/60 bg-emerald-500/10 px-3 text-xs font-semibold text-emerald-100 placeholder:text-emerald-200/50 focus:border-emerald-400 focus:outline-none"
                  />
                  <input
                    type="text"
                    value={quoteAfter}
                    onChange={(e) => setQuoteAfter(e.target.value)}
                    placeholder="...text after blank"
                    className="min-h-[40px] rounded-lg border border-[#2C3344] bg-[#161A22] px-3 text-xs text-[#F4F1EA] placeholder:text-[#6E778B] focus:border-[#E5B454] focus:outline-none"
                  />
                </div>

                <div>
                  <p className="text-xs font-medium text-[#9BA4B8]">3 Wrong Decoy Words</p>
                  <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
                    {quoteDecoys.map((decoy, idx) => (
                      <input
                        key={idx}
                        type="text"
                        value={decoy}
                        onChange={(e) => {
                          const next = [...quoteDecoys] as [string, string, string];
                          next[idx] = e.target.value;
                          setQuoteDecoys(next);
                        }}
                        placeholder={`Decoy word ${idx + 1}`}
                        className="min-h-[40px] rounded-lg border border-[#2C3344] bg-[#161A22] px-3 text-xs text-[#F4F1EA] placeholder:text-[#6E778B] focus:border-[#E5B454] focus:outline-none"
                      />
                    ))}
                  </div>
                </div>

                {(quoteBefore || quoteAfter) && quoteMovie && (
                  <QuoteStage
                    quoteData={{
                      before: quoteBefore,
                      after: quoteAfter,
                      movie: quoteMovie,
                      character: quoteCharacter || undefined,
                      year: Number(quoteYear) || undefined,
                    }}
                    revealedWord={quoteAnswerWord || null}
                    compact={true}
                  />
                )}
              </div>
            )}

            {category === 'Exempt from the Script' && (
              <div className="space-y-3 rounded-xl border border-[#232936] bg-[#0D0F14] p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-[#C8CFDE]">Screenplay Lines</p>
                  <button
                    type="button"
                    disabled={scriptLines.length >= 10}
                    onClick={() =>
                      setScriptLines((prev) => [
                        ...prev,
                        { kind: 'dialogue', text: '' },
                      ])
                    }
                    className="inline-flex items-center gap-1 rounded-lg border border-[#323A4D] bg-[#161A22] px-2.5 py-1 text-[11px] font-semibold text-[#E5B454] hover:border-[#E5B454] disabled:opacity-40 cursor-pointer"
                  >
                    <Plus className="h-3 w-3" aria-hidden="true" />
                    Add Line
                  </button>
                </div>

                <div className="space-y-2">
                  {scriptLines.map((line, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <select
                        value={line.kind}
                        onChange={(e) => {
                          const next = [...scriptLines];
                          next[idx] = {
                            ...next[idx],
                            kind: e.target.value as ScriptLine['kind'],
                          };
                          setScriptLines(next);
                        }}
                        className="min-h-[38px] w-32 shrink-0 rounded-lg border border-[#2C3344] bg-[#161A22] px-2 text-xs text-[#C8CFDE] focus:border-[#E5B454] focus:outline-none"
                      >
                        {SCRIPT_KINDS.map((k) => (
                          <option key={k.value} value={k.value}>
                            {k.label}
                          </option>
                        ))}
                      </select>
                      <input
                        type="text"
                        value={line.text}
                        onChange={(e) => {
                          const next = [...scriptLines];
                          next[idx] = { ...next[idx], text: e.target.value };
                          setScriptLines(next);
                        }}
                        placeholder="Screenplay line text..."
                        className="min-h-[38px] flex-1 rounded-lg border border-[#2C3344] bg-[#161A22] px-3 font-mono text-xs text-[#F4F1EA] placeholder:text-[#6E778B] focus:border-[#E5B454] focus:outline-none"
                      />
                      {scriptLines.length > 2 && (
                        <button
                          type="button"
                          onClick={() =>
                            setScriptLines((prev) => prev.filter((_, i) => i !== idx))
                          }
                          aria-label="Remove line"
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#232936] text-[#8D96AA] hover:border-rose-500/50 hover:text-rose-300 cursor-pointer"
                        >
                          <X className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <input
                    type="text"
                    value={scriptWriter}
                    onChange={(e) => setScriptWriter(e.target.value)}
                    placeholder="Screenwriter(s) (shown on reveal)"
                    className="min-h-[38px] rounded-lg border border-[#2C3344] bg-[#161A22] px-3 text-xs text-[#F4F1EA] placeholder:text-[#6E778B] focus:border-[#E5B454] focus:outline-none"
                  />
                  <input
                    type="number"
                    value={scriptYear}
                    onChange={(e) => setScriptYear(e.target.value)}
                    placeholder="Year (shown on reveal)"
                    className="min-h-[38px] rounded-lg border border-[#2C3344] bg-[#161A22] px-3 text-xs text-[#F4F1EA] placeholder:text-[#6E778B] focus:border-[#E5B454] focus:outline-none"
                  />
                </div>

                {scriptLines.some((l) => l.text.trim()) && (
                  <ScriptExcerptStage
                    scriptData={{
                      lines: scriptLines.filter((l) => l.text.trim()),
                      writer: scriptWriter.trim() || undefined,
                      year: Number(scriptYear) || undefined,
                    }}
                    showCredits={true}
                    compact={true}
                  />
                )}
              </div>
            )}

            {category === 'Plot Summary' && (
              <div className="space-y-3 rounded-xl border border-[#232936] bg-[#0D0F14] p-4">
                <textarea
                  rows={3}
                  maxLength={420}
                  value={plotSummary}
                  onChange={(e) => setPlotSummary(e.target.value)}
                  placeholder="Write a funny, deadpan plot summary of the movie..."
                  className="w-full rounded-lg border border-[#2C3344] bg-[#161A22] px-3 py-2.5 text-xs text-[#F4F1EA] placeholder:text-[#6E778B] focus:border-[#E5B454] focus:outline-none"
                />
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <input
                    type="text"
                    value={plotToneLabel}
                    onChange={(e) => setPlotToneLabel(e.target.value)}
                    placeholder="Header tag (e.g. Deadpan Sci-Fi Recap)"
                    className="min-h-[38px] rounded-lg border border-[#2C3344] bg-[#161A22] px-3 text-xs text-[#F4F1EA] placeholder:text-[#6E778B] focus:border-[#E5B454] focus:outline-none"
                  />
                  <input
                    type="number"
                    value={plotYear}
                    onChange={(e) => setPlotYear(e.target.value)}
                    placeholder="Release Year (shown on reveal)"
                    className="min-h-[38px] rounded-lg border border-[#2C3344] bg-[#161A22] px-3 text-xs text-[#F4F1EA] placeholder:text-[#6E778B] focus:border-[#E5B454] focus:outline-none"
                  />
                </div>
                {plotSummary.trim() && (
                  <PlotSummaryStage
                    plotSummaryData={{
                      summary: plotSummary.trim(),
                      toneLabel: plotToneLabel.trim() || undefined,
                      year: Number(plotYear) || undefined,
                    }}
                    showYear={true}
                    compact={true}
                  />
                )}
              </div>
            )}

            {category === 'Starred in this Movie' && (
              <div className="space-y-3 rounded-xl border border-[#232936] bg-[#0D0F14] p-4">
                <p className="text-xs font-medium text-[#9BA4B8]">
                  Enter 4 unique <strong className="text-[#F4F1EA]">Actor/Actress ↔ Movie</strong> pairs (portrait image URL is optional):
                </p>
                <div className="space-y-2.5">
                  {matchPairs.map((pair, idx) => (
                    <div
                      key={idx}
                      className="grid grid-cols-1 gap-2 rounded-lg border border-[#232936] bg-[#161A22] p-2.5 sm:grid-cols-3"
                    >
                      <input
                        type="text"
                        value={pair.actor}
                        onChange={(e) => {
                          const next = [...matchPairs] as typeof matchPairs;
                          next[idx] = { ...next[idx], actor: e.target.value };
                          setMatchPairs(next);
                        }}
                        placeholder={`Actor/Actress #${idx + 1} *`}
                        className="min-h-[38px] rounded-lg border border-[#2C3344] bg-[#0D0F14] px-3 text-xs text-[#F4F1EA] placeholder:text-[#6E778B] focus:border-[#E5B454] focus:outline-none"
                      />
                      <input
                        type="text"
                        value={pair.movie}
                        onChange={(e) => {
                          const next = [...matchPairs] as typeof matchPairs;
                          next[idx] = { ...next[idx], movie: e.target.value };
                          setMatchPairs(next);
                        }}
                        placeholder={`Matching Movie #${idx + 1} *`}
                        className="min-h-[38px] rounded-lg border border-[#2C3344] bg-[#0D0F14] px-3 text-xs text-[#F4F1EA] placeholder:text-[#6E778B] focus:border-[#E5B454] focus:outline-none"
                      />
                      <input
                        type="url"
                        value={pair.portraitUrl ?? ''}
                        onChange={(e) => {
                          const next = [...matchPairs] as typeof matchPairs;
                          next[idx] = { ...next[idx], portraitUrl: e.target.value };
                          setMatchPairs(next);
                        }}
                        placeholder="Portrait URL (optional)"
                        className="min-h-[38px] rounded-lg border border-[#2C3344] bg-[#0D0F14] px-3 text-xs text-[#F4F1EA] placeholder:text-[#6E778B] focus:border-[#E5B454] focus:outline-none"
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Role Call Specific Fields (Actor + 1..4 Checkable Characters) */}
            {category === 'Role Call' && (
              <div className="space-y-4 rounded-xl border border-[#232936] bg-[#0D0F14] p-4">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="inchar-actor"
                      className="block text-xs font-semibold text-[#C8CFDE]"
                    >
                      Actor / Actress Name *
                    </label>
                    <input
                      id="inchar-actor"
                      type="text"
                      value={inCharActorName}
                      onChange={(e) => setInCharActorName(e.target.value)}
                      placeholder="e.g. Tom Hanks"
                      className="mt-1.5 min-h-[40px] w-full rounded-lg border border-[#2C3344] bg-[#161A22] px-3 text-sm text-[#F4F1EA] placeholder:text-[#6E778B] focus:border-[#E5B454] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="inchar-portrait"
                      className="block text-xs font-semibold text-[#C8CFDE]"
                    >
                      Actor Portrait URL (optional, https://)
                    </label>
                    <input
                      id="inchar-portrait"
                      type="text"
                      value={inCharPortraitUrl}
                      onChange={(e) => setInCharPortraitUrl(e.target.value)}
                      placeholder="https://example.com/actor.jpg"
                      className="mt-1.5 min-h-[40px] w-full rounded-lg border border-[#2C3344] bg-[#161A22] px-3 text-sm text-[#F4F1EA] placeholder:text-[#6E778B] focus:border-[#E5B454] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#C8CFDE]">
                    4 Character Options (check all 1–4 characters played by this actor)
                  </label>
                  <div className="mt-2 space-y-2">
                    {options.map((opt, idx) => {
                      const isChecked = inCharCorrectIndices.includes(idx);
                      return (
                        <div key={idx} className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              setInCharCorrectIndices((prev) =>
                                prev.includes(idx)
                                  ? prev.filter((item) => item !== idx)
                                  : [...prev, idx].sort((a, b) => a - b)
                              )
                            }
                            aria-pressed={isChecked}
                            title="Toggle whether actor played this character"
                            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border font-mono text-xs font-bold transition-colors cursor-pointer ${
                              isChecked
                                ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                                : 'border-[#2C3344] bg-[#161A22] text-[#8D96AA] hover:border-[#E5B454]'
                            }`}
                          >
                            {isChecked ? (
                              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                            ) : (
                              OPTION_LETTERS[idx]
                            )}
                          </button>
                          <input
                            type="text"
                            value={opt}
                            onChange={(e) => {
                              const next = [...options] as [
                                string,
                                string,
                                string,
                                string,
                              ];
                              next[idx] = e.target.value;
                              setOptions(next);
                            }}
                            placeholder={`Character ${OPTION_LETTERS[idx]}${
                              isChecked ? ' (Played by actor)' : ' (Decoy)'
                            }`}
                            className={`min-h-[40px] flex-1 rounded-lg border px-3 text-sm text-[#F4F1EA] placeholder:text-[#6E778B] focus:outline-none ${
                              isChecked
                                ? 'border-emerald-500/60 bg-emerald-500/10 focus:border-emerald-400'
                                : 'border-[#2C3344] bg-[#161A22] focus:border-[#E5B454]'
                            }`}
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* In Character Specific Fields (Character Portrait + 4 Characters + 4 Movies) */}
            {category === 'In Character' && (
              <div className="space-y-4 rounded-xl border border-[#232936] bg-[#0D0F14] p-4">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="sm:col-span-2">
                    <label
                      htmlFor="charmovie-portrait"
                      className="block text-xs font-semibold text-[#C8CFDE]"
                    >
                      Character Portrait Image URL (required, https:// or /)
                    </label>
                    <input
                      id="charmovie-portrait"
                      type="text"
                      value={imageUrl}
                      onChange={(e) => setImageUrl(e.target.value)}
                      placeholder="https://example.com/character-portrait.jpg"
                      className="mt-1.5 min-h-[40px] w-full rounded-lg border border-[#2C3344] bg-[#161A22] px-3 text-sm text-[#F4F1EA] placeholder:text-[#6E778B] focus:border-[#E5B454] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="charmovie-year"
                      className="block text-xs font-semibold text-[#C8CFDE]"
                    >
                      Movie Year (optional)
                    </label>
                    <input
                      id="charmovie-year"
                      type="number"
                      value={charMovieYear}
                      onChange={(e) => setCharMovieYear(e.target.value)}
                      placeholder="e.g. 1989"
                      className="mt-1.5 min-h-[40px] w-full rounded-lg border border-[#2C3344] bg-[#161A22] px-3 text-sm text-[#F4F1EA] placeholder:text-[#6E778B] focus:border-[#E5B454] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#C8CFDE]">
                    1. 4 Character Options (select the correct character)
                  </label>
                  <div className="mt-2 space-y-2">
                    {options.map((opt, idx) => {
                      const isCorrect = correctIndex === idx;
                      return (
                        <div key={idx} className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setCorrectIndex(idx as 0 | 1 | 2 | 3)}
                            aria-pressed={isCorrect}
                            title="Mark as correct character"
                            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border font-mono text-xs font-bold transition-colors cursor-pointer ${
                              isCorrect
                                ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                                : 'border-[#2C3344] bg-[#161A22] text-[#8D96AA] hover:border-[#E5B454]'
                            }`}
                          >
                            {isCorrect ? (
                              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                            ) : (
                              OPTION_LETTERS[idx]
                            )}
                          </button>
                          <input
                            type="text"
                            value={opt}
                            onChange={(e) => {
                              const next = [...options] as [string, string, string, string];
                              next[idx] = e.target.value;
                              setOptions(next);
                            }}
                            placeholder={`Character ${OPTION_LETTERS[idx]}${
                              isCorrect ? ' (Correct Character)' : ''
                            }`}
                            className={`min-h-[40px] flex-1 rounded-lg border px-3 text-sm text-[#F4F1EA] placeholder:text-[#6E778B] focus:outline-none ${
                              isCorrect
                                ? 'border-emerald-500/60 bg-emerald-500/10 focus:border-emerald-400'
                                : 'border-[#2C3344] bg-[#161A22] focus:border-[#E5B454]'
                            }`}
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#C8CFDE]">
                    2. 4 Movie Options (select the correct movie)
                  </label>
                  <div className="mt-2 space-y-2">
                    {charMovieOptions.map((opt, idx) => {
                      const isCorrect = charMovieCorrectIndex === idx;
                      return (
                        <div key={idx} className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setCharMovieCorrectIndex(idx as 0 | 1 | 2 | 3)}
                            aria-pressed={isCorrect}
                            title="Mark as correct movie"
                            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border font-mono text-xs font-bold transition-colors cursor-pointer ${
                              isCorrect
                                ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                                : 'border-[#2C3344] bg-[#161A22] text-[#8D96AA] hover:border-[#E5B454]'
                            }`}
                          >
                            {isCorrect ? (
                              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                            ) : (
                              String(idx + 1)
                            )}
                          </button>
                          <input
                            type="text"
                            value={opt}
                            onChange={(e) => {
                              const next = [...charMovieOptions] as [
                                string,
                                string,
                                string,
                                string,
                              ];
                              next[idx] = e.target.value;
                              setCharMovieOptions(next);
                            }}
                            placeholder={`Movie ${idx + 1}${isCorrect ? ' (Correct Movie)' : ''}`}
                            className={`min-h-[40px] flex-1 rounded-lg border px-3 text-sm text-[#F4F1EA] placeholder:text-[#6E778B] focus:outline-none ${
                              isCorrect
                                ? 'border-emerald-500/60 bg-emerald-500/10 focus:border-emerald-400'
                                : 'border-[#2C3344] bg-[#161A22] focus:border-[#E5B454]'
                            }`}
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* Standard 4 Options (for Trivia, Guess the Movie, Picture this, Posterchild, Script Excerpt, Plot Summary) */}
            {category !== 'Order these by' &&
              category !== 'Starred in this Movie' &&
              category !== 'Finish this Quote' &&
              category !== 'Role Call' &&
              category !== 'In Character' && (
                <div>
                  <label className="block text-xs font-semibold text-[#C8CFDE]">
                    4 Answer Options (select the correct answer)
                  </label>
                  <div className="mt-2 space-y-2">
                    {options.map((opt, idx) => {
                      const isCorrect = correctIndex === idx;
                      return (
                        <div key={idx} className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setCorrectIndex(idx as 0 | 1 | 2 | 3)}
                            aria-pressed={isCorrect}
                            title="Mark as correct answer"
                            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border font-mono text-xs font-bold transition-colors cursor-pointer ${
                              isCorrect
                                ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                                : 'border-[#2C3344] bg-[#0D0F14] text-[#8D96AA] hover:border-[#E5B454]'
                            }`}
                          >
                            {isCorrect ? (
                              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                            ) : (
                              OPTION_LETTERS[idx]
                            )}
                          </button>
                          <input
                            type="text"
                            value={opt}
                            onChange={(e) => {
                              const next = [...options] as [
                                string,
                                string,
                                string,
                                string,
                              ];
                              next[idx] = e.target.value;
                              setOptions(next);
                            }}
                            placeholder={`Option ${OPTION_LETTERS[idx]}${
                              isCorrect ? ' (Correct Answer)' : ''
                            }`}
                            className={`min-h-[40px] flex-1 rounded-lg border px-3 text-sm text-[#F4F1EA] placeholder:text-[#6E778B] focus:outline-none ${
                              isCorrect
                                ? 'border-emerald-500/60 bg-emerald-500/10 focus:border-emerald-400'
                                : 'border-[#2C3344] bg-[#0D0F14] focus:border-[#E5B454]'
                            }`}
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

            {/* Optional Reveal Fact */}
            <div>
              <label
                htmlFor="custom-fact"
                className="block text-xs font-semibold text-[#C8CFDE]"
              >
                Reveal Fun Fact (optional)
              </label>
              <input
                id="custom-fact"
                type="text"
                maxLength={320}
                value={fact}
                onChange={(e) => setFact(e.target.value)}
                placeholder="Shown on screen after answers are revealed..."
                className="mt-2 min-h-[42px] w-full rounded-xl border border-[#2C3344] bg-[#0D0F14] px-3.5 text-sm text-[#F4F1EA] placeholder:text-[#6E778B] focus:border-[#E5B454] focus:outline-none"
              />
            </div>

            {formError && (
              <p
                role="alert"
                className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-200"
              >
                {formError}
              </p>
            )}

            {statusNotice && (
              <p
                role="status"
                className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-200"
              >
                {statusNotice}
              </p>
            )}

            <button
              type="submit"
              className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#E5B454] px-5 py-3 text-sm font-semibold text-[#0D0F14] hover:bg-[#EEBF66] transition-colors cursor-pointer"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              {editingUid ? 'Update Local Question' : 'Save Custom Question Locally'}
            </button>
          </form>
        </section>

        {/* Right: Host's Locally Saved Questions */}
        <section
          aria-label="Saved local custom questions"
          className="lg:col-span-5 flex flex-col rounded-2xl border border-[#232936] bg-[#161A22] p-5 sm:p-6"
        >
          <div className="flex items-center justify-between gap-3 border-b border-[#232936] pb-4">
            <div>
              <h2 className="font-display text-xl font-semibold text-[#F4F1EA]">
                Your Saved Questions
              </h2>
              <p className="mt-0.5 text-xs text-[#8D96AA] tabular-nums">
                {savedList.length} saved locally · {activeCount} active for hosting
              </p>
            </div>
          </div>

          {savedList.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center py-12 text-center">
              <p className="text-sm font-semibold text-[#C8CFDE]">
                No custom questions saved yet
              </p>
              <p className="mt-1.5 max-w-xs text-xs leading-relaxed text-[#8D96AA]">
                Add your own movie questions on the left. They stay stored locally on your device
                and automatically blend into quizzes you host.
              </p>
            </div>
          ) : (
            <ul className="mt-4 space-y-3 overflow-y-auto max-h-[720px] pr-1">
              {savedList.map((q) => (
                <li
                  key={q.uid}
                  className={`rounded-xl border p-4 transition-colors ${
                    q.enabled
                      ? 'border-[#2C3344] bg-[#0D0F14]'
                      : 'border-[#232936] bg-[#0D0F14]/50 opacity-65'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[11px] font-medium text-[#E5B454]">
                        {q.category} <span aria-hidden="true">·</span> {q.difficulty}
                      </p>
                      <p className="mt-1 text-sm font-semibold leading-snug text-[#F4F1EA]">
                        {q.prompt}
                      </p>
                    </div>
                  </div>

                  {q.category === 'Order these by' && q.orderItems && (
                    <p className="mt-2 text-xs text-[#9BA4B8] truncate">
                      Order: {q.orderItems.map((it) => it.label).join(' → ')}
                    </p>
                  )}
                  {q.category === 'Starred in this Movie' && q.matchPairs && (
                    <p className="mt-2 text-xs text-[#9BA4B8] truncate">
                      Pairs: {q.matchPairs.map((p) => `${p.actor} (${p.movie})`).join(', ')}
                    </p>
                  )}
                  {q.category === 'Role Call' &&
                    q.inCharacterActorName &&
                    q.options &&
                    q.inCharacterCorrectIndices && (
                      <p className="mt-2 text-xs text-emerald-300/90 truncate">
                        {q.inCharacterActorName}:{' '}
                        {q.inCharacterCorrectIndices
                          .map((idx) => q.options?.[idx])
                          .filter(Boolean)
                          .join(', ')}
                      </p>
                    )}
                  {q.category === 'In Character' &&
                    q.options &&
                    typeof q.correctIndex === 'number' &&
                    q.characterMovieOptions &&
                    typeof q.characterMovieCorrectIndex === 'number' && (
                      <p className="mt-2 text-xs text-emerald-300/90 truncate">
                        {q.options[q.correctIndex]} —{' '}
                        {q.characterMovieOptions[q.characterMovieCorrectIndex]}
                      </p>
                    )}
                  {q.category !== 'Role Call' &&
                    q.category !== 'In Character' &&
                    q.options &&
                    typeof q.correctIndex === 'number' && (
                      <p className="mt-2 text-xs text-emerald-300/90 truncate">
                        Answer: {q.options[q.correctIndex]}
                      </p>
                    )}

                  <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#232936] pt-2.5">
                    <label className="inline-flex items-center gap-2 text-xs text-[#C8CFDE] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={q.enabled}
                        onChange={() => handleToggleEnabled(q.uid)}
                        className="h-4 w-4 accent-[#E5B454] cursor-pointer"
                      />
                      <span>Include in hosted quizzes</span>
                    </label>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => loadIntoEditor(q)}
                        aria-label="Edit custom question"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#2C3344] text-[#C8CFDE] hover:border-[#E5B454] hover:text-[#E5B454] cursor-pointer"
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(q.uid)}
                        aria-label="Delete custom question"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#2C3344] text-[#C8CFDE] hover:border-rose-500/60 hover:text-rose-300 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
};
