import { Link } from 'react-router-dom';

interface BrandProps {
  plain?: boolean;
  compact?: boolean;
  light?: boolean;
  className?: string;
}

function BrandInner({ compact = false }: { compact?: boolean }) {
  return (
    <>
      <span className="brand__word" aria-hidden="true">
        想不到<span className="brand__bang">!</span>
      </span>
      {!compact && <span className="brand__en">XIANGBUDAO</span>}
    </>
  );
}

export function Brand({ plain = false, compact = false, light = false, className = '' }: BrandProps) {
  const classes = [
    'brand',
    compact ? 'brand--compact' : '',
    light ? 'brand--light' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  if (plain) {
    return (
      <span className={`${classes} brand--plain`}>
        <BrandInner compact={compact} />
      </span>
    );
  }

  return (
    <Link to="/" className={classes} aria-label="想不到！回到首页">
      <BrandInner compact={compact} />
    </Link>
  );
}
