import { winnerOf } from '@xeri/shared';
import type { Card, PlayerId, PublicGameState, PublicPlayerView } from '@xeri/shared';
import type { GameState, PlayerState } from './types';

/**
 * Builds the client-facing view of a game for a specific viewer. The viewer's
 * own hand is exposed; the opponent's hand is reduced to a count. Face-down
 * capture piles are reduced to counts, while xeri cards (face-up) are exposed.
 */
export function toPublicState(state: GameState, viewerId: PlayerId): PublicGameState {
  const players: [PublicPlayerView, PublicPlayerView] = [
    publicView(state.players[0], viewerId === 0 ? state.players[0].hand : null),
    publicView(state.players[1], viewerId === 1 ? state.players[1].hand : null),
  ];

  return {
    phase: state.phase,
    deckCount: state.deck.length,
    playPile: state.playPile,
    players,
    currentPlayer: state.currentPlayer,
    startingPlayer: state.startingPlayer,
    lastCapturer: state.lastCapturer,
    scores: state.scores,
    winner: state.phase === 'roundOver' ? winnerOf(state.scores) : null,
  };
}

function publicView(player: PlayerState, hand: Card[] | null): PublicPlayerView {
  return {
    handCount: player.hand.length,
    captureCount: player.capturePile.length + player.xeriPile.length,
    xeriPile: player.xeriPile,
    hand,
  };
}
