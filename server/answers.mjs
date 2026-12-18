import { createQuestionDrafts, QuestionDraftError } from './question-drafts.mjs';
import { createPublishedBank } from './published-questions.mjs';
import { createHash, timingSafeEqual } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { LEGACY_BANK_VERSION, answerLimitForBank, bankWasAvailable, defaultBankVersion, isBankVersion, isPublishedBank, modeForBank, questionsForDay } from '../src/data/questions.ts';
import { getShanghaiDate } from '../src/lib/date.ts';
import { evaluateAnswer } from '../src/lib/scoring.ts';

const ID = /^[a-f0-9]{32}$/;
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const MAX_BODY = 8192;
const RETRY_DAYS = 7;
const COLUMNS = ['date', 'question', 'answer', 'accepted_as', 'score', 'timed_out', 'received_at', 'bank_version', 'entity_id', 'resolution'];
const REVIEW_COLUMNS = ['date', 'question', 'answer', 'count', 'bank_version', 'resolution'];

class RequestError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function dayIsValid(value) {
  if (typeof value !== 'string' || !DAY.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(+date) && date.toISOString().slice(0, 10) === value;
}

function questionsForPost(value, published) {
  if (!value || typeof value !== 'object') return null;
  const { dayKey, version, playerId, roundId, answers } = value;
  if (!dayIsValid(dayKey) || !isBankVersion(version)) return null;
  if (!bankWasAvailable(dayKey, version)) return null;
  const today = getShanghaiDate().dayKey;
  const earliest = getShanghaiDate(new Date(Date.now() - RETRY_DAYS * 86_400_000)).dayKey;
  if (dayKey > today || dayKey < earliest) return null;
  if (typeof playerId !== 'string' || !ID.test(playerId) || typeof roundId !== 'string' || !ID.test(roundId)) {
    return null;
  }

  const questions = isPublishedBank(version) ? published.forDay(dayKey, modeForBank(version), version)?.questions
    : questionsForDay(dayKey, version);
  if (!questions) return null;
  const valid = Array.isArray(answers) && answers.length >= 1 && answers.length <= questions.length
    && answers.every((entry, index) => entry
      && entry.questionId === questions[index].id
      && typeof entry.answer === 'string'
      && entry.answer.length <= answerLimitForBank(version)
      && typeof entry.timedOut === 'boolean'
      && (entry.timedOut ? !entry.answer : Boolean(entry.answer.trim())));
  return valid ? questions : null;
}

async function readJson(req) {
  if (req.headers['content-type']?.split(';')[0].trim().toLowerCase() !== 'application/json') {
    throw new RequestError(415, 'expected_json');
  }
  if (Number(req.headers['content-length']) > MAX_BODY) throw new RequestError(413, 'request_too_large');
  const chunks = [];
  let length = 0;
  // Returning early keeps the connection alive long enough to send the 413 response.
  for await (const chunk of req.iterator({ destroyOnReturn: false })) {
    length += chunk.length;
    if (length > MAX_BODY) {
      req.resume();
      throw new RequestError(413, 'request_too_large');
    }
    chunks.push(chunk);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    throw new RequestError(400, 'invalid_json');
  }
}

function json(res, status, value, headers = {}) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    ...headers,
  });
  res.end(JSON.stringify(value));
}

function csvField(value) {
  const text = String(value ?? '');
  const safe = /^[\s\uFEFF]*[=+\-@]|^[\t\r\n]/u.test(text) ? `'${text}` : text;
  return `"${safe.replaceAll('"', '""')}"`;
}

function isAuthorized(req, secret) {
  const authorization = req.headers.authorization;
  if (!secret || !authorization?.startsWith('Bearer ')) return false;
  const hash = (value) => createHash('sha256').update(value).digest();
  return timingSafeEqual(hash(authorization.slice(7)), hash(secret));
}

function openStore(path) {
  mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(path);
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    PRAGMA busy_timeout = 5000;

    CREATE TABLE IF NOT EXISTS rounds (
      id TEXT PRIMARY KEY,
      day_key TEXT NOT NULL,
      bank_version TEXT NOT NULL,
      player_id TEXT NOT NULL,
      total INTEGER,
      is_baseline INTEGER NOT NULL DEFAULT 0
    ) STRICT;

    CREATE UNIQUE INDEX IF NOT EXISTS cohort_player
      ON rounds (day_key, bank_version, player_id) WHERE is_baseline = 1;
    CREATE INDEX IF NOT EXISTS rounds_day ON rounds (day_key);

    CREATE TABLE IF NOT EXISTS answers (
      round_id TEXT NOT NULL REFERENCES rounds (id),
      question_id TEXT NOT NULL,
      answer TEXT NOT NULL,
      accepted_as TEXT,
      score INTEGER NOT NULL,
      timed_out INTEGER NOT NULL,
      received_at TEXT NOT NULL,
      delivered INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY (round_id, question_id)
    ) STRICT;
    CREATE INDEX IF NOT EXISTS answers_delivery ON answers (delivered, received_at);
  `);

  db.exec('BEGIN IMMEDIATE');
  try {
    const columns = new Set(db.prepare('PRAGMA table_info(answers)').all().map(({ name }) => name));
    if (!columns.has('entity_id')) db.exec('ALTER TABLE answers ADD COLUMN entity_id TEXT');
    if (!columns.has('resolution')) db.exec('ALTER TABLE answers ADD COLUMN resolution TEXT');
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }

  const selectRound = db.prepare('SELECT * FROM rounds WHERE id = ?');
  const insertRound = db.prepare('INSERT INTO rounds (id, day_key, bank_version, player_id) VALUES (?, ?, ?, ?)');
  const insertAnswer = db.prepare(`
    INSERT INTO answers (round_id, question_id, answer, accepted_as, score, timed_out, received_at, entity_id, resolution)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT (round_id, question_id) DO NOTHING
  `);
  const sumRound = db.prepare('SELECT COUNT(*) AS count, SUM(score) AS total FROM answers WHERE round_id = ?');
  const priorRound = db.prepare(`
    SELECT 1 FROM rounds WHERE day_key = ? AND bank_version = ? AND player_id = ? AND is_baseline = 1
  `);
  const completeRound = db.prepare('UPDATE rounds SET total = ?, is_baseline = ? WHERE id = ?');

  function saveRound({ roundId, dayKey, version, playerId, answers }, questions) {
    db.exec('BEGIN IMMEDIATE');
    try {
      const round = selectRound.get(roundId);
      if (round && (round.day_key !== dayKey || round.bank_version !== version || round.player_id !== playerId)) {
        throw new RequestError(409, 'round_conflict');
      }
      if (!round) insertRound.run(roundId, dayKey, version, playerId);
      const now = new Date().toISOString();
      for (const [index, entry] of answers.entries()) {
        const answer = entry.answer.trim();
        const evaluation = evaluateAnswer(questions[index], answer, { timedOut: entry.timedOut, version });
        insertAnswer.run(roundId, entry.questionId, answer, evaluation.matchedLabel ?? null, evaluation.score,
          Number(entry.timedOut), now, evaluation.matchedEntityId ?? null, evaluation.resolution ?? null);
      }
      const { count, total } = sumRound.get(roundId);
      if (round?.total == null && count === questions.length) {
        const first = !priorRound.get(dayKey, version, playerId);
        completeRound.run(total, Number(first), roundId);
      }
      db.exec('COMMIT');
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
  }

  const totalHistogram = db.prepare(`
    SELECT total AS score, COUNT(*) AS count FROM rounds
    WHERE day_key = ? AND bank_version = ? AND player_id != ? AND is_baseline = 1
    GROUP BY total ORDER BY total
  `);
  const questionHistograms = db.prepare(`
    SELECT a.question_id, a.score, COUNT(*) AS count FROM rounds r JOIN answers a ON a.round_id = r.id
    WHERE r.day_key = ? AND r.bank_version = ? AND r.player_id != ? AND r.is_baseline = 1
    GROUP BY a.question_id, a.score ORDER BY a.score
  `);
  const answerRows = db.prepare(`
    SELECT r.day_key AS date, a.question_id AS question, a.answer, a.accepted_as, a.score,
           a.timed_out, a.received_at, r.bank_version, a.entity_id, a.resolution
    FROM rounds r JOIN answers a ON a.round_id = r.id
    WHERE r.day_key = ? AND (? = '' OR (r.bank_version GLOB 'museum-*' OR r.bank_version GLOB 'live-museum*') = (? = 'museum'))
    ORDER BY a.received_at
  `);
  const reviewRows = db.prepare(`
    SELECT r.day_key AS date, a.question_id AS question, a.answer, COUNT(*) AS count, r.bank_version,
           COALESCE(a.resolution, 'unlisted') AS resolution
    FROM rounds r JOIN answers a ON a.round_id = r.id
    WHERE r.day_key = ? AND (? = '' OR (r.bank_version GLOB 'museum-*' OR r.bank_version GLOB 'live-museum*') = (? = 'museum'))
      AND a.timed_out = 0 AND a.accepted_as IS NULL AND a.answer != ''
      AND COALESCE(a.resolution, 'unlisted') IN ('unlisted', 'ambiguous')
    GROUP BY a.question_id, a.answer, r.bank_version, a.resolution
    ORDER BY count DESC, question, a.answer
  `);
  const deliveryRows = db.prepare(`
    SELECT a.round_id, r.day_key AS date, a.question_id AS question, a.answer, a.accepted_as, a.score,
           a.timed_out, a.received_at, r.bank_version, a.entity_id, a.resolution
    FROM answers a JOIN rounds r ON r.id = a.round_id
    WHERE a.delivered = 0 ORDER BY a.received_at LIMIT 100
  `);
  const markDelivered = db.prepare('UPDATE answers SET delivered = 1 WHERE round_id = ? AND question_id = ?');

  function getPopulation(dayKey, version, playerId) {
    const total = totalHistogram.all(dayKey, version, playerId);
    const byQuestion = {};
    for (const { question_id, score, count } of questionHistograms.all(dayKey, version, playerId)) {
      (byQuestion[question_id] ??= []).push({ score, count });
    }
    return { sampleSize: total.reduce((sum, { count }) => sum + count, 0), total, byQuestion };
  }

  return { db, saveRound, getPopulation, answerRows, reviewRows, deliveryRows, markDelivered };
}

function createDelivery(store, url, token) {
  const endpoint = url && new URL(url);
  if (endpoint && (endpoint.protocol !== 'https:' || endpoint.username || endpoint.password)) {
    throw new Error('ANSWER_WEBHOOK_URL must be an HTTPS URL without credentials');
  }
  let delivering = false;
  let nextDeliveryAt = 0;
  let backoff = 15_000;

  async function deliver() {
    if (!endpoint || delivering || Date.now() < nextDeliveryAt) return;
    delivering = true;
    try {
      const rows = store.deliveryRows.all();
      if (!rows.length) return;
      const header = { 'Content-Type': 'application/json' };
      if (token) header.Authorization = `Bearer ${token}`;
      const answers = rows.map(({ round_id, ...answer }) => ({
        id: createHash('sha256').update(`${round_id}:${answer.question}`).digest('hex'),
        ...answer,
      }));
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: header,
        body: JSON.stringify({ answers }),
        redirect: 'error',
        signal: AbortSignal.timeout(6000),
      });
      if (response.body) await response.body.cancel();
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      for (const { round_id, question } of rows) store.markDelivered.run(round_id, question);
      backoff = 15_000;
    } catch {
      nextDeliveryAt = Date.now() + backoff;
      backoff = Math.min(backoff * 2, 15 * 60_000);
      console.warn('[xiangbudao] answer webhook delivery failed; queued for retry');
    } finally {
      delivering = false;
    }
  }

  const timer = endpoint ? setInterval(() => void deliver(), 15_000).unref() : null;
  return { deliver, stop: () => clearInterval(timer) };
}

export function createAnswerApi(env = process.env) {
  const localDirectory = env.RAILWAY_ENVIRONMENT_ID ? null : '.data';
  const directory = env.RAILWAY_VOLUME_MOUNT_PATH || localDirectory;
  const dbPath = env.XIANGBUDAO_DB_PATH || (directory && join(directory, 'answers.sqlite'));
  const store = dbPath ? openStore(dbPath) : null;
  const delivery = store ? createDelivery(store, env.ANSWER_WEBHOOK_URL, env.ANSWER_WEBHOOK_TOKEN) : null;
  const published = store ? createPublishedBank(store.db) : null;
  const generateDrafts = createQuestionDrafts(env, published ?? undefined);

  async function handle(req, res, url) {
    try {
      const expectedMethod = {
        '/api/challenge': 'GET',
        '/api/round': 'POST',
        '/api/population': 'GET',
        '/api/owner/access': 'GET',
        '/api/owner/answers.csv': 'GET',
        '/api/owner/review.csv': 'GET',
        '/api/owner/question-drafts': 'POST',
        '/api/owner/questions': 'POST',
        '/api/owner/questions/publish': 'POST',
        '/api/owner/question-review': 'GET',
      }[url.pathname];
      if (!expectedMethod) return json(res, 404, { error: 'not_found' });
      if (req.method !== expectedMethod) {
        return json(res, 405, { error: 'method_not_allowed' }, { Allow: expectedMethod });
      }
      if (url.pathname.startsWith('/api/owner/') && !isAuthorized(req, env.ADMIN_ANSWERS_TOKEN)) {
        return json(res, 401, { error: 'unauthorized' }, { 'WWW-Authenticate': 'Bearer' });
      }
      if (url.pathname === '/api/owner/access') {
        return json(res, 200, { ok: true });
      }
      if (url.pathname === '/api/owner/question-drafts') {
        const drafts = await generateDrafts(await readJson(req));
        return json(res, 200, drafts);
      }
      if (url.pathname === '/api/challenge') {
        const today = getShanghaiDate().dayKey;
        const dayKey = url.searchParams.get('date') ?? today;
        const mode = url.searchParams.get('mode') ?? 'classic';
        if (!dayIsValid(dayKey) || dayKey > today) return json(res, 400, { error: 'invalid_date' });
        if (!['classic', 'museum'].includes(mode)) return json(res, 400, { error: 'invalid_mode' });
        const challenge = published?.forDay(dayKey, mode);
        return json(res, 200, challenge ?? { version: defaultBankVersion(dayKey, mode) });
      }
      if (!store) return json(res, 503, { error: 'answer_store_unavailable' });
      if (url.pathname === '/api/owner/question-review') {
        return json(res, 200, { draft: published.latestDraft() });
      }
      if (url.pathname === '/api/owner/questions') {
        const body = await readJson(req);
        if (typeof body?.requestId !== 'string' || !ID.test(body.requestId)) {
          return json(res, 400, { error: 'invalid_draft_request' });
        }
        const spec = JSON.stringify([body.mode, body.count, body.topic ?? '']);
        const existing = published.draft(body.requestId, spec);
        if (existing) return json(res, 200, existing);
        const drafts = await generateDrafts(body);
        return json(res, 200, published.saveDraft(body.requestId, spec, drafts));
      }
      if (url.pathname === '/api/owner/questions/publish') {
        const body = await readJson(req);
        const { draftId, selected } = body ?? {};
        if (typeof draftId !== 'string' || !ID.test(draftId) || !Array.isArray(selected) ||
            !selected.length || selected.length > 7 || selected.some(index => !Number.isInteger(index) || index < 0) ||
            new Set(selected).size !== selected.length) {
          return json(res, 400, { error: 'invalid_selection' });
        }
        return json(res, 200, published.publish(draftId, [...selected].sort((a, b) => a - b)));
      }

      if (url.pathname === '/api/round') {
        const payload = await readJson(req);
        const questions = questionsForPost(payload, published);
        if (!questions) return json(res, 400, { error: 'invalid_round' });
        store.saveRound(payload, questions);
        json(res, 200, { ok: true });
        void delivery?.deliver();
        return;
      }

      const dayKey = url.searchParams.get('date') ?? getShanghaiDate().dayKey;
      if (!dayIsValid(dayKey)) return json(res, 400, { error: 'invalid_date' });
      if (url.pathname === '/api/population') {
        const playerId = req.headers['x-player-id'] ?? '';
        if (typeof playerId !== 'string' || (playerId && !ID.test(playerId))) {
          return json(res, 400, { error: 'invalid_player' });
        }
        const version = url.searchParams.get('version') ?? LEGACY_BANK_VERSION;
        if (!isBankVersion(version)) return json(res, 400, { error: 'invalid_version' });
        return json(res, 200, store.getPopulation(dayKey, version, playerId));
      }

      const mode = url.searchParams.get('mode') ?? '';
      if (!['', 'classic', 'museum'].includes(mode)) return json(res, 400, { error: 'invalid_mode' });
      const review = url.pathname === '/api/owner/review.csv';
      const columns = review ? REVIEW_COLUMNS : COLUMNS;
      const rows = (review ? store.reviewRows : store.answerRows).all(dayKey, mode, mode);
      const csv = [columns.join(','), ...rows.map((row) => columns.map((key) => csvField(row[key])).join(','))];
      res.writeHead(200, {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="xiangbudao-${review ? 'review-' : ''}${dayKey}.csv"`,
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
      });
      res.end(`\uFEFF${csv.join('\r\n')}\r\n`);
    } catch (error) {
      if (res.writableEnded || res.destroyed) return;
      if (error instanceof RequestError || error instanceof QuestionDraftError) {
        return json(res, error.status, { error: error.message });
      }
      console.error('[xiangbudao] answer API request failed:', error?.code ?? error?.name);
      if (!res.headersSent) json(res, 500, { error: 'internal_error' });
      else res.end();
    }
  }

  return { handle, storageAvailable: Boolean(store), stop: () => delivery?.stop() };
}
