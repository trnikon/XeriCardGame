<script lang="ts">
  import { gameState, playerId, playerName, roomPlayers, playCard, playAgain, leaveRoom } from '../lib/store';
  import Card from './Card.svelte';
  import CapturePile from './CapturePile.svelte';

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
      ? "It's a tie!"
      : state.winner === me
        ? 'You win!'
        : `${opponentName} wins!`;

  function onPlay(cardId: string) {
    if (isMyTurn) playCard(cardId);
  }
</script>

{#if state && myView && opponentView}
  <div class="relative mx-auto flex min-h-screen max-w-5xl flex-col px-4 py-4">
    <!-- Header: scoreboard + turn -->
    <header class="flex items-center justify-between rounded-lg bg-slate-800/60 px-4 py-2">
      <div class="flex items-baseline gap-4">
        <span class="font-semibold">{$playerName}</span>
        <span data-testid="capture-me" class="text-sm text-slate-400">captured {myView.captureCount}</span>
        {#if roundOver}
          <span class="text-sm font-semibold text-gold">{state.scores[me]} pts</span>
        {/if}
      </div>

      <div data-testid="turn-indicator" class="text-sm font-semibold text-gold">
        {#if roundOver}
          Round over
        {:else if isMyTurn}
          Your turn
        {:else}
          {opponentName}'s turn
        {/if}
      </div>

      <div class="flex items-baseline gap-4">
        {#if roundOver}
          <span class="text-sm font-semibold text-gold">{state.scores[opponent]} pts</span>
        {/if}
        <span data-testid="capture-opponent" class="text-sm text-slate-400">captured {opponentView.captureCount}</span>
        <span class="font-semibold">{opponentName}</span>
      </div>
    </header>

    <!-- Opponent -->
    <section class="mt-6 flex items-center justify-between">
      <CapturePile view={opponentView} />

      <div class="flex items-end gap-1">
        {#each Array(opponentView.handCount) as _}
          <Card card={null} size="sm" />
        {/each}
      </div>

      <div class="w-32 text-right text-sm text-slate-400">hand · {opponentView.handCount}</div>
    </section>

    <!-- Center: play pile (all cards face-up, top card on top) -->
    <section class="flex flex-1 items-center justify-center py-6">
      <div data-testid="play-pile" class="flex flex-col items-center gap-1">
        {#if state.playPile.length === 0}
          <div class="h-24 w-16 rounded-md border-2 border-dashed border-slate-600"></div>
        {:else}
          <div class="flex flex-col items-center">
            {#each state.playPile as card, i (card.id)}
              <div class={i === 0 ? '' : '-mt-16'}>
                <Card {card} size="md" />
              </div>
            {/each}
          </div>
        {/if}
        <span class="text-xs text-slate-400">Pile · {state.playPile.length}</span>
      </div>
    </section>

    <!-- Me: talon (bottom-left) + hand + capture pile -->
    <section class="flex items-end justify-between pb-4">
      <div class="flex w-32 flex-col items-start gap-1">
        {#if state.deckCount > 0}
          <Card card={null} size="sm" />
        {:else}
          <div class="h-14 w-10 rounded-md border-2 border-dashed border-slate-600"></div>
        {/if}
        <span data-testid="deck-count" class="text-xs text-slate-400">Talon · {state.deckCount}</span>
      </div>

      <div data-testid="my-hand" class="flex -space-x-3">
        {#each myView.hand as card (card.id)}
          <Card
            {card}
            size="lg"
            onClick={isMyTurn ? () => onPlay(card.id) : null}
            highlight={isMyTurn}
          />
        {/each}
      </div>

      <CapturePile view={myView} />
    </section>

    <!-- Round-over overlay -->
    {#if roundOver}
      <div class="absolute inset-0 z-40 flex items-center justify-center bg-slate-950/80">
        <div class="w-full max-w-sm rounded-xl border border-slate-700 bg-slate-900 p-8 text-center shadow-2xl">
          <h2 class="font-display text-3xl font-bold text-gold">{winnerLabel}</h2>

          <div class="mt-6 grid grid-cols-2 gap-4">
            <div class="rounded-lg bg-slate-800 p-3">
              <p class="text-sm text-slate-400">{$playerName}</p>
              <p data-testid="score-me" class="mt-1 text-2xl font-bold">{state.scores[me]}</p>
            </div>
            <div class="rounded-lg bg-slate-800 p-3">
              <p class="text-sm text-slate-400">{opponentName}</p>
              <p data-testid="score-opponent" class="mt-1 text-2xl font-bold">{state.scores[opponent]}</p>
            </div>
          </div>

          <button
            on:click={playAgain}
            class="mt-8 w-full rounded-lg bg-gold py-3 text-lg font-semibold text-slate-900 transition hover:brightness-110"
          >
            Play Again
          </button>

          <button
            on:click={leaveRoom}
            class="mt-3 w-full rounded-lg border border-slate-600 py-2 text-slate-300 transition hover:bg-slate-800"
          >
            Leave Room
          </button>
        </div>
      </div>
    {/if}
  </div>
{/if}
