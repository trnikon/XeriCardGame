import type { Card, PlayerState } from './types';
import { shuffle } from './deck';

/**
 * A freshly-dealt play pile is valid iff its top card is not a Jack and
 * its top two cards do not share rank (per IDEA.md).
 */
export function isValidPlayPile(pile: Card[]): boolean {
  if (pile.length === 0) return true;
  const top = pile[pile.length - 1];
  if (top.rank === 'J') return false;
  if (pile.length >= 2 && pile[pile.length - 2].rank === top.rank) return false;
  return true;
}

export interface DealResult {
  players: [PlayerState, PlayerState];
  playPile: Card[];
  deck: Card[]; // remaining talon
}

const MAX_REFORM_ATTEMPTS = 100;

/**
 * Deals 6 cards to each player and 4 face-up to the play pile.
 *
 * `deck` is assumed to already be shuffled by the caller. If the resulting
 * play pile is invalid (Jack on top, or equal top two), the pile is merged
 * back into the talon, reshuffled, and a fresh 4-card pile is dealt — repeated
 * until valid (capped to avoid a pathological loop).
 */
export function deal(deck: Card[], rng: () => number = Math.random): DealResult {
  let talon = [...deck];

  const hand0 = talon.slice(0, 6);
  const hand1 = talon.slice(6, 12);
  talon = talon.slice(12);

  let playPile = talon.slice(0, 4);
  talon = talon.slice(4);

  let attempts = 0;
  while (!isValidPlayPile(playPile) && attempts < MAX_REFORM_ATTEMPTS) {
    talon = shuffle([...talon, ...playPile], rng);
    playPile = talon.slice(0, 4);
    talon = talon.slice(4);
    attempts++;
  }

  const players: [PlayerState, PlayerState] = [
    { hand: hand0, capturePile: [], xeriPile: [] },
    { hand: hand1, capturePile: [], xeriPile: [] },
  ];

  return { players, playPile, deck: talon };
}
