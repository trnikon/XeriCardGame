<script lang="ts">
  import { roomId, playerId, playerName, roomPlayers, startGame, leaveRoom } from '../lib/store';

  $: opponentName = $roomPlayers.find((n) => n !== $playerName) ?? null;
  $: isHost = $playerId === 0;
  $: canStart = isHost && $roomPlayers.length === 2;
</script>

<div class="mx-auto max-w-lg px-6 py-16 text-center">
  <p class="text-sm uppercase tracking-widest text-slate-400">Room Code</p>
  <h1 data-testid="room-code" class="mt-2 font-mono text-6xl font-bold tracking-widest text-gold">{$roomId}</h1>

  <p class="mt-8 text-slate-400">Share this code with a friend, or wait for them to join.</p>

  <div class="mt-6 space-y-3">
    <div class="flex items-center justify-between rounded-lg border border-slate-700 bg-slate-800 px-4 py-3">
      <span class="font-semibold">{$playerName}</span>
      <span class="text-sm text-gold">you{isHost ? ' · host' : ''}</span>
    </div>

    {#if opponentName}
      <div class="flex items-center justify-between rounded-lg border border-slate-700 bg-slate-800 px-4 py-3">
        <span class="font-semibold">{opponentName}</span>
        <span class="text-sm text-slate-400">opponent</span>
      </div>
    {:else}
      <div class="rounded-lg border border-dashed border-slate-600 px-4 py-3 text-slate-400">
        Waiting for another player…
      </div>
    {/if}
  </div>

  <button
    on:click={startGame}
    disabled={!canStart}
    class="mt-8 w-full rounded-lg bg-gold py-3 text-lg font-semibold text-slate-900 transition hover:brightness-110 disabled:opacity-50"
  >
    Start Game
  </button>

  {#if opponentName && !isHost}
    <p class="mt-3 text-sm text-slate-400">Waiting for the host to start the game…</p>
  {/if}

  <button
    on:click={leaveRoom}
    class="mt-4 w-full rounded-lg border border-slate-600 py-2 text-slate-300 transition hover:bg-slate-800"
  >
    Leave Room
  </button>
</div>
