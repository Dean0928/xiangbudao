import { Link, useLocation } from 'react-router-dom';

import { gameRoutes, modeForPath } from '../lib/gameRoutes';

interface BrandProps {
  plain?: boolean;
  compact?: boolean;
  light?: boolean;
  className?: string;
}

function BrandInner({ compact, museum }: { compact: boolean; museum: boolean }) {
  return (
    <>
      <span className="brand__word" aria-hidden="true">
        {museum ? '万万想不到' : <>想不到<span className="brand__bang">!</span></>}
      </span>
      {!compact && !museum && <span className="brand__en">XIANGBUDAO</span>}
    </>
  );
}

export function Brand({ plain = false, compact = false, light = false, className = '' }: BrandProps) {
  const mode = modeForPath(useLocation().pathname);
  const routes = gameRoutes(mode);
  const museum = mode === 'museum';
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
        <BrandInner compact={compact} museum={museum} />
      </span>
    );
  }

  return (
    <Link to={routes.home} className={classes} aria-label={`${routes.title}回到首页`}>
      <BrandInner compact={compact} museum={museum} />
    </Link>
  );
}
