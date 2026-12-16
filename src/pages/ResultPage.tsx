import { useEffect, type CSSProperties } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowUpRight,
  Home,
  Refresh,
  Share,
  Star4,
} from '../components/Icons';
import { Confetti } from '../components/Confetti';
import { CountUp } from '../components/CountUp';
import { Mascot } from '../components/Mascot';
import { TopBar } from '../components/TopBar';
import { DAILY_QUESTIONS, SCORE_VERSION } from '../data/questions';
import { getShanghaiDate } from '../lib/date';
import { formatDuration, formatPct, TIERS } from '../lib/scoring';
import type { Tier } from '../lib/scoring';
import { useGame } from '../state/GameContext';

function moodForSummary(total: number, validCount: number, rareCount: number): Tier['mascot'] {
  if (validCount === 0) return 'meh';
  if (total >= 600) return 'wow';
  if (rareCount > 0 || total >= 440) return 'smug';
  return 'curious';
}

export function ResultPage() {
  const navigate = useNavigate();
  const { phase, state, summary, startNewGame } = useGame();
  const today = getShanghaiDate();

  useEffect(() => {
    if (phase === 'idle') navigate('/', { replace: true });
    else if (phase === 'playing') navigate('/play', { replace: true });
    else if (phase === 'feedback') navigate('/feedback', { replace: true });
  }, [phase, navigate]);

  if (phase !== 'finished') {
    return (
      <div className="route-loading" aria-label="正在汇总成绩">
        <span className="route-loading__mark display">?</span>
      </div>
    );
  }

  const persona = summary.persona;
  const rarest = summary.rarest;
  const rarestIndex = rarest ? state.entries.findIndex((entry) => entry === rarest) : -1;
  const rarestQuestion = rarestIndex >= 0 ? DAILY_QUESTIONS[rarestIndex] : null;
  const mood = moodForSummary(summary.total, summary.validCount, summary.rareCount);
  const mascotTone = persona.color === '#FCE553' ? 'cream' : 'yellow';
  const showConfetti = summary.total >= 500 && summary.validCount > 0;
  const heroStyle = { '--persona-color': persona.color, '--persona-soft': persona.soft } as CSSProperties;

  function replay() {
    startNewGame();
    navigate('/play');
  }

  return (
    <div className="result-page" style={heroStyle}>
      {showConfetti ? <Confetti count={26} /> : null}

      <TopBar className="result-topbar">
        <span className="result-topbar__date">
          {today.dateLabel} · {today.weekdayLabel}
        </span>
        <Link to="/" className="icon-btn icon-btn--plain result-topbar__home" aria-label="回到首页">
          <Home size={20} />
        </Link>
      </TopBar>

      <main className="result-main container">
        <div className="result-heading">
          <div>
            <span className="eyebrow eyebrow--cn">
              <span className="result-heading__line" />
              今日脑力报告 / BRAIN REPORT
            </span>
            <h1 className="display result-title">
              你的脑回路，
              <br />
              长<span className="result-title__accent">这样。</span>
            </h1>
          </div>
          <div className="result-date-stamp" aria-hidden="true">
            <span className="result-date-stamp__num display">{today.compactLabel}</span>
            <span className="result-date-stamp__label">DAILY REPORT</span>
            <Star4 size={18} className="result-date-stamp__star" />
          </div>
        </div>

        <section className="report-hero" aria-label="总分与今日人格">
          <div className="report-hero__copy">
            <div className="report-hero__kicker">
              <span className="pill pill--plain">今日挑战 · 7 道题</span>
              <span className="report-hero__version">{SCORE_VERSION}</span>
            </div>

            <div className="report-score">
              <CountUp value={summary.total} className="report-score__num display" duration={1100} />
              <div className="report-score__meta">
                <span className="report-score__max display">/ {summary.maximum}</span>
                <span className="report-score__label">总分</span>
              </div>
            </div>

            <div className="report-persona">
              <span className="pill report-persona__pill">今日人格</span>
              <h2 className="display report-persona__title">{persona.title}</h2>
            </div>
            <p className="report-persona__quip">{persona.quip}</p>

            <dl className="report-stats">
              <div className="report-stat">
                <dt>最冷答案</dt>
                <dd className="font-latin">
                  {rarest ? (
                    <>
                      {formatPct(rarest.evaluation.pct ?? 0)}
                      <small> 想到</small>
                    </>
                  ) : (
                    '—'
                  )}
                </dd>
              </div>
              <div className="report-stat">
                <dt>稀有命中</dt>
                <dd className="font-latin">
                  {summary.rareCount}
                  <small> 题</small>
                </dd>
              </div>
              <div className="report-stat">
                <dt title="预设占比超过 20% 的答案">撞车次数</dt>
                <dd className="font-latin">
                  {summary.crashCount}
                  <small> 次</small>
                </dd>
              </div>
              <div className="report-stat">
                <dt>总用时</dt>
                <dd className="font-latin">
                  {formatDuration(summary.totalSeconds)}
                </dd>
              </div>
            </dl>
          </div>

          <div className="report-hero__art" aria-hidden="true">
            <span className="report-hero__watermark display">?</span>
            <span className="report-hero__seal">
              <Star4 size={15} />
              脑力认证
            </span>
            <Mascot mood={mood} tone={mascotTone} className="report-hero__mascot mascot-tilt" />
            <span className="report-hero__ticket">
              <span className="font-latin">NO. 001</span>
              <span>想到别人想不到的</span>
            </span>
          </div>
        </section>

        <div className="result-grid">
          <section className="report-list" aria-labelledby="report-list-title">
            <div className="report-list__head">
              <div>
                <span className="eyebrow">THE BREAKDOWN</span>
                <h2 className="display report-list__title" id="report-list-title">
                  七道题的脑回路
                </h2>
              </div>
              <span className="report-list__legend">
                <span className="dot" /> 每题 0—100 分
              </span>
            </div>

            <div className="report-rows">
              {state.entries.map((entry, index) => {
                const question = DAILY_QUESTIONS[index];
                const evaluation = entry.evaluation;
                const tier = TIERS[evaluation.tier];
                const isRarest = rarestIndex === index;
                const rowStyle = {
                  '--row-color': tier.color,
                  '--row-soft': tier.soft,
                  '--row-delay': `${0.06 + index * 0.045}s`,
                } as CSSProperties;
                return (
                  <article
                    className={`report-row ${isRarest ? 'is-rarest' : ''} ${
                      evaluation.valid ? '' : 'is-invalid'
                    }`}
                    key={entry.questionId}
                    style={rowStyle}
                  >
                    <span className="report-row__index display">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <div className="report-row__main">
                      <p className="report-row__question">{question.prompt}</p>
                      <div className="report-row__answer">
                        <span className="report-row__answer-label">你的答案</span>
                        <span className={`report-row__answer-value display ${evaluation.valid ? '' : 'is-empty'}`}>
                          {evaluation.timedOut
                            ? '超时未答'
                            : evaluation.answer || '空白'}
                        </span>
                        {evaluation.valid ? (
                          <span className="report-row__tier">{tier.title}</span>
                        ) : (
                          <span className="report-row__tier report-row__tier--invalid">未得分</span>
                        )}
                        {isRarest ? (
                          <span className="report-row__rarest">
                            <Star4 size={11} /> 最冷
                          </span>
                        ) : null}
                      </div>
                    </div>
                    <div className="report-row__score">
                      <span className="report-row__score-num display">{evaluation.score}</span>
                      <span className="report-row__score-unit">分</span>
                    </div>
                    <span className="report-row__bar" aria-hidden="true">
                      <span style={{ width: `${evaluation.score}%`, background: tier.color }} />
                    </span>
                  </article>
                );
              })}
            </div>
          </section>

          <aside className="result-aside">
            <div className={`rare-card ${rarest ? '' : 'rare-card--empty'}`}>
              <div className="rare-card__head">
                <span className="eyebrow eyebrow--cn">
                  <Star4 size={14} />
                  今日最冷答案
                </span>
                <span className="rare-card__badge">
                  {rarest ? `第 ${String(rarestIndex + 1).padStart(2, '0')} 题` : '空缺'}
                </span>
              </div>

              {rarest && rarestQuestion ? (
                <>
                  <p className="rare-card__prompt">{rarestQuestion.prompt}</p>
                  <p className="rare-card__answer display">“{rarest.answer}”</p>
                  <div className="rare-card__foot">
                    <span>
                      只有 <strong>{formatPct(rarest.evaluation.pct ?? 0)}</strong> 的玩家会想到它
                    </span>
                    <span className="rare-card__points font-latin">
                      +{rarest.evaluation.score}
                    </span>
                  </div>
                </>
              ) : (
                <>
                  <p className="rare-card__empty display">
                    一个都没接住，
                    <br />
                    也是一种稀有。
                  </p>
                  <p className="rare-card__empty-sub">
                    下一局，至少把答案写上去。空白不算分，但勇气算。
                  </p>
                </>
              )}
            </div>

            <div className="result-actions">
              <button
                type="button"
                className="btn btn--primary btn--lg result-actions__share"
                onClick={() => navigate('/share')}
              >
                <Share size={20} />
                生成分享卡片
                <ArrowUpRight size={21} className="btn__arrow btn__arrow--up" />
              </button>
              <button type="button" className="btn btn--ghost result-actions__replay" onClick={replay}>
                <Refresh size={17} />
                再玩一次
              </button>
            </div>

            <p className="result-note">
              不编排名，也不替全人类发言。这里只展示你的真实作答与预设稀有度估算；
              撞车＝预设占比超过 20% 的答案。接入实时统计后，数字会跟着人群一起更新。
            </p>
          </aside>
        </div>
      </main>
    </div>
  );
}
