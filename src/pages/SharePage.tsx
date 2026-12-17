import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toBlob } from 'html-to-image';
import QRCode from 'qrcode';
import {
  ArrowLeft,
  Check,
  Copy,
  Download,
  LinkIcon,
  Share,
  Star4,
} from '../components/Icons';
import { Brand } from '../components/Brand';
import { Mascot } from '../components/Mascot';
import { TopBar } from '../components/TopBar';
import { SCORE_VERSION } from '../data/questions';
import { dateForDayKey } from '../lib/date';
import {
  formatDuration,
  formatPct,
  percentNotThoughtOf,
  TIERS,
} from '../lib/scoring';
import type { Tier } from '../lib/scoring';
import { useGame } from '../state/GameContext';

const SITE_ORIGIN = 'https://xiangbudao.online';
const EXPORT_WIDTH = 400;
const EXPORT_HEIGHT = 500;

type ShareNavigator = Navigator & {
  share?: (data: { title?: string; text?: string; url?: string }) => Promise<void>;
};

interface ToastState {
  message: string;
  tone: 'ok' | 'error';
}

function moodForShare(total: number, validCount: number, rareCount: number): Tier['mascot'] {
  if (validCount === 0) return 'meh';
  if (total >= 600) return 'wow';
  if (rareCount > 0 || total >= 440) return 'smug';
  return 'curious';
}

async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // 继续走降级复制方案。
  }

  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.top = '-9999px';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.focus();
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    return ok;
  } catch {
    return false;
  }
}

export function SharePage() {
  const navigate = useNavigate();
  const { phase, state, questions, summary, routes, mode } = useGame();
  const siteUrl = mode === 'museum' ? SITE_ORIGIN + routes.home : SITE_ORIGIN;
  const today = dateForDayKey(state.dayKey);

  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [scale, setScale] = useState(1);
  const [isExporting, setIsExporting] = useState(false);
  const [canNativeShare, setCanNativeShare] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);

  const stageRef = useRef<HTMLDivElement>(null);
  const exportRef = useRef<HTMLDivElement>(null);

  const rarest = summary.rarest;
  const rarestIndex = rarest ? state.entries.findIndex((entry) => entry === rarest) : -1;
  const rarestPct = rarest?.evaluation.pct;
  const notThought = rarestPct !== undefined ? percentNotThoughtOf(rarestPct) : null;
  const mood = moodForShare(summary.total, summary.validCount, summary.rareCount);

  const posterLines = useMemo<[string, string, string]>(() => {
    if (rarest && notThought) {
      return ['今天，有一个答案', `${notThought} 的人`, '都没想到。'];
    }
    return ['七个答案，', '一个都没接住。', '但你来过。'];
  }, [rarest, notThought]);

  const shareCaption = useMemo(() => {
    if (rarest && notThought) {
      return [
        `我在「${routes.title}」拿了 ${summary.total}/700 分。`,
        `今天，有一个答案，${notThought} 的人都没想到。`,
        `你以为你很小众？来试试 → ${siteUrl}`,
      ].join('\n');
    }
    return [
      `我在「${routes.title}」拿了 ${summary.total}/700 分。`,
      '七个答案，一个都没接住。今日气氛组组长，正是在下。',
      `来试试你的脑回路 → ${siteUrl}`,
    ].join('\n');
  }, [rarest, notThought, summary.total, routes.title, siteUrl]);

  const sharePreviewLine = rarest && notThought
    ? `今天，有一个答案，${notThought} 的人都没想到。`
    : '七个答案，一个都没接住。但今天你来了。';

  useEffect(() => {
    if (phase === 'idle') navigate(routes.home, { replace: true });
    else if (phase === 'playing') navigate(routes.play, { replace: true });
    else if (phase === 'feedback') navigate(routes.feedback, { replace: true });
  }, [phase, navigate, routes]);

  useEffect(() => {
    let cancelled = false;
    QRCode.toDataURL(siteUrl, {
      margin: 0,
      width: 240,
      color: { dark: '#202020', light: '#FFFFFF' },
    })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl(null);
      });
    return () => {
      cancelled = true;
    };
  }, [siteUrl]);

  useEffect(() => {
    setCanNativeShare(typeof (navigator as ShareNavigator).share === 'function');
  }, []);

  useEffect(() => {
    const node = stageRef.current;
    if (!node) return undefined;

    const update = () => {
      const width = node.clientWidth;
      if (width > 0) setScale(width / EXPORT_WIDTH);
    };
    update();

    const resizeObserver =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(update) : null;
    resizeObserver?.observe(node);
    window.addEventListener('resize', update);

    return () => {
      resizeObserver?.disconnect();
      window.removeEventListener('resize', update);
    };
  }, [phase]);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  function showToast(message: string, tone: ToastState['tone'] = 'ok') {
    setToast({ message, tone });
  }

  async function handleSave() {
    if (!exportRef.current || isExporting || !qrDataUrl) return;
    setIsExporting(true);
    try {
      if (document.fonts?.ready) await document.fonts.ready;
      const blob = await toBlob(exportRef.current, {
        width: EXPORT_WIDTH,
        height: EXPORT_HEIGHT,
        pixelRatio: 1080 / EXPORT_WIDTH,
        backgroundColor: '#F8F7F2',
        cacheBust: true,
        style: {
          transform: 'none',
        },
      });
      if (!blob) throw new Error('empty export');

      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = `xiangbudao-${today.dayKey}.png`;
      link.rel = 'noopener';
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 5000);
      showToast('分享卡片已保存，快去发吧');
    } catch {
      showToast('导出没成功，请再点一次保存', 'error');
    } finally {
      setIsExporting(false);
    }
  }

  async function handleShare() {
    const shareNavigator = navigator as ShareNavigator;
    if (typeof shareNavigator.share === 'function') {
      try {
        await shareNavigator.share({
          title: routes.title,
          text: shareCaption,
          url: siteUrl,
        });
        return;
      } catch (error) {
        if ((error as DOMException | undefined)?.name === 'AbortError') return;
      }
    }
    const ok = await copyToClipboard(shareCaption);
    if (ok) showToast('分享文案已复制，去粘给朋友吧');
    else showToast('复制没成功，请手动选择文案复制', 'error');
  }

  async function handleCopyCaption() {
    const ok = await copyToClipboard(shareCaption);
    if (ok) showToast('分享文案已复制');
    else showToast('复制没成功，请手动选择文案复制', 'error');
  }

  async function handleCopyLink() {
    const ok = await copyToClipboard(siteUrl);
    if (ok) showToast('挑战链接已复制');
    else showToast('复制没成功，请手动复制链接', 'error');
  }

  if (phase !== 'finished') {
    return (
      <div className="route-loading" aria-label="正在准备分享卡片">
        <span className="route-loading__mark display">?</span>
      </div>
    );
  }

  const exportStyle = { '--share-scale': scale } as CSSProperties;

  return (
    <div className="share-page">
      <span className="share-page__orb share-page__orb--one" aria-hidden="true" />
      <span className="share-page__orb share-page__orb--two" aria-hidden="true" />
      <span className="share-page__plus share-page__plus--one" aria-hidden="true">
        +
      </span>
      <span className="share-page__plus share-page__plus--two" aria-hidden="true">
        +
      </span>

      <TopBar light compactBrand className="share-topbar">
        <Link to={routes.result} className="share-back">
          <ArrowLeft size={16} />
          返回成绩
        </Link>
      </TopBar>

      <main className="share-main container">
        <section className="share-copy" aria-labelledby="share-title">
          <span className="eyebrow share-eyebrow">
            <span className="dot" />
            SHARE YOUR BRAIN
          </span>
          <h1 className="display share-title" id="share-title">
            把这份<span className="share-title__accent">小众</span>，
            <br />
            甩到群里。
          </h1>
          <p className="share-lede">
            一张不剧透答案的成绩卡片。发到朋友圈、小红书或群里，让朋友也来测测自己的脑回路。
          </p>

          <div className="share-actions">
            <button
              type="button"
              className="btn btn--lg btn--primary share-save"
              onClick={handleSave}
              disabled={isExporting || !qrDataUrl}
            >
              {isExporting ? (
                <span className="share-spinner" aria-hidden="true" />
              ) : (
                <Download size={21} />
              )}
              {isExporting ? '正在生成卡片…' : '保存分享卡片'}
            </button>

            <div className="share-tools">
              <button type="button" className="share-tool" onClick={handleShare}>
                <Share size={17} />
                {canNativeShare ? '系统分享' : '分享给朋友'}
              </button>
              <button type="button" className="share-tool" onClick={handleCopyCaption}>
                <Copy size={16} />
                复制文案
              </button>
              <button type="button" className="share-tool" onClick={handleCopyLink}>
                <LinkIcon size={16} />
                复制链接
              </button>
            </div>
          </div>

          <div className="share-copyline">
            <span className="share-copyline__label">分享文案预览</span>
            <p>{sharePreviewLine}</p>
          </div>

          <p className="share-privacy">
            <Check size={15} />
            卡片只展示总分、占比和用时，不泄露你的具体答案。
          </p>
        </section>

        <section className="share-preview" aria-label="分享卡片预览">
          <div className="share-preview__backdrop" aria-hidden="true" />
          <span className="sticker share-preview__sticker" aria-hidden="true">
            <Star4 size={14} /> 不剧透答案
          </span>
          <div className="share-stage" ref={stageRef}>
            <div className="share-export" ref={exportRef} style={exportStyle}>
              <div className="share-poster">
                <header className="poster-header">
                  <div className="poster-brand">
                    <Brand plain compact />
                    <span className="poster-brand__domain font-latin">{siteUrl.replace('https://', '')}</span>
                  </div>
                  <span className="poster-date">每日脑报 · {today.compactLabel}</span>
                </header>

                <div className="poster-hook">
                  <p className="poster-hook__line">{posterLines[0]}</p>
                  <p className="poster-hook__line poster-hook__line--emphasis">
                    {rarest && notThought ? (
                      <>
                        <span className="poster-hook__pct display">{notThought}</span> 的人
                      </>
                    ) : (
                      posterLines[1]
                    )}
                  </p>
                  <p className="poster-hook__line">{posterLines[2]}</p>
                  <span className="poster-hook__badge display" aria-hidden="true">
                    {rarest ? '冷门\n认证' : '气氛\n认证'}
                  </span>
                </div>

                <div className="poster-score-row">
                  <div className="poster-score">
                    <span className="poster-score__num display">{summary.total}</span>
                    <span className="poster-score__max font-latin">/ 700</span>
                  </div>
                  <div className="poster-persona">
                    <span className="poster-persona__label">今日人格</span>
                    <strong className="display">{summary.persona.title}</strong>
                  </div>
                </div>

                <div className="poster-board">
                  <div className="poster-chart">
                    <div className="poster-chart__head">
                      <span>7 题得分</span>
                      <span className="font-latin">SCORE MAP</span>
                    </div>
                    <div className="poster-chart__bars" aria-hidden="true">
                      {state.entries.map((entry, index) => {
                        const evaluation = entry.evaluation;
                        const tier = TIERS[evaluation.tier];
                        const isRarest = rarestIndex === index;
                        return (
                          <span
                            key={entry.questionId}
                            className={`poster-chart__bar ${isRarest ? 'is-rarest' : ''} ${
                              evaluation.valid ? '' : 'is-miss'
                            }`}
                            style={{
                              height: `${evaluation.valid ? Math.max(14, evaluation.score) : 7}%`,
                              background: evaluation.valid ? tier.color : '#E1DCD0',
                            }}
                          />
                        );
                      })}
                    </div>
                    <div className="poster-chart__labels font-latin" aria-hidden="true">
                      {questions.map((question) => (
                        <span key={question.id}>{question.index}</span>
                      ))}
                    </div>
                  </div>

                  <div className="poster-board__stats">
                    <div className="poster-stat">
                      <span>最冷占比</span>
                      <strong className="font-latin">{rarest ? formatPct(rarestPct ?? 0) : '—'}</strong>
                    </div>
                    <div className="poster-stat">
                      <span>稀有命中</span>
                      <strong className="font-latin">{summary.rareCount} 题</strong>
                    </div>
                    <div className="poster-stat">
                      <span>撞车次数</span>
                      <strong className="font-latin">{summary.crashCount} 次</strong>
                    </div>
                    <div className="poster-stat">
                      <span>总用时</span>
                      <strong>{formatDuration(summary.totalSeconds)}</strong>
                    </div>
                  </div>
                </div>

                <div className="poster-footer">
                  <div className="poster-footer__left">
                    <Mascot mood={mood} tone="cream" className="poster-footer__mascot" />
                    <div className="poster-footer__copy">
                      <p className="display">你以为你很小众？</p>
                      <p className="poster-footer__cta display">来，试试。</p>
                    </div>
                  </div>
                  <div className="poster-qr">
                    {qrDataUrl ? (
                      <img src={qrDataUrl} alt={`扫码进入${routes.title}`} width={58} height={58} />
                    ) : (
                      <span className="poster-qr__placeholder" aria-hidden="true" />
                    )}
                    <span>扫码开想</span>
                  </div>
                </div>

                <p className="poster-fineprint">
                  {SCORE_VERSION} · 非实时统计 · 已隐藏具体答案
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      {toast ? (
        <div
          className={`toast share-toast ${toast.tone === 'error' ? 'toast--error' : ''}`}
          role="status"
          aria-live="polite"
        >
          {toast.message}
        </div>
      ) : null}
    </div>
  );
}
