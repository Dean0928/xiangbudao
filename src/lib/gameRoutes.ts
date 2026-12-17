import type { GameMode } from '../data/questions';

export const MUSEUM_PREFIX = '/wanwan';

const classic = { home: '/', play: '/play', feedback: '/feedback', result: '/result', share: '/share', title: '想不到！' };
const museum = {
  home: MUSEUM_PREFIX,
  play: `${MUSEUM_PREFIX}/play`,
  feedback: `${MUSEUM_PREFIX}/feedback`,
  result: `${MUSEUM_PREFIX}/result`,
  share: `${MUSEUM_PREFIX}/share`,
  title: '万万想不到',
};

export function gameRoutes(mode: GameMode) {
  return mode === 'museum' ? museum : classic;
}

export function modeForPath(path: string): GameMode {
  return path === MUSEUM_PREFIX || path.startsWith(`${MUSEUM_PREFIX}/`) ? 'museum' : 'classic';
}
