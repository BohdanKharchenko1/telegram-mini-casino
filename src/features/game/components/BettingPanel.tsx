import { useId, useState } from 'react';
import { Avatar, Box, Button, Paper, Stack, Typography } from '@mui/material';
import CheckRoundedIcon from '@mui/icons-material/CheckRounded';
import WebApp from '@twa-dev/sdk';

type BettingPanelProps = {
  balance: number | null;
  canPlaceBet: boolean;
  canCashout: boolean;
  placedBetAmount?: string;
  cashedOut: boolean;
  pendingAction?: 'place_bet' | 'cashout';
  onPlaceBet: (betAmount: string) => void;
  onCashout: () => void;
};

const pressFeedback = {
  touchAction: 'manipulation',
  transition: 'transform 130ms ease, filter 130ms ease, box-shadow 130ms ease',
  '&:active:not(.Mui-disabled)': {
    transform: 'translateY(2px) scale(0.96)',
    filter: 'brightness(0.9)',
  },
  '&.Mui-focusVisible': { outline: '2px solid #fff', outlineOffset: 3 },
  '@media (prefers-reduced-motion: reduce)': {
    transition: 'none',
    '&:active:not(.Mui-disabled)': { transform: 'none' },
  },
} as const;

function tap(style: 'light' | 'medium') {
  if (WebApp.isVersionAtLeast('6.1')) {
    WebApp.HapticFeedback.impactOccurred(style);
  }
}

function parseBetAmount(input: string): string | null {
  const amount = input
    .trim()
    .replace(',', '.')
    .replace(/^\./, '0.')
    .replace(/^0+(?=\d)/, '')
    .replace(/\.$/, '');
  return /^\d{1,9}(?:\.\d{1,9})?$/.test(amount) && Number(amount) > 0
    ? amount
    : null;
}

export default function BettingPanel({
  balance,
  canPlaceBet,
  canCashout,
  placedBetAmount,
  cashedOut,
  pendingAction,
  onPlaceBet,
  onCashout,
}: BettingPanelProps) {
  const [betAmount, setBetAmount] = useState('100');
  const amountId = useId();
  const validAmount = parseBetAmount(betAmount);
  const betPlaced = placedBetAmount !== undefined;
  const editingLocked = betPlaced || pendingAction === 'place_bet';
  const showAmountError = canPlaceBet && !validAmount;

  const scaleBet = (factor: number) => {
    if (validAmount) {
      tap('light');
      const amount = (Number(validAmount) * factor)
        .toFixed(9)
        .replace(/0+$/, '')
        .replace(/\.$/, '');
      setBetAmount(amount);
    }
  };

  return (
    <Box
      sx={{
        width: '100%',
        display: 'flex',
        flexDirection: 'column',
        gap: 1,
      }}
    >
      <Box
        sx={{ display: 'flex', alignItems: 'center', gap: 1, color: '#fff' }}
      >
        <Avatar src="/toncoin-ton-logo.png" sx={{ width: 30, height: 30 }} />
        <Typography
          aria-label="Balance in TON"
          component="p"
          sx={{ fontSize: 22, fontWeight: 900 }}
        >
          {balance?.toFixed(2) ?? '—'}
        </Typography>
      </Box>

      <Paper
        component="section"
        aria-label="Bet controls"
        sx={{
          borderRadius: '20px',
          background:
            'linear-gradient(180deg, rgba(166,58,126,0.96), rgba(91,32,101,0.98))',
          border: '1px solid rgba(255,255,255,0.18)',
          boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.16)',
          p: { xs: 1.5, sm: 2.1 },
        }}
        elevation={0}
      >
        <Typography
          component="label"
          htmlFor={amountId}
          sx={{
            display: 'block',
            color: '#fff',
            fontSize: { xs: 21, sm: 23 },
            fontWeight: 800,
            mb: { xs: 0.75, sm: 1.7 },
          }}
        >
          Bet
        </Typography>

        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: {
              xs: 'minmax(0, 1fr) repeat(2, clamp(56px, 16vw, 68px))',
              sm: 'minmax(0, 1fr) repeat(2, 84px)',
            },
            gridAutoRows: { xs: '48px', sm: '54px' },
            gap: { xs: 0.9, sm: 1.1 },
            mb: { xs: 1.2, sm: 2.2 },
          }}
        >
          <Box
            component="input"
            id={amountId}
            inputMode="decimal"
            value={placedBetAmount ?? betAmount}
            readOnly={editingLocked}
            onChange={(event) => setBetAmount(event.target.value)}
            aria-invalid={showAmountError || undefined}
            aria-describedby={showAmountError ? `${amountId}-error` : undefined}
            sx={{
              minWidth: 0,
              width: '100%',
              height: '100%',
              boxSizing: 'border-box',
              borderRadius: '13px',
              border: '1px solid rgba(255,255,255,0.82)',
              background: '#4b1f4f',
              color: '#ffe100',
              px: 2,
              fontSize: { xs: 28, sm: 32 },
              fontWeight: 900,
              outline: 'none',
              fontFamily: 'inherit',
            }}
          />

          <Button
            type="button"
            onClick={() => scaleBet(0.5)}
            disabled={editingLocked || !validAmount}
            sx={{
              ...pressFeedback,
              minWidth: 0,
              borderRadius: '13px',
              background: '#8240d2',
              color: '#fff',
              fontSize: { xs: 25, sm: 29 },
              fontWeight: 900,
              textTransform: 'none',
              '&:hover': { background: '#8d46e2' },
              '&.Mui-disabled': { color: '#d8b8ec', background: '#6b3b85' },
            }}
          >
            1/2
          </Button>

          <Button
            type="button"
            onClick={() => scaleBet(2)}
            disabled={editingLocked || !validAmount}
            sx={{
              ...pressFeedback,
              minWidth: 0,
              borderRadius: '13px',
              background: '#8240d2',
              color: '#fff',
              fontSize: { xs: 25, sm: 29 },
              fontWeight: 900,
              textTransform: 'none',
              '&:hover': { background: '#8d46e2' },
              '&.Mui-disabled': { color: '#d8b8ec', background: '#6b3b85' },
            }}
          >
            x2
          </Button>
        </Box>

        {showAmountError && (
          <Typography
            id={`${amountId}-error`}
            sx={{ color: '#ffe5eb', mb: 1.5 }}
          >
            Enter a positive amount with up to 9 digits before and after the
            decimal separator.
          </Typography>
        )}

        <Stack direction="row" spacing={{ xs: 1.2, sm: 1.5 }}>
          <Button
            variant="contained"
            fullWidth
            startIcon={betPlaced ? <CheckRoundedIcon /> : undefined}
            disabled={!canPlaceBet || !validAmount}
            onClick={() => {
              if (validAmount) {
                tap('light');
                onPlaceBet(validAmount);
              }
            }}
            sx={{
              ...pressFeedback,
              height: { xs: 50, sm: 62 },
              minWidth: 0,
              px: 1,
              whiteSpace: 'nowrap',
              borderRadius: '13px',
              background: 'linear-gradient(135deg, #ffd31d, #ff6c7f, #ffbd13)',
              color: '#fff',
              fontSize: { xs: 'clamp(14px, 4.5vw, 20px)', sm: 24 },
              fontWeight: 800,
              textTransform: 'none',
              boxShadow: '0 4px 0 #9c3d62',
              '& .MuiButton-startIcon': {
                ml: 0,
                mr: 0.65,
                '& > .MuiSvgIcon-root': { fontSize: { xs: 17, sm: 20 } },
              },
              '&:hover': {
                boxShadow: '0 4px 0 #9c3d62',
                background:
                  'linear-gradient(135deg, #ffdc3e, #ff7890, #ffc633)',
              },
              '&.Mui-disabled': {
                color: betPlaced ? '#fff1fd' : 'rgba(255,255,255,0.45)',
                background: betPlaced
                  ? 'linear-gradient(135deg, #a4478d, #7437a6)'
                  : 'rgba(255,255,255,0.12)',
                boxShadow: betPlaced ? 'inset 0 0 0 1px #e6a4d590' : 'none',
              },
            }}
          >
            {betPlaced
              ? 'Bet placed'
              : pendingAction === 'place_bet'
                ? 'Placing…'
                : 'Place bet'}
          </Button>

          <Button
            variant="contained"
            fullWidth
            disabled={!canCashout}
            onClick={() => {
              tap('medium');
              onCashout();
            }}
            sx={{
              ...pressFeedback,
              height: { xs: 50, sm: 62 },
              minWidth: 0,
              px: 1,
              whiteSpace: 'nowrap',
              borderRadius: '13px',
              background: 'linear-gradient(135deg, #d951a1, #8b43cd)',
              color: '#fff',
              fontSize: { xs: 'clamp(14px, 4.5vw, 20px)', sm: 24 },
              fontWeight: 800,
              textTransform: 'none',
              boxShadow: '0 4px 0 #632b87',
              '&:hover': {
                boxShadow: '0 4px 0 #632b87',
                background: 'linear-gradient(135deg, #e461ae, #9852df)',
              },
              '&.Mui-disabled': {
                color: cashedOut ? '#ffe4f6' : 'rgba(255,255,255,0.45)',
                background: cashedOut ? '#753660' : 'rgba(255,255,255,0.12)',
                boxShadow: 'none',
              },
            }}
          >
            {pendingAction === 'cashout'
              ? 'Cashing out…'
              : cashedOut
                ? 'Cashed out'
                : 'Cashout'}
          </Button>
        </Stack>
      </Paper>
    </Box>
  );
}
