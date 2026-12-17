import { useEffect, useState, type CSSProperties } from 'react';
import { TOTAL_SCORE, type Question } from '../data/questions';
import { fetchPopulation, type Population, type ScoreBucket } from '../lib/roundSync';
import type { GameResultEntry } from '../lib/scoring';

const DOT_LIMIT = 200;
const CHECK_INTERVAL = 30_000;
const NUMBER = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 1 });
const DELTA = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 1, signDisplay: 'exceptZero' });

function median(buckets: ScoreBucket[], count: number) {
  const lower = Math.floor((count - 1) / 2);
  const upper = Math.floor(count / 2);
  let seen = 0;
  let start: number | undefined;
  for (const bucket of buckets) {
    seen += bucket.count;
    if (seen > lower) start ??= bucket.score;
    if (seen > upper && start !== undefined) return (start + bucket.score) / 2;
  }
  return null;
}

function scatterPoints(buckets: ScoreBucket[], total: number, maximum: number) {
  if (!total || !buckets.length) return [];
  const size = Math.min(total, DOT_LIMIT);
  const rows = new Map<number, number[]>();
  let bucketIndex = 0;
  let seen = buckets[0].count;

  for (let index = 0; index < size; index += 1) {
    const rank = Math.floor(((index + 0.5) * total) / size);
    while (rank >= seen && bucketIndex < buckets.length - 1) {
      bucketIndex += 1;
      seen += buckets[bucketIndex].count;
    }
    const score = buckets[bucketIndex].score;
    const band = Math.round((score / maximum) * 32);
    const row = rows.get(band) ?? [];
    row.push(score);
    rows.set(band, row);
  }

  return [...rows].flatMap(([band, row]) => {
    const center = (row.length - 1) / 2;
    const step = Math.min(5, 76 / Math.max(1, row.length - 1));
    const room = Math.min(19, 42 - center * step);
    const offset = room * (2 * ((band * 0.61803398875 + 0.27) % 1) - 1);
    return row.map((score, index) => ({ score, x: 50 + offset + (index - center) * step }));
  });
}

function usePopulation(dayKey: string, version: string, playerId?: string) {
  const [state, setState] = useState<{ data?: Population; failed?: boolean }>({});

  useEffect(() => {
    let pending: AbortController | undefined;
    function refresh() {
      pending?.abort();
      const controller = new AbortController();
      pending = controller;
      const timeout = window.setTimeout(() => controller.abort('timeout'), 6500);
      void fetchPopulation(dayKey, version, playerId, controller.signal)
        .then((data) => {
          if (!controller.signal.aborted) setState({ data });
        })
        .catch(() => {
          if (!controller.signal.aborted || controller.signal.reason === 'timeout') {
            setState((previous) => ({ ...previous, failed: true }));
          }
        })
        .finally(() => window.clearTimeout(timeout));
    }
    refresh();
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') refresh();
    }, CHECK_INTERVAL);
    window.addEventListener('online', refresh);
    return () => {
      pending?.abort();
      window.clearInterval(timer);
      window.removeEventListener('online', refresh);
    };
  }, [dayKey, version, playerId]);

  return state;
}

interface FlightChartProps {
  dayKey: string;
  version: string;
  questions: readonly Question[];
  playerId?: string;
  total: number;
  entries: GameResultEntry[];
  comparable: boolean;
}

export function FlightChart({ dayKey, version, questions, playerId, total, entries, comparable }: FlightChartProps) {
  const [selected, setSelected] = useState(-1);
  const question = questions[selected];
  const ownScore = selected < 0 ? total : entries[selected].evaluation.score;
  const maximum = selected < 0 ? TOTAL_SCORE : 100;
  const { data, failed } = usePopulation(dayKey, version, playerId);
  const buckets = (question ? data?.byQuestion[question.id] : data?.total) ?? [];
  const count = buckets.reduce((sum, bucket) => sum + bucket.count, 0);
  const middle = median(buckets, count);
  const difference = middle === null || !comparable ? null : ownScore - middle;
  const dots = scatterPoints(buckets, count, maximum);
  const percent = (score: number) => `${(score / maximum) * 100}%`;
  const ticks = selected < 0 ? [0, 175, 350, 525, 700] : [0, 25, 50, 75, 100];
  let populationLabel = '正在读取得分分布';
  if (failed && !data) populationLabel = '暂时读不到分布，请稍后再看';
  else if (data && !count) populationLabel = '这场挑战还没有其他玩家交卷';
  else if (count) {
    populationLabel = `${NUMBER.format(count)} 位玩家${count < 10 ? ' · 样本较少' : ''}`;
    if (count > DOT_LIMIT) populationLabel += ` · 抽样显示 ${DOT_LIMIT} 个点`;
    if (failed) populationLabel += ' · 暂为上次读取';
  }

  return (
    <section className="flight" aria-labelledby="flight-title">
      <div className="flight__header">
        <div>
          <h1 className="display flight__title" id="flight-title">得分散点图</h1>
          <p className="flight__status" aria-live="polite">{populationLabel}</p>
        </div>
        <dl className="flight__numbers">
          <div>
            <dt>你的得分</dt>
            <dd className="font-latin">{ownScore}<small> / {maximum}</small></dd>
          </div>
          <div>
            <dt>偏离中位数</dt>
            <dd className="font-latin">{difference === null ? '—' : DELTA.format(difference)}
              {difference !== null && <small> 分</small>}
            </dd>
          </div>
        </dl>
      </div>

      <div className="flight__tabs" role="group" aria-label="比较范围">
        <button type="button" aria-pressed={selected < 0} onClick={() => setSelected(-1)}>总分</button>
        {questions.map(({ id, prompt }, index) => (
          <button key={id} type="button" aria-label={`第 ${index + 1} 题，${prompt}`}
            aria-pressed={selected === index} onClick={() => setSelected(index)}>
            第 {index + 1} 题
          </button>
        ))}
      </div>
      {question && <p className="flight__question">{question.prompt}</p>}

      <div className="flight__sky" role="img"
        aria-label={`得分散点图。纵轴为得分，满分 ${maximum}。你的得分 ${ownScore}。${middle === null ? populationLabel : `${NUMBER.format(count)} 位其他玩家，中位数 ${NUMBER.format(middle)} 分。`}`}>
        <span className="flight__axis-label" aria-hidden="true">得分</span>
        <div className="flight__scale" aria-hidden="true">
          {ticks.map((tick) => (
            <span className="flight__tick font-latin" key={tick} style={{ bottom: percent(tick) }}>
              <span>{tick}</span>
            </span>
          ))}
          {middle !== null && <span className="flight__median" style={{ bottom: percent(middle) }} />}
          {dots.map(({ score, x }, index) => (
            <span className="flight__dot" key={index} title={`${score} 分`}
              style={{ left: `${x}%`, bottom: percent(score) }} />
          ))}
          <div className="flight__lane" key={question?.id ?? 'total'}>
            <span className="flight__trail" style={{ height: percent(ownScore) }} />
            <div className="flight__marker" style={{ '--altitude': percent(ownScore) } as CSSProperties}>
              <span className="flight__own-dot" />
              <span className="flight__you">你 · {ownScore}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="flight__legend">
        <span><i className="flight__legend-dot flight__legend-dot--you" />你的得分</span>
        <span><i className="flight__legend-dot" />其他玩家</span>
        {middle !== null && <span><i className="flight__legend-line" />中位数 {NUMBER.format(middle)} 分</span>}
        {!comparable && <span>此局使用旧版题库</span>}
      </div>
    </section>
  );
}
