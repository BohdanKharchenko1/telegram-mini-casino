import { Chip } from '@mui/material';
import type { SocketStatus } from '../../../store/useGameStore.ts';

type GameStatusBadgeProps = {
  status?: 'waiting_for_players';
  socketStatus: SocketStatus;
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
      role="status"
      label={status ? 'Waiting for players' : connectionLabels[socketStatus]}
      variant="outlined"
      sx={{
        height: 36,
        color: '#fff',
        borderColor: 'rgba(255,255,255,0.82)',
        borderRadius: 999,
        fontWeight: 800,
        fontSize: 16,
        background: 'rgba(255,255,255,0.08)',
        '& .MuiChip-label': {
          px: 2,
        },
      }}
    />
  );
}
