import { describe, it, expect } from 'vitest';
import { playCard } from '../src/game/play';
import { c, makeState } from './helpers';

describe('playCard', () => {
  it('captures the whole pile on a rank match', () => {
    const state = makeState({
      playPile: [c('9', 'hearts'), c('K', 'hearts')],
      hand0: [c('K', 'spades')],
    });
    const result = playCard(state, 0, 'spades-K');
    expect(result.players[0].capturePile).toHaveLength(3); // 2 pile cards + played card
    expect(result.players[0].xeriPile).toHaveLength(0); // pile had 2 cards, so not a xeri
    expect(result.playPile).toHaveLength(0);
    expect(result.lastCapturer).toBe(0);
  });

  it('a Jack captures regardless of rank', () => {
    const state = makeState({ playPile: [c('3', 'clubs')], hand0: [c('J', 'diamonds')] });
    const result = playCard(state, 0, 'diamonds-J');
    expect(result.players[0].capturePile).toHaveLength(2);
    expect(result.playPile).toHaveLength(0);
  });

  it('a non-matching, non-Jack card stays on the pile', () => {
    const state = makeState({ playPile: [c('3', 'clubs')], hand0: [c('9', 'spades')] });
    const result = playCard(state, 0, 'spades-9');
    expect(result.playPile).toHaveLength(2);
    expect(result.players[0].capturePile).toHaveLength(0);
  });

  it('playing onto an empty table starts a new pile', () => {
    const state = makeState({ playPile: [], hand0: [c('9', 'spades')] });
    const result = playCard(state, 0, 'spades-9');
    expect(result.playPile).toHaveLength(1);
    expect(result.lastCapturer).toBeNull();
  });

  it('removes the played card from the hand', () => {
    const state = makeState({ playPile: [], hand0: [c('9', 'spades'), c('A', 'hearts')] });
    const result = playCard(state, 0, 'spades-9');
    expect(result.players[0].hand).toHaveLength(1);
    expect(result.players[0].hand[0].id).toBe('hearts-A');
  });

  it('turn alternates after a play', () => {
    const state = makeState({ playPile: [], hand0: [c('9', 'spades')], currentPlayer: 0 });
    const result = playCard(state, 0, 'spades-9');
    expect(result.currentPlayer).toBe(1);
  });

  it('throws when the card is not in the hand', () => {
    const state = makeState({ playPile: [], hand0: [c('9', 'spades')] });
    expect(() => playCard(state, 0, 'hearts-A')).toThrow();
  });
});
