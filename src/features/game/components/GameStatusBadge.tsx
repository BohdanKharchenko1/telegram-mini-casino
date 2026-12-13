import { Chip } from '@mui/material';
import type { SocketStatus } from '../../../store/useGameStore.ts';
import type { GameStatus } from '../../../types/game.ts';

type GameStatusBadgeProps = {
  status?: GameStatus;
  socketStatus: SocketStatus;
};

const statusLabels: Record<GameStatus, string> = {
  waiting_for_players: 'Waiting for players',
  betting_waiting: 'Betting countdown',
  in_progress: 'In progress',
  ended: 'Crashed',
};

const connectionLabels: Record<SocketStatus, string> = {
  idle: 'Connecting',
  connecting: 'Connecting',
  connected: 'Loading round',
  disconnected: 'Disconnected',
  error: 'Connection error',
};

export default function GameStatusBadge({
  status,
  socketStatus,
}: GameStatusBadgeProps) {
  return (
    <Chip
      label={status ? statusLabels[status] : connectionLabels[socketStatus]}
      variant="outlined"
      sx={{
        height: 28,
        color: '#fff',
        borderColor: 'rgba(255,255,255,0.82)',
        borderRadius: 999,
        fontWeight: 800,
        fontSize: 14,
        background:
          status === 'in_progress'
            ? 'rgba(41, 202, 118, 0.22)'
            : 'rgba(255,255,255,0.08)',
        '& .MuiChip-label': {
          px: 2,
        },
      }}
    />
  );
}
