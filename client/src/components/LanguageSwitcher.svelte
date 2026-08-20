<script lang="ts">
  import { locale, setLocale, type Locale } from '../lib/i18n';

  const options: { code: Locale; label: string }[] = [
    { code: 'en', label: 'EN' },
    { code: 'el', label: 'EL' },
  ];
</script>

<div
  class="flex items-center gap-1 rounded-full border border-white/15 bg-black/30 p-1"
  role="group"
  aria-label="Language"
>
  {#each options as opt (opt.code)}
    <button
      type="button"
      data-testid="lang-{opt.code}"
      on:click={() => setLocale(opt.code)}
      aria-pressed={opt.code === $locale}
      class="rounded-full px-3 py-1.5 text-xs font-bold transition sm:text-sm {opt.code === $locale
        ? 'bg-gold text-felt-dark'
        : 'text-white/70 hover:text-white'}"
    >
      {opt.label}
    </button>
  {/each}
</div>
