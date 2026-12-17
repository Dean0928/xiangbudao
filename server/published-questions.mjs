import { randomUUID } from 'node:crypto';
import { defaultBankVersion, publishedBankVersion, questionsForDay } from '../src/data/questions.ts';
import { getShanghaiDate } from '../src/lib/date.ts';
import { promptKey, QuestionDraftError } from './question-drafts.mjs';

const DAY_MS = 86_400_000;
const REPEAT_DAYS = 35;

function nextDay(day) {
  return new Date(Date.parse(day) + DAY_MS).toISOString().slice(0, 10);
}

function playableQuestion(draft) {
  return {
    id: `published-${randomUUID()}`,
    category: draft.category,
    categoryEn: '',
    prompt: draft.prompt,
    helper: draft.helper,
    placeholder: '输入你的答案',
    timeLimit: 28,
    // Use the same preset for every accepted answer until audience data exists.
    answers: draft.answers.map(({ label, aliases }) => ({ label, aliases, pct: 100 / draft.answers.length })),
    invalidNotes: [],
    ambiguousForms: draft.ambiguousForms,
  };
}

export function createPublishedBank(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS question_publications (
      request_id TEXT PRIMARY KEY,
      spec TEXT NOT NULL,
      receipt TEXT NOT NULL
    ) STRICT;

    CREATE TABLE IF NOT EXISTS published_questions (
      prompt_key TEXT PRIMARY KEY,
      mode TEXT NOT NULL CHECK (mode IN ('classic', 'museum')),
      first_day TEXT NOT NULL,
      prompt TEXT NOT NULL,
      question TEXT NOT NULL,
      UNIQUE (mode, first_day)
    ) STRICT;
  `);
  const recent = db.prepare('SELECT mode, prompt FROM published_questions ORDER BY rowid DESC LIMIT 120');
  const byPrompt = db.prepare('SELECT 1 FROM published_questions WHERE prompt_key = ?');
  const latestDay = db.prepare('SELECT MAX(first_day) AS day FROM published_questions WHERE mode = ?');
  const selectReceipt = db.prepare('SELECT spec, receipt FROM question_publications WHERE request_id = ?');
  const insertReceipt = db.prepare('INSERT INTO question_publications VALUES (?, ?, ?)');
  const insertQuestion = db.prepare('INSERT INTO published_questions VALUES (?, ?, ?, ?, ?)');
  const selectForDay = db.prepare(`
    SELECT question FROM published_questions WHERE mode = ? AND first_day <= ?
      AND CAST(julianday(?) - julianday(first_day) AS INTEGER) % ? = 0
    ORDER BY first_day DESC LIMIT 1
  `);

  function receipt(requestId, spec) {
    const row = selectReceipt.get(requestId);
    if (!row) return null;
    if (spec !== row.spec) throw new QuestionDraftError(409, 'publication_request_conflict');
    return JSON.parse(row.receipt);
  }

  function publish(requestId, spec, batch) {
    db.exec('BEGIN IMMEDIATE');
    try {
      const existing = receipt(requestId, spec);
      if (existing) {
        db.exec('COMMIT');
        return existing;
      }
      const tomorrow = nextDay(getShanghaiDate().dayKey);
      const questions = batch.questions.map(draft => {
        const key = promptKey(draft.prompt);
        if (byPrompt.get(key)) throw new QuestionDraftError(409, 'published_question_exists');
        const last = latestDay.get(draft.mode).day;
        const firstDay = last && last >= tomorrow ? nextDay(last) : tomorrow;
        const question = playableQuestion(draft);
        insertQuestion.run(key, draft.mode, firstDay, draft.prompt, JSON.stringify(question));
        return { ...draft, id: question.id, firstDay };
      });
      const result = { ...batch, status: 'published', questions };
      insertReceipt.run(requestId, spec, JSON.stringify(result));
      db.exec('COMMIT');
      return result;
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
  }

  function forDay(dayKey, mode) {
    const row = selectForDay.get(mode, dayKey, dayKey, REPEAT_DAYS);
    if (!row) return null;
    const version = publishedBankVersion(mode);
    const questions = questionsForDay(dayKey, defaultBankVersion(dayKey, mode));
    return { version, questions: [...questions.slice(0, -1), { ...JSON.parse(row.question), index: questions.length }] };
  }

  return { forDay, publish, receipt, recent: () => recent.all(), isPublished: key => Boolean(byPrompt.get(key)) };
}
