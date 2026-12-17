import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight } from '../components/Icons';
import { TopBar } from '../components/TopBar';
import { getShanghaiDate } from '../lib/date';
import { useGame } from '../state/GameContext';
import { defaultBankVersion, publishedBankVersion } from '../data/questions';
import { useChallengeDay } from './HomePage';

export function MuseumHome() {
  const { state, phase, routes, startNewGame, starting } = useGame();
  const navigate = useNavigate();
  const today = useChallengeDay();
  const isCurrent = (date: string) => state.dayKey === date &&
    [defaultBankVersion(date, 'museum'), publishedBankVersion('museum')].includes(state.round?.version ?? '');
  const current = isCurrent(today.dayKey);
  const resumePath = phase === 'feedback' ? routes.feedback : phase === 'finished' ? routes.result : routes.play;
  const action = current && phase === 'finished' ? '查看今日成绩' : current && phase !== 'idle' ? '继续挑战' : '开始今日挑战';

  async function begin() {
    if (phase !== 'idle' && isCurrent(getShanghaiDate().dayKey)) {
      navigate(resumePath);
      return;
    }
    if (await startNewGame()) navigate(routes.play);
  }

  return (
    <div className="museum-home">
      <TopBar>
        <Link className="museum-back" to="/">返回想不到</Link>
      </TopBar>
      <main className="museum-main container">
        <section className="museum-intro" aria-labelledby="museum-title">
          <div className="museum-intro__copy">
            <p className="museum-date">{today.dateLabel} · {today.weekdayLabel}</p>
            <h1 id="museum-title">万万想不到</h1>
            <p className="museum-intro__description">科学、人类学、哲学和历史。每天七题，每题写一个你想得出的答案。答得越少见，分越高。</p>
            <div className="museum-intro__actions">
              <button type="button" className="btn btn--lg btn--primary" onClick={begin} disabled={starting}>{action}<ArrowRight size={19} /></button>
              {!current && phase !== 'idle' && <Link className="museum-back" to={resumePath}>{phase === 'finished' ? '查看上一局成绩' : '继续上一局'}</Link>}
            </div>
          </div>
          <div className="museum-drawing" aria-hidden="true">
            <div className="museum-arch museum-arch--outer" />
            <div className="museum-arch museum-arch--inner" />
            <div className="museum-object">
              <i /><i /><i />
              <span />
            </div>
            <div className="museum-plinth" />
          </div>
        </section>
        <div className="museum-details">
          <span>7 道题</span>
          <span>每题 28 秒</span>
          <span>北京时间零点换题</span>
        </div>
      </main>
    </div>
  );
}
