<script lang="ts">
  import { onDestroy } from 'svelte';
  import type { Card as GameCard } from '@xeri/shared';
  import { startDrag, moveDrag, endDrag, dragState } from '../lib/drag';

  export let card: GameCard | null = null; // null = face-down
  export let onPlay: (() => void) | null = null;
  export let highlight = false;
  export let size: 'xs' | 'sm' | 'md' | 'lg' = 'md';
  export let dealDelay: number | null = null;

  const SUITS: Record<GameCard['suit'], string> = {
    clubs: '♣',
    diamonds: '♦',
    hearts: '♥',
    spades: '♠',
  };

  $: isRed = card !== null && (card.suit === 'hearts' || card.suit === 'diamonds');
  $: clickable = onPlay !== null;
  $: isDraggingThis = card !== null && $dragState?.cardId === card.id;
  $: dims = size === 'lg'
    ? 'h-24 w-16 sm:h-28 sm:w-20'
    : size === 'sm'
      ? 'h-14 w-10'
      : size === 'xs'
        ? 'h-24 w-16'
        : 'h-24 w-16';
  $: suitSize = size === 'lg'
    ? 'text-3xl'
    : size === 'sm'
      ? 'text-xs'
      : size === 'xs'
        ? 'text-xs'
        : 'text-xl';
  $: rankSize = size === 'lg'
    ? 'text-base'
    : size === 'sm'
      ? 'text-[10px]'
      : size === 'xs'
        ? 'text-xs'
        : 'text-sm';

  function onPointerDown(e: PointerEvent) {
    if (!clickable || !card) return;
    e.preventDefault();
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    startDrag(card.id, e.clientX, e.clientY, rect.width, rect.height);
    window.addEventListener('pointermove', onWinMove);
    window.addEventListener('pointerup', onWinUp);
    window.addEventListener('pointercancel', onWinCancel);
  }

  function onWinMove(e: PointerEvent) {
    moveDrag(e.clientX, e.clientY);
  }

  function onWinUp() {
    cleanup();
    const res = endDrag();
    // Drop on the pile OR a simple tap both play the card; an off-target drag cancels.
    if (res && res.cardId === card?.id && (res.dropped || !res.moved)) {
      onPlay?.();
    }
  }

  function onWinCancel() {
    cleanup();
    endDrag();
  }

  function cleanup() {
    window.removeEventListener('pointermove', onWinMove);
    window.removeEventListener('pointerup', onWinUp);
    window.removeEventListener('pointercancel', onWinCancel);
  }

  function onKey(e: KeyboardEvent) {
    if ((e.key === 'Enter' || e.key === ' ') && clickable) {
      e.preventDefault();
      onPlay?.();
    }
  }

  onDestroy(cleanup);
</script>

{#if card === null}
  <div class="{dims} min-w-0 card-back rounded-md shadow-card"></div>
{:else}
  <button
    type="button"
    disabled={!clickable}
    data-card-id={card.id}
    on:pointerdown={clickable ? onPointerDown : undefined}
    on:keydown={onKey}
    class="card-face {dims} relative block min-w-0 select-none rounded-lg border bg-white text-left shadow-card {isRed
      ? 'border-red-200 text-red-600'
      : 'border-slate-200 text-slate-900'} {highlight ? 'ring-2 ring-gold' : ''} {clickable
      ? 'cursor-grab touch-none transition-transform hover:-translate-y-1 active:cursor-grabbing'
      : 'cursor-default'} {dealDelay !== null ? 'card-deal' : ''} {isDraggingThis
      ? 'opacity-30'
      : ''}"
    style={dealDelay !== null ? `animation-delay:${dealDelay}ms` : undefined}
  >
    {#if size === 'xs'}
      <span class="absolute left-1 top-0.5 flex flex-col items-center leading-none">
        <span class="font-bold {rankSize}">{card.rank}</span>
        <span class="{suitSize}">{SUITS[card.suit]}</span>
      </span>
    {:else}
      <span class="absolute left-1.5 top-1 font-bold leading-none {rankSize}">{card.rank}</span>
      <span class="absolute inset-0 flex items-center justify-center {suitSize}">{SUITS[card.suit]}</span>
      <span class="absolute bottom-1 right-1.5 rotate-180 font-bold leading-none {rankSize}">{card.rank}</span>
    {/if}
  </button>
{/if}
