import type { RoomInfo, Side } from '../api/types';
import { formatRoleCounts, playersText, SIDE_NAMES } from '../game/roleText';

const SIDES: readonly Side[] = ['good', 'evil'];

export function RoomSetupSummary({ room }: { room: RoomInfo }) {
  return (
    <section className="panel" aria-labelledby="configuracion-titulo">
      <h2 className="panel__title" id="configuracion-titulo">
        Configuración de la partida
      </h2>
      <dl className="facts">
        <dt>Juego</dt>
        <dd>{room.game.name}</dd>
        <dt>Jugadores</dt>
        <dd>{playersText(room.playerCount)}</dd>
        {SIDES.map((side) => (
          <div key={side} className="facts__group">
            <dt>
              {SIDE_NAMES[side]} ({room.teams[side]})
            </dt>
            <dd>
              {formatRoleCounts(room.roles.filter((role) => role.side === side).map((role) => ({ role, count: role.count })))}
              {side === 'good' && room.setAside > 0 && '. Una de estas cartas se aparta boca abajo sin que nadie la vea.'}
            </dd>
          </div>
        ))}
        {room.firstLeader && (
          <div className="facts__group">
            <dt>Primer líder</dt>
            <dd>{room.firstLeader.name}</dd>
          </div>
        )}
      </dl>
    </section>
  );
}
