import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import { httpAvalonApi } from './api/httpAvalonApi';
import { App } from './App';
import { htmlNarrationPlayer } from './narration/NarrationPlayer';
import { sessionSeatStorage } from './services/SeatStorage';
import { ServicesProvider } from './services/ServicesContext';
import '@fontsource/cinzel/500.css';
import '@fontsource/cinzel/700.css';
import '@fontsource-variable/eb-garamond';
import './styles.css';

const root = document.getElementById('root');
if (!root) throw new Error('No se encontró el elemento #root');

createRoot(root).render(
  <StrictMode>
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <ServicesProvider services={{ api: httpAvalonApi, seats: sessionSeatStorage, narrator: htmlNarrationPlayer() }}>
        <App />
      </ServicesProvider>
    </BrowserRouter>
  </StrictMode>,
);
