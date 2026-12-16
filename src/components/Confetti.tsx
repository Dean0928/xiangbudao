import type { CSSProperties } from 'react';

interface ConfettiProps {
  count?: number;
  variant?: 'rain' | 'burst';
}

const COLORS = ['#FF593D', '#FCE553', '#D9D0FF', '#C9EDB5', '#F8F7F2', '#9B84EC'];

function seeded(index: number, salt: number): number {
  const value = Math.sin(index * 127.1 + salt * 311.7) * 43758.5453;
  return value - Math.floor(value);
}

export function Confetti({ count = 22, variant = 'rain' }: ConfettiProps) {
  return (
    <div className={`confetti confetti--${variant}`} aria-hidden="true">
      {Array.from({ length: count }, (_, index) => {
        const left = Math.round(seeded(index, 1) * 100);
        const delay = (seeded(index, 2) * 1.2).toFixed(2);
        const duration = (2.6 + seeded(index, 3) * 2.2).toFixed(2);
        const size = 7 + Math.round(seeded(index, 4) * 9);
        const rotate = Math.round(seeded(index, 5) * 360);
        const isRound = seeded(index, 6) > 0.68;
        const color = COLORS[index % COLORS.length];
        const style = {
          '--left': `${left}%`,
          '--delay': `${delay}s`,
          '--duration': `${duration}s`,
          '--size': `${size}px`,
          '--rotate': `${rotate}deg`,
          '--color': color,
        } as CSSProperties;
        return (
          <i
            key={index}
            className={`confetti__piece ${isRound ? 'confetti__piece--round' : ''}`}
            style={style}
          />
        );
      })}
    </div>
  );
}
