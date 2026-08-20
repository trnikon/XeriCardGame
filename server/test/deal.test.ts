import { describe, it, expect } from 'vitest';
import { createDeck } from '../src/game/deck';
import { deal, isValidPlayPile } from '../src/game/deal';
import { c, mulberry32 } from './helpers';

describe('isValidPlayPile', () => {
  it('rejects a Jack top', () => {
    expect(isValidPlayPile([c('7', 'clubs'), c('9', 'hearts'), c('J', 'spades')])).toBe(false);
  });

  it('rejects equal top two', () => {
    expect(isValidPlayPile([c('7', 'clubs'), c('K', 'hearts'), c('K', 'spades')])).toBe(false);
  });

  it('accepts a normal pile', () => {
    expect(isValidPlayPile([c('7', 'clubs'), c('9', 'hearts'), c('K', 'spades')])).toBe(true);
  });

  it('accepts an empty pile', () => {
    expect(isValidPlayPile([])).toBe(true);
  });

  it('accepts a single non-jack card', () => {
    expect(isValidPlayPile([c('A', 'diamonds')])).toBe(true);
  });
});

describe('deal', () => {
  it('deals 6 cards each and 4 to the play pile', () => {
    const { players, playPile, deck } = deal(createDeck(), mulberry32(1));
    expect(players[0].hand).toHaveLength(6);
    expect(players[1].hand).toHaveLength(6);
    expect(playPile).toHaveLength(4);
    expect(deck).toHaveLength(36);
  });

  it('reforms the pile when the top card is a Jack', () => {
    const deck = createDeck();
    // clubs-J lives at index 10; move it to index 15 (the 4th play-pile card).
    [deck[10], deck[15]] = [deck[15], deck[10]];
    const { playPile, deck: talon } = deal(deck, mulberry32(1));
    expect(isValidPlayPile(playPile)).toBe(true);
    expect(talon).toHaveLength(36);
  });

  it('reforms the pile when top two cards share rank', () => {
    const deck = createDeck();
    // clubs-2 lives at index 1; move it to index 15. Index 14 is diamonds-2,
    // so the top two cards both have rank "2".
    [deck[1], deck[15]] = [deck[15], deck[1]];
    const { playPile } = deal(deck, mulberry32(2));
    expect(isValidPlayPile(playPile)).toBe(true);
  });

  it('always yields a valid pile and 52 total cards across many seeds', () => {
    for (let seed = 1; seed <= 50; seed++) {
      const { players, playPile, deck } = deal(createDeck(), mulberry32(seed));
      const total = players[0].hand.length + players[1].hand.length + playPile.length + deck.length;
      expect(total).toBe(52);
      expect(isValidPlayPile(playPile)).toBe(true);
    }
  });
});
