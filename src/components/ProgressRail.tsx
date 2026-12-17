import type { CSSProperties } from 'react';
import type { Question } from '../data/questions';
import { TIERS } from '../lib/scoring';
import type { GameResultEntry } from '../lib/scoring';

interface ProgressRailProps {
  questions: readonly Question[];
  entries: GameResultEntry[];
  currentIndex: number;
  variant?: 'question' | 'feedback';
  className?: string;
}

export function ProgressRail({
  questions,
  entries,
  currentIndex,
  variant = 'question',
  className = '',
}: ProgressRailProps) {
  const total = questions.length;
  return (
    <div
      className={`progress-rail progress-rail--${variant} ${className}`}
      role="progressbar"
      aria-valuemin={1}
      aria-valuemax={total}
      aria-valuenow={Math.min(currentIndex + 1, total)}
      aria-label={`第 ${Math.min(currentIndex + 1, total)} 题，共 ${total} 题`}
    >
      {questions.map((question, index) => {
        const entry = entries[index];
        const isCurrent = index === currentIndex;
        const isDone = Boolean(entry);
        const color = entry
          ? entry.evaluation.valid
            ? TIERS[entry.evaluation.tier].color
            : '#A8A192'
          : undefined;
        return (
          <span
            key={question.id}
            className={[
              'progress-rail__seg',
              isDone ? 'is-done' : '',
              isCurrent && !isDone ? 'is-current' : '',
              isCurrent && isDone ? 'is-current-done' : '',
            ]
              .filter(Boolean)
              .join(' ')}
            style={color ? ({ '--seg-color': color } as CSSProperties) : undefined}
          >
            <span className="progress-rail__fill" />
          </span>
        );
      })}
    </div>
  );
}
