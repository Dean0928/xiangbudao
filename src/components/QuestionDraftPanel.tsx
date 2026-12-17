import { useState, type FormEvent } from 'react';
import { getShanghaiDate } from '../lib/date';

type Edition = 'classic' | 'museum';

interface QuestionDraft {
  mode: Edition;
  category: string;
  prompt: string;
  helper: string;
  references: string[];
  answers: Array<{ label: string; aliases: string[]; verification: string }>;
  ambiguousForms: Array<{ form: string; labels: string[] }>;
}

interface DraftBatch {
  status: 'candidate';
  source: 'deepseek';
  model: string;
  topic: string;
  questions: QuestionDraft[];
}

const EDITION_LABELS: Record<Edition, string> = { classic: '想不到', museum: '万万想不到' };
const ERRORS: Record<string, string> = {
  unauthorized: '站主密钥无效。',
  deepseek_not_configured: 'Railway 还未配置 DeepSeek API 密钥。',
  deepseek_key_invalid: 'DeepSeek 拒绝了 API 密钥，请检查 Railway 中的配置。',
  deepseek_balance: 'DeepSeek 账户余额不足。',
  deepseek_rate_limit: 'DeepSeek 请求过多，请稍后再试。',
  deepseek_timeout: 'DeepSeek 响应超时，可以减少每个模式的题数后再试。',
  deepseek_invalid_draft: '候选输出不完整、重复或格式不符。可改题材或减少题数后再试。',
  draft_generation_in_progress: '已有一个扩题请求在运行，请等它完成。',
  invalid_draft_request: '请选择有效的模式与题数，题材限 100 字。',
};

export function QuestionDraftPanel({ token }: { token: string }) {
  const [mode, setMode] = useState<Edition | 'both'>('both');
  const [count, setCount] = useState(1);
  const [topic, setTopic] = useState('');
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState('');
  const [batch, setBatch] = useState<DraftBatch>();

  async function generate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || !token.trim()) return;
    setPending(true);
    setMessage('');
    try {
      const response = await fetch('/api/owner/question-drafts', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token.trim()}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode, count, topic }),
        signal: AbortSignal.timeout(52_000),
      });
      const value = await response.json();
      if (!response.ok) {
        setMessage(ERRORS[value?.error] ?? '暂时无法生成候选题，请稍后再试。');
        return;
      }
      if (value?.status !== 'candidate' || !Array.isArray(value.questions)) {
        setMessage('生成服务返回了无法读取的草稿。');
        return;
      }
      setBatch(value as DraftBatch);
      setMessage(`已生成 ${value.questions.length} 道待审核题。`);
    } catch (error) {
      setMessage(error instanceof DOMException && error.name === 'TimeoutError'
        ? '等待生成超时，可以减少题数后再试。'
        : '暂时无法生成候选题，请稍后再试。');
    } finally {
      setPending(false);
    }
  }

  function download() {
    if (!batch) return;
    const file = new Blob([JSON.stringify(batch, null, 2), '\n'], { type: 'application/json' });
    const url = URL.createObjectURL(file);
    const link = document.createElement('a');
    link.href = url;
    link.download = `xiangbudao-deepseek-${getShanghaiDate().dayKey}.json`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
  }

  return (
    <section className="owner-panel owner-drafts" aria-labelledby="owner-drafts-title">
      <h2 className="display" id="owner-drafts-title">DeepSeek 扩题</h2>
      <p>先用上方站主密钥解锁。生成的草稿可下载，审核后再加入题库。</p>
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
          <input type="text" value={topic} maxLength={100} placeholder="例如：水、传统工艺、语言"
            onChange={event => setTopic(event.target.value)} />
        </label>
        <button type="submit" className="btn btn--primary" disabled={pending || !token.trim()}>
          {pending ? '正在生成…' : '生成待审核题'}
        </button>
        <p role="status">{message}</p>
      </form>

      {batch && (
        <div className="owner-drafts__results">
          {batch.questions.map((question) => (
            <details key={question.prompt}>
              <summary>{EDITION_LABELS[question.mode]} · {question.prompt}</summary>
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
          <button type="button" className="btn btn--ghost" onClick={download}>下载题目草稿 JSON</button>
        </div>
      )}
    </section>
  );
}
