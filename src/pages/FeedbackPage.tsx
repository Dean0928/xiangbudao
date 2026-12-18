import { useEffect, type CSSProperties } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Star4 } from '../components/Icons';
import { Brand } from '../components/Brand';
import { Confetti } from '../components/Confetti';
import { CountUp } from '../components/CountUp';
import { Mascot } from '../components/Mascot';
import { ProgressRail } from '../components/ProgressRail';
import { formatPct, getExampleAnswers, TIERS } from '../lib/scoring';
import { useGame } from '../state/GameContext';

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
      <div className="route-loading" aria-label="正在载入本题结果">
        <span className="route-loading__mark display">?</span>
      </div>
    );
  }

  const answeredCount = state.entries.length;
  const question = questions[answeredCount - 1];
  const { evaluation } = currentEntry;
  const tier = TIERS[evaluation.tier];
  const isLast = answeredCount >= questions.length;
  const examples = getExampleAnswers(question, evaluation.matchedLabel, 3);
  const showNormalized = evaluation.valid && evaluation.matchedLabel &&
    evaluation.answer.trim().toLowerCase() !== evaluation.matchedLabel.toLowerCase();
  const status = evaluation.valid ? '命中标准答案' : evaluation.timedOut ? '超时未答'
    : evaluation.resolution === 'ambiguous' ? '答案有歧义'
    : evaluation.resolution === 'excluded' ? '答案不符合条件' : '题库暂未收录';
  const showNote = evaluation.resolution === 'ambiguous' || evaluation.resolution === 'excluded';
  const themeStyle = { '--tier-color': tier.color, '--tier-soft': tier.soft } as CSSProperties;

  function handleNext() {
    goToNextQuestion();
    navigate(isLast ? routes.result : routes.play);
  }

  return (
    <div className="feedback-page" style={themeStyle}>
      {mode !== 'museum' && evaluation.tier === 'mythic' && <Confetti count={20} />}

      <header className="feedback-topbar container">
        <Brand compact />
        <ProgressRail questions={questions} entries={state.entries} currentIndex={answeredCount - 1}
          variant="feedback" className="feedback-topbar__rail" />
        <span className="feedback-topbar__step font-latin">
          {String(answeredCount).padStart(2, '0')} / {String(questions.length).padStart(2, '0')}
        </span>
      </header>

      <main className="feedback-main container">
        <div className="feedback-grid">
          <section className="feedback-card" aria-labelledby="feedback-quip">
            <div className="feedback-card__stripe" aria-hidden="true" />
            <p className="feedback-card__prompt">{question.prompt}</p>
            {mode === 'museum' && question.reference && (
              <a className="museum-reference" href={question.reference} target="_blank" rel="noreferrer">参考资料 ↗</a>
            )}

            {evaluation.answer && (
              <div className="feedback-card__answer">
                <span className="feedback-card__answer-label">你的答案</span>
                <p className="display">{evaluation.answer}</p>
                {showNormalized && <span className="feedback-card__matched">识别为「{evaluation.matchedLabel}」</span>}
              </div>
            )}

            <div className="feedback-card__score">
              <div className="score-big" aria-label={`本题得分 ${evaluation.score} 分`}>
                <CountUp value={evaluation.score} className="score-big__num display" />
                <span className="score-big__unit">分</span>
              </div>
              <div className="score-copy">
                <h1 className="score-copy__quip display" id="feedback-quip">{status}</h1>
                {evaluation.valid && <p className="score-copy__sub">预估占比 <strong>{formatPct(evaluation.pct ?? 0)}</strong></p>}
                {showNote && evaluation.note && <p className="score-copy__sub">{evaluation.note}</p>}
              </div>
            </div>

            <div className="feedback-card__actions">
              <button type="button" className="btn btn--dark btn--lg feedback-next" onClick={handleNext}>
                {isLast ? '查看总分' : '下一题'}<ArrowRight size={22} className="btn__arrow" />
              </button>
            </div>
          </section>

          <aside className="feedback-aside" aria-label="参考答案">
            <div className={`feedback-mascot feedback-mascot--${evaluation.tier}`} aria-hidden="true">
              <span className="feedback-mascot__circle" />
              <Star4 size={26} className="feedback-mascot__star feedback-mascot__star--one" />
              <Star4 size={18} className="feedback-mascot__star feedback-mascot__star--two" />
              <Mascot mood={tier.mascot} tone="cream" className="feedback-mascot__char" />
            </div>
            <div className="examples-card examples-card--valid">
              <div className="examples-card__head"><h2>参考答案</h2><span>预估占比</span></div>
              <ul className="examples-list examples-list--static">
                {examples.map(example => (
                  <li key={example.label}>
                    <span className="examples-list__label">{example.label}</span>
                    <span className="examples-list__pct font-latin">{formatPct(example.pct)}</span>
                  </li>
                ))}
              </ul>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
