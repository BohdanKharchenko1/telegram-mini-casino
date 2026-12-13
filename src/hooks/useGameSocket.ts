import { useEffect } from 'react';
import { retrieveRawInitData } from '@telegram-apps/sdk';
import { socket } from '../shared/socket.ts';
import { useGameStore } from '../store/useGameStore.ts';
import type { GameState } from '../types/game.ts';
import type { User } from '../types/user.ts';

export default function useGameSocket() {
  const setUser = useGameStore((state) => state.setUser);
  const setBalance = useGameStore((state) => state.setBalance);
  const setGameState = useGameStore((state) => state.setGameState);
  const setCoefficient = useGameStore((state) => state.setCoefficient);
  const setSocketStatus = useGameStore((state) => state.setSocketStatus);
  const setSocketError = useGameStore((state) => state.setSocketError);
  const pendingAction = useGameStore((state) => state.pendingAction);

  useEffect(() => {
    if (!pendingAction) return;

    const timer = window.setTimeout(() => {
      if (useGameStore.getState().pendingAction === pendingAction) {
        useGameStore.setState({
          actionError:
            'The server has not confirmed your action. Reopen the Mini App if the round does not update.',
        });
      }
    }, 6000);

    return () => window.clearTimeout(timer);
  }, [pendingAction]);

  useEffect(() => {
    let initData: string | undefined;

    try {
      initData = retrieveRawInitData();
    } catch {
      setSocketStatus('disconnected');
      setSocketError('Opened outside Telegram. Socket connection skipped.');
      return;
    }

    if (!initData) {
      setSocketStatus('error');
      setSocketError('Telegram init data is missing');
      return;
    }

    const handleConnect = () => {
      setSocketStatus('connecting');
      setSocketError(null);
    };

    const handleDisconnect = () => {
      setSocketStatus('disconnected');
      if (useGameStore.getState().pendingAction) {
        useGameStore.setState({
          pendingAction: null,
          actionError:
            'Connection lost before confirmation. Check your bet after reconnecting.',
        });
      }
    };

    const handleConnectError = (error: Error) => {
      setSocketStatus('error');
      setSocketError(error.message);
    };

    const handleUserSnapshot = (user: User) => {
      setUser(user);
    };

    const handleGameState = (gameState: GameState) => {
      setGameState(gameState);
    };

    const handleSnapshot = (gameState: GameState) => {
      setGameState(gameState);
      setSocketStatus('connected');
      setSocketError(null);
    };

    const handleException = (error: { message?: unknown }) => {
      const message =
        typeof error?.message === 'string'
          ? error.message
          : 'The server could not complete the request.';

      if (useGameStore.getState().socketStatus === 'connected') {
        useGameStore.setState({ pendingAction: null, actionError: message });
      } else {
        setSocketStatus('error');
        setSocketError(message);
      }
    };

    const handleCoefficient = (coefficient: number) => {
      setCoefficient(coefficient);
    };

    socket.auth = { initData };
    setSocketStatus('connecting');

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);
    socket.on('connect_error', handleConnectError);
    socket.on('exception', handleException);
    socket.on('user_snapshot', handleUserSnapshot);
    socket.on('balance_update', setBalance);
    socket.on('state_snapshot', handleSnapshot);
    socket.on('state_sync', handleGameState);
    socket.on('coefficient_sync', handleCoefficient);

    socket.connect();

    return () => {
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.off('connect_error', handleConnectError);
      socket.off('exception', handleException);
      socket.off('user_snapshot', handleUserSnapshot);
      socket.off('balance_update', setBalance);
      socket.off('state_snapshot', handleSnapshot);
      socket.off('state_sync', handleGameState);
      socket.off('coefficient_sync', handleCoefficient);
      socket.disconnect();
    };
  }, [
    setBalance,
    setCoefficient,
    setGameState,
    setSocketError,
    setSocketStatus,
    setUser,
  ]);
}
