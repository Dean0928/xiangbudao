import { defaultBankVersion, isBankVersion, isPublishedBank, modeForBank, QUESTIONS_PER_CHALLENGE, type GameMode, type Question } from '../data/questions';
import type { GameResultEntry } from './scoring';

export interface RoundIdentity {
  playerId: string;
  roundId: string;
  version: string;
}

interface RoundUpload extends RoundIdentity {
  dayKey: string;
  answers: Array<{ questionId: string; answer: string; timedOut: boolean }>;
}

export interface ScoreBucket {
  score: number;
  count: number;
}

export interface Population {
  sampleSize: number;
  total: ScoreBucket[];
  byQuestion: Record<string, ScoreBucket[]>;
}

const OUTBOX_PREFIX = 'xiangbudao:upload:';
const PLAYER_KEY = 'xiangbudao:player';
const ID = /^[a-f0-9]{32}$/;
const queued = new Map<string, RoundUpload>();
const acknowledged = new Map<string, number>();
let flushing = false;
let flushAgain = false;

function makeId() {
  const bytes = window.crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

export function isRoundIdentity(value: unknown): value is RoundIdentity {
  if (!value || typeof value !== 'object') return false;
  const round = value as Partial<RoundIdentity>;
  return isBankVersion(round.version) && typeof round.playerId === 'string' && ID.test(round.playerId)
    && typeof round.roundId === 'string' && ID.test(round.roundId);
}

export function createRound(dayKey: string, mode: GameMode = 'classic', version = defaultBankVersion(dayKey, mode)): RoundIdentity {
  let playerId = makeId();
  try {
    const saved = JSON.parse(window.localStorage.getItem(PLAYER_KEY) ?? 'null');
    if (saved?.dayKey === dayKey && typeof saved.playerId === 'string' && ID.test(saved.playerId)) {
      playerId = saved.playerId;
    } else {
      window.localStorage.setItem(PLAYER_KEY, JSON.stringify({ dayKey, playerId }));
    }
  } catch {
    // The current tab can still submit when storage is blocked.
  }
  return { playerId, roundId: makeId(), version };
}

export function isChallengePack(value: unknown): value is Question[] {
  return Array.isArray(value) && value.length === QUESTIONS_PER_CHALLENGE && value.every((question, index) =>
    typeof question?.id === 'string' && question.index === index + 1 && typeof question.prompt === 'string' &&
    typeof question.category === 'string' && typeof question.timeLimit === 'number' &&
    Array.isArray(question.answers) && Array.isArray(question.invalidNotes));
}

export async function fetchPublishedChallenge(dayKey: string, mode: GameMode) {
  try {
    const query = new URLSearchParams({ date: dayKey, mode });
    const response = await fetch(`/api/challenge?${query}`, { signal: AbortSignal.timeout(3_000) });
    if (!response.ok) return null;
    const value = await response.json();
    const version: unknown = value?.version;
    if (!isPublishedBank(version) || modeForBank(version) !== mode || !isChallengePack(value.questions)) return null;
    return { version, questions: value.questions };
  } catch {
    return null;
  }
}

export function queueRound(round: RoundIdentity, dayKey: string, entries: GameResultEntry[]) {
  if (entries.length <= (acknowledged.get(round.roundId) ?? 0)) return;
  const upload: RoundUpload = {
    ...round,
    dayKey,
    answers: entries.map(({ questionId, answer, evaluation }) => ({
      questionId,
      answer: evaluation.timedOut ? '' : answer,
      timedOut: evaluation.timedOut,
    })),
  };
  if ((queued.get(round.roundId)?.answers.length ?? 0) > upload.answers.length) return;
  queued.set(round.roundId, upload);
  try {
    const key = OUTBOX_PREFIX + round.roundId;
    const saved = JSON.parse(window.localStorage.getItem(key) ?? 'null') as RoundUpload | null;
    if (!saved || saved.answers.length <= upload.answers.length) {
      window.localStorage.setItem(key, JSON.stringify(upload));
    }
  } catch {
    // Keep the in-memory copy when localStorage is temporarily unavailable.
  }
  void flushRounds();
}

function restoreOutbox() {
  try {
    for (let index = 0; index < window.localStorage.length; index += 1) {
      const key = window.localStorage.key(index);
      if (!key?.startsWith(OUTBOX_PREFIX)) continue;
      const upload = JSON.parse(window.localStorage.getItem(key) ?? 'null') as RoundUpload | null;
      if (!upload || key !== OUTBOX_PREFIX + upload.roundId || !Array.isArray(upload.answers)) continue;
      if ((queued.get(upload.roundId)?.answers.length ?? 0) < upload.answers.length) {
        queued.set(upload.roundId, upload);
      }
    }
  } catch {
    // An unavailable outbox does not interrupt gameplay.
  }
}

export async function flushRounds() {
  if (flushing) {
    flushAgain = true;
    return;
  }
  flushing = true;
  try {
    restoreOutbox();
    for (const upload of queued.values()) {
      const snapshot = JSON.stringify(upload);
      const response = await fetch('/api/round', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: snapshot,
        keepalive: true,
        signal: AbortSignal.timeout(8000),
      });
      if (!response.ok && ![400, 409].includes(response.status)) return;
      if (response.ok && (await response.json()).ok !== true) return;

      if (queued.get(upload.roundId) === upload) queued.delete(upload.roundId);
      if (response.ok) acknowledged.set(upload.roundId, upload.answers.length);
      try {
        const key = OUTBOX_PREFIX + upload.roundId;
        if (window.localStorage.getItem(key) === snapshot) window.localStorage.removeItem(key);
      } catch {
        // Replaying a stored snapshot is safe on the server.
      }
    }
  } catch {
    // The next answer, reconnection or periodic retry will resend the pending snapshot.
  } finally {
    flushing = false;
    if (flushAgain) {
      flushAgain = false;
      void flushRounds();
    }
  }
}

export async function fetchPopulation(dayKey: string, version: string, playerId: string | undefined, signal: AbortSignal) {
  const query = new URLSearchParams({ date: dayKey, version });
  const response = await fetch(`/api/population?${query}`, {
    headers: playerId ? { 'X-Player-Id': playerId } : {},
    signal,
  });
  if (!response.ok) throw new Error('Population unavailable');
  const population: Population = await response.json();
  if (!Number.isInteger(population.sampleSize) || !Array.isArray(population.total) || !population.byQuestion) {
    throw new Error('Invalid population response');
  }
  return population;
}
