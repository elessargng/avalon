import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { useAnnounce } from '../a11y/Announcer';
import { PageHeading } from '../a11y/PageHeading';
import type { JoinResult, RoomInfo } from '../api/types';
import { playersText } from '../game/roleText';
import type { Seat } from '../services/SeatStorage';
import { useServices } from '../services/ServicesContext';
import { JoinPanel } from './JoinPanel';
import { PlayerList } from './PlayerList';
import { LastChancePanel } from './last-chance/LastChancePanel';
import { LoyaltyPanel } from './LoyaltyPanel';
import { RoleCard } from './RoleCard';
import { describeRoomChange } from './roomAnnouncements';
import { RoomNarration } from './RoomNarration';
import { RoomSetupSummary } from './RoomSetupSummary';
import { ShareLink } from './ShareLink';
import { useRoleReveal } from './useRoleReveal';
import { useRoom, type RoomState } from './useRoom';
import { WaitingPanel } from './WaitingPanel';

function headingFor(state: RoomState): string {
  switch (state.status) {
    case 'ready':
      return `Sala de ${state.room.game.name}`;
    case 'not-found':
      return 'Sala no encontrada';
    default:
      return 'Sala de juego';
  }
}

export function RoomPage() {
  const { roomId = '' } = useParams();
  const { api, seats } = useServices();
  const announce = useAnnounce();
  const { state, applyRoom } = useRoom(api, roomId);
  const [seat, setSeat] = useState<Seat | null>(() => seats.load(roomId));
  const [justJoined, setJustJoined] = useState(false);
  const myPlayerId = seat?.playerId ?? null;

  useEffect(() => {
    if (state.status !== 'ready' || !state.previous) return;
    const message = describeRoomChange(state.previous, state.room, myPlayerId);
    if (message) announce(message);
  }, [state, myPlayerId, announce]);

  function handleJoined({ player, token, room }: JoinResult) {
    const newSeat = { playerId: player.id, name: player.name, token };
    seats.save(roomId, newSeat);
    setSeat(newSeat);
    setJustJoined(true);
    applyRoom(room);
  }

  return (
    <>
      <PageHeading title={headingFor(state)} />
      {state.status === 'loading' && <p role="status">Conectando con la sala…</p>}
      {state.status === 'error' && (
        <p className="form-error" role="alert">
          No se pudo conectar con la sala. Comprueba tu conexión y recarga la página.
        </p>
      )}
      {state.status === 'not-found' && (
        <div className="stack">
          <p className="lead">Puede que el enlace esté incompleto o que la sala ya no exista.</p>
          <p>
            <Link className="button" to="/">
              Crear una partida nueva
            </Link>
          </p>
        </div>
      )}
      {state.status === 'ready' && (
        <RoomContent
          room={state.room}
          seat={seat}
          rolesJustAssigned={state.previous?.status === 'waiting-for-players'}
          justJoined={justJoined}
          onJoined={handleJoined}
          onRoomChange={applyRoom}
        />
      )}
    </>
  );
}

interface RoomContentProps {
  readonly room: RoomInfo;
  readonly seat: Seat | null;
  readonly rolesJustAssigned: boolean;
  readonly justJoined: boolean;
  readonly onJoined: (result: JoinResult) => void;
  readonly onRoomChange: (room: RoomInfo) => void;
}

function RoomContent({ room, seat, rolesJustAssigned, justJoined, onJoined, onRoomChange }: RoomContentProps) {
  const mySeat = seat && room.players.some((player) => player.id === seat.playerId) ? seat : null;
  const waiting = room.status === 'waiting-for-players';
  const missing = room.playerCount - room.players.length;

  return (
    <div className="stack">
      <p className="lead">
        {playersText(room.playerCount)} ·{' '}
        {waiting ? `Listos: ${room.players.length} de ${room.playerCount}` : 'Roles repartidos'}
      </p>

      {waiting && !mySeat && <JoinPanel roomId={room.id} onJoined={onJoined} />}
      {waiting && mySeat && <WaitingPanel playerName={mySeat.name} missing={missing} focusOnMount={justJoined} />}
      {!waiting && mySeat && (
        <SeatedPlayer room={room} seat={mySeat} rolesJustAssigned={rolesJustAssigned} onRoomChange={onRoomChange} />
      )}
      {!waiting && !mySeat && (
        <p className="panel">La partida ya ha empezado y los roles están repartidos entre los jugadores de la sala.</p>
      )}

      {waiting && <ShareLink roomId={room.id} gameName={room.game.name} />}
      <PlayerList room={room} myPlayerId={mySeat?.playerId ?? null} />
      <RoomSetupSummary room={room} />
      <RoomNarration room={room} />
    </div>
  );
}

interface SeatedPlayerProps {
  readonly room: RoomInfo;
  readonly seat: Seat;
  readonly rolesJustAssigned: boolean;
  readonly onRoomChange: (room: RoomInfo) => void;
}

/** Lo que ve un jugador sentado con los roles ya repartidos: su rol y las acciones de mesa. */
function SeatedPlayer({ room, seat, rolesJustAssigned, onRoomChange }: SeatedPlayerProps) {
  const { api } = useServices();
  // Cada lealtad que me muestran cambia lo que sé: hay que volver a pedirlo.
  const loyaltiesToMe = room.loyaltyReveals.filter(({ to }) => to.id === seat.playerId).length;
  const reveal = useRoleReveal(api, room.id, seat.token, loyaltiesToMe);
  const myRoleId = reveal.status === 'ready' ? reveal.reveal.role.id : null;

  return (
    <>
      <RoleCard state={reveal} focusOnMount={rolesJustAssigned} />
      {room.tableActions.loyaltyChecks && <LoyaltyPanel room={room} seat={seat} onRoomChange={onRoomChange} />}
      {room.tableActions.lastChance && (
        <LastChancePanel room={room} seat={seat} myRoleId={myRoleId} onRoomChange={onRoomChange} />
      )}
    </>
  );
}
