import { useEffect, useRef, useState, type FormEvent } from 'react';

type Edition = 'classic' | 'museum';
type Mode = Edition | 'both';

interface QuestionDraft {
  mode: Edition;
  prompt: string;
  helper: string;
  references: string[];
  answers: Array<{ label: string; aliases: string[]; verification: string }>;
  ambiguousForms: Array<{ form: string; labels: string[] }>;
}

interface DraftBatch {
  id: string;
  status: 'candidate';
  questions: QuestionDraft[];
}

const EDITION_LABELS: Record<Edition, string> = { classic: '想不到', museum: '万万想不到' };
const ERRORS: Record<string, string> = {
  unauthorized: '站主密钥无效。',
  deepseek_not_configured: '尚未配置 DeepSeek 密钥。',
  deepseek_key_invalid: 'DeepSeek 密钥无效。',
  deepseek_balance: 'DeepSeek 余额不足。',
  deepseek_rate_limit: '请求过多，请稍后重试。',
  deepseek_timeout: '生成超时，请重试。',
  deepseek_invalid_draft: '生成的草稿未通过校验，请重试。',
  draft_generation_in_progress: '已有生成请求在运行。',
  invalid_draft_request: '请检查题数和题材。',
  answer_store_unavailable: '题库暂时不可用。',
  published_question_exists: '勾选中有已发布的题，请重新选择。',
  draft_not_found: '找不到这批草稿。',
  draft_already_published: '这批草稿已发布。',
};

export function QuestionDraftPanel({ token }: { token: string }) {
  const [mode, setMode] = useState<Mode>('museum');
  const [count, setCount] = useState(7);
  const [topic, setTopic] = useState('');
  const [pending, setPending] = useState<'generate' | 'publish'>();
  const [message, setMessage] = useState('');
  const [batch, setBatch] = useState<DraftBatch>();
  const [checked, setChecked] = useState<number[]>([]);
  const lastRequest = useRef<{ spec: string; id: string } | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/owner/question-review', { headers: { Authorization: `Bearer ${token}` }, signal: controller.signal })
      .then(response => response.ok ? response.json() : null)
      .then(value => {
        if (!controller.signal.aborted && value?.draft?.status === 'candidate') {
          setBatch(current => current ?? value.draft);
        }
      }).catch(() => {});
    return () => controller.abort();
  }, [token]);

  async function request(path: string, body: object, action: 'generate' | 'publish') {
    setPending(action);
    setMessage('');
    try {
      const response = await fetch(path, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(action === 'generate' ? 52_000 : 10_000),
      });
      const value = await response.json();
      if (!response.ok) {
        setMessage(ERRORS[value?.error] ?? '操作失败，请重试。');
        return null;
      }
      return value;
    } catch {
      setMessage('连接中断，请重试。');
      return null;
    } finally {
      setPending(undefined);
    }
  }

  async function generate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const input = { mode, count, topic: topic.trim() };
    const spec = JSON.stringify(input);
    const requestId = lastRequest.current?.spec === spec ? lastRequest.current.id : crypto.randomUUID().replaceAll('-', '');
    lastRequest.current = { spec, id: requestId };
    const value = await request('/api/owner/questions', { ...input, requestId }, 'generate');
    if (value?.status === 'candidate' && Array.isArray(value.questions)) {
      lastRequest.current = null;
      setBatch(value);
      setChecked([]);
    }
  }

  async function publish() {
    if (!batch || !checked.length || pending) return;
    const value = await request('/api/owner/questions/publish', { draftId: batch.id, selected: checked }, 'publish');
    if (value?.status === 'published' && Array.isArray(value.questions)) {
      setBatch(undefined);
      setChecked([]);
      setMessage(`已上线 ${value.questions.length} 道题。`);
    }
  }

  const maximum = mode === 'museum' ? 7 : 3;

  return (
    <section className="owner-panel owner-drafts" aria-labelledby="owner-drafts-title">
      <h2 className="display" id="owner-drafts-title">扩题</h2>
      <form onSubmit={generate}>
        <label>
          模式
          <select value={mode} disabled={Boolean(pending)} onChange={event => {
            const next = event.target.value as Mode;
            setMode(next);
            setCount(current => Math.min(current, next === 'museum' ? 7 : 3));
          }}>
            <option value="museum">万万想不到</option>
            <option value="classic">想不到</option>
            <option value="both">两个模式</option>
          </select>
        </label>
        <label>
          {mode === 'both' ? '每个模式的题数' : '题数'}
          <select value={count} disabled={Boolean(pending)} onChange={event => setCount(Number(event.target.value))}>
            {Array.from({ length: maximum }, (_, index) => <option key={index} value={index + 1}>{index + 1} 道</option>)}
          </select>
        </label>
        <label>
          题材（选填）
          <input type="text" value={topic} disabled={Boolean(pending)} maxLength={100}
            onChange={event => setTopic(event.target.value)} />
        </label>
        <button type="submit" className="btn btn--primary" disabled={Boolean(pending)}>
          {pending === 'generate' ? '生成中…' : '生成草稿'}
        </button>
      </form>

      {batch && (
        <div className="owner-drafts__results">
          <h3>审核草稿</h3>
          {batch.questions.map((question, index) => (
            <div className="owner-draft" key={question.prompt}>
              <label className="owner-draft__check">
                <input type="checkbox" disabled={Boolean(pending)} checked={checked.includes(index)}
                  onChange={event => setChecked(current => event.target.checked
                    ? [...current, index] : current.filter(item => item !== index))} />
                <span>{EDITION_LABELS[question.mode]} · {question.prompt}</span>
              </label>
              <details>
                <summary>参考答案</summary>
                {question.helper && <p>{question.helper}</p>}
                <ul>
                  {question.answers.map(answer => (
                    <li key={answer.label}>
                      <strong>{answer.label}</strong>{answer.aliases.length ? `（${answer.aliases.join('、')}）` : ''}
                      <br />{answer.verification}
                    </li>
                  ))}
                </ul>
                <p>核验线索：{question.references.join('、')}</p>
                {question.ambiguousForms.length > 0 && (
                  <p>需消歧：{question.ambiguousForms.map(item => `${item.form}（${item.labels.join('、')}）`).join('；')}</p>
                )}
              </details>
            </div>
          ))}
          <button type="button" className="btn btn--primary" onClick={publish} disabled={!checked.length || Boolean(pending)}>
            {pending === 'publish' ? '发布中…' : `发布所选${checked.length ? `（${checked.length}）` : ''}`}
          </button>
        </div>
      )}
      {message && <p className="owner-drafts__status" role="status">{message}</p>}
    </section>
  );
}
