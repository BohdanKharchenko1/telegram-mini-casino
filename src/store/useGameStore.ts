import { create } from 'zustand';
import type { GameState } from '../types/game.ts';
import type { User } from '../types/user.ts';

export type SocketStatus =
  'idle' | 'connecting' | 'connected' | 'disconnected' | 'error';

type PendingGameAction = {
  type: 'place_bet' | 'cashout';
  roundId: string;
};

interface GameStoreState {
  user: User | null;
  gameState: GameState | null;
  coefficient: number;
  countdownDeadline: number | null;
  socketStatus: SocketStatus;
  socketError: string | null;
  pendingAction: PendingGameAction | null;
  actionError: string | null;
  balance: number;
  demoBalance: number;
  setUser: (user: User) => void;
  setGameState: (gameState: GameState) => void;
  setCoefficient: (coefficient: number) => void;
  setSocketStatus: (socketStatus: SocketStatus) => void;
  setSocketError: (socketError: string | null) => void;
  setBalance: (balance: number) => void;
  setDemoBalance: (demoBalance: number) => void;
  adjustBalance: (amount: number) => void;
  adjustDemoBalance: (amount: number) => void;
}

export const useGameStore = create<GameStoreState>((set) => ({
  user: null,
  gameState: null,
  coefficient: 1,
  countdownDeadline: null,
  socketStatus: 'idle',
  socketError: null,
  pendingAction: null,
  actionError: null,
  balance: 0,
  demoBalance: 500,
  setUser: (user) => set({ user, balance: user.balance }),
  setGameState: (gameState) =>
    set(({ user, pendingAction, gameState: previousRound }) => {
      const bet = gameState.bets.find((bet) => bet.user.id === user?.id);
      const confirmed =
        pendingAction &&
        gameState.id === pendingAction.roundId &&
        bet &&
        (pendingAction.type === 'place_bet' || bet.cashedOutAt !== null);
      const roundChanged = previousRound && previousRound.id !== gameState.id;
      const deadline = Date.parse(gameState.bettingEndsAt ?? '');
      const serverTime = Date.parse(gameState.serverTime ?? '');
      const countdownDeadline = Number.isFinite(deadline)
        ? Number.isFinite(serverTime)
          ? Date.now() + deadline - serverTime
          : deadline
        : null;

      return {
        gameState,
        coefficient: gameState.coefficient,
        countdownDeadline,
        ...(confirmed || roundChanged
          ? { pendingAction: null, actionError: null }
          : {}),
      };
    }),
  setCoefficient: (coefficient) => set({ coefficient }),
  setSocketStatus: (socketStatus) => set({ socketStatus }),
  setSocketError: (socketError) => set({ socketError }),
  setBalance: (balance) =>
    set(({ user }) => ({
      balance,
      user: user ? { ...user, balance } : null,
    })),
  setDemoBalance: (demoBalance) => set({ demoBalance }),
  adjustBalance: (amount) =>
    set((state) => ({ balance: state.balance + amount })),
  adjustDemoBalance: (amount) =>
    set((state) => ({ demoBalance: state.demoBalance + amount })),
}));

export const useStore = useGameStore;
