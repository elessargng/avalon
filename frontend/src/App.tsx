import { Link, Route, Routes } from 'react-router';
import { AnnouncerProvider } from './a11y/Announcer';
import { CreateGamePage } from './create-game/CreateGamePage';
import { NotFoundPage } from './NotFoundPage';
import { RoomPage } from './room/RoomPage';

export function App() {
  return (
    <AnnouncerProvider>
      <a className="skip-link" href="#contenido">
        Saltar al contenido principal
      </a>
      <header className="site-header">
        <Link className="brand" to="/">
          <span aria-hidden="true" className="brand__mark">
            ✦
          </span>{' '}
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
        <p>Avalon · Juego accesible para todos</p>
      </footer>
    </AnnouncerProvider>
  );
}
