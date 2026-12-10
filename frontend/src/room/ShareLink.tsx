import { useRef, useState } from 'react';
import { useAnnounce } from '../a11y/Announcer';

export function ShareLink({ roomId, gameName }: { roomId: string; gameName: string }) {
  const announce = useAnnounce();
  const input = useRef<HTMLInputElement>(null);
  const [copied, setCopied] = useState(false);
  const url = `${window.location.origin}${import.meta.env.BASE_URL}sala/${roomId}`;
  const canShare = typeof navigator.share === 'function';

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      announce('Enlace copiado. Pégalo donde quieras compartirlo.');
    } catch {
      input.current?.select();
      announce('No se pudo copiar automáticamente. El enlace está seleccionado: cópialo con Control más C.');
    }
  }

  async function share() {
    try {
      await navigator.share({ title: `Partida de ${gameName}`, text: `Únete a mi partida de ${gameName}`, url });
    } catch {
      // El usuario canceló el diálogo de compartir: no hay nada que hacer.
    }
  }

  return (
    <section className="panel" aria-labelledby="invitar-titulo">
      <h2 className="panel__title" id="invitar-titulo">
        Invita al resto
      </h2>
      <p className="hint" id="invitar-ayuda">
        Cualquiera con este enlace podrá entrar en la sala.
      </p>
      <label className="field-label" htmlFor="enlace-sala">
        Enlace de la sala
      </label>
      <div className="share">
        <input
          ref={input}
          id="enlace-sala"
          className="text-input share__url"
          readOnly
          value={url}
          aria-describedby="invitar-ayuda"
          onFocus={(event) => event.currentTarget.select()}
        />
        <button type="button" className="button" onClick={copy}>
          Copiar enlace
        </button>
        {canShare && (
          <button type="button" className="button button--secondary" onClick={share}>
            Compartir
          </button>
        )}
      </div>
      {copied && (
        <p className="share__feedback" aria-hidden="true">
          ✓ Enlace copiado
        </p>
      )}
    </section>
  );
}
