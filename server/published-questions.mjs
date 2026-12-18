import { createHash, randomUUID } from 'node:crypto';
import {
  ACCESSIBLE_MUSEUM_VERSION, defaultBankVersion, MUSEUM_BANK_VERSION,
  publishedBankVersion, questionsForDay,
} from '../src/data/questions.ts';
import { getShanghaiDate } from '../src/lib/date.ts';
import { promptKey, QuestionDraftError } from './question-drafts.mjs';

const DAY_MS = 86_400_000;
const REPEAT_DAYS = 35;

function playableQuestion(draft) {
  return {
    id: `published-${randomUUID()}`,
    category: draft.category,
    categoryEn: '',
    prompt: draft.prompt,
    helper: draft.helper,
    placeholder: '',
    timeLimit: 28,
    answers: draft.answers.map(({ label, aliases }) => ({ label, aliases, pct: 100 / draft.answers.length })),
    invalidNotes: [],
    ambiguousForms: draft.ambiguousForms,
  };
}

function withNewQuestions(base, additions) {
  return [...additions, ...base.slice(0, base.length - additions.length)]
    .map((question, index) => ({ ...question, index: index + 1 }));
}

export function createPublishedBank(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS published_questions (
      prompt_key TEXT PRIMARY KEY,
      mode TEXT NOT NULL CHECK (mode IN ('classic', 'museum')),
      first_day TEXT NOT NULL,
      prompt TEXT NOT NULL,
      question TEXT NOT NULL,
      UNIQUE (mode, first_day)
    ) STRICT;

    CREATE TABLE IF NOT EXISTS question_draft_batches (
      id TEXT PRIMARY KEY,
      spec TEXT NOT NULL,
      draft TEXT NOT NULL,
      receipt TEXT
    ) STRICT;

    CREATE TABLE IF NOT EXISTS confirmed_questions (
      prompt_key TEXT PRIMARY KEY,
      mode TEXT NOT NULL CHECK (mode IN ('classic', 'museum')),
      first_day TEXT NOT NULL,
      prompt TEXT NOT NULL,
      question TEXT NOT NULL
    ) STRICT;
    CREATE INDEX IF NOT EXISTS confirmed_questions_by_day ON confirmed_questions (mode, first_day);

    CREATE TABLE IF NOT EXISTS challenge_revisions (
      version TEXT PRIMARY KEY,
      mode TEXT NOT NULL CHECK (mode IN ('classic', 'museum')),
      day_key TEXT NOT NULL,
      questions TEXT NOT NULL
    ) STRICT;
    CREATE INDEX IF NOT EXISTS challenge_revisions_by_day ON challenge_revisions (mode, day_key);
  `);
  const recent = db.prepare('SELECT mode, prompt FROM confirmed_questions ORDER BY rowid DESC LIMIT 100');
  const byPrompt = db.prepare(`
    SELECT 1 FROM confirmed_questions WHERE prompt_key = ?
    UNION ALL SELECT 1 FROM published_questions WHERE prompt_key = ? LIMIT 1
  `);
  const selectDraft = db.prepare('SELECT spec, draft, receipt FROM question_draft_batches WHERE id = ?');
  const selectLatest = db.prepare('SELECT draft, receipt FROM question_draft_batches ORDER BY rowid DESC LIMIT 1');
  const insertDraft = db.prepare('INSERT INTO question_draft_batches (id, spec, draft) VALUES (?, ?, ?) ON CONFLICT DO NOTHING');
  const updateReceipt = db.prepare('UPDATE question_draft_batches SET receipt = ? WHERE id = ?');
  const insertQuestion = db.prepare('INSERT INTO confirmed_questions VALUES (?, ?, ?, ?, ?)');
  const insertRevision = db.prepare('INSERT INTO challenge_revisions VALUES (?, ?, ?, ?)');
  const latestRevision = db.prepare(`
    SELECT version, questions FROM challenge_revisions WHERE day_key = ? AND mode = ? ORDER BY rowid DESC LIMIT 1
  `);
  const exactRevision = db.prepare('SELECT version, questions FROM challenge_revisions WHERE day_key = ? AND mode = ? AND version = ?');
  const latestConfirmed = db.prepare(`
    SELECT question FROM confirmed_questions WHERE mode = ? AND first_day = ? ORDER BY rowid DESC LIMIT ?
  `);
  const countEarlier = db.prepare('SELECT COUNT(*) AS count FROM confirmed_questions WHERE mode = ? AND first_day < ?');
  const selectEarlier = db.prepare(`
    SELECT question FROM confirmed_questions WHERE mode = ? AND first_day < ? ORDER BY rowid LIMIT 1 OFFSET ?
  `);
  const selectLegacy = db.prepare(`
    SELECT question FROM published_questions WHERE mode = ? AND first_day <= ?
      AND CAST(julianday(?) - julianday(first_day) AS INTEGER) % ? = 0
    ORDER BY first_day DESC LIMIT 1
  `);

  function isPublished(key) {
    return Boolean(byPrompt.get(key, key));
  }

  function draft(requestId, spec) {
    const row = selectDraft.get(requestId);
    if (!row) return null;
    if (spec !== row.spec) throw new QuestionDraftError(409, 'publication_request_conflict');
    return JSON.parse(row.draft);
  }

  function saveDraft(requestId, spec, batch) {
    insertDraft.run(requestId, spec, JSON.stringify({ ...batch, id: requestId }));
    return draft(requestId, spec);
  }

  function publish(draftId, selected) {
    db.exec('BEGIN IMMEDIATE');
    try {
      const row = selectDraft.get(draftId);
      if (!row) throw new QuestionDraftError(404, 'draft_not_found');
      if (row.receipt) {
        const result = JSON.parse(row.receipt);
        if (JSON.stringify(result.selected) !== JSON.stringify(selected)) {
          throw new QuestionDraftError(409, 'draft_already_published');
        }
        db.exec('COMMIT');
        return result;
      }
      const batch = JSON.parse(row.draft);
      if (selected.some(index => index >= batch.questions.length)) throw new QuestionDraftError(400, 'invalid_selection');
      const today = getShanghaiDate().dayKey;
      const questions = selected.map(index => {
        const draftQuestion = batch.questions[index];
        const key = promptKey(draftQuestion.prompt);
        if (isPublished(key)) throw new QuestionDraftError(409, 'published_question_exists');
        const question = playableQuestion(draftQuestion);
        insertQuestion.run(key, draftQuestion.mode, today, question.prompt, JSON.stringify(question));
        return { ...draftQuestion, id: question.id };
      });
      for (const mode of new Set(questions.map(question => question.mode))) {
        const base = questionsForDay(today, defaultBankVersion(today, mode));
        const latest = latestConfirmed.all(mode, today, base.length).reverse()
          .map(({ question }) => JSON.parse(question));
        const pack = withNewQuestions(base, latest);
        const version = `${publishedBankVersion(mode)}-${randomUUID().replaceAll('-', '')}`;
        insertRevision.run(version, mode, today, JSON.stringify(pack));
      }
      const result = { ...batch, status: 'published', firstDay: today, selected, questions };
      updateReceipt.run(JSON.stringify(result), draftId);
      db.exec('COMMIT');
      return result;
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
  }

  function legacyForDay(dayKey, mode) {
    const row = selectLegacy.get(mode, dayKey, dayKey, REPEAT_DAYS);
    if (!row) return null;
    const fallback = defaultBankVersion(dayKey, mode);
    const base = questionsForDay(dayKey, fallback === ACCESSIBLE_MUSEUM_VERSION ? MUSEUM_BANK_VERSION : fallback);
    return {
      version: publishedBankVersion(mode),
      questions: [...base.slice(0, -1), { ...JSON.parse(row.question), index: base.length }],
    };
  }

  function recurringForDay(dayKey, mode) {
    const dayNumber = Date.parse(dayKey) / DAY_MS;
    const until = new Date((dayNumber - 6) * DAY_MS).toISOString().slice(0, 10);
    const { count } = countEarlier.get(mode, until);
    if (!count || (count === 1 && dayNumber % 7 !== 0)) return null;
    const { question: raw } = selectEarlier.get(mode, until, dayNumber % count);
    const question = JSON.parse(raw);
    const revision = createHash('sha256').update(`${dayKey}:${question.id}`).digest('hex').slice(0, 32);
    const base = questionsForDay(dayKey, defaultBankVersion(dayKey, mode));
    return { version: `${publishedBankVersion(mode)}-${revision}`, questions: withNewQuestions(base, [question]) };
  }

  function forDay(dayKey, mode, version) {
    if (version === publishedBankVersion(mode)) return legacyForDay(dayKey, mode);
    const row = version ? exactRevision.get(dayKey, mode, version) : latestRevision.get(dayKey, mode);
    if (row) return { version: row.version, questions: JSON.parse(row.questions) };
    const recurring = recurringForDay(dayKey, mode);
    if (version) return recurring?.version === version ? recurring : null;
    if (recurring) return recurring;
    if (mode === 'museum' && defaultBankVersion(dayKey, mode) === ACCESSIBLE_MUSEUM_VERSION) return null;
    return legacyForDay(dayKey, mode);
  }

  function latestDraft() {
    const row = selectLatest.get();
    return row && !row.receipt ? JSON.parse(row.draft) : null;
  }

  return { forDay, draft, latestDraft, saveDraft, publish, recent: () => recent.all(), isPublished };
}
