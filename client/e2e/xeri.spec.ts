import { test, expect, type Browser, type Page } from '@playwright/test';

/**
 * Creates a room as Alice, has Bob join (by code or via the open-rooms list),
 * and starts the game. Returns both pages once the game table is showing.
 */
async function setupGame(
  browser: Browser,
  joinMethod: 'code' | 'list',
): Promise<{ pageA: Page; pageB: Page; code: string }> {
  const ctxA = await browser.newContext();
  const ctxB = await browser.newContext();
  const pageA = await ctxA.newPage();
  const pageB = await ctxB.newPage();

  // Alice creates a room
  await pageA.goto('/');
  await pageA.getByPlaceholder('Your name').fill('Alice');
  await pageA.getByRole('button', { name: 'Create Room' }).click();
  const code = (await pageA.getByTestId('room-code').innerText()).trim();
  expect(code).toMatch(/^[A-Z0-9]{4}$/);

  // Bob joins
  await pageB.goto('/');
  await pageB.getByPlaceholder('Your name').fill('Bob');
  if (joinMethod === 'code') {
    await pageB.getByPlaceholder('Code').fill(code);
    await pageB.getByRole('button', { name: 'Join by Code' }).click();
  } else {
    await pageB.getByRole('button', { name: 'Refresh' }).click();
    await pageB.locator('li', { hasText: code }).getByRole('button', { name: 'Join' }).click();
  }

  // Both players see each other in the room lobby
  await expect(pageA.getByText('Bob')).toBeVisible();
  await expect(pageB.getByText('Alice')).toBeVisible();

  // Host starts the game
  await pageA.getByRole('button', { name: 'Start Game' }).click();
  await expect(pageA.getByTestId('turn-indicator')).toBeVisible();
  await expect(pageB.getByTestId('turn-indicator')).toBeVisible();

  return { pageA, pageB, code };
}

test('players can create a room, find it in the list, and start a game', async ({ browser }) => {
  const { pageA, pageB } = await setupGame(browser, 'list');

  // Both players have a full 6-card hand at the start
  await expect(pageA.locator('[data-testid="my-hand"] button[data-card-id]')).toHaveCount(6);
  await expect(pageB.locator('[data-testid="my-hand"] button[data-card-id]')).toHaveCount(6);

  // Exactly one player sees "Your turn" (the same random starter on both ends)
  const aTurn = (await pageA.getByTestId('turn-indicator').innerText()).trim();
  const bTurn = (await pageB.getByTestId('turn-indicator').innerText()).trim();
  expect([aTurn, bTurn].filter((t) => t === 'Your turn')).toHaveLength(1);
});

test('a full game plays to completion and can be restarted (join by code)', async ({ browser }) => {
  const { pageA, pageB } = await setupGame(browser, 'code');

  // Drive the game to completion: whoever's turn it is plays their first card.
  let moves = 0;
  while (moves < 100) {
    if (await pageA.getByRole('button', { name: 'Play Again' }).isVisible()) break;

    const aIndicator = (await pageA.getByTestId('turn-indicator').innerText()).trim();
    const current = aIndicator === 'Your turn' ? pageA : pageB;

    const card = current.locator('[data-testid="my-hand"] button[data-card-id]').first();
    const cardId = await card.getAttribute('data-card-id');
    await card.click();
    // Wait until the played card leaves the hand (i.e. the move was applied).
    await expect(current.locator(`[data-testid="my-hand"] [data-card-id="${cardId}"]`)).toHaveCount(0);
    moves++;
  }
  expect(moves).toBeLessThan(100);

  // Round over on both ends
  await expect(pageA.getByRole('button', { name: 'Play Again' })).toBeVisible();
  await expect(pageB.getByRole('button', { name: 'Play Again' })).toBeVisible();

  // Score invariant: base is 22 (cards split) or 25, plus xeri bonuses (multiples of 10).
  const scoreMe = parseInt(await pageA.getByTestId('score-me').innerText(), 10);
  const scoreOpp = parseInt(await pageA.getByTestId('score-opponent').innerText(), 10);
  const total = scoreMe + scoreOpp;
  expect(total).toBeGreaterThanOrEqual(22);
  expect(total % 10 === 2 || total % 10 === 5).toBe(true);

  // All 52 cards are captured across the two players.
  const capMe = parseInt((await pageA.getByTestId('capture-me').innerText()).replace(/\D/g, ''), 10);
  const capOpp = parseInt(
    (await pageA.getByTestId('capture-opponent').innerText()).replace(/\D/g, ''),
    10,
  );
  expect(capMe + capOpp).toBe(52);

  // Play again → a fresh round is dealt (overlay gone, hands back to 6, talon reset).
  await pageA.getByRole('button', { name: 'Play Again' }).click();
  await expect(pageA.getByRole('button', { name: 'Play Again' })).toHaveCount(0);
  await expect(pageB.getByRole('button', { name: 'Play Again' })).toHaveCount(0);
  await expect(pageA.locator('[data-testid="my-hand"] button[data-card-id]')).toHaveCount(6);
  await expect(pageA.getByTestId('deck-count')).toHaveText(/Talon · 36/);
});
