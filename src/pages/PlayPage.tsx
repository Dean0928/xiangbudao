import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
  type KeyboardEvent,
} from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Home, Star4 } from '../components/Icons';
import { Brand } from '../components/Brand';
import { ProgressRail } from '../components/ProgressRail';
import { answerLimitForBank } from '../data/questions';
import { useGame } from '../state/GameContext';

function PlayLoading() {
  return (
    <div className="route-loading" aria-label="正在加载题目">
      <span className="route-loading__mark display">?</span>
    </div>
  );
}

function PlayStage() {
  const { state, questions, currentQuestion, answerCurrent, routes } = useGame();
  const [value, setValue] = useState('');
  const answerLimit = answerLimitForBank(state.round?.version);
  const [isComposing, setIsComposing] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const submittedRef = useRef(false);

  const startedAt = state.questionStartedAt ?? Date.now();
  const deadline = startedAt + currentQuestion.timeLimit * 1000;
  const [remainingMs, setRemainingMs] = useState(() => Math.max(0, deadline - Date.now()));

  useEffect(() => {
    const tick = () => setRemainingMs(Math.max(0, deadline - Date.now()));
    tick();
    const timer = window.setInterval(tick, 100);
    return () => window.clearInterval(timer);
  }, [deadline]);

  useEffect(() => {
    const finePointer = window.matchMedia?.('(pointer: fine)').matches;
    if (!finePointer) return undefined;
    const timer = window.setTimeout(() => {
      inputRef.current?.focus({ preventScroll: true });
    }, 220);
    return () => window.clearTimeout(timer);
  }, []);

  const secondsLeft = Math.ceil(remainingMs / 1000);
  const isUrgent = secondsLeft <= 10;
  const isCritical = secondsLeft <= 5;
  const timerProgress = Math.min(1, Math.max(0, remainingMs / (currentQuestion.timeLimit * 1000)));
  const timerStyle = useMemo(
    () => ({ '--timer-progress': `${timerProgress * 360}deg` }) as CSSProperties,
    [timerProgress],
  );

  useEffect(() => {
    if (remainingMs > 0 || submittedRef.current) return;
    submittedRef.current = true;
    answerCurrent('', { timedOut: true });
  }, [remainingMs, answerCurrent]);

  function submitAnswer() {
    const trimmed = value.trim();
    if (!trimmed || submittedRef.current) return;
    submittedRef.current = true;
    answerCurrent(trimmed);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isComposing) return;
    submitAnswer();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key !== 'Enter') return;
    if (event.nativeEvent.isComposing || isComposing) return;
    event.preventDefault();
    submitAnswer();
  }

  return (
    <div className={`play-page ${isCritical ? 'play-page--critical' : ''}`}>
      <header className="play-topbar container">
        <Brand compact />
        <ProgressRail
          questions={questions}
          entries={state.entries}
          currentIndex={state.currentIndex}
          className="play-topbar__rail"
        />
        <Link to={routes.home} className="play-exit" aria-label="暂存进度并返回首页">
          <Home size={17} />
          <span>暂存离开</span>
        </Link>
      </header>

      <main className="play-main container">
        <section className="play-card" aria-labelledby="play-question">
          <Star4 size={28} className="play-card__spark play-card__spark--one" />
          <Star4 size={18} className="play-card__spark play-card__spark--two" />

          <div className="play-card__meta">
            <div className="play-card__tags">
              <span className="play-card__index display">
                {String(currentQuestion.index).padStart(2, '0')}
                <span>/07</span>
              </span>
              <span className="pill play-card__category">{currentQuestion.category}</span>
            </div>

            <div className={`timer ${isUrgent ? 'is-urgent' : ''}`}>
              <span className="timer__label">
                剩余
                <br />
                时间
              </span>
              <div className="timer__ring" style={timerStyle}>
                <span className="timer__num display">{secondsLeft}</span>
                <span className="timer__unit">秒</span>
              </div>
            </div>
          </div>

          <div className="play-card__question">
            <h1 className="display" id="play-question">
              {currentQuestion.prompt}
            </h1>
          </div>

          <div className="play-card__helper">
            <span className="play-card__helper-line" aria-hidden="true" />
            <span>{currentQuestion.helper}</span>
          </div>
        </section>

        <form className="answer-card" onSubmit={handleSubmit} noValidate>
          <label className="answer-card__label" htmlFor="answer-input">
            <span className="eyebrow">YOUR ANSWER</span>
            <span>你的答案</span>
          </label>

          <div className="answer-card__row">
            <div className="answer-input">
              <input
                ref={inputRef}
                id="answer-input"
                name="answer"
                type="text"
                value={value}
                onChange={(event) => setValue(event.target.value)}
                onKeyDown={handleKeyDown}
                onCompositionStart={() => setIsComposing(true)}
                onCompositionEnd={() => setIsComposing(false)}
                placeholder={currentQuestion.placeholder}
                maxLength={answerLimit}
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="off"
                spellCheck={false}
                enterKeyHint="send"
                aria-describedby="answer-help"
              />
              <span className="answer-input__count" aria-hidden="true">
                {value.length}/{answerLimit}
              </span>
            </div>

            <button
              type="submit"
              className="btn btn--dark btn--lg answer-card__submit"
              disabled={!value.trim() || remainingMs <= 0}
            >
              就它了
              <ArrowRight size={21} className="btn__arrow" />
            </button>
          </div>

          <div className="answer-card__foot" id="answer-help">
            <span className="answer-card__tip">
              <span className="dot" />
              每题只能答一次。想清楚，或者别想太多。
            </span>
            <span className="answer-card__kbd" aria-hidden="true">
              Enter <span>↵</span> 提交
            </span>
          </div>
        </form>

        <p className="play-footnote">
          每题 0—100 分，按预设稀有度计分。答题文字和得分会匿名保存，用于扩充题库和生成得分分布，请勿填写个人信息。
        </p>
      </main>
    </div>
  );
}

export function PlayPage() {
  const { phase, currentQuestion, routes } = useGame();
  const navigate = useNavigate();

  useEffect(() => {
    if (phase === 'idle') {
      navigate(routes.home, { replace: true });
    } else if (phase === 'feedback') {
      navigate(routes.feedback, { replace: true });
    } else if (phase === 'finished') {
      navigate(routes.result, { replace: true });
    }
  }, [phase, navigate, routes]);

  if (phase !== 'playing') return <PlayLoading />;

  return <PlayStage key={currentQuestion.id} />;
}
