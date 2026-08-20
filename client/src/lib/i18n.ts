import { derived, get, writable } from 'svelte/store';

export type Locale = 'en' | 'el';
export type Params = Record<string, string | number>;

const STORAGE_KEY = 'xeri.locale';

const en: Record<string, string> = {
  title: 'Xeri',
  connecting: 'Connecting to server…',
  disconnected: 'Disconnected — attempting to reconnect…',
  tagline: 'Capture cards. Score points. Win the round.',
  yourName: 'Your name',
  createRoom: 'Create Room',
  code: 'Code',
  joinByCode: 'Join by Code',
  openRooms: 'Open Rooms',
  refresh: 'Refresh',
  loading: 'Loading…',
  noRooms: 'No open rooms. Create one and invite a friend!',
  anonymous: 'Anonymous',
  join: 'Join',
  roomCode: 'Room Code',
  shareCode: 'Share this code with a friend, or wait for them to join.',
  you: 'you',
  host: 'host',
  opponent: 'opponent',
  waitingPlayer: 'Waiting for another player…',
  startGame: 'Start Game',
  waitingHost: 'Waiting for the host to start the game…',
  leaveRoom: 'Leave Room',
  captured: 'captured {n}',
  pts: '{n} pts',
  yourTurn: 'Your turn',
  theirTurn: "{name}'s turn",
  roundOver: 'Round over',
  hand: 'hand · {n}',
  pile: 'Pile · {n}',
  talon: 'Talon · {n}',
  dragHere: 'Drag a card here',
  releaseToPlay: 'Release to play!',
  xeriFx: 'XERI!',
  xeriTooltip: 'xeri',
  capturedFx: 'Captured!',
  youWin: 'You win!',
  theyWin: '{name} wins!',
  tie: "It's a tie!",
  playAgain: 'Play Again',
  playerLeft: '{name} left the game',
  'err.invalidMessage': 'Invalid message',
  'err.alreadyInRoom': 'Already in a room',
  'err.notInRoom': 'Not in a room',
  'err.hostOnly': 'Only the host can start the game',
  'err.waitingPlayer': 'Waiting for another player',
  'err.gameNotStarted': 'Game has not started',
  'err.cannotRestart': 'Cannot restart right now',
  'err.roomFull': 'Room is full',
  'err.roomNotFound': 'Room not found',
  'err.invalidAction': 'Invalid action',
  'err.unknown': 'Something went wrong',
};

const el: Record<string, string> = {
  title: 'Ξερή',
  connecting: 'Σύνδεση με τον διακομιστή…',
  disconnected: 'Αποσυνδεθήκατε — προσπάθεια επανασύνδεσης…',
  tagline: 'Μάζεψε χαρτιά. Πάρε πόντους. Κέρδισε τον γύρο.',
  yourName: 'Το όνομά σου',
  createRoom: 'Δημιουργία δωματίου',
  code: 'Κωδικός',
  joinByCode: 'Είσοδος με κωδικό',
  openRooms: 'Ανοιχτά δωμάτια',
  refresh: 'Ανανέωση',
  loading: 'Φόρτωση…',
  noRooms: 'Δεν υπάρχουν ανοιχτά δωμάτια. Δημιούργησε ένα και κάλεσε έναν φίλο!',
  anonymous: 'Ανώνυμος',
  join: 'Συμμετοχή',
  roomCode: 'Κωδικός δωματίου',
  shareCode: 'Μοιράσου αυτόν τον κωδικό με έναν φίλο ή περίμενε να συνδεθεί.',
  you: 'εσύ',
  host: 'οικοδεσπότης',
  opponent: 'αντίπαλος',
  waitingPlayer: 'Αναμονή για δεύτερο παίκτη…',
  startGame: 'Έναρξη παιχνιδιού',
  waitingHost: 'Αναμονή για να ξεκινήσει το παιχνίδι ο οικοδεσπότης…',
  leaveRoom: 'Αποχώρηση',
  captured: 'μαζεμένα {n}',
  pts: '{n} π.',
  yourTurn: 'Σειρά σου',
  theirTurn: 'Σειρά: {name}',
  roundOver: 'Τέλος γύρου',
  hand: 'χέρι · {n}',
  pile: 'Σωρός · {n}',
  talon: 'Τράπουλα · {n}',
  dragHere: 'Σύρε ένα χαρτί εδώ',
  releaseToPlay: 'Άφησέ το για να παίξεις!',
  xeriFx: 'ΞΕΡΗ!',
  xeriTooltip: 'ξερή',
  capturedFx: 'Πιάστηκαν!',
  youWin: 'Κέρδισες!',
  theyWin: '{name} νίκησε!',
  tie: 'Ισοπαλία!',
  playAgain: 'Παίξε ξανά',
  playerLeft: '{name} αποχώρησε από το παιχνίδι',
  'err.invalidMessage': 'Μη έγκυρο μήνυμα',
  'err.alreadyInRoom': 'Είσαι ήδη σε δωμάτιο',
  'err.notInRoom': 'Δεν είσαι σε δωμάτιο',
  'err.hostOnly': 'Μόνο ο οικοδεσπότης μπορεί να ξεκινήσει το παιχνίδι',
  'err.waitingPlayer': 'Αναμονή για δεύτερο παίκτη',
  'err.gameNotStarted': 'Το παιχνίδι δεν έχει ξεκινήσει',
  'err.cannotRestart': 'Δεν γίνεται επανεκκίνηση τώρα',
  'err.roomFull': 'Το δωμάτιο είναι γεμάτο',
  'err.roomNotFound': 'Το δωμάτιο δεν βρέθηκε',
  'err.invalidAction': 'Μη έγκυρη ενέργεια',
  'err.unknown': 'Κάτι πήγε στραβά',
};

const messages: Record<Locale, Record<string, string>> = { en, el };

export const locale = writable<Locale>('en');

function interpolate(str: string, params?: Params): string {
  if (!params) return str;
  let out = str;
  for (const [key, value] of Object.entries(params)) {
    out = out.replaceAll(`{${key}}`, String(value));
  }
  return out;
}

function lookup(key: string, loc: Locale): string {
  return messages[loc][key] ?? messages.en[key] ?? key;
}

/** Reactive translate function — use in components as `$t('key', { ... })`. */
export const t = derived(
  locale,
  ($locale) => (key: string, params?: Params) => interpolate(lookup(key, $locale), params),
);

/** Imperative translate for non-component code (e.g. socket handlers). */
export function translate(key: string, params?: Params): string {
  return interpolate(lookup(key, get(locale)), params);
}

export function setLocale(next: Locale): void {
  locale.set(next);
  try {
    localStorage.setItem(STORAGE_KEY, next);
  } catch {
    /* storage may be unavailable */
  }
  document.documentElement.lang = next;
  document.title = lookup('title', next);
}

export function initLocale(): void {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'en' || saved === 'el') locale.set(saved);
  } catch {
    /* ignore */
  }
  document.documentElement.lang = get(locale);
  document.title = lookup('title', get(locale));
}

// Map server error codes to translation keys.
const ERROR_KEYS: Record<string, string> = {
  invalidMessage: 'err.invalidMessage',
  alreadyInRoom: 'err.alreadyInRoom',
  notInRoom: 'err.notInRoom',
  hostOnly: 'err.hostOnly',
  waitingPlayer: 'err.waitingPlayer',
  gameNotStarted: 'err.gameNotStarted',
  cannotRestart: 'err.cannotRestart',
  roomFull: 'err.roomFull',
  roomNotFound: 'err.roomNotFound',
  invalidAction: 'err.invalidAction',
  unknown: 'err.unknown',
};

/** Translate a server error (code + English fallback) into the current locale. */
export function errorText(code: string, fallback: string): string {
  const key = ERROR_KEYS[code];
  if (!key) return fallback;
  const translated = translate(key);
  return translated === key ? fallback : translated;
}
