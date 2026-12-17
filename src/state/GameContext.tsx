import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { DAILY_QUESTIONS } from '../data/questions';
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
  currentQuestion: (typeof DAILY_QUESTIONS)[number];
  currentEntry: GameResultEntry | null;
  summary: GameSummary;
  startNewGame: () => void;
  answerCurrent: (raw: string, options?: { timedOut?: boolean }) => void;
  goToNextQuestion: () => void;
  resetGame: () => void;
}

const STORAGE_KEY = 'xiangbudao:game:v1';
const QUESTION_COUNT = DAILY_QUESTIONS.length;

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
    if (parsed.dayKey !== today && (parsed.dayKey !== yesterday || parsed.finished)) return fallback;
    if (!Array.isArray(parsed.entries) || !parsed.entries.every(isValidStoredEntry)) return fallback;

    const entries = parsed.entries.slice(0, QUESTION_COUNT);
    for (let index = 0; index < entries.length; index += 1) {
      if (entries[index].questionId !== DAILY_QUESTIONS[index].id) return fallback;
    }

    const finished = Boolean(parsed.finished) && entries.length === QUESTION_COUNT;
    const questionStartedAt =
      !finished && entries.length < QUESTION_COUNT && typeof parsed.questionStartedAt === 'number'
        && Number.isFinite(parsed.questionStartedAt)
        ? parsed.questionStartedAt
        : null;

    return {
      dayKey: parsed.dayKey,
      currentIndex: finished ? QUESTION_COUNT : entries.length,
      entries,
      questionStartedAt,
      finished,
      round: isRoundIdentity(parsed.round) ? parsed.round : undefined,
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
        if (previous.entries.length >= QUESTION_COUNT) return previous;

        const question = DAILY_QUESTIONS[previous.entries.length];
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
      if (previous.entries.length >= QUESTION_COUNT) {
        return { ...previous, currentIndex: QUESTION_COUNT, finished: true, questionStartedAt: null };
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

  const currentQuestion = DAILY_QUESTIONS[Math.min(state.currentIndex, QUESTION_COUNT - 1)];
  const currentEntry = state.entries.length ? state.entries[state.entries.length - 1] : null;
  const summary = useMemo(() => summarizeGame(state.entries), [state.entries]);

  const value = useMemo<GameContextValue>(
    () => ({
      state,
      phase,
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
