import { useEffect, type CSSProperties } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Check, Close, Star4 } from '../components/Icons';
import { Brand } from '../components/Brand';
import { Confetti } from '../components/Confetti';
import { CountUp } from '../components/CountUp';
import { Mascot } from '../components/Mascot';
import { ProgressRail } from '../components/ProgressRail';
import {
  formatPct,
  getExampleAnswers,
  TIERS,
  tierFromPct,
} from '../lib/scoring';
import { useGame } from '../state/GameContext';

const METER_MAX = 30;

export function FeedbackPage() {
  const navigate = useNavigate();
  const { phase, state, questions, currentEntry, goToNextQuestion, routes, mode } = useGame();

  useEffect(() => {
    if (phase === 'idle') navigate(routes.home, { replace: true });
    else if (phase === 'playing') navigate(routes.play, { replace: true });
    else if (phase === 'finished') navigate(routes.result, { replace: true });
  }, [phase, navigate, routes]);

  if (phase !== 'feedback' || !currentEntry) {
    return (
      <div className="route-loading" aria-label="正在整理本题反馈">
        <span className="route-loading__mark display">?</span>
      </div>
    );
  }

  const answeredCount = state.entries.length;
  const question = questions[answeredCount - 1];
  const evaluation = currentEntry.evaluation;
  const tier = TIERS[evaluation.tier];
  const valid = evaluation.valid;
  const isLast = answeredCount >= questions.length;
  const examples = getExampleAnswers(question, valid ? evaluation.matchedLabel : undefined, 3);
  const maxExamplePct = Math.max(...examples.map((item) => item.pct), 1);
  const markerPercent = valid && evaluation.pct !== undefined
    ? Math.min(97, Math.max(3, (evaluation.pct / METER_MAX) * 100))
    : 0;
  const showOriginal =
    valid &&
    evaluation.matchedLabel &&
    evaluation.answer.trim().toLowerCase() !== evaluation.matchedLabel.toLowerCase();

  const themeStyle = {
    '--tier-color': tier.color,
    '--tier-soft': tier.soft,
  } as CSSProperties;

  function handleNext() {
    goToNextQuestion();
    navigate(isLast ? routes.result : routes.play);
  }

  const museumQuip = valid ? '命中标准答案' : evaluation.timedOut
    ? '本题时间已到' : evaluation.resolution === 'ambiguous' ? '这个叫法有多个意思' : '题库暂未识别';
  const quip = mode === 'museum' ? museumQuip : valid
    ? tier.quip
    : evaluation.timedOut
      ? '时间到，脑子还在加载。'
      : evaluation.resolution === 'ambiguous' ? '这个叫法有多个意思。' : '这个答案暂未命中题库。';

  const subcopy = valid
    ? `预估有 ${formatPct(evaluation.pct ?? 0)} 的人会想到它。${tier.subquip}`
    : evaluation.timedOut
      ? '28 秒走完，想法还没落地。下一题别客气。'
      : (evaluation.note ?? tier.subquip);

  return (
    <div className="feedback-page" style={themeStyle}>
      {mode !== 'museum' && evaluation.tier === 'mythic' ? <Confetti count={20} /> : null}

      <header className="feedback-topbar container">
        <Brand compact />
        <ProgressRail
          questions={questions}
          entries={state.entries}
          currentIndex={Math.max(0, answeredCount - 1)}
          variant="feedback"
          className="feedback-topbar__rail"
        />
        <span className="feedback-topbar__step font-latin">
          {String(answeredCount).padStart(2, '0')} / {String(questions.length).padStart(2, '0')}
        </span>
      </header>

      <main className="feedback-main container">
        <div className="feedback-grid">
          <section className="feedback-card" aria-labelledby="feedback-quip">
            <div className="feedback-card__stripe" aria-hidden="true" />

            <div className="feedback-card__head">
              <div className="feedback-card__meta">
                <span className="feedback-card__num display">
                  {String(question.index).padStart(2, '0')}
                </span>
                <span className="pill pill--plain">{question.category}</span>
                <span className="feedback-card__of">第 {question.index} 题反馈</span>
              </div>
              <span className={`result-chip ${valid ? 'is-valid' : 'is-invalid'}`}>
                {valid ? <Check size={14} /> : <Close size={14} />}
                {valid ? '有效答案' : evaluation.timedOut ? '超时未答' : '没接住'}
              </span>
            </div>

            <p className="feedback-card__prompt">{question.prompt}</p>
            {mode === 'museum' && question.reference && (
              <a className="museum-reference" href={question.reference} target="_blank" rel="noreferrer">查看本题参考资料 ↗</a>
            )}

            <div className="feedback-card__answer">
              <span className="feedback-card__answer-label">你的答案</span>
              <p className={`display ${!evaluation.answer ? 'is-empty' : ''}`}>
                {evaluation.timedOut
                  ? '（时间到，脑子还在路上）'
                  : evaluation.answer || '（空白）'}
              </p>
              {showOriginal ? (
                <span className="feedback-card__matched">识别为「{evaluation.matchedLabel}」</span>
              ) : null}
            </div>

            <div className="feedback-card__score">
              <div className="score-big" aria-label={`本题得分 ${evaluation.score} 分`}>
                <CountUp value={evaluation.score} className="score-big__num display" />
                <span className="score-big__unit">分</span>
              </div>

              <div className="score-copy">
                <span className="score-copy__tier">{valid ? tier.title : '脑洞掉线'}</span>
                <h1 className="score-copy__quip display" id="feedback-quip">
                  {quip}
                </h1>
                <p className="score-copy__sub">
                  {valid ? (
                    <>
                      只有 <strong>{formatPct(evaluation.pct ?? 0)}</strong> 的玩家会想到它。
                      {tier.subquip}
                    </>
                  ) : (
                    subcopy
                  )}
                </p>
              </div>
            </div>

            <div className="feedback-card__actions">
              <button type="button" className="btn btn--dark btn--lg feedback-next" onClick={handleNext}>
                {isLast ? '交卷，看看总分' : '下一题'}
                <ArrowRight size={22} className="btn__arrow" />
              </button>
              <span className="feedback-card__remaining">
                用时 {Math.max(1, currentEntry.secondsUsed)} 秒
                <span>·</span>
                {isLast ? '7 题全部完成' : `还剩 ${questions.length - answeredCount} 题`}
              </span>
            </div>
          </section>

          <aside className="feedback-aside" aria-label="本题稀有度信息">
            <div className={`feedback-mascot feedback-mascot--${evaluation.tier}`}>
              <span className="feedback-mascot__circle" aria-hidden="true" />
              <Star4 size={26} className="feedback-mascot__star feedback-mascot__star--one" />
              <Star4 size={18} className="feedback-mascot__star feedback-mascot__star--two" />
              <span className="feedback-mascot__sticker">
                {valid ? tier.title : evaluation.timedOut ? '下次快点' : '再想一步'}
              </span>
              <Mascot
                mood={valid ? tier.mascot : evaluation.timedOut ? 'sleepy' : 'meh'}
                tone="cream"
                className="feedback-mascot__char"
              />
            </div>

            {valid ? (
              <>
                <div className="rarity-card">
                  <div className="rarity-card__head">
                    <span className="eyebrow eyebrow--cn">稀有度刻度</span>
                    <span className="rarity-card__badge">预设估算</span>
                  </div>
                  <div className="rarity-meter">
                    <div className="rarity-meter__track" aria-hidden="true">
                      <span className="rarity-meter__zone" style={{ width: '16.67%', background: '#FF593D' }} />
                      <span className="rarity-meter__zone" style={{ width: '23.33%', background: '#FF9A58' }} />
                      <span className="rarity-meter__zone" style={{ width: '26.67%', background: '#D9D0FF' }} />
                      <span className="rarity-meter__zone" style={{ width: '33.33%', background: '#C9EDB5' }} />
                    </div>
                    <span
                      className="rarity-meter__marker"
                      style={{ left: `${markerPercent}%` }}
                      aria-hidden="true"
                    >
                      <span className="rarity-meter__bubble">{formatPct(evaluation.pct ?? 0)}</span>
                      <span className="rarity-meter__pin" />
                    </span>
                    <div className="rarity-meter__labels" aria-hidden="true">
                      <span>超冷门</span>
                      <span>小众</span>
                      <span>正常</span>
                      <span>大路货</span>
                    </div>
                  </div>
                  <p className="rarity-card__note">
                    预估有多少比例的玩家会想到你的答案。数字越小，脑回路越偏。
                  </p>
                </div>

                <div className="examples-card">
                  <div className="examples-card__head">
                    <h2>这道题，别人也可能想到</h2>
                    <span>预估占比</span>
                  </div>
                  <ul className="examples-list">
                    {examples.map((example) => {
                      const exampleTier = tierFromPct(example.pct);
                      return (
                        <li key={example.label}>
                          <span className="examples-list__label">{example.label}</span>
                          <span className="examples-list__bar" aria-hidden="true">
                            <span
                              className="examples-list__fill"
                              style={{
                                width: `${Math.max(6, (example.pct / maxExamplePct) * 100)}%`,
                                background: TIERS[exampleTier].color,
                              }}
                            />
                          </span>
                          <span className="examples-list__pct font-latin">{formatPct(example.pct)}</span>
                        </li>
                      );
                    })}
                  </ul>
                  <p className="examples-card__note">
                    * 本题按预设稀有度计分，交卷后可与当日玩家得分比较。
                  </p>
                </div>
              </>
            ) : (
              <div className="examples-card examples-card--valid">
                <div className="examples-card__head">
                  <h2>这题可以这样想</h2>
                  <span>参考答案</span>
                </div>
                <ul className="examples-list examples-list--static">
                  {examples.map((example) => (
                    <li key={example.label}>
                      <span className="examples-list__index display">0{examples.indexOf(example) + 1}</span>
                      <span className="examples-list__label">{example.label}</span>
                      <span className="examples-list__pct font-latin">{formatPct(example.pct)}</span>
                    </li>
                  ))}
                </ul>
                <p className="examples-card__note">
                  * 占比为预设题库估算。没接住不要紧，下一题把它想回来。
                </p>
              </div>
            )}
          </aside>
        </div>
      </main>
    </div>
  );
}
