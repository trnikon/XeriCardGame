import { describe, it, expect } from 'vitest';
import {
  computeScores,
  scoreCards,
  scoreFaceCards,
  scoreGoodCards,
  xeriBonus,
} from '../src/game/scoring';
import type { PlayerState } from '../src/game/types';
import { c } from './helpers';

describe('scoring', () => {
  it('face cards score 1 point each', () => {
    const captured = [c('A', 'spades'), c('K', 'hearts'), c('10', 'diamonds'), c('2', 'clubs')];
    expect(scoreFaceCards(captured)).toBe(3); // A + K + 10 (2 is not a face card)
  });

  it('the good 10 and good 2 are worth 1 point each', () => {
    expect(scoreGoodCards([c('10', 'diamonds'), c('2', 'clubs')])).toBe(2);
    expect(scoreGoodCards([c('10', 'hearts'), c('2', 'spades')])).toBe(0);
  });

  it('xeri Jack is worth 20, other xeri worth 10', () => {
    expect(xeriBonus([c('J', 'hearts')])).toBe(20);
    expect(xeriBonus([c('7', 'clubs')])).toBe(10);
    expect(xeriBonus([c('7', 'clubs'), c('J', 'spades')])).toBe(30);
  });

  it('"the cards" splits at 26-26', () => {
    expect(scoreCards(26, 26)).toEqual([0, 0]);
    expect(scoreCards(27, 25)).toEqual([3, 0]);
    expect(scoreCards(25, 27)).toEqual([0, 3]);
  });

  it('computeScores totals cards + face + good + xeri', () => {
    const p0: PlayerState = {
      hand: [],
      capturePile: [c('10', 'diamonds'), c('A', 'spades'), c('K', 'hearts')],
      xeriPile: [c('7', 'clubs')],
    };
    const p1: PlayerState = { hand: [], capturePile: [c('2', 'clubs')], xeriPile: [] };

    const [s0, s1] = computeScores(p0, p1);
    // p0: 3 (cards, 4 vs 1) + 3 (10/A/K) + 1 (good 10) + 10 (xeri 7) = 17
    expect(s0).toBe(17);
    // p1: 0 (cards) + 0 (face) + 1 (good 2) + 0 (xeri) = 1
    expect(s1).toBe(1);
  });
});
