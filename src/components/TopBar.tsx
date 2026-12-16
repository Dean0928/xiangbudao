import type { ReactNode } from 'react';
import { Brand } from './Brand';

interface TopBarProps {
  children?: ReactNode;
  className?: string;
  light?: boolean;
  compactBrand?: boolean;
}

export function TopBar({ children, className = '', light = false, compactBrand = false }: TopBarProps) {
  return (
    <header className={`topbar ${light ? 'topbar--light' : ''} ${className}`}>
      <div className="topbar__inner">
        <Brand light={light} compact={compactBrand} />
        {children ? <div className="topbar__right">{children}</div> : null}
      </div>
    </header>
  );
}
