import { describe, it, expect } from 'vitest';
import { createDeck } from '../src/game/deck';
import { dealNextHand, finishRound } from '../src/game/engine';
import { c, makeState } from './helpers';

describe('dealNextHand', () => {
  it('deals 6 new cards to each player from the talon', () => {
    const talon = createDeck().slice(16); // 36 cards
    const state = makeState({ deck: talon, startingPlayer: 1 });
    const next = dealNextHand(state);

    expect(next.players[0].hand).toHaveLength(6);
    expect(next.players[1].hand).toHaveLength(6);
    expect(next.deck).toHaveLength(24);
    expect(next.currentPlayer).toBe(1); // same startingPlayer leads
  });
});

describe('finishRound', () => {
  it('gives remaining board cards to the last capturer and computes scores', () => {
    const state = makeState({
      playPile: [c('3', 'clubs'), c('9', 'hearts')],
      capture0: [c('A', 'spades')],
      lastCapturer: 0,
    });
    const next = finishRound(state);

    expect(next.phase).toBe('roundOver');
    expect(next.playPile).toHaveLength(0);
    expect(next.players[0].capturePile).toHaveLength(3); // A + 2 board cards
    // p0: 3 cards vs 0 -> 3 (cards) + 1 (A) = 4
    expect(next.scores).toEqual([4, 0]);
  });

  it('falls back to the starting player when no one captured', () => {
    const state = makeState({
      playPile: [c('3', 'clubs')],
      lastCapturer: null,
      startingPlayer: 1,
    });
    const next = finishRound(state);
    expect(next.players[1].capturePile).toHaveLength(1);
  });

  it('leaves an empty board untouched', () => {
    const state = makeState({ playPile: [], capture0: [c('A', 'spades')], lastCapturer: 0 });
    const next = finishRound(state);
    expect(next.players[0].capturePile).toHaveLength(1);
    expect(next.phase).toBe('roundOver');
  });
});
