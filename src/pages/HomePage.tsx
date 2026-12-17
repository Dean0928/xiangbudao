import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  Asterisk,
  Bolt,
  Check,
  Share,
  Star4,
} from '../components/Icons';
import { Brand } from '../components/Brand';
import { Mascot } from '../components/Mascot';
import { TopBar } from '../components/TopBar';
import { defaultBankVersion, publishedBankVersion } from '../data/questions';
import { dateForDayKey, getShanghaiDate } from '../lib/date';
import { useGame } from '../state/GameContext';

const TICKER_ITEMS = [
  '答案越冷门，分数越高',
  '7 道题，约 3 分钟',
  '不用登录，直接开想',
  '你和大家一样特别',
  '今天，也可能很小众',
  '想到别人想不到的',
];

const RULES = [
  {
    index: '01',
    tone: 'yellow',
    title: '想到什么，写什么',
    copy: '每道题 28 秒。不考背书，考的是你脑子里第一个蹦出来的东西。',
    tag: '28 秒 / 题',
    icon: <Bolt size={28} />,
  },
  {
    index: '02',
    tone: 'lilac',
    title: '越少人想到，分越高',
    copy: '同一个问题，大众答案 20 分起，冷门答案最高 100 分。七题满分 700。',
    tag: '20—100 分 / 题',
    icon: <Asterisk size={28} />,
  },
  {
    index: '03',
    tone: 'mint',
    title: '把脑回路晒出来',
    copy: '结算生成一张不剧透答案的成绩卡片。发出去，让朋友也来想想。',
    tag: '不剧透，放心发',
    icon: <Share size={26} />,
  },
];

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
  const { entries } = state;

  const isCurrent = (date: string) => state.dayKey === date &&
    [defaultBankVersion(date), publishedBankVersion('classic')].includes(state.round?.version ?? '');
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

  const stepNumber = phase === 'feedback' ? Math.max(1, entries.length) : Math.min(state.currentIndex + 1, 7);
  const primaryLabel = finished ? '查看今日成绩' : inProgress ? '继续动脑' : '开始今日挑战';
  const topLabel = finished ? '今日成绩' : inProgress ? '继续挑战' : '开始挑战';

  return (
    <div className="home-page">
      <TopBar>
        <Link to="/wanwan" className="topbar__link home-museum-link">万万想不到</Link>
        <a className="topbar__link" href="#how">
          怎么玩
        </a>
        <button type="button" className="btn btn--sm btn--dark topbar__cta" onClick={goToChallenge} disabled={starting}>
          {topLabel}
          <ArrowRight size={16} />
        </button>
      </TopBar>

      <main>
        <section className="hero container" aria-labelledby="hero-title">
          <div className="hero__copy">
            <div className="hero__eyebrow">
              <span className="pill pill--yellow hero__status">
                <span className={`dot ${finished ? '' : 'dot--live'}`} />
                {finished ? '今日已完成' : inProgress ? `进行中 · 第 ${stepNumber} 题` : '今日挑战已就位'}
              </span>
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

            <p className="hero__lede">
              7 道题，3 分钟。写下脑子里第一个蹦出来的答案——
              <strong>越冷门，分越高。</strong>
            </p>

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
              <a className="btn btn--ghost btn--lg hero__how" href="#how">
                先看看怎么玩
              </a>
            </div>

            <Link className="hero__previous home-museum-link--mobile" to="/wanwan">试试进阶版「万万想不到」 <ArrowUpRight size={14} /></Link>

            {!current && phase !== 'idle' && (
              <Link className="hero__previous" to={roundPath}>
                {phase === 'finished' ? '查看上一局成绩' : '继续上一局'}
              </Link>
            )}

            <ul className="hero__meta" aria-label="游戏信息">
              <li>
                <Check size={16} /> 7 道题
              </li>
              <li>
                <Check size={16} /> 约 3 分钟
              </li>
              <li>
                <Check size={16} /> 不用登录
              </li>
              {finished ? (
                <li>
                  <Check size={16} /> 得分 {entries.reduce((sum, item) => sum + item.evaluation.score, 0)}
                </li>
              ) : null}
            </ul>
          </div>

          <div className="hero__art" aria-hidden="true">
            <span className="hero__blob" />
            <span className="hero__plus hero__plus--one">+</span>
            <span className="hero__plus hero__plus--two">+</span>
            <span className="hero__ring" />
            <Star4 size={38} className="hero__spark hero__spark--one" />
            <Star4 size={24} className="hero__spark hero__spark--two" />

            <div className="hero-ticket">
              <div className="hero-ticket__top">
                <span className="eyebrow">DAILY BRAIN TEST</span>
                <span className="hero-ticket__no">NO. 001</span>
              </div>

              <div className="hero-ticket__stage">
                <span className="hero-ticket__qmark display">?</span>
                <Mascot mood="curious" tone="cream" className="hero-ticket__mascot" />
              </div>

              <div className="hero-ticket__perf" />

              <div className="hero-ticket__bottom">
                <div className="hero-ticket__stat">
                  <span className="hero-ticket__num display">7</span>
                  <span className="hero-ticket__unit">道题</span>
                </div>
                <span className="hero-ticket__slash">/</span>
                <div className="hero-ticket__stat">
                  <span className="hero-ticket__num display">3</span>
                  <span className="hero-ticket__unit">分钟</span>
                </div>
                <span className="hero-ticket__stamp">
                  <Asterisk size={14} /> 想到别人想不到的
                </span>
              </div>
            </div>

            <div className="sticker hero-sticker hero-sticker--rare">
              <Star4 size={18} />
              <span>
                越冷门
                <br />
                越高分
              </span>
              <Star4 size={18} />
            </div>

            <div className="sticker hero-sticker hero-sticker--mint">
              <Check size={16} />
              不用登录
            </div>

            <div className="hero-note">
              <span className="tape hero-note__tape" />
              今天的你，
              <br />
              可以不太合群。
            </div>
          </div>
        </section>

        <div className="ticker" aria-hidden="true">
          <div className="ticker__track">
            {[0, 1].map((group) => (
              <div className="ticker__group" key={group}>
                {TICKER_ITEMS.map((item, index) => (
                  <span className="ticker__item" key={`${group}-${item}`}>
                    <Star4 size={18} className={index % 2 === 0 ? 'ticker__star' : 'ticker__star ticker__star--orange'} />
                    {item}
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>

        <section className="how container" id="how" aria-labelledby="how-title">
          <div className="how__head">
            <div>
              <span className="eyebrow eyebrow--cn">
                <span className="how__rule-line" />
                怎么玩 / HOW IT WORKS
              </span>
              <h2 className="display how__title" id="how-title">
                规则很简单，
                <br />
                想偏<span className="how__accent">很难。</span>
              </h2>
            </div>
            <div className="how__aside">
              <p>
                不用背百科，也不用装聪明。
                <br />
                生活经验、观察力和一点不合群的直觉，都算分。
              </p>
              <span className="how__scribble" aria-hidden="true">
                <svg viewBox="0 0 128 34" fill="none">
                  <path d="M3 21c18-16 39-17 56-5 12 9 25 10 41-3 9-8 18-9 25-4" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
                  <path d="m113 5 13 4-6 12" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
            </div>
          </div>

          <div className="how__grid">
            {RULES.map((rule) => (
              <article className={`rule-card rule-card--${rule.tone}`} key={rule.index}>
                <div className="rule-card__top">
                  <span className="rule-card__num display">{rule.index}</span>
                  <span className="rule-card__icon">{rule.icon}</span>
                </div>
                <h3 className="rule-card__title display">{rule.title}</h3>
                <p className="rule-card__copy">{rule.copy}</p>
                <span className="rule-card__tag">{rule.tag}</span>
                <span className="rule-card__dot rule-card__dot--one" aria-hidden="true" />
                <span className="rule-card__dot rule-card__dot--two" aria-hidden="true" />
              </article>
            ))}
          </div>
        </section>

        <section className="home-cta container" aria-labelledby="home-cta-title">
          <div className="home-cta__card">
            <div className="home-cta__copy">
              <span className="eyebrow home-cta__eyebrow">TODAY&apos;S 7 QUESTIONS</span>
              <h2 className="display home-cta__title" id="home-cta-title">
                今天的 7 道题，
                <br />
                已经准备好了。
              </h2>
              <p>简单，但想拿高分很难。你现在的大脑，值 700 分。</p>
              <button type="button" className="btn btn--dark btn--lg" onClick={goToChallenge} disabled={starting}>
                {primaryLabel}
                <ArrowUpRight size={22} className="btn__arrow btn__arrow--up" />
              </button>
            </div>
            <div className="home-cta__art" aria-hidden="true">
              <span className="home-cta__qmark display">?</span>
              <Mascot mood="smug" tone="yellow" className="home-cta__mascot mascot-tilt" />
              <span className="sticker home-cta__sticker">有点东西</span>
            </div>
          </div>
        </section>
      </main>

      <footer className="footer container">
        <div className="footer__top">
          <div className="footer__brand">
            <Brand />
            <p>想到别人想不到的。</p>
          </div>
          <div className="footer__links">
            <a href="#how">怎么玩</a>
            <button type="button" onClick={goToChallenge} disabled={starting}>
              {primaryLabel}
            </button>
            <span>xiangbudao.online</span>
          </div>
        </div>
        <div className="footer__bottom">
          <span>© 2026 想不到！ · 每日 0 点更新 · 无需登录</span>
          <span>当前稀有度为预设估算，真实数据接入后更新。</span>
        </div>
      </footer>
    </div>
  );
}
