export type Suit = 'clubs' | 'diamonds' | 'hearts' | 'spades';

export type Rank =
  | 'A' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10' | 'J' | 'Q' | 'K';

export interface Card {
  suit: Suit;
  rank: Rank;
  id: string; // unique per deck, e.g. "hearts-K"
}

export type PlayerId = 0 | 1;

export interface PlayerState {
  hand: Card[];
  capturePile: Card[]; // face-down captures (incl. the played card on a capture)
  xeriPile: Card[]; // xeri captures (face-up, perpendicular)
}

// NOTE: "total cards captured" is DERIVED = capturePile.length + xeriPile.length.

export type Phase = 'waiting' | 'playing' | 'roundOver';

export interface GameState {
  phase: Phase;
  deck: Card[]; // remaining talon
  playPile: Card[]; // top of the pile is the LAST element
  players: [PlayerState, PlayerState];
  currentPlayer: PlayerId;
  startingPlayer: PlayerId; // leads each hand this round
  lastCapturer: PlayerId | null; // last player who captured anything
  scores: [number, number];
}
