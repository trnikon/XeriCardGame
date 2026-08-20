<script lang="ts">
  import { onMount } from 'svelte';
  import { createRoom, joinRoom } from '../lib/store';
  import { t } from '../lib/i18n';
  import { listRooms } from '../lib/api';
  import type { OpenRoom } from '../lib/api';

  let name = '';
  let code = '';
  let rooms: OpenRoom[] = [];
  let loading = false;

  async function refresh() {
    loading = true;
    try {
      rooms = await listRooms();
    } catch {
      rooms = [];
    } finally {
      loading = false;
    }
  }

  onMount(refresh);

  function onCreate() {
    if (!name.trim()) return;
    createRoom(name.trim());
  }

  function onJoin(roomId: string) {
    if (!name.trim()) return;
    joinRoom(roomId, name.trim());
  }

  function onJoinByCode() {
    if (!name.trim() || code.trim().length !== 4) return;
    joinRoom(code.trim().toUpperCase(), name.trim());
  }
</script>

<div class="mx-auto max-w-lg px-4 py-10 sm:px-6 sm:py-16">
  <h1 class="text-center font-display text-4xl font-bold text-gold sm:text-5xl">{$t('title')}</h1>
  <p class="mt-2 text-center text-slate-300">{$t('tagline')}</p>

  <div class="mt-10 space-y-4">
    <input
      bind:value={name}
      placeholder={$t('yourName')}
      class="w-full rounded-lg border border-slate-600 bg-slate-800 px-4 py-3 text-lg outline-none focus:border-gold"
    />

    <button
      on:click={onCreate}
      disabled={!name.trim()}
      class="w-full rounded-lg bg-gold py-3 text-lg font-semibold text-slate-900 transition hover:brightness-110 disabled:opacity-50"
    >
      {$t('createRoom')}
    </button>

    <div class="flex gap-2">
      <input
        bind:value={code}
        placeholder={$t('code')}
        maxlength="4"
        class="w-28 rounded-lg border border-slate-600 bg-slate-800 px-4 py-3 text-center text-lg uppercase tracking-widest outline-none focus:border-gold"
      />
      <button
        on:click={onJoinByCode}
        disabled={!name.trim() || code.trim().length !== 4}
        class="flex-1 rounded-lg bg-slate-700 py-3 font-semibold transition hover:bg-slate-600 disabled:opacity-50"
      >
        {$t('joinByCode')}
      </button>
    </div>
  </div>

  <div class="mt-10">
    <div class="flex items-center justify-between">
      <h2 class="text-lg font-semibold text-slate-300">{$t('openRooms')}</h2>
      <button on:click={refresh} class="text-sm text-gold hover:underline">{$t('refresh')}</button>
    </div>

    {#if loading}
      <p class="mt-4 text-slate-400">{$t('loading')}</p>
    {:else if rooms.length === 0}
      <p class="mt-4 text-slate-400">{$t('noRooms')}</p>
    {:else}
      <ul class="mt-4 space-y-2">
        {#each rooms as room (room.id)}
          <li
            class="flex items-center justify-between rounded-lg border border-slate-700 bg-slate-800 px-4 py-3"
          >
            <div>
              <span class="font-mono text-lg tracking-widest text-gold">{room.id}</span>
              <span class="ml-3 text-sm text-slate-400">{room.players[0] ?? $t('anonymous')}</span>
            </div>
            <button
              on:click={() => onJoin(room.id)}
              disabled={!name.trim()}
              class="rounded-md bg-gold px-4 py-1.5 font-semibold text-slate-900 transition hover:brightness-110 disabled:opacity-50"
            >
              {$t('join')}
            </button>
          </li>
        {/each}
      </ul>
    {/if}
  </div>
</div>
