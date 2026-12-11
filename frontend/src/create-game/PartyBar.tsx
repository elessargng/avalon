interface PartyBarProps {
  readonly summary: string;
  readonly submitting: boolean;
  /** Lo que falta para poder preparar la partida; null si ya está todo. */
  readonly pending: string | null;
}

/**
 * La partida elegida, siempre a la vista, con el botón para preparar la sala.
 * Mientras falten datos el botón sigue enfocable, pero desactivado y con el motivo asociado.
 */
export function PartyBar({ summary, submitting, pending }: PartyBarProps) {
  return (
    <div className="barra">
      <div className="barra__contenido">
        <div className="barra__texto">
          <p className="barra__resumen">{summary}</p>
          {pending && (
            <p className="barra__pendiente" id="barra-pendiente">
              {pending}
            </p>
          )}
        </div>
        <button
          type="submit"
          className="button barra__boton"
          aria-disabled={submitting || pending !== null}
          aria-describedby={pending ? 'barra-pendiente' : undefined}
        >
          {submitting ? 'Preparando partida…' : 'Preparación de partida'}
        </button>
      </div>
    </div>
  );
}
