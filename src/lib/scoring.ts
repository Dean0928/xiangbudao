import type { AnswerEntry, Question } from '../data/questions';
import { DAILY_QUESTIONS, TOTAL_SCORE } from '../data/questions';

export type TierKey = 'mythic' | 'rare' | 'fresh' | 'common' | 'crowd' | 'invalid';

export interface Tier {
  key: TierKey;
  title: string;
  quip: string;
  subquip: string;
  color: string;
  soft: string;
  mascot: 'wow' | 'smug' | 'curious' | 'meh' | 'sleepy';
}

export const TIERS: Record<TierKey, Tier> = {
  mythic: {
    key: 'mythic',
    title: '万里挑一',
    quip: '这都能被你想到？',
    subquip: '你的脑子，走了条没人走过的路。',
    color: '#FF593D',
    soft: '#FFD7CF',
    mascot: 'wow',
  },
  rare: {
    key: 'rare',
    title: '小众脑回路',
    quip: '你的脑子走了条小路。',
    subquip: '人不多，但风景不错。',
    color: '#FF8A3D',
    soft: '#FFE4CF',
    mascot: 'wow',
  },
  fresh: {
    key: 'fresh',
    title: '有点想法',
    quip: '有点想法，但不多。',
    subquip: '刚好够让你和大家不太一样。',
    color: '#9B84EC',
    soft: '#D9D0FF',
    mascot: 'smug',
  },
  common: {
    key: 'common',
    title: '正常发挥',
    quip: '你和大家一样特别。',
    subquip: '稳稳落在人类的舒适区。',
    color: '#79B98C',
    soft: '#C9EDB5',
    mascot: 'curious',
  },
  crowd: {
    key: 'crowd',
    title: '全员撞车',
    quip: '今日与全人类高度同步。',
    subquip: '往好处想：你绝不孤单。',
    color: '#F1C93B',
    soft: '#FCE553',
    mascot: 'smug',
  },
  invalid: {
    key: 'invalid',
    title: '脑洞掉线',
    quip: '这次，脑子还在加载。',
    subquip: '没关系，下一题把它想回来。',
    color: '#BFB9AB',
    soft: '#ECE9E1',
    mascot: 'meh',
  },
};

export interface Evaluation {
  valid: boolean;
  answer: string;
  matchedLabel?: string;
  pct?: number;
  score: number;
  tier: TierKey;
  note?: string;
  timedOut: boolean;
}

interface IndexedAnswer {
  entry: AnswerEntry;
  label: string;
}

const answerIndexes = new Map<string, Map<string, IndexedAnswer>>();

export function normalizeAnswer(input: string): string {
  return input
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\s\p{P}\p{S}]/gu, '');
}

function buildIndex(question: Question): Map<string, IndexedAnswer> {
  const index = new Map<string, IndexedAnswer>();
  for (const entry of question.answers) {
    const keys = [entry.label, ...(entry.aliases ?? [])];
    for (const key of keys) {
      const normalized = normalizeAnswer(key);
      if (normalized && !index.has(normalized)) {
        index.set(normalized, { entry, label: entry.label });
      }
    }
  }
  return index;
}

function getIndex(question: Question): Map<string, IndexedAnswer> {
  let index = answerIndexes.get(question.id);
  if (!index) {
    index = buildIndex(question);
    answerIndexes.set(question.id, index);
  }
  return index;
}

const LEADING_FILLER =
  /^(?:我觉得是|我觉得|应该是|答案是|我猜是|我猜|想到的是|想到一个|想到一种|想到一只|想到|一种|一个|一只|一头|一条|一棵|一瓶|一杯|一件|一台|一部|一家|一枚|一根|一块|一把|一支|一张|一辆|一匹|一位|个|只|种|叫)/u;
const TRAILING_PARTICLE = /[吧啊呀哦呢哈嘛啦]+$/u;

function stripFillers(key: string): string[] {
  const variants = new Set<string>();
  let current = key;
  for (let i = 0; i < 3; i += 1) {
    const next = current.replace(LEADING_FILLER, '');
    if (!next || next === current) break;
    current = next;
    variants.add(current);
  }
  for (const candidate of Array.from(variants)) {
    variants.add(candidate.replace(TRAILING_PARTICLE, ''));
  }
  return Array.from(variants);
}

export function scoreFromPct(pct: number): number {
  return Math.max(20, Math.min(100, Math.round(100 - 2.9 * pct)));
}

export function tierFromPct(pct: number): TierKey {
  if (pct <= 1) return 'mythic';
  if (pct <= 5) return 'rare';
  if (pct <= 12) return 'fresh';
  if (pct <= 20) return 'common';
  return 'crowd';
}

export function tierFor(tier: TierKey): Tier {
  return TIERS[tier];
}

export function formatPct(pct: number): string {
  if (pct >= 10) return `${Math.round(pct)}%`;
  if (pct >= 1) return `${pct.toFixed(1).replace(/\.0$/, '')}%`;
  return `${pct.toFixed(2).replace(/0$/, '').replace(/\.0+$/, '')}%`;
}

export function percentNotThoughtOf(pct: number): string {
  const value = Math.max(0, 100 - pct);
  const rounded = Math.round(value * 10) / 10;
  return `${rounded.toFixed(1).replace(/\.0$/, '')}%`;
}

export function evaluateAnswer(
  question: Question,
  rawInput: string,
  options: { timedOut?: boolean } = {},
): Evaluation {
  const raw = rawInput.trim();
  const timedOut = Boolean(options.timedOut);
  const normalized = normalizeAnswer(raw);

  if (!normalized) {
    return {
      valid: false,
      answer: '',
      score: 0,
      tier: 'invalid',
      note: timedOut ? undefined : '空答案可不算想法，下次让它先落地。',
      timedOut,
    };
  }

  const index = getIndex(question);
  let match = index.get(normalized);

  if (!match) {
    for (const variant of stripFillers(normalized)) {
      match = index.get(variant);
      if (match) break;
    }
  }

  if (match) {
    const { entry, label } = match;
    const tier = tierFromPct(entry.pct);
    return {
      valid: true,
      answer: raw,
      matchedLabel: label,
      pct: entry.pct,
      score: scoreFromPct(entry.pct),
      tier,
      timedOut,
    };
  }

  const compact = normalized;
  const note = question.invalidNotes.find((item) =>
    item.match.some((keyword) => {
      const key = normalizeAnswer(keyword);
      return compact.includes(key);
    }),
  )?.note;

  return {
    valid: false,
    answer: raw,
    score: 0,
    tier: 'invalid',
    note,
    timedOut,
  };
}

export interface AnswerExample {
  label: string;
  pct: number;
}

/**
 * 从题库中挑出「常见 / 中间 / 冷门」三个参照答案，方便反馈页展示。
 * 会尽量避开玩家刚刚写的答案，避免重复。
 */
export function getExampleAnswers(
  question: Question,
  excludeLabel?: string,
  count = 3,
): AnswerExample[] {
  const sorted = [...question.answers].sort((x, y) => y.pct - x.pct);
  const pool = sorted.filter((entry) => entry.label !== excludeLabel);
  if (pool.length <= count) {
    return pool.map(({ label, pct }) => ({ label, pct }));
  }

  const picks: AnswerEntry[] = [pool[0], pool[Math.floor(pool.length / 2)], pool[pool.length - 1]];
  for (const entry of pool) {
    if (picks.length >= count) break;
    if (!picks.includes(entry)) picks.push(entry);
  }
  return picks
    .slice(0, count)
    .map(({ label, pct }) => ({ label, pct }))
    .sort((x, y) => y.pct - x.pct);
}

export interface GameResultEntry {
  questionId: string;
  answer: string;
  evaluation: Evaluation;
  secondsUsed: number;
}

export interface GameSummary {
  total: number;
  maximum: number;
  validCount: number;
  rareCount: number;
  crashCount: number;
  totalSeconds: number;
  rarest: GameResultEntry | null;
  averageScore: number;
  persona: Persona;
}

export interface Persona {
  title: string;
  quip: string;
  color: string;
  soft: string;
}

export function getPersona(total: number, validCount: number): Persona {
  if (validCount === 0) {
    return {
      title: '气氛组组长',
      quip: '七个答案，一个都没接住。但今天你来了，这很重要。',
      color: '#FCE553',
      soft: '#FFF4B8',
    };
  }
  if (total >= 600) {
    return {
      title: '脑洞开了天窗',
      quip: '你的脑子，走的是无人区。建议给脑回路买份保险。',
      color: '#FF593D',
      soft: '#FFD7CF',
    };
  }
  if (total >= 500) {
    return {
      title: '稀有小脑瓜',
      quip: '有点小众，但不多。这个度，刚刚好。',
      color: '#D9D0FF',
      soft: '#ECE7FF',
    };
  }
  if (total >= 390) {
    return {
      title: '想法有点东西',
      quip: '大众里带点反骨，人群里回头率不低。',
      color: '#C9EDB5',
      soft: '#E2F5D7',
    };
  }
  if (total >= 260) {
    return {
      title: '全人类同步员',
      quip: '你和大家一样特别。稳定，是一种罕见的才华。',
      color: '#FCE553',
      soft: '#FFF4B8',
    };
  }
  return {
    title: '主流思路观察员',
    quip: '下次，往人少的地方走。答案不丢人，撞车才热闹。',
    color: '#D9D0FF',
    soft: '#ECE7FF',
  };
}

export const RARE_TIER_KEYS: TierKey[] = ['mythic', 'rare'];

export function summarizeGame(entries: GameResultEntry[]): GameSummary {
  const valid = entries.filter((entry) => entry.evaluation.valid);
  const total = entries.reduce((sum, entry) => sum + entry.evaluation.score, 0);
  const totalSeconds = entries.reduce((sum, entry) => sum + entry.secondsUsed, 0);
  const rarest = valid.length
    ? valid.reduce((best, current) =>
        (current.evaluation.pct ?? Infinity) < (best.evaluation.pct ?? Infinity) ? current : best,
      )
    : null;
  const crashCount = entries.filter((entry) => entry.evaluation.valid && (entry.evaluation.pct ?? 0) > 20).length;
  const rareCount = entries.filter(
    (entry) => entry.evaluation.valid && RARE_TIER_KEYS.includes(entry.evaluation.tier),
  ).length;

  return {
    total,
    maximum: TOTAL_SCORE,
    validCount: valid.length,
    rareCount,
    crashCount,
    totalSeconds,
    rarest,
    averageScore: entries.length ? Math.round(total / entries.length) : 0,
    persona: getPersona(total, valid.length),
  };
}

export function formatDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.round(totalSeconds));
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${minutes}分${String(seconds).padStart(2, '0')}秒`;
}

export function getDailyQuestion(index: number): Question {
  return DAILY_QUESTIONS[index] ?? DAILY_QUESTIONS[DAILY_QUESTIONS.length - 1];
}
