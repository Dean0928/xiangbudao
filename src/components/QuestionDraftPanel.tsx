import { useRef, useState, type FormEvent } from 'react';

type Edition = 'classic' | 'museum';

interface QuestionDraft {
  id: string;
  firstDay: string;
  mode: Edition;
  category: string;
  prompt: string;
  helper: string;
  references: string[];
  answers: Array<{ label: string; aliases: string[]; verification: string }>;
  ambiguousForms: Array<{ form: string; labels: string[] }>;
}

interface PublishedBatch {
  status: 'published';
  source: 'deepseek';
  model: string;
  topic: string;
  questions: QuestionDraft[];
}

const EDITION_LABELS: Record<Edition, string> = { classic: '想不到', museum: '万万想不到' };
const ERRORS: Record<string, string> = {
  unauthorized: '站主密钥无效。',
  deepseek_not_configured: 'Railway 还未配置 DeepSeek API 密钥。',
  deepseek_key_invalid: 'DeepSeek API 密钥无效。',
  deepseek_balance: 'DeepSeek 账户余额不足。',
  deepseek_rate_limit: '请求过多，请稍后再试。',
  deepseek_timeout: '生成超时，可以减少题数后再试。',
  deepseek_invalid_draft: '草稿不完整、重复或格式不符。可改题材或减少题数后再试。',
  draft_generation_in_progress: '已有一个扩题请求在运行，请等它完成。',
  invalid_draft_request: '请选择有效的模式与题数，题材限 100 字。',
  answer_store_unavailable: '题库存储暂时不可用，请稍后再试。',
  published_question_exists: '生成的题已经在题库里，请再生成一批。',
};

export function QuestionDraftPanel({ token }: { token: string }) {
  const [mode, setMode] = useState<Edition | 'both'>('both');
  const [count, setCount] = useState(1);
  const [topic, setTopic] = useState('');
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState('');
  const [batch, setBatch] = useState<PublishedBatch>();
  const lastRequest = useRef<{ spec: string; id: string } | null>(null);

  async function generate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const input = { mode, count, topic: topic.trim() };
    const spec = JSON.stringify(input);
    const requestId = lastRequest.current?.spec === spec ? lastRequest.current.id : crypto.randomUUID().replaceAll('-', '');
    lastRequest.current = { spec, id: requestId };
    setPending(true);
    setMessage('');
    try {
      const response = await fetch('/api/owner/questions', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...input, requestId }),
        signal: AbortSignal.timeout(52_000),
      });
      const value = await response.json();
      if (!response.ok) {
        setMessage(ERRORS[value?.error] ?? '暂时无法发布，请稍后再试。');
        return;
      }
      if (value?.status !== 'published' || !Array.isArray(value.questions)) {
        setMessage('发布结果无法读取。重试可查询同一批题的结果。');
        return;
      }
      lastRequest.current = null;
      setBatch(value as PublishedBatch);
      setMessage(`已入库 ${value.questions.length} 道，按下方日期上线。`);
    } catch (error) {
      setMessage(error instanceof DOMException && error.name === 'TimeoutError'
        ? '等待发布超时。请点击重试确认这一批的结果。'
        : '未能确认发布结果，请重试。');
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="owner-panel owner-drafts" aria-labelledby="owner-drafts-title">
      <h2 className="display" id="owner-drafts-title">扩题</h2>
      <form onSubmit={generate}>
        <label>
          扩题模式
          <select value={mode} onChange={event => setMode(event.target.value as Edition | 'both')}>
            <option value="both">两个模式</option>
            <option value="classic">想不到</option>
            <option value="museum">万万想不到</option>
          </select>
        </label>
        <label>
          每个模式生成几道
          <select value={count} onChange={event => setCount(Number(event.target.value))}>
            <option value="1">1 道</option>
            <option value="2">2 道</option>
            <option value="3">3 道</option>
          </select>
        </label>
        <label>
          题材（选填）
          <input type="text" value={topic} maxLength={100} placeholder="留空由 DeepSeek 自行选题"
            onChange={event => setTopic(event.target.value)} />
        </label>
        <button type="submit" className="btn btn--primary" disabled={pending}>
          {pending ? '正在生成并发布…' : '生成并发布'}
        </button>
        <p>新题从最早明天起，每个模式每天加入一道。</p>
        {message && <p role="status">{message}</p>}
      </form>

      {batch && (
        <div className="owner-drafts__results">
          {batch.questions.map((question) => (
            <details key={question.id}>
              <summary>{question.firstDay} · {EDITION_LABELS[question.mode]} · {question.prompt}</summary>
              <p>{question.helper}</p>
              <ul>
                {question.answers.map(answer => (
                  <li key={answer.label}>
                    <strong>{answer.label}</strong>{answer.aliases.length ? `（${answer.aliases.join('、')}）` : ''}
                    <br />{answer.verification}
                  </li>
                ))}
              </ul>
              <p>待核验线索：{question.references.join('、')}</p>
              {question.ambiguousForms.length > 0 && (
                <p>需消歧：{question.ambiguousForms.map(item => `${item.form}（${item.labels.join('、')}）`).join('；')}</p>
              )}
            </details>
          ))}
        </div>
      )}
    </section>
  );
}
