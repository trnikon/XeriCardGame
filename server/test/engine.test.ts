import { describe, it, expect } from 'vitest';
import { applyAction, createGame } from '../src/game/engine';
import { xeriBonus } from '../src/game/scoring';
import { mulberry32 } from './helpers';

describe('engine', () => {
  it('plays a full scripted game to a valid roundOver state', () => {
    let state = createGame(mulberry32(12345));
    expect(state.phase).toBe('playing');

    let guard = 0;
    while (state.phase !== 'roundOver' && guard < 1000) {
      const player = state.players[state.currentPlayer];
      expect(player.hand.length).toBeGreaterThan(0);
      state = applyAction(state, {
        type: 'PLAY_CARD',
        playerId: state.currentPlayer,
        cardId: player.hand[0].id, // deterministic strategy: always play the first card
      });
      guard++;
    }

    expect(guard).toBeLessThan(1000);
    expect(state.phase).toBe('roundOver');

    const total0 = state.players[0].capturePile.length + state.players[0].xeriPile.length;
    const total1 = state.players[1].capturePile.length + state.players[1].xeriPile.length;
    expect(total0 + total1).toBe(52);

    // Points must total 25 base (3 cards + 20 face + 2 good) + xeri bonuses,
    // except that "the cards" yields 0 for both on a 26-26 split.
    const cardsPoints = total0 === total1 ? 0 : 3;
    const xeriTotal = xeriBonus(state.players[0].xeriPile) + xeriBonus(state.players[1].xeriPile);
    expect(state.scores[0] + state.scores[1]).toBe(cardsPoints + 22 + xeriTotal);
  });

  it('rejects playing out of turn', () => {
    const state = createGame(mulberry32(1));
    const wrongPlayer = state.currentPlayer === 0 ? 1 : 0;
    const cardId = state.players[wrongPlayer].hand[0].id;
    expect(() =>
      applyAction(state, { type: 'PLAY_CARD', playerId: wrongPlayer, cardId }),
    ).toThrow();
  });

  it('rejects playing a card the player does not hold', () => {
    const state = createGame(mulberry32(2));
    const cardId = state.players[state.currentPlayer === 0 ? 1 : 0].hand[0].id;
    expect(() =>
      applyAction(state, { type: 'PLAY_CARD', playerId: state.currentPlayer, cardId }),
    ).toThrow();
  });
});
