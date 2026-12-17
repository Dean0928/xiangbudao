import { useState, type FormEvent } from 'react';
import { QuestionDraftPanel } from '../components/QuestionDraftPanel';
import { getShanghaiDate } from '../lib/date';

export function OwnerPage() {
  const [showAccessForm, setShowAccessForm] = useState(false);
  const [token, setToken] = useState('');
  const [authorizedToken, setAuthorizedToken] = useState('');
  const [message, setMessage] = useState('');
  const [pending, setPending] = useState(false);

  async function unlock(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const key = token.trim();
    if (pending || !key) return;
    setPending(true);
    setMessage('');
    try {
      const response = await fetch('/api/owner/access', {
        headers: { Authorization: `Bearer ${key}` },
        signal: AbortSignal.timeout(10_000),
      });
      if (response.status === 401) {
        setMessage('访问密钥无效。');
        return;
      }
      if (!response.ok || (await response.json()).ok !== true) throw new Error();
      setAuthorizedToken(key);
      setToken('');
      setShowAccessForm(false);
    } catch {
      setMessage('暂时无法验证，请稍后再试。');
    } finally {
      setPending(false);
    }
  }

  if (authorizedToken) {
    return <OwnerTools token={authorizedToken} lock={() => setAuthorizedToken('')} />;
  }

  return (
    <main className="owner-access">
      {showAccessForm ? (
        <form className="owner-panel owner-access__form" onSubmit={unlock}>
          <input type="password" aria-label="访问密钥" value={token}
            onChange={event => setToken(event.target.value)} autoComplete="current-password" autoFocus required />
          <button type="submit" className="btn btn--primary" disabled={pending || !token.trim()} lang="en">
            Authorised access
          </button>
          {message && <p role="status">{message}</p>}
        </form>
      ) : (
        <button type="button" className="btn btn--primary" onClick={() => setShowAccessForm(true)} lang="en">
          Authorised access
        </button>
      )}
    </main>
  );
}

function OwnerTools({ token, lock }: { token: string; lock: () => void }) {
  const [date, setDate] = useState(() => getShanghaiDate().dayKey);
  const [mode, setMode] = useState('');
  const [message, setMessage] = useState('');
  const [pending, setPending] = useState(false);

  async function download(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const pressed = (event.nativeEvent as SubmitEvent).submitter;
    const review = pressed instanceof HTMLButtonElement && pressed.value === 'review';
    const query = new URLSearchParams({ date, mode });
    setPending(true);
    setMessage('');
    try {
      const response = await fetch(`/api/owner/${review ? 'review' : 'answers'}.csv?${query}`, {
        headers: { Authorization: `Bearer ${token}` },
        signal: AbortSignal.timeout(10_000),
      });
      if (response.status === 401) {
        setMessage('访问密钥无效，或服务器尚未配置密钥。');
      } else if (!response.ok || !response.headers.get('Content-Type')?.startsWith('text/csv')) {
        setMessage('暂时无法导出，请稍后再试。');
      } else {
        const url = URL.createObjectURL(await response.blob());
        const link = document.createElement('a');
        link.href = url;
        link.download = `xiangbudao-${review ? 'review-' : ''}${date}.csv`;
        link.click();
        window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
      }
    } catch {
      setMessage('暂时无法导出，请稍后再试。');
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="container result-main">
      <section className="owner-panel">
        <h1 className="display">导出玩家答案</h1>
        <form onSubmit={download}>
          <label>
            北京日期
            <input type="date" value={date} onChange={(event) => setDate(event.target.value)} required />
          </label>
          <label>
            游戏模式
            <select value={mode} onChange={(event) => setMode(event.target.value)}>
              <option value="">全部</option>
              <option value="classic">想不到</option>
              <option value="museum">万万想不到</option>
            </select>
          </label>
          <button className="btn btn--primary" type="submit" disabled={pending || !date}>
            {pending ? '正在导出…' : '下载 CSV'}
          </button>
          <button className="btn btn--ghost" type="submit" value="review" disabled={pending || !date}>
            下载待审核答案 CSV
          </button>
          {message && <p role="status">{message}</p>}
        </form>
      </section>
      <QuestionDraftPanel token={token} />
      <div className="owner-exit">
        <button type="button" className="btn btn--ghost" onClick={lock}>退出</button>
      </div>
    </main>
  );
}
