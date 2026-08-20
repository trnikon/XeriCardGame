import type { Card, GameState, PlayerId, PlayerState } from './types';
import { shouldCapture, isXeri } from './capture';

/**
 * Plays `cardId` from `playerId`'s hand onto the play pile and resolves any
 * capture, returning a NEW immutable state. Pure — no randomness, no I/O.
 *
 * - Rank match or Jack → capture the whole pile (including the played card).
 * - Xeri → the lone card goes to `xeriPile`, the played card to `capturePile`.
 * - Otherwise the card simply rests on top of the pile.
 */
export function playCard(state: GameState, playerId: PlayerId, cardId: string): GameState {
  const player = state.players[playerId];
  const card = player.hand.find((c) => c.id === cardId);
  if (!card) {
    throw new Error(`Card ${cardId} is not in player ${playerId}'s hand`);
  }

  const hand = player.hand.filter((c) => c.id !== cardId);
  const capture = shouldCapture(state.playPile, card);
  const xeri = capture && isXeri(state.playPile, card);

  let capturePile = [...player.capturePile];
  let xeriPile = [...player.xeriPile];
  let playPile: Card[];
  let lastCapturer = state.lastCapturer;

  if (capture) {
    if (xeri) {
      xeriPile = [...xeriPile, state.playPile[0]]; // the lone card
      capturePile = [...capturePile, card]; // the played card
    } else {
      capturePile = [...capturePile, ...state.playPile, card];
    }
    playPile = [];
    lastCapturer = playerId;
  } else {
    playPile = [...state.playPile, card];
  }

  const players: [PlayerState, PlayerState] = [state.players[0], state.players[1]];
  players[playerId] = { hand, capturePile, xeriPile };

  return {
    ...state,
    players,
    playPile,
    lastCapturer,
    currentPlayer: playerId === 0 ? 1 : 0,
  };
}
