import { describe, it, expect } from 'vitest';
import { createDeck, shuffle } from '../src/game/deck';

describe('deck', () => {
  it('creates a 52-card deck with 4 suits x 13 ranks', () => {
    const deck = createDeck();
    expect(deck).toHaveLength(52);
    expect(new Set(deck.map((c) => `${c.suit}-${c.rank}`)).size).toBe(52);
  });

  it('shuffle is deterministic for a given rng', () => {
    const rng = () => 0.5;
    const a = shuffle(createDeck(), rng);
    const b = shuffle(createDeck(), rng);
    expect(a.map((c) => c.id)).toEqual(b.map((c) => c.id));
  });

  it('shuffle preserves every card', () => {
    const deck = createDeck();
    const shuffled = shuffle(deck, () => Math.random());
    expect(shuffled).toHaveLength(52);
    expect(new Set(shuffled.map((c) => c.id))).toEqual(new Set(deck.map((c) => c.id)));
  });
});
