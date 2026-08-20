export type Suit = 'clubs' | 'diamonds' | 'hearts' | 'spades';

export type Rank =
  | 'A' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10' | 'J' | 'Q' | 'K';

export interface Card {
  suit: Suit;
  rank: Rank;
  id: string; // unique per deck, e.g. "hearts-K"
}

export type PlayerId = 0 | 1;

export type Phase = 'waiting' | 'playing' | 'roundOver';

// ---- Client-facing public view ----

export interface PublicPlayerView {
  handCount: number; // number of cards in this player's hand
  captureCount: number; // total captured cards (face-down pile count)
  xeriPile: Card[]; // face-up xeri cards (visible to both players)
  hand: Card[] | null; // only non-null for the viewing player's own hand
}

export interface PublicGameState {
  phase: Phase;
  deckCount: number; // cards left in the talon
  playPile: Card[]; // face-up play pile (top = last element)
  players: [PublicPlayerView, PublicPlayerView];
  currentPlayer: PlayerId;
  startingPlayer: PlayerId;
  lastCapturer: PlayerId | null;
  scores: [number, number];
  winner: PlayerId | null; // set when phase === 'roundOver'
}

/** Winner of a round, or null on a tie. */
export function winnerOf(scores: [number, number]): PlayerId | null {
  if (scores[0] === scores[1]) return null;
  return scores[0] > scores[1] ? 0 : 1;
}

// ---- Wire protocol ----

export type ClientMessage =
  | { type: 'createRoom'; playerName: string }
  | { type: 'joinRoom'; roomId: string; playerName: string }
  | { type: 'leaveRoom' }
  | { type: 'startGame' }
  | { type: 'playCard'; cardId: string }
  | { type: 'playAgain' };

export type ErrorCode =
  | 'invalidMessage'
  | 'alreadyInRoom'
  | 'notInRoom'
  | 'hostOnly'
  | 'waitingPlayer'
  | 'gameNotStarted'
  | 'cannotRestart'
  | 'roomFull'
  | 'roomNotFound'
  | 'invalidAction'
  | 'unknown';

export type ServerEvent =
  | { type: 'roomCreated'; roomId: string; playerId: PlayerId }
  | { type: 'roomJoined'; roomId: string; playerId: PlayerId; players: string[] }
  | { type: 'playerJoined'; players: string[] }
  | { type: 'playerLeft'; playerName: string }
  | { type: 'gameStarted'; state: PublicGameState }
  | { type: 'stateUpdate'; state: PublicGameState }
  | { type: 'roundOver'; scores: [number, number]; winner: PlayerId | null }
  | { type: 'error'; code: ErrorCode; message: string };
