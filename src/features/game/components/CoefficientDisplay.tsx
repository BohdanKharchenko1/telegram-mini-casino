import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Box, Paper, Typography } from '@mui/material';
import {
  useGameStore,
  type SocketStatus,
} from '../../../store/useGameStore.ts';
import type { GameStatus } from '../../../types/game.ts';
import GameStatusBadge from './GameStatusBadge.tsx';
import './crash-ball.css';

type CoefficientDisplayProps = {
  status?: GameStatus;
  socketStatus: SocketStatus;
};

const BURST_ANGLES = [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330];
const SPLASH_ANGLES = [-30, -12, 14, 160, 183, 201];
const COEFFICIENT_TRANSITION_MS = 100;

function Multiplier({ value, live }: { value?: number; live: boolean }) {
  const text = useRef<HTMLParagraphElement>(null);
  const renderedValue = useRef(value);

  useLayoutEffect(() => {
    const node = text.current;
    if (!node) return;

    const show = (next?: number) => {
      renderedValue.current = next;
      const label = next === undefined ? '—' : 'x' + next.toFixed(2);
      if (node.textContent !== label) node.textContent = label;
    };

    const previous = renderedValue.current;
    const reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;
    if (
      !live ||
      value === undefined ||
      previous === undefined ||
      value <= previous ||
      reducedMotion
    ) {
      show(value);
      return;
    }

    let started: number | undefined;
    let frame: number;
    const draw = (now: number) => {
      started ??= now;
      const progress = Math.min(1, (now - started) / COEFFICIENT_TRANSITION_MS);
      show(previous + (value - previous) * progress);
      if (progress < 1) frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [live, value]);

  return (
    <Typography
      component="p"
      ref={text}
      sx={{
        zIndex: 1,
        color: '#ffd000',
        fontSize: { xs: 'clamp(42px, 13vw, 62px)', sm: 76 },
        fontWeight: 900,
        fontVariantNumeric: 'tabular-nums',
        lineHeight: 1,
        letterSpacing: '-0.055em',
        textShadow: '0 4px 22px rgba(27, 8, 41, 0.9)',
      }}
    />
  );
}

function RoundCountdown() {
  const deadline = useGameStore((state) => state.countdownDeadline);
  const [now, setNow] = useState(Date.now);

  useEffect(() => {
    if (deadline === null) return;
    const timer = window.setInterval(() => setNow(Date.now()), 100);
    return () => window.clearInterval(timer);
  }, [deadline]);

  const seconds =
    deadline === null ? 0 : Math.max(0, Math.ceil((deadline - now) / 1000));

  return (
    <Box sx={{ textAlign: 'center', color: '#fff1fd' }}>
      <Typography sx={{ fontWeight: 700 }}>
        {seconds > 0 ? 'Round starts in' : 'Starting…'}
      </Typography>
      {seconds > 0 && (
        <Typography
          role="timer"
          sx={{
            color: '#ffd000',
            fontSize: { xs: 58, sm: 76 },
            fontWeight: 900,
            fontVariantNumeric: 'tabular-nums',
            lineHeight: 1.15,
            mt: 0.6,
          }}
        >
          {seconds}
        </Typography>
      )}
    </Box>
  );
}

export default function CoefficientDisplay({
  status,
  socketStatus,
}: CoefficientDisplayProps) {
  const coefficient = useGameStore((state) => state.coefficient);
  const [phase, setPhase] = useState({ status, burst: false });
  if (phase.status !== status) {
    setPhase({
      status,
      burst: phase.status === 'in_progress' && status === 'ended',
    });
  }

  const live = status === 'in_progress';
  const ended = status === 'ended';
  return (
    <Paper
      component="section"
      aria-label="Game round"
      elevation={0}
      sx={{
        width: '100%',
        minHeight: { xs: 'clamp(172px, 32dvh, 255px)', sm: 340 },
        borderRadius: '22px',
        background:
          'linear-gradient(145deg, rgba(171,61,128,0.96), rgba(84,32,103,0.98))',
        border: '1px solid rgba(255,255,255,0.16)',
        p: { xs: 1.4, sm: 2.6 },
        position: 'relative',
        overflow: 'hidden',
        boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.14)',
      }}
    >
      <div className="crash-ball-stage">
        {!live &&
          !ended &&
          (status === 'betting_waiting' ? (
            <RoundCountdown />
          ) : (
            <GameStatusBadge status={status} socketStatus={socketStatus} />
          ))}
        {(live || phase.burst) && (
          <img
            className={`crash-ball ${live ? 'crash-ball--rising' : 'crash-ball--burst'}`}
            src="/Game/pink_glossy_bubble.svg"
            alt=""
          />
        )}
        {phase.burst && (
          <div className="crash-ball-burst" aria-hidden="true">
            <span className="crash-ball-burst__ring" />
            <span className="crash-ball-burst__flash" />
            {BURST_ANGLES.map((angle) => (
              <span
                className="crash-ball-burst__ray"
                key={angle}
                style={{ rotate: angle + 'deg' }}
              />
            ))}
            {SPLASH_ANGLES.map((angle) => (
              <span
                className="crash-ball-burst__ray crash-ball-burst__ray--drop"
                key={`drop-${angle}`}
                style={{ rotate: `${angle}deg` }}
              />
            ))}
          </div>
        )}
        {(live || ended) && <Multiplier value={coefficient} live={live} />}
        {ended && (
          <Typography
            role="status"
            sx={{
              position: 'absolute',
              top: 'calc(50% + 36px)',
              zIndex: 1,
              color: '#ffcbec',
              fontWeight: 800,
              fontSize: 16,
            }}
          >
            Crashed
          </Typography>
        )}
      </div>
    </Paper>
  );
}
