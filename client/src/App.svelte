<script lang="ts">
  import { onMount } from 'svelte';
  import { init, connectionStatus, roomId, gameState, errorMessage } from './lib/store';
  import Lobby from './components/Lobby.svelte';
  import RoomLobby from './components/RoomLobby.svelte';
  import GameTable from './components/GameTable.svelte';

  onMount(() => {
    init();
  });

  const suits = [
    { s: '♠', cls: 'left-[6%] top-[12%] text-7xl', delay: '0s' },
    { s: '♥', cls: 'right-[8%] top-[20%] text-6xl', delay: '1.2s' },
    { s: '♦', cls: 'left-[12%] bottom-[14%] text-5xl', delay: '2.1s' },
    { s: '♣', cls: 'right-[10%] bottom-[10%] text-8xl', delay: '0.6s' },
    { s: '♥', cls: 'left-[42%] top-[6%] text-4xl', delay: '3s' },
    { s: '♠', cls: 'right-[32%] bottom-[6%] text-5xl', delay: '1.8s' },
  ];
</script>

<div class="relative min-h-screen">
  <!-- Floating suit backdrop -->
  <div class="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
    {#each suits as f, i (i)}
      <span class="float-suit absolute {f.cls} text-white/[0.05]" style="animation-delay:{f.delay}"
        >{f.s}</span
      >
    {/each}
  </div>

  <!-- Vignette -->
  <div class="felt-vignette pointer-events-none fixed inset-0" aria-hidden="true"></div>

  <div class="relative">
    {#if $connectionStatus !== 'connected'}
      <div class="flex h-screen items-center justify-center">
        <p class="font-display text-lg text-white/80">
          {#if $connectionStatus === 'disconnected'}
            Disconnected — attempting to reconnect…
          {:else}
            Connecting to server…
          {/if}
        </p>
      </div>
    {:else if $gameState}
      <GameTable />
    {:else if $roomId}
      <RoomLobby />
    {:else}
      <Lobby />
    {/if}
  </div>

  {#if $errorMessage}
    <div
      class="fixed left-1/2 top-4 z-[80] -translate-x-1/2 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white shadow-lg"
    >
      {$errorMessage}
    </div>
  {/if}
</div>
