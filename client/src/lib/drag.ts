import { writable, get } from 'svelte/store';

export interface DragState {
  cardId: string;
  x: number; // pointer client x
  y: number; // pointer client y
  w: number; // original card width (for ghost sizing)
  h: number; // original card height
}

export const dragState = writable<DragState | null>(null);
export const dropHover = writable(false);

let dropEl: HTMLElement | null = null;
let moved = false;

/** Svelte action: register an element as the drop target for card plays. */
export function dropZone(node: HTMLElement) {
  dropEl = node;
  return {
    destroy() {
      if (dropEl === node) dropEl = null;
    },
  };
}

export function startDrag(cardId: string, x: number, y: number, w: number, h: number): void {
  moved = false;
  dragState.set({ cardId, x, y, w, h });
  dropHover.set(false);
}

export function moveDrag(x: number, y: number): void {
  const s = get(dragState);
  if (!s) return;
  if (!moved && Math.hypot(x - s.x, y - s.y) > 6) moved = true;
  dragState.set({ ...s, x, y });
  dropHover.set(isOverDrop(x, y));
}

export function endDrag(): { cardId: string; dropped: boolean; moved: boolean } | null {
  const s = get(dragState);
  const dropped = get(dropHover);
  const didMove = moved;
  dragState.set(null);
  dropHover.set(false);
  moved = false;
  if (!s) return null;
  return { cardId: s.cardId, dropped, moved: didMove };
}

function isOverDrop(x: number, y: number): boolean {
  if (!dropEl) return false;
  const r = dropEl.getBoundingClientRect();
  return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
}
