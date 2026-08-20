import { describe, it, expect } from 'vitest';
import { playCard } from '../src/game/play';
import { c, makeState } from './helpers';

describe('xeri', () => {
  it('matching a lone card is a xeri', () => {
    const state = makeState({ playPile: [c('7', 'clubs')], hand0: [c('7', 'hearts')] });
    const result = playCard(state, 0, 'hearts-7');
    expect(result.players[0].xeriPile).toHaveLength(1);
    expect(result.players[0].xeriPile[0].id).toBe('clubs-7');
    expect(result.players[0].capturePile).toHaveLength(1); // the played card
  });

  it('capturing a lone card with a non-matching Jack is NOT a xeri', () => {
    const state = makeState({ playPile: [c('7', 'clubs')], hand0: [c('J', 'spades')] });
    const result = playCard(state, 0, 'spades-J');
    expect(result.players[0].xeriPile).toHaveLength(0);
    expect(result.players[0].capturePile).toHaveLength(2); // lone + jack, still captured
  });

  it('Jack on a lone Jack IS a xeri', () => {
    const state = makeState({ playPile: [c('J', 'clubs')], hand0: [c('J', 'spades')] });
    const result = playCard(state, 0, 'spades-J');
    expect(result.players[0].xeriPile).toHaveLength(1);
    expect(result.players[0].capturePile).toHaveLength(1); // the played jack
  });
});
