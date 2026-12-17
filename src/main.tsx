import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import './styles/base.css';
import './styles/home.css';
import './styles/play.css';
import './styles/feedback.css';
import './styles/result.css';
import './styles/flight.css';
import './styles/share.css';
import './styles/museum.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
);
