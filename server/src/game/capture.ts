import type { Card } from './types';

/**
 * True when playing `played` on top of a non-empty pile captures the pile:
 * a Jack captures regardless of rank, otherwise the ranks must match.
 */
export function shouldCapture(playPile: Card[], played: Card): boolean {
  if (playPile.length === 0) return false;
  const top = playPile[playPile.length - 1];
  if (played.rank === 'J') return true;
  return played.rank === top.rank;
}

/**
 * True when this capture is a "xeri": the pile has exactly ONE card and the
 * player matches its rank (a Jack-on-Jack is a rank match and thus a xeri;
 * a non-matching Jack capture is not).
 */
export function isXeri(playPile: Card[], played: Card): boolean {
  if (playPile.length !== 1) return false;
  return played.rank === playPile[0].rank;
}
