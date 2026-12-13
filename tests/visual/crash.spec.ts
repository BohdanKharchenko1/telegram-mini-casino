import { expect, test } from '@playwright/test';
import { createServer } from 'node:http';
import { Server } from 'socket.io';
import type { GameState } from '../../src/types/game.ts';

const FIXED_TIME = new Date('2026-01-15T12:00:00.000Z');
const FRONTEND = 'http://127.0.0.1:4173';
const user = {
  id: 'visual-player',
  telegramId: '123',
  username: 'visual_player',
  photoUrl: null,
  balance: 123.44,
};

const telegramLaunchParams = new URLSearchParams({
  tgWebAppData: new URLSearchParams({
    auth_date: String(FIXED_TIME.getTime() / 1000),
    hash: 'visual-fixture',
    signature: 'visual-fixture',
    user: JSON.stringify({ id: 123, first_name: 'Visual' }),
  }).toString(),
  tgWebAppVersion: '8.0',
  tgWebAppPlatform: 'ios',
  tgWebAppThemeParams: '{}',
});

test('crash layout stays aligned across the phases of a round', async ({
  page,
}) => {
  let state: GameState = {
    id: 'visual-round',
    status: 'waiting_for_players',
    createdAt: FIXED_TIME.toISOString(),
    coefficient: 1,
    bettingEndsAt: null,
    startedAt: null,
    finishedAt: null,
    bets: [],
  };
  let stake: string | undefined;
  let cashoutRequested = false;
  const http = createServer();
  const io = new Server(http, { cors: { origin: FRONTEND } });
  io.on('connection', (socket) => {
    socket.emit('user_snapshot', user);
    socket.emit('state_snapshot', state);
    socket.on('place_bet', ({ betAmount }: { betAmount: string }) => {
      stake = betAmount;
    });
    socket.on('cashout', () => {
      cashoutRequested = true;
    });
  });

  await new Promise<void>((resolve, reject) => {
    http.once('error', reject);
    http.listen(4174, '127.0.0.1', resolve);
  });

  function update(patch: Partial<GameState>) {
    state = { ...state, ...patch };
    io.emit('state_sync', state);
  }

  try {
    await page.route(/https?:\/\/(?!127\.0\.0\.1:417[34]\/)/, (route) =>
      route.abort(),
    );
    await page.clock.setFixedTime(FIXED_TIME);
    await page.goto(`/#${telegramLaunchParams}`);
    await page.getByRole('button', { name: /PVP/ }).tap();
    const round = page.getByRole('region', { name: 'Game round' });
    const controls = page.getByRole('region', { name: 'Bet controls' });
    const input = controls.getByRole('textbox', { name: 'Bet', exact: true });
    const half = controls.getByRole('button', { name: '1/2', exact: true });
    const double = controls.getByRole('button', { name: 'x2', exact: true });
    const cashout = controls.getByRole('button', {
      name: 'Cashout',
      exact: true,
    });
    await expect(round.getByRole('status')).toHaveText('Waiting for players');
    await expect(round.locator('.crash-ball')).toHaveCount(0);
    await expect(
      page.locator(
        '.slide-left-enter-active, .slide-right-enter-active, .slide-left-exit-active, .slide-right-exit-active',
      ),
    ).toHaveCount(0);
    await input.fill('2');
    await input.blur();
    await page.evaluate(async () => {
      await document.fonts.ready;
    });

    const field = (await input.boundingBox())!;
    for (const button of [half, double]) {
      const bounds = (await button.boundingBox())!;
      expect(bounds.y).toBeCloseTo(field.y, 0);
      expect(bounds.height).toBeCloseTo(field.height, 0);
    }
    const stage = (await round.boundingBox())!;
    const panel = (await controls.boundingBox())!;
    expect(panel.x).toBeCloseTo(stage.x, 0);
    expect(panel.width).toBeCloseTo(stage.width, 0);
    await expect(page).toHaveScreenshot('waiting.png');

    await controls
      .getByRole('button', { name: 'Place bet', exact: true })
      .tap();
    await expect.poll(() => stake).toBe('2');
    await expect(
      controls.getByRole('button', { name: 'Placing…' }),
    ).toBeDisabled();

    const bet = {
      user,
      joinedAt: FIXED_TIME.toISOString(),
      betAmount: '2',
      cashedOutAt: null,
      cashedOutAmount: null,
    };
    const serverTime = new Date(FIXED_TIME.getTime() + 60_000);
    update({
      bets: [bet],
      status: 'betting_waiting',
      serverTime: serverTime.toISOString(),
      bettingEndsAt: new Date(serverTime.getTime() + 5000).toISOString(),
    });
    const accepted = controls.getByRole('button', { name: 'Bet placed' });
    await expect(accepted).toBeDisabled();
    await expect(accepted).toHaveCSS('white-space', 'nowrap');
    await expect(round.getByRole('timer')).toHaveText('5');
    await expect(round.locator('.crash-ball')).toHaveCount(0);
    await expect(input).not.toBeEditable();
    await page.clock.setFixedTime(new Date(FIXED_TIME.getTime() + 2000));
    await expect(round.getByRole('timer')).toHaveText('3');
    await expect(page).toHaveScreenshot('countdown-bet-placed.png');

    await page.clock.setFixedTime(new Date(FIXED_TIME.getTime() + 5000));
    await expect(round.getByText('Starting…')).toBeVisible();
    await expect(cashout).toBeDisabled();

    update({
      status: 'in_progress',
      startedAt: serverTime.toISOString(),
      bettingEndsAt: null,
      coefficient: 1.42,
    });
    await expect(round.getByText('x1.42')).toBeVisible();
    await expect(round.getByRole('status')).toHaveCount(0);
    await expect(round.getByRole('timer')).toHaveCount(0);
    const ball = round.locator('.crash-ball--rising');
    await expect(ball).toBeVisible();
    await ball.evaluate((node) => {
      for (const animation of node.getAnimations()) {
        animation.pause();
        animation.currentTime = 1400;
      }
    });
    await expect(page).toHaveScreenshot('running.png', { animations: 'allow' });
    await expect(cashout).toBeInViewport();
    await cashout.tap();
    await expect.poll(() => cashoutRequested).toBe(true);

    update({ bets: [{ ...bet, cashedOutAt: 1.42, cashedOutAmount: '2.84' }] });
    await expect(
      controls.getByRole('button', { name: 'Cashed out' }),
    ).toBeDisabled();
    update({
      status: 'ended',
      coefficient: 1.66,
      finishedAt: serverTime.toISOString(),
    });
    await expect(round.getByRole('status')).toHaveText('Crashed');
    await expect(round.getByText('x1.66')).toBeVisible();
    await expect(round.locator('.crash-ball-burst__ray--drop')).toHaveCount(6);
    await round.evaluate((node) => {
      for (const animation of node.getAnimations({ subtree: true })) {
        animation.pause();
        animation.currentTime = 235;
      }
    });
    await expect(page).toHaveScreenshot('burst.png', { animations: 'allow' });
  } finally {
    await io.close();
  }
});
