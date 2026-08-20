<script lang="ts">
  import { onMount } from 'svelte';
  import { init, connectionStatus, roomId, gameState, errorMessage } from './lib/store';
  import Lobby from './components/Lobby.svelte';
  import RoomLobby from './components/RoomLobby.svelte';
  import GameTable from './components/GameTable.svelte';

  onMount(() => {
    init();
  });
</script>

<div class="min-h-screen bg-gradient-to-b from-slate-900 to-slate-800 text-slate-100">
  {#if $connectionStatus !== 'connected'}
    <div class="flex h-screen items-center justify-center">
      <p class="text-lg text-slate-300">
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

  {#if $errorMessage}
    <div
      class="fixed left-1/2 top-4 z-50 -translate-x-1/2 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white shadow-lg"
    >
      {$errorMessage}
    </div>
  {/if}
</div>
