import { AMBIGUOUS_ALIASES, KNOWLEDGE_ALIASES, type KnowledgeEntry } from '../data/knowledgeAliases.ts';
import { LEXICAL_ALIASES } from '../data/lexicalAliases.ts';
import { TOTAL_SCORE, usesConcepts, type Question, type AnswerEntry } from '../data/questions.ts';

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
  matchedEntityId?: string;
  pct?: number;
  score: number;
  tier: TierKey;
  note?: string;
  timedOut: boolean;
  resolution?: 'matched' | 'ambiguous' | 'unlisted' | 'excluded' | 'timeout';
}

const answerIndexes = new WeakMap<Question, Map<string, AnswerEntry>>();

export function normalizeAnswer(input: string): string {
  return input
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\s\p{P}\p{S}]/gu, '');
}

function buildIndex(question: Question): Map<string, AnswerEntry> {
  const index = new Map(question.answers.map((entry) => [normalizeAnswer(entry.label), entry]));
  for (const entry of question.answers) {
    for (const key of entry.aliases ?? []) {
      const normalized = normalizeAnswer(key);
      if (normalized && !index.has(normalized)) {
        index.set(normalized, entry);
      }
    }
  }

  const excluded = new Set(question.invalidNotes.flatMap(({ match }) => match.map(normalizeAnswer)));
  const lexical = new Map<string, AnswerEntry | null>();
  for (const entry of question.answers) {
    for (const key of LEXICAL_ALIASES[question.id]?.[entry.label] ?? []) {
      const normalized = normalizeAnswer(key);
      if (index.has(normalized) || excluded.has(normalized)) continue;
      const previous = lexical.get(normalized);
      lexical.set(normalized, previous === undefined || previous === entry ? entry : null);
    }
  }
  for (const [key, match] of lexical) {
    if (match) index.set(key, match);
  }
  return index;
}

function getIndex(question: Question): Map<string, AnswerEntry> {
  let index = answerIndexes.get(question);
  if (!index) {
    index = buildIndex(question);
    answerIndexes.set(question, index);
  }
  return index;
}

const LEADING_FILLER =
  /^(?:我覺得是|我覺得|我觉得是|我觉得|應該是|应该是|答案是|我猜是|我猜|想到的是|想到|一種|一种|一個|一个|一隻|一只|一頭|一头|一條|一条|一棵|一瓶|一杯|一件|一臺|一台|一部|一家|一枚|一根|一塊|一块|一把|一支|一張|一张|一輛|一辆|一匹|一位|個|个|只|种|叫)/u;
const TRAILING_PARTICLE = /[吧啊呀哦呢哈嘛啦]+$/u;

function stripFillers(key: string): string[] {
  const variants = new Set<string>([key.replace(TRAILING_PARTICLE, '')]);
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
  variants.delete(key);
  variants.delete('');
  return [...variants];
}

interface ConceptMatch {
  answer: AnswerEntry;
  id: string;
}

type ConceptLookup = ConceptMatch | string[];
const conceptIndexes = new WeakMap<Question, Map<string, ConceptLookup>>();
const KNOWLEDGE_BY_QUESTION = new Map<string, KnowledgeEntry[]>();
for (const row of KNOWLEDGE_ALIASES) {
  const group = KNOWLEDGE_BY_QUESTION.get(row.question) ?? [];
  group.push(row);
  KNOWLEDGE_BY_QUESTION.set(row.question, group);
}

export function compactConcept(value: string): string {
  return value.normalize('NFKC').normalize('NFD').replace(/\p{M}/gu, '')
    .replace(/[^\p{L}\p{N}°]/gu, '');
}

function conceptKey(question: Question, compact: string): string {
  // SI symbols are case-sensitive. In particular s ≠ S and C ≠ °C.
  if (question.id === 'museum-named-si' && /^(?:[a-zA-Z]{1,3}|°[Cc]|Ω)$/u.test(compact)) return compact;
  if (question.id === 'museum-fourth-period-d' && /^[A-Za-z]{1,2}$/u.test(compact)) return compact;
  return compact.toLowerCase();
}

function conceptsFor(question: Question): Map<string, ConceptLookup> {
  const cached = conceptIndexes.get(question);
  if (cached) return cached;

  const sourceRows = KNOWLEDGE_BY_QUESTION.get(question.id) ?? [];
  const canonical = new Map<string, ConceptMatch>();
  const alternatives = new Map<string, Map<string, ConceptMatch>>();
  const keyOf = (value: string) => conceptKey(question, compactConcept(value));
  const excluded = new Set(question.invalidNotes.flatMap(({ match }) => match.map(keyOf)));

  for (const answer of question.answers) {
    const key = keyOf(answer.label);
    const sourcedId = sourceRows.find((row) => row.label === answer.label && row.id)?.id;
    const match = { answer, id: sourcedId ?? `${question.id}:${answer.entityId ?? key}` };
    canonical.set(key, match);

    const sourcedForms = sourceRows.filter((row) => row.label === answer.label).flatMap((row) => row.aliases);
    const generated = LEXICAL_ALIASES[question.id]?.[answer.label] ?? [];
    for (const form of [...answer.aliases ?? [], ...sourcedForms, ...generated]) {
      const formKey = keyOf(form);
      if (!formKey || excluded.has(formKey)) continue;
      const set = alternatives.get(formKey) ?? new Map<string, ConceptMatch>();
      set.set(match.id, match);
      alternatives.set(formKey, set);
    }
  }

  const result = new Map<string, ConceptLookup>(canonical);
  for (const [key, matches] of alternatives) {
    if (canonical.has(key)) continue;
    const candidates = [...matches.values()];
    result.set(key, candidates.length === 1 ? candidates[0] : candidates.map(({ answer }) => answer.label));
  }
  for (const [form, labels] of Object.entries(AMBIGUOUS_ALIASES[question.id] ?? {})) {
    result.set(keyOf(form), [...labels]);
  }
  for (const { form, labels } of question.ambiguousForms ?? []) {
    const key = keyOf(form);
    if (!canonical.has(key)) result.set(key, labels);
  }
  conceptIndexes.set(question, result);
  return result;
}

function resolveConcept(question: Question, raw: string): ConceptLookup | undefined {
  const index = conceptsFor(question);
  const compact = compactConcept(raw);
  for (const form of [compact, ...stripFillers(compact)]) {
    const match = index.get(conceptKey(question, form));
    if (match) return match;
  }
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
  options: { timedOut?: boolean; version?: string } = {},
): Evaluation {
  const timedOut = Boolean(options.timedOut);
  const raw = timedOut ? '' : rawInput.trim();
  const normalized = normalizeAnswer(raw);
  const useConcepts = usesConcepts(options.version);

  if (!normalized) {
    return {
      valid: false,
      answer: '',
      score: 0,
      tier: 'invalid',
      note: timedOut ? undefined : '空答案可不算想法，下次让它先落地。',
      timedOut,
      resolution: timedOut ? 'timeout' : 'unlisted',
    };
  }

  let match: AnswerEntry | undefined;
  let matchedEntityId: string | undefined;
  if (useConcepts) {
    const concept = resolveConcept(question, raw);
    if (Array.isArray(concept)) {
      return {
        valid: false, answer: raw, score: 0, tier: 'invalid', timedOut,
        resolution: 'ambiguous', note: `这个叫法可能指${concept.map((label) => `「${label}」`).join('或')}，写全称更明确。`,
      };
    }
    match = concept?.answer;
    matchedEntityId = concept?.id;
  } else {
    const index = getIndex(question);
    for (const variant of [normalized, ...stripFillers(normalized)]) {
      match = index.get(variant);
      if (match) break;
    }
  }

  if (match) {
    const tier = tierFromPct(match.pct);
    return {
      valid: true,
      answer: raw,
      matchedLabel: match.label,
      matchedEntityId,
      resolution: 'matched',
      pct: match.pct,
      score: scoreFromPct(match.pct),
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
    resolution: note ? 'excluded' : 'unlisted',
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
