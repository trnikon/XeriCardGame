<script lang="ts">
  import { onMount } from 'svelte';

  export let variant: 'burst' | 'confetti' = 'burst';
  export let count = 26;
  export let colors: string[] = ['#f7c948', '#fff3c4', '#ffd84d', '#ffffff', '#ff8c42'];
  export let anchor: string | null = null;

  interface Particle {
    id: number;
    style: string;
  }

  let particles: Particle[] = [];

  function rand(min: number, max: number): number {
    return min + Math.random() * (max - min);
  }

  onMount(() => {
    const list: Particle[] = [];

    if (variant === 'confetti') {
      for (let i = 0; i < count; i++) {
        const size = rand(7, 12);
        list.push({
          id: i,
          style: `left:${rand(0, 100)}vw;top:0;width:${size}px;height:${size * 1.5}px;background:${
            colors[i % colors.length]
          };animation-duration:${rand(1.6, 3.2)}s;animation-delay:${rand(0, 1.1)}s;--drift:${rand(
            -50,
            50,
          )}px;`,
        });
      }
    } else {
      let cx = 0;
      let cy = 0;
      if (anchor) {
        const el = document.querySelector(anchor);
        if (el) {
          const r = el.getBoundingClientRect();
          cx = r.left + r.width / 2;
          cy = r.top + r.height / 2;
        }
      }
      for (let i = 0; i < count; i++) {
        const angle = rand(0, Math.PI * 2);
        const dist = rand(50, 150);
        const size = rand(5, 11);
        list.push({
          id: i,
          style: `left:${cx}px;top:${cy}px;width:${size}px;height:${size}px;background:${
            colors[i % colors.length]
          };animation-duration:${rand(0.5, 0.95)}s;--dx:${Math.cos(angle) * dist}px;--dy:${
            Math.sin(angle) * dist - 26
          }px;`,
        });
      }
    }

    particles = list;
  });
</script>

<div class="pointer-events-none fixed inset-0 z-[70] overflow-hidden">
  {#each particles as p (p.id)}
    <span class={variant === 'confetti' ? 'confetti-piece' : 'burst-piece'} style={p.style}></span>
  {/each}
</div>
