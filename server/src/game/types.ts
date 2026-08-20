import type { Card, Phase, PlayerId, Rank, Suit } from '@xeri/shared';

export type { Card, Phase, PlayerId, Rank, Suit };

export interface PlayerState {
  hand: Card[];
  capturePile: Card[]; // face-down captures (incl. the played card on a capture)
  xeriPile: Card[]; // xeri captures (face-up, perpendicular)
}

export interface GameState {
  phase: Phase;
  deck: Card[]; // remaining talon
  playPile: Card[]; // top of the pile is the LAST element
  players: [PlayerState, PlayerState];
  currentPlayer: PlayerId;
  startingPlayer: PlayerId; // leads each hand this round
  lastCapturer: PlayerId | null;
  scores: [number, number];
}
