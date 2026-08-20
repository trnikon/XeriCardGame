<script lang="ts">
  import { roomId, playerId, playerName, roomPlayers, startGame, leaveRoom } from '../lib/store';
  import { t } from '../lib/i18n';

  $: opponentName = $roomPlayers.find((n) => n !== $playerName) ?? null;
  $: isHost = $playerId === 0;
  $: canStart = isHost && $roomPlayers.length === 2;
</script>

<div class="mx-auto max-w-lg px-4 py-10 text-center sm:px-6 sm:py-16">
  <p class="text-sm uppercase tracking-widest text-slate-400">{$t('roomCode')}</p>
  <h1 data-testid="room-code" class="mt-2 font-mono text-5xl font-bold tracking-widest text-gold sm:text-6xl">{$roomId}</h1>

  <p class="mt-8 text-slate-400">{$t('shareCode')}</p>

  <div class="mt-6 space-y-3">
    <div class="flex items-center justify-between rounded-lg border border-slate-700 bg-slate-800 px-4 py-3">
      <span class="font-semibold">{$playerName}</span>
      <span class="text-sm text-gold">{$t('you')}{isHost ? ` · ${$t('host')}` : ''}</span>
    </div>

    {#if opponentName}
      <div class="flex items-center justify-between rounded-lg border border-slate-700 bg-slate-800 px-4 py-3">
        <span class="font-semibold">{opponentName}</span>
        <span class="text-sm text-slate-400">{$t('opponent')}</span>
      </div>
    {:else}
      <div class="rounded-lg border border-dashed border-slate-600 px-4 py-3 text-slate-400">
        {$t('waitingPlayer')}
      </div>
    {/if}
  </div>

  <button
    on:click={startGame}
    disabled={!canStart}
    class="mt-8 w-full rounded-lg bg-gold py-3 text-lg font-semibold text-slate-900 transition hover:brightness-110 disabled:opacity-50"
  >
    {$t('startGame')}
  </button>

  {#if opponentName && !isHost}
    <p class="mt-3 text-sm text-slate-400">{$t('waitingHost')}</p>
  {/if}

  <button
    on:click={leaveRoom}
    class="mt-4 w-full rounded-lg border border-slate-600 py-2 text-slate-300 transition hover:bg-slate-800"
  >
    {$t('leaveRoom')}
  </button>
</div>
