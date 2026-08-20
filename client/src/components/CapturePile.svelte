<script lang="ts">
  import type { PublicPlayerView } from '@xeri/shared';
  import Card from './Card.svelte';

  export let view: PublicPlayerView;

  $: faceDown = view.captureCount - view.xeriPile.length;
</script>

<div class="flex items-center gap-1">
  {#if faceDown > 0}
    <div class="relative">
      <Card card={null} size="sm" />
      <span
        class="absolute -bottom-2 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-slate-900/90 px-2 py-0.5 text-[10px] text-slate-200"
      >
        {faceDown}
      </span>
    </div>
  {:else}
    <div
      class="flex h-14 w-10 items-center justify-center rounded-md border border-dashed border-slate-600 text-[10px] text-slate-500"
    >
      0
    </div>
  {/if}

  {#each view.xeriPile as xeri (xeri.id)}
    <div class="relative" title="xeri">
      <div class="rotate-90">
        <Card card={xeri} size="sm" />
      </div>
      <span class="absolute -right-1 -top-1 rounded bg-gold px-1 text-[9px] font-bold text-slate-900">
        ×
      </span>
    </div>
  {/each}
</div>
