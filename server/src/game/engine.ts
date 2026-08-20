import type { GameState, PlayerId, PlayerState } from './types';
import { createDeck, shuffle } from './deck';
import { deal } from './deal';
import { playCard } from './play';
import { computeScores } from './scoring';

export type Action = { type: 'PLAY_CARD'; playerId: PlayerId; cardId: string };

/**
 * Creates a fresh game: shuffles, deals, and picks a random starting player.
 * RNG is injected for deterministic tests.
 */
export function createGame(rng: () => number = Math.random): GameState {
  const shuffled = shuffle(createDeck(), rng);
  const { players, playPile, deck } = deal(shuffled, rng);
  const startingPlayer: PlayerId = rng() < 0.5 ? 0 : 1;

  return {
    phase: 'playing',
    deck,
    playPile,
    players,
    currentPlayer: startingPlayer,
    startingPlayer,
    lastCapturer: null,
    scores: [0, 0],
  };
}

/** True when `action` is legal given `state` (correct turn, card in hand, playing). */
export function isValidAction(state: GameState, action: Action): boolean {
  if (state.phase !== 'playing') return false;
  if (action.type !== 'PLAY_CARD') return false;
  if (action.playerId !== state.currentPlayer) return false;
  return state.players[action.playerId].hand.some((c) => c.id === action.cardId);
}

/** Applies a legal action and advances hand/round progression automatically. */
export function applyAction(state: GameState, action: Action): GameState {
  if (!isValidAction(state, action)) {
    throw new Error('Invalid action for the current game state');
  }
  return progress(playCard(state, action.playerId, action.cardId));
}

function progress(state: GameState): GameState {
  if (state.phase !== 'playing') return state;
  const [p0, p1] = state.players;
  if (p0.hand.length === 0 && p1.hand.length === 0) {
    if (state.deck.length > 0) return dealNextHand(state);
    return finishRound(state);
  }
  return state;
}

/**
 * Deals a fresh 6-card hand to each player from the talon. The play pile is
 * untouched; the same `startingPlayer` leads the new hand.
 */
export function dealNextHand(state: GameState): GameState {
  const deck = [...state.deck];
  const h0 = deck.slice(0, 6);
  const h1 = deck.slice(6, 12);
  const rest = deck.slice(12);

  const players: [PlayerState, PlayerState] = [
    { ...state.players[0], hand: h0 },
    { ...state.players[1], hand: h1 },
  ];

  return {
    ...state,
    deck: rest,
    players,
    currentPlayer: state.startingPlayer,
  };
}

/**
 * Ends the round: any cards still on the board go to the last capturer
 * (falling back to the starting player if no capture ever happened), then
 * scores are computed.
 */
export function finishRound(state: GameState): GameState {
  const players: [PlayerState, PlayerState] = [
    { ...state.players[0] },
    { ...state.players[1] },
  ];

  if (state.playPile.length > 0) {
    const taker: PlayerId = state.lastCapturer ?? state.startingPlayer;
    players[taker] = {
      ...players[taker],
      capturePile: [...players[taker].capturePile, ...state.playPile],
    };
  }

  const scores = computeScores(players[0], players[1]);

  return {
    ...state,
    players,
    playPile: [],
    phase: 'roundOver',
    scores,
  };
}
