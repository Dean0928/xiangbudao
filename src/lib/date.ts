export interface ShanghaiDate {
  dayKey: string;
  month: number;
  day: number;
  dateLabel: string;
  weekdayLabel: string;
  compactLabel: string;
  fullLabel: string;
}

/**
 * 每日挑战以北京时间为准切换日期。
 * 用 Intl 计算，避免用户设备时区不同导致「今日题目」错位。
 */
export function getShanghaiDate(input: Date = new Date()): ShanghaiDate {
  const parts = new Intl.DateTimeFormat('zh-CN', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    weekday: 'short',
  }).formatToParts(input);

  const values: Record<string, string> = {};
  for (const part of parts) {
    if (part.type !== 'literal') values[part.type] = part.value;
  }

  const year = Number(values.year);
  const month = Number(values.month);
  const day = Number(values.day);
  const weekdayLabel = values.weekday ?? '';
  const dateLabel = `${month}月${day}日`;
  const compactLabel = `${String(month).padStart(2, '0')}.${String(day).padStart(2, '0')}`;

  return {
    dayKey: `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
    month,
    day,
    dateLabel,
    weekdayLabel,
    compactLabel,
    fullLabel: `${year}年${month}月${day}日 · ${weekdayLabel}`,
  };
}

export function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.ceil(totalSeconds));
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

export function dateForDayKey(dayKey: string): ShanghaiDate {
  return getShanghaiDate(new Date(`${dayKey}T00:00:00+08:00`));
}
