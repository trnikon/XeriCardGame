import type { Card, PlayerState, Rank } from './types';

const FACE_RANKS: Rank[] = ['A', 'K', 'Q', 'J', '10'];

/** Every card a player has captured (normal + xeri), for counting purposes. */
export function allCaptured(player: PlayerState): Card[] {
  return [...player.capturePile, ...player.xeriPile];
}

/** 1 point for each Ace, King, Queen, Jack, or 10 (20 points in total). */
export function scoreFaceCards(cards: Card[]): number {
  return cards.filter((c) => FACE_RANKS.includes(c.rank)).length;
}

/** 1 point for the 10 of diamonds ("good 10") and 1 for the 2 of clubs ("good 2"). */
export function scoreGoodCards(cards: Card[]): number {
  let points = 0;
  for (const c of cards) {
    if (c.suit === 'diamonds' && c.rank === '10') points++;
    if (c.suit === 'clubs' && c.rank === '2') points++;
  }
  return points;
}

/**
 * "The cards" — 3 points to whoever captured the most cards, 0 to both on a tie.
 * Returns [player0Points, player1Points].
 */
export function scoreCards(p0Count: number, p1Count: number): [number, number] {
  if (p0Count === p1Count) return [0, 0];
  return p0Count > p1Count ? [3, 0] : [0, 3];
}

/** +10 per xeri capture, +20 when the xeri card is a Jack. */
export function xeriBonus(xeriPile: Card[]): number {
  return xeriPile.reduce((sum, c) => sum + (c.rank === 'J' ? 20 : 10), 0);
}

/** Full round scoring: returns [player0Total, player1Total]. */
export function computeScores(p0: PlayerState, p1: PlayerState): [number, number] {
  const c0 = allCaptured(p0);
  const c1 = allCaptured(p1);

  const [cards0, cards1] = scoreCards(c0.length, c1.length);

  const s0 = cards0 + scoreFaceCards(c0) + scoreGoodCards(c0) + xeriBonus(p0.xeriPile);
  const s1 = cards1 + scoreFaceCards(c1) + scoreGoodCards(c1) + xeriBonus(p1.xeriPile);

  return [s0, s1];
}
