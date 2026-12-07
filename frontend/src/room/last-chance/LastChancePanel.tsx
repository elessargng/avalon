import type { RoomInfo } from '../../api/types';
import type { Seat } from '../../services/SeatStorage';
import { AccusationForm } from './AccusationForm';
import { ArchdukeForm } from './ArchdukeForm';
import { DukeForm } from './DukeForm';
import { HandsSummary } from './HandsSummary';
import { LastChanceResult } from './LastChanceResult';
import { StartLastChance } from './StartLastChance';

interface LastChancePanelProps {
  readonly room: RoomInfo;
  readonly seat: Seat;
  /** El personaje del jugador, cuando ya se conoce: el Duque y el Archiduque tienen su turno. */
  readonly myRoleId: string | null;
  readonly onRoomChange: (room: RoomInfo) => void;
}

/**
 * Última Oportunidad del Bien de Quest. Sustituye a señalar con las manos:
 * cada jugador elige a dos desde su móvil y la app muestra las manos a todos.
 */
export function LastChancePanel({ room, seat, myRoleId, onRoomChange }: LastChancePanelProps) {
  const lastChance = room.lastChance;
  const action = { room, seat, onRoomChange };

  return (
    <section className="panel panel--highlight" aria-labelledby="ultima-titulo">
      <h2 className="panel__title" id="ultima-titulo">
        Última Oportunidad del Bien
      </h2>
      {!lastChance && <StartLastChance {...action} />}
      {lastChance?.phase === 'accusing' && <AccusationForm {...action} lastChance={lastChance} />}
      {lastChance && lastChance.phase !== 'accusing' && <HandsSummary lastChance={lastChance} />}
      {lastChance?.phase === 'duke' &&
        (myRoleId === 'duke' ? (
          <DukeForm {...action} lastChance={lastChance} />
        ) : (
          <p className="status-line">Esperando al Duque: puede bajar una mano.</p>
        ))}
      {lastChance?.phase === 'archduke' &&
        (myRoleId === 'archduke' ? (
          <ArchdukeForm {...action} lastChance={lastChance} />
        ) : (
          <p className="status-line">Esperando al Archiduque: puede cambiar a quién señala una mano.</p>
        ))}
      {lastChance?.phase === 'finished' && <LastChanceResult lastChance={lastChance} />}
    </section>
  );
}

export interface LastChanceActionProps {
  readonly room: RoomInfo;
  readonly seat: Seat;
  readonly onRoomChange: (room: RoomInfo) => void;
}
