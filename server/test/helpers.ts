import type { Card, GameState, Phase, PlayerId, PlayerState, Rank, Suit } from '../src/game/types';

/** Convenience card constructor: c('K', 'hearts'). */
export function c(rank: Rank, suit: Suit): Card {
  return { suit, rank, id: `${suit}-${rank}` };
}

/** Deterministic seeded PRNG (mulberry32). */
export function mulberry32(seed: number): () => number {
  let s = seed;
  return () => {
    s |= 0;
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface MakeStateOptions {
  playPile?: Card[];
  hand0?: Card[];
  hand1?: Card[];
  capture0?: Card[];
  capture1?: Card[];
  xeri0?: Card[];
  xeri1?: Card[];
  deck?: Card[];
  currentPlayer?: PlayerId;
  startingPlayer?: PlayerId;
  lastCapturer?: PlayerId | null;
  phase?: Phase;
}

/** Builds a GameState with sensible defaults for focused unit tests. */
export function makeState(opts: MakeStateOptions = {}): GameState {
  const players: [PlayerState, PlayerState] = [
    {
      hand: opts.hand0 ?? [],
      capturePile: opts.capture0 ?? [],
      xeriPile: opts.xeri0 ?? [],
    },
    {
      hand: opts.hand1 ?? [],
      capturePile: opts.capture1 ?? [],
      xeriPile: opts.xeri1 ?? [],
    },
  ];

  return {
    phase: opts.phase ?? 'playing',
    deck: opts.deck ?? [],
    playPile: opts.playPile ?? [],
    players,
    currentPlayer: opts.currentPlayer ?? 0,
    startingPlayer: opts.startingPlayer ?? 0,
    lastCapturer: opts.lastCapturer ?? null,
    scores: [0, 0],
  };
}
