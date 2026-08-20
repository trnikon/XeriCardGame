<script lang="ts">
  import type { Card as GameCard } from '@xeri/shared';

  export let card: GameCard | null = null; // null = face-down
  export let onClick: (() => void) | null = null;
  export let highlight = false;
  export let size: 'sm' | 'md' | 'lg' = 'md';

  const SUITS: Record<GameCard['suit'], string> = {
    clubs: '♣',
    diamonds: '♦',
    hearts: '♥',
    spades: '♠',
  };

  $: isRed = card !== null && (card.suit === 'hearts' || card.suit === 'diamonds');
  $: clickable = onClick !== null;
  $: dims = size === 'lg' ? 'h-28 w-20' : size === 'sm' ? 'h-14 w-10' : 'h-24 w-16';
</script>

{#if card === null}
  <div
    class="{dims} rounded-md border border-slate-600 bg-gradient-to-br from-indigo-800 to-indigo-950 shadow"
  ></div>
{:else}
  <button
    type="button"
    disabled={!clickable}
    data-card-id={card.id}
    on:click={() => onClick?.()}
    class="{dims} relative select-none rounded-md border border-slate-300 bg-white text-left shadow-md {isRed
      ? 'text-red-600'
      : 'text-slate-900'} {highlight ? 'ring-2 ring-gold' : ''} {clickable
      ? 'cursor-pointer transition-transform hover:-translate-y-1'
      : 'cursor-default'}"
  >
    <span class="absolute left-1.5 top-1 font-bold leading-none">{card.rank}</span>
    <span class="absolute inset-0 flex items-center justify-center text-2xl">{SUITS[card.suit]}</span>
    <span class="absolute bottom-1 right-1.5 rotate-180 font-bold leading-none">{card.rank}</span>
  </button>
{/if}
