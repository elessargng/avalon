import type { RoomInfo } from '../api/types';

export function PlayerList({ room, myPlayerId }: { room: RoomInfo; myPlayerId: string | null }) {
  return (
    <section className="panel" aria-labelledby="jugadores-titulo">
      <h2 className="panel__title" id="jugadores-titulo">
        Jugadores listos: {room.players.length} de {room.playerCount}
      </h2>
      {room.players.length === 0 ? (
        <p className="hint">Todavía no hay nadie listo.</p>
      ) : (
        <ol className="players">
          {room.players.map((player) => (
            <li key={player.id} className="players__item">
              {player.name}
              {player.id === myPlayerId && <span className="players__me"> (tú)</span>}
              {player.id === room.firstLeader?.id && (
                <span className="players__leader">
                  <span className="visually-hidden">, </span>primer líder
                </span>
              )}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
