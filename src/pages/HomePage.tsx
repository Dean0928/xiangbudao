import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Star4 } from '../components/Icons';
import { Mascot } from '../components/Mascot';
import { TopBar } from '../components/TopBar';
import { defaultBankVersion, isPublishedBank } from '../data/questions';
import { dateForDayKey, getShanghaiDate } from '../lib/date';
import { useGame } from '../state/GameContext';

export function useChallengeDay() {
  const [dayKey, setDayKey] = useState(() => getShanghaiDate().dayKey);

  useEffect(() => {
    const updateDay = () => setDayKey(getShanghaiDate().dayKey);
    const nextMidnight = Date.parse(`${dayKey}T00:00:00+08:00`) + 86_400_000;
    const timer = window.setTimeout(updateDay, Math.max(100, nextMidnight - Date.now()));
    document.addEventListener('visibilitychange', updateDay);
    window.addEventListener('focus', updateDay);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', updateDay);
      window.removeEventListener('focus', updateDay);
    };
  }, [dayKey]);
  return dateForDayKey(dayKey);
}

export function HomePage() {
  const navigate = useNavigate();
  const today = useChallengeDay();
  const { dayKey } = today;
  const { phase, startNewGame, starting, state } = useGame();

  const isCurrent = (date: string) => state.dayKey === date &&
    (defaultBankVersion(date) === state.round?.version || isPublishedBank(state.round?.version));
  const current = isCurrent(dayKey);
  const inProgress = current && (phase === 'playing' || phase === 'feedback');
  const finished = current && phase === 'finished';
  const roundPath = phase === 'feedback' ? '/feedback' : phase === 'finished' ? '/result' : '/play';

  async function goToChallenge() {
    if (phase !== 'idle' && isCurrent(getShanghaiDate().dayKey)) {
      navigate(roundPath);
      return;
    }
    if (await startNewGame()) navigate('/play');
  }

  const primaryLabel = finished ? '查看今日成绩' : inProgress ? '继续动脑' : '开始今日挑战';

  return (
    <div className="home-page">
      <TopBar>
        <Link to="/wanwan" className="topbar__link home-museum-link">万万想不到</Link>
      </TopBar>

      <main>
        <section className="hero container" aria-labelledby="hero-title">
          <div className="hero__copy">
            <div className="hero__eyebrow">
              <span className="hero__date">
                {today.dateLabel} · {today.weekdayLabel}
              </span>
            </div>

            <h1 className="hero__title display" id="hero-title">
              <span className="hero__title-row">你以为</span>
              <span className="hero__title-row hero__title-row--second">
                <span className="hero__title-highlight">你很小众</span>
                <span className="hero__title-q">？</span>
              </span>
            </h1>

            <p className="hero__lede">每日 7 题，每题 28 秒。<strong>答案越少见，得分越高。</strong></p>

            <div className="hero__actions">
              <button
                type="button"
                className="btn btn--primary btn--lg hero__start"
                onClick={goToChallenge}
                disabled={starting}
              >
                {primaryLabel}
                <ArrowRight size={22} className="btn__arrow" />
              </button>
            </div>

            <Link className="hero__previous home-museum-link--mobile" to="/wanwan">万万想不到 <ArrowUpRight size={14} /></Link>

            {!current && phase !== 'idle' && (
              <Link className="hero__previous" to={roundPath}>
                {phase === 'finished' ? '查看上一局成绩' : '继续上一局'}
              </Link>
            )}

          </div>

          <div className="hero__art" aria-hidden="true">
            <span className="hero__blob" />
            <span className="hero__plus hero__plus--one">+</span>
            <span className="hero__plus hero__plus--two">+</span>
            <span className="hero__ring" />
            <Star4 size={38} className="hero__spark hero__spark--one" />
            <Star4 size={24} className="hero__spark hero__spark--two" />

            <div className="hero-ticket">
              <div className="hero-ticket__stage">
                <span className="hero-ticket__qmark display">?</span>
                <Mascot mood="curious" tone="cream" className="hero-ticket__mascot" />
              </div>

            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
