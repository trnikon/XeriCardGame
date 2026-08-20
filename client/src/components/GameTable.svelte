<script lang="ts">
  import { scale } from 'svelte/transition';
  import type { PlayerId } from '@xeri/shared';
  import { gameState, playerId, playerName, roomPlayers, playCard, playAgain, leaveRoom } from '../lib/store';
  import { t } from '../lib/i18n';
  import { dropZone, dragState, dropHover } from '../lib/drag';
  import Card from './Card.svelte';
  import CapturePile from './CapturePile.svelte';
  import Burst from './Burst.svelte';

  $: state = $gameState;
  $: me = $playerId ?? 0;
  $: opponent = (1 - me) as 0 | 1;
  $: myView = state ? state.players[me] : null;
  $: opponentView = state ? state.players[opponent] : null;
  $: opponentName = $roomPlayers.find((n) => n !== $playerName) ?? 'Opponent';

  $: isMyTurn = state?.currentPlayer === me;
  $: roundOver = state?.phase === 'roundOver';

  $: winnerLabel = !state
    ? ''
    : state.winner === null
      ? $t('tie')
      : state.winner === me
        ? $t('youWin')
        : $t('theyWin', { name: opponentName });

  // Card currently being dragged (for the floating ghost).
  $: draggedCard = myView?.hand.find((c) => c.id === $dragState?.cardId) ?? null;

  // --- Effects: detect xeri / capture / round-over from state deltas ---
  type Fx = { id: number; kind: 'xeri' | 'capture'; player: PlayerId };
  let fx: Fx | null = null;
  let fxTimer: ReturnType<typeof setTimeout> | null = null;
  let winFx = 0;
  let winTimer: ReturnType<typeof setTimeout> | null = null;
  let prev = { xeri: [0, 0], capture: [0, 0], phase: 'waiting' as string };

  function triggerFx(kind: 'xeri' | 'capture', player: PlayerId) {
    fx = { id: (fx?.id ?? 0) + 1, kind, player };
    if (fxTimer) clearTimeout(fxTimer);
    fxTimer = setTimeout(() => (fx = null), kind === 'xeri' ? 1600 : 1150);
  }

  $: if (state) {
    const xeri = [state.players[0].xeriPile.length, state.players[1].xeriPile.length];
    const capture = [state.players[0].captureCount, state.players[1].captureCount];

    if (state.phase === 'playing' && prev.phase !== 'playing') {
      // Fresh round: baseline, no fx.
      prev = { xeri, capture, phase: state.phase };
    } else {
      if (xeri[0] > prev.xeri[0]) triggerFx('xeri', 0);
      else if (xeri[1] > prev.xeri[1]) triggerFx('xeri', 1);
      else if (capture[0] > prev.capture[0]) triggerFx('capture', 0);
      else if (capture[1] > prev.capture[1]) triggerFx('capture', 1);

      if (prev.phase === 'playing' && state.phase === 'roundOver') {
        winFx++;
        if (winTimer) clearTimeout(winTimer);
        winTimer = setTimeout(() => (winFx = 0), 5000);
      }
      prev = { xeri, capture, phase: state.phase };
    }
  }
</script>

{#if state && myView && opponentView}
  <div class="relative mx-auto flex min-h-[calc(100vh-3rem)] max-w-5xl flex-col px-3 py-3 sm:px-4 sm:py-4">
    <!-- Header: scoreboard + turn -->
    <header
      class="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-black/25 px-3 py-1.5 backdrop-blur-sm sm:px-4 sm:py-2"
    >
      <div class="flex min-w-0 items-baseline gap-2 sm:gap-4">
        <span class="truncate font-display text-base font-bold sm:text-lg">{$playerName}</span>
        <span data-testid="capture-me" class="text-xs text-white/70 sm:text-sm"
          >{$t('captured', { n: myView.captureCount })}</span
        >
        {#if roundOver}
          <span class="text-xs font-semibold text-gold sm:text-sm">{$t('pts', { n: state.scores[me] })}</span>
        {/if}
      </div>

      <div
        data-testid="turn-indicator"
        class="shrink-0 font-display text-sm font-bold sm:text-base {isMyTurn && !roundOver
          ? 'animate-pulse text-gold'
          : 'text-white/80'}"
      >
        {#if roundOver}
          {$t('roundOver')}
        {:else if isMyTurn}
          ★ {$t('yourTurn')}
        {:else}
          {$t('theirTurn', { name: opponentName })}
        {/if}
      </div>

      <div class="flex min-w-0 items-baseline gap-2 sm:gap-4">
        {#if roundOver}
          <span class="text-xs font-semibold text-gold sm:text-sm"
            >{$t('pts', { n: state.scores[opponent] })}</span
          >
        {/if}
        <span data-testid="capture-opponent" class="text-xs text-white/70 sm:text-sm"
          >{$t('captured', { n: opponentView.captureCount })}</span
        >
        <span class="truncate font-display text-base font-bold sm:text-lg">{opponentName}</span>
      </div>
    </header>

    <!-- Opponent -->
    <section class="mt-2 flex items-center justify-between sm:mt-6">
      <CapturePile view={opponentView} />

      <div class="flex items-end gap-1">
        {#each Array(opponentView.handCount) as _}
          <Card card={null} size="sm" />
        {/each}
      </div>

      <div class="w-24 text-right text-xs text-white/50 sm:w-32 sm:text-sm"
        >{$t('hand', { n: opponentView.handCount })}</div
      >
    </section>

    <!-- Center: play pile (drop zone) -->
    <section use:dropZone class="relative flex flex-1 items-center justify-center py-2 sm:py-6">
      {#if $dragState && !roundOver}
        <div
          class="pointer-events-none absolute inset-4 rounded-3xl border-2 border-dashed transition-colors {$dropHover
            ? 'border-gold bg-gold/10'
            : 'border-white/20'}"
        ></div>
        <div
          class="pointer-events-none absolute left-1/2 top-3 -translate-x-1/2 font-display text-sm font-bold {$dropHover
            ? 'text-gold'
            : 'text-white/60'}"
        >
          {$dropHover ? $t('releaseToPlay') : $t('dragHere')}
        </div>
      {/if}

      <div data-testid="play-pile" data-fx-anchor="pile" class="flex flex-col items-center gap-1">
        {#if state.playPile.length === 0}
          <div class="flex h-24 w-16 items-center justify-center rounded-md border-2 border-dashed border-white/25"></div>
        {:else}
          <div class="flex flex-row items-center">
            {#each state.playPile as card, i (card.id)}
              <div
                class={i === 0 ? '' : '-ml-7'}
                in:scale={{ duration: 140, start: 0.6 }}
                out:scale={{ duration: 120 }}
              >
                <Card {card} size={i === state.playPile.length - 1 ? 'md' : 'xs'} />
              </div>
            {/each}
          </div>
        {/if}
        <span class="text-xs font-semibold text-white/50">{$t('pile', { n: state.playPile.length })}</span>
      </div>
    </section>

    <!-- Me: talon (bottom-left) + hand + capture pile -->
    <section class="flex items-end justify-between pb-2 sm:pb-4">
      <div class="flex w-10 shrink-0 flex-col items-start gap-1 sm:w-32">
        {#if state.deckCount > 0}
          <Card card={null} size="sm" />
        {:else}
          <div class="h-14 w-10 rounded-md border-2 border-dashed border-white/20"></div>
        {/if}
        <span data-testid="deck-count" class="text-[10px] text-white/50 sm:text-xs"
          >{$t('talon', { n: state.deckCount })}</span
        >
      </div>

      <div data-testid="my-hand" class="flex min-w-0 -space-x-6 sm:-space-x-3">
        {#each myView.hand as card, i (card.id)}
          <Card
            {card}
            size="lg"
            onPlay={isMyTurn ? () => playCard(card.id) : null}
            highlight={isMyTurn}
            dealDelay={i * 45}
          />
        {/each}
      </div>

      <CapturePile view={myView} />
    </section>

    <!-- Drag ghost (follows the pointer) -->
    {#if $dragState && draggedCard}
      <div
        class="pointer-events-none fixed z-[60]"
        style="left:{$dragState.x}px;top:{$dragState.y}px;transform:translate(-50%,-62%) rotate(-4deg) scale(1.08);filter:drop-shadow(0 20px 30px rgba(0,0,0,0.5));"
      >
        <Card card={draggedCard} size="lg" />
      </div>
    {/if}

    <!-- Xeri / capture fx -->
    {#if fx?.kind === 'xeri'}
      <Burst
        key={fx.id}
        variant="burst"
        count={34}
        anchor="[data-fx-anchor='pile']"
        colors={['#f7c948', '#fff3c4', '#ffd84d', '#ffffff', '#ff8c42']}
      />
      <div class="pointer-events-none fixed inset-0 z-[65] flex items-center justify-center">
        <div key={fx.id} class="xeri-banner font-display text-6xl font-extrabold text-gold sm:text-8xl">
          {$t('xeriFx')}
        </div>
      </div>
    {:else if fx?.kind === 'capture'}
      <Burst
        key={fx.id}
        variant="burst"
        count={18}
        anchor="[data-fx-anchor='pile']"
        colors={['#e2e8f0', '#cbd5e1', '#94a3b8']}
      />
      <div class="pointer-events-none fixed inset-0 z-[65] flex items-center justify-center">
        <div key={fx.id} class="capture-banner font-display text-3xl font-bold text-white sm:text-4xl">
          {$t('capturedFx')}
        </div>
      </div>
    {/if}

    <!-- Win confetti -->
    {#if winFx > 0}
      <Burst
        key={winFx}
        variant="confetti"
        count={120}
        colors={['#f7c948', '#ff8c42', '#4ade80', '#60a5fa', '#f472b6', '#ffffff']}
      />
    {/if}

    <!-- Round-over overlay -->
    {#if roundOver}
      <div class="absolute inset-0 z-40 flex items-center justify-center bg-black/60">
        <div class="w-full max-w-sm rounded-2xl border border-white/10 bg-felt-dark/90 p-5 text-center shadow-2xl sm:p-8">
          <h2 class="font-display text-2xl font-extrabold text-gold sm:text-3xl">{winnerLabel}</h2>

          <div class="mt-6 grid grid-cols-2 gap-4">
            <div class="rounded-xl bg-black/30 p-3">
              <p class="text-sm text-white/70">{$playerName}</p>
              <p data-testid="score-me" class="mt-1 font-display text-2xl font-bold">{state.scores[me]}</p>
            </div>
            <div class="rounded-xl bg-black/30 p-3">
              <p class="text-sm text-white/70">{opponentName}</p>
              <p data-testid="score-opponent" class="mt-1 font-display text-2xl font-bold"
                >{state.scores[opponent]}</p
              >
            </div>
          </div>

          <button
            on:click={playAgain}
            class="mt-8 w-full rounded-xl bg-gold py-3 font-display text-lg font-bold text-felt-dark shadow-glow transition hover:brightness-110"
          >
            {$t('playAgain')}
          </button>

          <button
            on:click={leaveRoom}
            class="mt-3 w-full rounded-xl border border-white/15 py-2 text-white/80 transition hover:bg-black/30"
          >
            {$t('leaveRoom')}
          </button>
        </div>
      </div>
    {/if}
  </div>
{/if}
