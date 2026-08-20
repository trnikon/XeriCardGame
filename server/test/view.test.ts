import { describe, it, expect } from 'vitest';
import { toPublicState } from '../src/game/view';
import { finishRound } from '../src/game/engine';
import { winnerOf } from '@xeri/shared';
import { c, makeState } from './helpers';

describe('toPublicState', () => {
  it('shows the viewer their own hand and hides the opponent hand', () => {
    const state = makeState({
      hand0: [c('A', 'spades'), c('K', 'hearts')],
      hand1: [c('2', 'clubs'), c('3', 'diamonds')],
    });

    const p0 = toPublicState(state, 0);
    expect(p0.players[0].hand).toHaveLength(2);
    expect(p0.players[1].hand).toBeNull();
    expect(p0.players[1].handCount).toBe(2);

    const p1 = toPublicState(state, 1);
    expect(p1.players[1].hand).toHaveLength(2);
    expect(p1.players[0].hand).toBeNull();
  });

  it('exposes deck count, play pile, and capture counts', () => {
    const state = makeState({
      deck: [c('7', 'clubs'), c('8', 'clubs'), c('9', 'clubs')],
      playPile: [c('9', 'hearts')],
      capture0: [c('A', 'spades')],
      xeri0: [c('7', 'hearts')],
    });

    const p0 = toPublicState(state, 0);
    expect(p0.deckCount).toBe(3);
    expect(p0.playPile).toHaveLength(1);
    expect(p0.players[0].captureCount).toBe(2); // 1 normal + 1 xeri
    expect(p0.players[0].xeriPile).toHaveLength(1);
  });

  it('reports no winner while playing, and the winner once the round is over', () => {
    expect(toPublicState(makeState({ phase: 'playing' }), 0).winner).toBeNull();

    const over = finishRound(
      makeState({
        capture0: [c('A', 'spades'), c('K', 'hearts')],
        playPile: [c('9', 'clubs')],
        lastCapturer: 0,
      }),
    );
    const p = toPublicState(over, 0);
    expect(p.phase).toBe('roundOver');
    expect(p.winner).toBe(0);
  });

  it('winnerOf returns null on a tie', () => {
    expect(winnerOf([10, 10])).toBeNull();
    expect(winnerOf([12, 9])).toBe(0);
    expect(winnerOf([9, 12])).toBe(1);
  });
});
