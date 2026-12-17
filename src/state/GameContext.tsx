import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { LEGACY_BANK_VERSION, questionsForDay, type Question } from '../data/questions';
import { getShanghaiDate } from '../lib/date';
import {
  evaluateAnswer,
  summarizeGame,
  TIERS,
  type GameResultEntry,
  type GameSummary,
} from '../lib/scoring';
import { createRound, flushRounds, isRoundIdentity, queueRound, type RoundIdentity } from '../lib/roundSync';

export type GamePhase = 'idle' | 'playing' | 'feedback' | 'finished';

interface GameState {
  dayKey: string;
  currentIndex: number;
  entries: GameResultEntry[];
  questionStartedAt: number | null;
  finished: boolean;
  round?: RoundIdentity;
}

interface GameContextValue {
  state: GameState;
  phase: GamePhase;
  questions: readonly Question[];
  currentQuestion: Question;
  currentEntry: GameResultEntry | null;
  summary: GameSummary;
  startNewGame: () => void;
  answerCurrent: (raw: string, options?: { timedOut?: boolean }) => void;
  goToNextQuestion: () => void;
  resetGame: () => void;
}

const STORAGE_KEY = 'xiangbudao:game:v1';

const GameContext = createContext<GameContextValue | null>(null);

function createIdleState(dayKey: string): GameState {
  return {
    dayKey,
    currentIndex: 0,
    entries: [],
    questionStartedAt: null,
    finished: false,
  };
}

function isValidStoredEntry(value: unknown): value is GameResultEntry {
  if (!value || typeof value !== 'object') return false;
  const entry = value as Partial<GameResultEntry>;
  return (
    typeof entry.questionId === 'string' &&
    typeof entry.answer === 'string' &&
    Number.isFinite(entry.secondsUsed) &&
    Boolean(entry.evaluation) &&
    typeof entry.evaluation?.valid === 'boolean' &&
    typeof entry.evaluation?.answer === 'string' &&
    typeof entry.evaluation?.timedOut === 'boolean' &&
    typeof entry.evaluation.score === 'number' &&
    entry.evaluation.score >= 0 && entry.evaluation.score <= 100 &&
    Object.hasOwn(TIERS, entry.evaluation.tier)
  );
}

function loadInitialState(): GameState {
  const today = getShanghaiDate().dayKey;
  const fallback = createIdleState(today);
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<GameState>;
    const yesterday = getShanghaiDate(new Date(Date.now() - 86_400_000)).dayKey;
    if (parsed.dayKey !== today && parsed.dayKey !== yesterday) return fallback;
    if (!Array.isArray(parsed.entries) || !parsed.entries.every(isValidStoredEntry)) return fallback;

    const round = isRoundIdentity(parsed.round) ? parsed.round : undefined;
    const questions = questionsForDay(parsed.dayKey, round?.version ?? LEGACY_BANK_VERSION);
    const entries = parsed.entries.slice(0, questions.length);
    for (let index = 0; index < entries.length; index += 1) {
      if (entries[index].questionId !== questions[index].id) return fallback;
    }

    const finished = Boolean(parsed.finished) && entries.length === questions.length;
    const questionStartedAt =
      !finished && entries.length < questions.length && typeof parsed.questionStartedAt === 'number'
        && Number.isFinite(parsed.questionStartedAt)
        ? parsed.questionStartedAt
        : null;

    return {
      dayKey: parsed.dayKey,
      currentIndex: finished ? questions.length : entries.length,
      entries,
      questionStartedAt,
      finished,
      round,
    };
  } catch {
    return fallback;
  }
}

function getPhase(state: GameState): GamePhase {
  if (state.finished) return 'finished';
  if (state.questionStartedAt !== null) return 'playing';
  if (state.entries.length > 0) return 'feedback';
  return 'idle';
}

export function GameProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<GameState>(loadInitialState);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // 本地存储不可用时，游戏仍然可以在当前页面内完成。
    }
    if (state.round && state.entries.length) queueRound(state.round, state.dayKey, state.entries);
  }, [state]);

  useEffect(() => {
    const retry = () => void flushRounds();
    const whenVisible = () => {
      if (document.visibilityState === 'visible') retry();
    };
    retry();
    const timer = window.setInterval(whenVisible, 15_000);
    window.addEventListener('online', retry);
    document.addEventListener('visibilitychange', whenVisible);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('online', retry);
      document.removeEventListener('visibilitychange', whenVisible);
    };
  }, []);

  const phase = getPhase(state);

  const startNewGame = useCallback(() => {
    const dayKey = getShanghaiDate().dayKey;
    setState({
      dayKey,
      currentIndex: 0,
      entries: [],
      questionStartedAt: Date.now(),
      finished: false,
      round: createRound(dayKey),
    });
  }, []);

  const answerCurrent = useCallback(
    (raw: string, options: { timedOut?: boolean } = {}): void => {
      const submittedAt = Date.now();
      setState((previous) => {
        if (previous.finished || previous.questionStartedAt === null) return previous;
        const questions = questionsForDay(previous.dayKey, previous.round?.version ?? LEGACY_BANK_VERSION);
        if (previous.entries.length >= questions.length) return previous;

        const question = questions[previous.entries.length];
        const elapsedSeconds = Math.max(0, (submittedAt - previous.questionStartedAt) / 1000);
        const timedOut = options.timedOut || elapsedSeconds >= question.timeLimit;
        const answer = timedOut ? '' : raw.trim();
        if (!timedOut && !answer) return previous;
        const evaluation = evaluateAnswer(question, answer, { timedOut });
        const secondsUsed = timedOut
          ? question.timeLimit
          : Math.max(1, Math.min(question.timeLimit, Math.round(elapsedSeconds)));

        const entries = [
          ...previous.entries,
          {
            questionId: question.id,
            answer,
            evaluation,
            secondsUsed,
          },
        ];
        return {
          ...previous,
          entries,
          currentIndex: entries.length,
          questionStartedAt: null,
          finished: false,
        };
      });
    },
    [],
  );

  const goToNextQuestion = useCallback(() => {
    const now = Date.now();
    setState((previous) => {
      if (getPhase(previous) !== 'feedback') return previous;
      const questions = questionsForDay(previous.dayKey, previous.round?.version ?? LEGACY_BANK_VERSION);
      if (previous.entries.length >= questions.length) {
        return { ...previous, currentIndex: questions.length, finished: true, questionStartedAt: null };
      }
      return {
        ...previous,
        currentIndex: previous.entries.length,
        questionStartedAt: now,
      };
    });
  }, []);

  const resetGame = useCallback(() => {
    setState(createIdleState(getShanghaiDate().dayKey));
  }, []);

  const questions = questionsForDay(state.dayKey, state.round?.version ?? LEGACY_BANK_VERSION);
  const currentQuestion = questions[Math.min(state.currentIndex, questions.length - 1)];
  const currentEntry = state.entries.length ? state.entries[state.entries.length - 1] : null;
  const summary = useMemo(() => summarizeGame(state.entries), [state.entries]);

  const value = useMemo<GameContextValue>(
    () => ({
      state,
      phase,
      questions,
      currentQuestion,
      currentEntry,
      summary,
      startNewGame,
      answerCurrent,
      goToNextQuestion,
      resetGame,
    }),
    [
      state,
      phase,
      questions,
      currentQuestion,
      currentEntry,
      summary,
      startNewGame,
      answerCurrent,
      goToNextQuestion,
      resetGame,
    ],
  );

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}

export function useGame(): GameContextValue {
  const value = useContext(GameContext);
  if (!value) throw new Error('useGame must be used inside GameProvider');
  return value;
}
