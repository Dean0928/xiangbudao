import { useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { FeedbackPage } from './pages/FeedbackPage';
import { HomePage } from './pages/HomePage';
import { MuseumHome } from './pages/MuseumHome';
import { PlayPage } from './pages/PlayPage';
import { ResultPage } from './pages/ResultPage';
import { SharePage } from './pages/SharePage';
import { OwnerPage } from './pages/OwnerPage';
import { GameProvider } from './state/GameContext';
import { gameRoutes, modeForPath } from './lib/gameRoutes';

export default function App() {
  const { pathname } = useLocation();
  const mode = modeForPath(pathname);
  const paths = gameRoutes(mode);

  useEffect(() => {
    window.scrollTo(0, 0);
    document.title = mode === 'museum' ? '万万想不到 · 知识博物馆' : '想不到！每日脑回路挑战';
  }, [mode, pathname]);

  return (
    <GameProvider key={mode} mode={mode}>
      <div className={mode === 'museum' ? 'museum' : undefined}>
        <Routes>
          <Route path={paths.home} element={mode === 'museum' ? <MuseumHome /> : <HomePage />} />
          <Route path={paths.play} element={<PlayPage />} />
          <Route path={paths.feedback} element={<FeedbackPage />} />
          <Route path={paths.result} element={<ResultPage />} />
          <Route path={paths.share} element={<SharePage />} />
          <Route path="/owner" element={<OwnerPage />} />
          <Route path="*" element={<Navigate to={paths.home} replace />} />
        </Routes>
      </div>
    </GameProvider>
  );
}
