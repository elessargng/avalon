import { Link, Route, Routes, useLocation } from 'react-router';
import { AnnouncerProvider } from './a11y/Announcer';
import { CreateGamePage } from './create-game/CreateGamePage';
import { NotFoundPage } from './NotFoundPage';
import { RoomPage } from './room/RoomPage';
import { HeroImage } from './ui/HeroImage';

export function App() {
  const portada = useLocation().pathname === '/';
  return (
    <AnnouncerProvider>
      <a className="skip-link" href="#contenido">
        Saltar al contenido principal
      </a>
      <header className={portada ? 'site-header site-header--portada' : 'site-header'}>
        <HeroImage />
        <Link className="brand" to="/">
          Avalon
        </Link>
      </header>
      <main id="contenido" tabIndex={-1} className="main">
        <Routes>
          <Route path="/" element={<CreateGamePage />} />
          <Route path="/sala/:roomId" element={<RoomPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
      <footer className="site-footer">
        <p>Avalon, La Resistencia y Quest · para jugar en la mesa, con o sin vista</p>
      </footer>
    </AnnouncerProvider>
  );
}
