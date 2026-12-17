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
import { FlightChart } from '../components/FlightChart';
import { TopBar } from '../components/TopBar';
import { LEGACY_BANK_VERSION } from '../data/questions';
import { dateForDayKey } from '../lib/date';
import { formatDuration, formatPct, TIERS } from '../lib/scoring';
import { useGame } from '../state/GameContext';

export function ResultPage() {
  const navigate = useNavigate();
  const { phase, state, questions, summary, startNewGame, starting, routes, mode } = useGame();
  const today = dateForDayKey(state.dayKey);

  useEffect(() => {
    if (phase === 'idle') navigate(routes.home, { replace: true });
    else if (phase === 'playing') navigate(routes.play, { replace: true });
    else if (phase === 'feedback') navigate(routes.feedback, { replace: true });
  }, [phase, navigate, routes]);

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
  const rarestQuestion = rarestIndex >= 0 ? questions[rarestIndex] : null;
  const showConfetti = mode !== 'museum' && summary.total >= 500 && summary.validCount > 0;
  const heroStyle = { '--persona-color': persona.color, '--persona-soft': persona.soft } as CSSProperties;

  async function replay() {
    if (await startNewGame()) navigate(routes.play);
  }

  return (
    <div className="result-page" style={heroStyle}>
      {showConfetti ? <Confetti count={26} /> : null}

      <TopBar className="result-topbar">
        <span className="result-topbar__date">
          {today.dateLabel} · {today.weekdayLabel}
        </span>
        <Link to={routes.home} className="icon-btn icon-btn--plain result-topbar__home" aria-label="回到首页">
          <Home size={20} />
        </Link>
      </TopBar>

      <main className="result-main container">
        <FlightChart
          key={state.dayKey}
          dayKey={state.dayKey}
          version={state.round?.version ?? LEGACY_BANK_VERSION}
          questions={questions}
          playerId={state.round?.playerId}
          total={summary.total}
          entries={state.entries}
          comparable={Boolean(state.round)}
        />
        <div className="result-summary">
          <div>
            <h2 className="display">{persona.title}</h2>
            <p>{persona.quip}</p>
          </div>
          <dl>
            <div><dt>稀有命中</dt><dd>{summary.rareCount} 题</dd></div>
            <div><dt>撞车次数</dt><dd>{summary.crashCount} 次</dd></div>
            <div><dt>答题用时</dt><dd>{formatDuration(summary.totalSeconds)}</dd></div>
          </dl>
        </div>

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
                const question = questions[index];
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
                      预估有 <strong>{formatPct(rarest.evaluation.pct ?? 0)}</strong> 的人会想到它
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
                onClick={() => navigate(routes.share)}
              >
                <Share size={20} />
                生成分享卡片
                <ArrowUpRight size={21} className="btn__arrow btn__arrow--up" />
              </button>
              <button type="button" className="btn btn--ghost result-actions__replay" onClick={replay} disabled={starting}>
                <Refresh size={17} />
                再玩一次
              </button>
            </div>

            <p className="result-note">
              计分和撞车次数使用预设答案占比。散点来自同一版题库中，其他浏览器当天的首个完整成绩。
            </p>
          </aside>
        </div>
      </main>
    </div>
  );
}
