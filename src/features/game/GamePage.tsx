import { Alert, Avatar, Box, Stack, Typography } from '@mui/material';
import { socket } from '../../shared/socket.ts';
import { useGameStore } from '../../store/useGameStore.ts';
import BettingPanel from './components/BettingPanel.tsx';
import BetsList from './components/BetsList.tsx';
import CoefficientDisplay from './components/CoefficientDisplay.tsx';

export default function GamePage() {
  const user = useGameStore((state) => state.user);
  const gameState = useGameStore((state) => state.gameState);
  const socketStatus = useGameStore((state) => state.socketStatus);
  const socketError = useGameStore((state) => state.socketError);
  const pendingAction = useGameStore((state) => state.pendingAction);
  const actionError = useGameStore((state) => state.actionError);
  const status = socketStatus === 'connected' ? gameState?.status : undefined;
  const currentUserBet = gameState?.bets.find(
    (bet) => bet.user.id === user?.id,
  );
  const canPlaceBet =
    !!user &&
    !pendingAction &&
    (status === 'waiting_for_players' || status === 'betting_waiting') &&
    !currentUserBet;
  const canCashout =
    !pendingAction &&
    status === 'in_progress' &&
    currentUserBet?.cashedOutAt === null;

  const beginAction = (type: 'place_bet' | 'cashout') => {
    const current = useGameStore.getState();
    const round = current.gameState;
    if (
      !socket.connected ||
      current.pendingAction ||
      !round ||
      round.id !== gameState?.id ||
      round.status !== status
    ) {
      return false;
    }

    useGameStore.setState({
      pendingAction: { type, roundId: round.id },
      actionError: null,
    });
    return true;
  };

  const handlePlaceBet = (betAmount: string) => {
    if (canPlaceBet && beginAction('place_bet')) {
      socket.emit('place_bet', { betAmount });
    }
  };

  const handleCashout = () => {
    if (canCashout && beginAction('cashout')) {
      socket.emit('cashout');
    }
  };

  return (
    <Box
      sx={{
        background: '#2b1436',
        minHeight: '100%',
        width: '90%',
        maxWidth: 500,
        mx: 'auto',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: { xs: 1.5, sm: 3 },
        pt: { xs: 1.5, sm: 3 },
        pb: 3,
      }}
    >
      <Stack
        direction="row"
        alignItems="center"
        justifyContent="space-between"
        sx={{ width: '100%', color: '#fff' }}
      >
        <Stack direction="row" alignItems="center" spacing={2}>
          <Avatar
            src={user?.photoUrl ?? undefined}
            sx={{ width: 32, height: 32 }}
          />
          <Box>
            <Typography sx={{ fontWeight: 800 }}>
              @{user?.username ?? 'guest'}
            </Typography>
          </Box>
        </Stack>
      </Stack>

      <CoefficientDisplay
        key={gameState?.id}
        status={status}
        socketStatus={socketStatus}
      />

      <BettingPanel
        balance={user?.balance ?? null}
        canPlaceBet={canPlaceBet}
        canCashout={canCashout}
        placedBetAmount={currentUserBet?.betAmount}
        cashedOut={currentUserBet?.cashedOutAt != null}
        pendingAction={pendingAction?.type}
        onPlaceBet={handlePlaceBet}
        onCashout={handleCashout}
      />

      {(socketError || actionError) && (
        <Alert severity="error" sx={{ width: '100%' }}>
          {socketError ?? actionError}
        </Alert>
      )}

      <BetsList bets={gameState?.bets ?? []} />
    </Box>
  );
}
