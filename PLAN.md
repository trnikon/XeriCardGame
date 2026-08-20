# Xeri Card Game — Implementation Plan

> **For Hermes:** Use the `test-driven-development` and `subagent-driven-development` skills to implement this plan task-by-task.

**Goal:** Build a real-time, two-player web implementation of the Greek card game Xeri (Ξερή) with a lobby, rooms, and a Hearthstone-style UI.

**Architecture:** A monorepo with three workspaces — `shared` (types shared by both sides), `server` (Node.js + Express + Socket.io, holding authoritative game state), and `client` (Svelte + Tailwind SPA using Svelte's built-in stores for state). All game rules live as pure, framework-free TypeScript functions in the server so they can be unit-tested in isolation; the client renders game state and sends intents, never computes rules itself.

**Tech Stack:** Node.js (≥20), TypeScript, Express, Socket.io (WebSockets), Svelte + Vite + Svelte stores, Tailwind CSS, Vitest (unit), Playwright (E2E).

---

## Resolved Decisions (from the user)

- **Scope for v1:** a **single round** with a **"Play Again" button** (re-deals and starts a fresh round in the same room).
- **Language:** English labels throughout.
- **Lobby:** public room listing **and** join-by-code (4-char room code).
- **State management (client):** Svelte's built-in stores (writable/readable) — no Pinia.
- **Real-time transport:** Socket.io (not raw `ws`).

---

## Project Layout (target end-state)

```
XeriCardGame/
├── IDEA.md
├── PLAN.md
├── package.json              # npm workspaces root + shared scripts
├── tsconfig.base.json
├── .gitignore
├── README.md
├── playwright.config.ts
├── shared/
│   ├── package.json
│   └── src/types.ts          # shared wire types (Card, GameState, messages, events)
├── server/
│   ├── package.json
│   ├── tsconfig.json
│   ├── vitest.config.ts
│   └── src/
│       ├── index.ts          # boots HTTP + Socket.io server
│       ├── http/app.ts       # Express app, REST routes
│       ├── socket/server.ts  # Socket.io server wiring
│       ├── socket/connection.ts # per-socket lifecycle + message dispatch
│       ├── rooms/RoomManager.ts
│       ├── rooms/Room.ts
│       ├── protocol/messages.ts
│       └── game/
│           ├── types.ts
│           ├── deck.ts
│           ├── deal.ts
│           ├── play.ts
│           ├── capture.ts
│           ├── scoring.ts
│           ├── engine.ts     # pure reducer: (state, action) -> new state
│           └── index.ts      # barrel export
│       └── test/             # Vitest unit tests (mirror src/game)
└── client/
    ├── package.json
    ├── vite.config.ts
    ├── tailwind.config.js
    ├── postcss.config.js
    ├── index.html
    ├── src/
    │   ├── main.ts
    │   ├── App.svelte
    │   ├── lib/api.ts        # REST calls
    │   ├── lib/socket.ts     # Socket.io client wrapper
    │   ├── lib/store.ts      # Svelte stores for game state
    │   └── components/
    │       ├── Lobby.svelte
    │       ├── RoomLobby.svelte
    │       ├── GameTable.svelte
    │       ├── PlayerHand.svelte
    │       ├── OpponentHand.svelte
    │       ├── PlayPile.svelte
    │       ├── CapturePile.svelte
    │       ├── Card.svelte
    │       └── ScoreBoard.svelte
    └── e2e/xeri.spec.ts      # Playwright tests
```

---

## Phase 0 — Scaffolding

### Task 0.1: Initialize monorepo and git

**Objective:** Create the workspace skeleton with npm workspaces and shared scripts.

**Files:**
- Create: `package.json`
- Create: `.gitignore`
- Create: `tsconfig.base.json`
- Create: `README.md` (stub)
- Create: `shared/package.json`, `server/package.json`, `client/package.json` (stubs)

**Step 1 — Root `package.json`** with workspaces and convenience scripts:

```json
{
  "name": "xeri-card-game",
  "private": true,
  "workspaces": ["shared", "server", "client"],
  "scripts": {
    "dev": "npm run dev --workspace server & npm run dev --workspace client",
    "build": "npm run build --workspace shared && npm run build --workspace server && npm run build --workspace client",
    "test": "npm run test --workspace server",
    "test:e2e": "playwright test"
  },
  "devDependencies": { "@playwright/test": "^1.45.0", "typescript": "^5.5.0" }
}
```

**Step 2 — `.gitignore`:**

```
node_modules/
dist/
build/
.env
coverage/
test-results/
playwright-report/
```

**Step 3 — `tsconfig.base.json`** (strict mode, ES2022, Bundler resolution so extensionless ESM imports work):

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true
  }
}
```

**Step 4 — Verify:** `git init` (if not already a repo), `npm install`, `git add -A`, `git commit -m "chore: initialize monorepo"`.

---

## Phase 1 — Core Game Domain (pure logic, fully unit-tested)

> This is the heart of the project. Every rule from `IDEA.md` is encoded here as pure functions with no I/O, no framework, no randomness injected except through parameters (so tests are deterministic). Use TDD: write the failing test, run it, implement, run again.

### Task 1.1: Define card and domain types

**Objective:** Establish the `Card`, `Suit`, `Rank`, and `GameState` types used everywhere.

**Files:**
- Create: `server/src/game/types.ts`

**Implementation:**

```ts
export type Suit = 'clubs' | 'diamonds' | 'hearts' | 'spades';
export type Rank = 'A' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10' | 'J' | 'Q' | 'K';

export interface Card {
  suit: Suit;
  rank: Rank;
  id: string; // unique, e.g. "hearts-K"
}

export type PlayerId = 0 | 1;

export interface PlayerState {
  hand: Card[];
  capturePile: Card[];      // face-down captures (incl. played card on a capture)
  xeriPile: Card[];         // xeri captures (face-up, perpendicular)
}

// note: "total cards captured" is DERIVED = capturePile.length + xeriPile.length
export type Phase = 'waiting' | 'playing' | 'roundOver';

export interface GameState {
  phase: Phase;
  deck: Card[];             // remaining talon
  playPile: Card[];         // top of pile is last element
  players: [PlayerState, PlayerState];
  currentPlayer: PlayerId;
  startingPlayer: PlayerId; // leads each hand this round
  lastCapturer: PlayerId | null;
  scores: [number, number];
}
```

---

### Task 1.2: Deck creation and shuffling

**Objective:** Build a 52-card deck and shuffle it deterministically (inject the RNG).

**Files:**
- Create: `server/src/game/deck.ts`
- Create: `server/test/deck.test.ts`

**Step 1 — Failing tests:**

```ts
test('creates a 52-card deck with 4 suits × 13 ranks', () => {
  const deck = createDeck();
  expect(deck).toHaveLength(52);
  expect(new Set(deck.map(c => c.suit + c.rank)).size).toBe(52);
});

test('shuffle is deterministic for a given rng', () => {
  const rng = () => 0.5;
  const a = shuffle(createDeck(), rng);
  const b = shuffle(createDeck(), rng);
  expect(a.map(c => c.id)).toEqual(b.map(c => c.id));
});
```

**Step 2 — Implementation:**

```ts
export function createDeck(): Card[] {
  const suits: Suit[] = ['clubs', 'diamonds', 'hearts', 'spades'];
  const ranks: Rank[] = ['A','2','3','4','5','6','7','8','9','10','J','Q','K'];
  return suits.flatMap(suit => ranks.map(rank => ({ suit, rank, id: `${suit}-${rank}` })));
}

export function shuffle<T>(arr: T[], rng: () => number = Math.random): T[] {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
```

---

### Task 1.3: Dealing — hands and the initial play pile

**Objective:** Deal 6 cards to each player and 4 face-up to the play pile; handle the "reform the pile" rule.

**Files:**
- Create: `server/src/game/deal.ts`
- Create: `server/test/deal.test.ts`

**Rules to encode:**
- Deal: player 0 gets 6, player 1 gets 6, then 4 to the play pile (first card = bottom). `deal` receives an *already-shuffled* deck (the caller shuffles).
- `isValidPlayPile`: valid iff top is not a Jack AND (pile < 2 or top two ranks differ).
- Reform: while the pile is invalid, merge it back into the talon, reshuffle, and deal a fresh 4-card pile (cap iterations to avoid pathological loops).

**Step 1 — Failing tests** (direct `isValidPlayPile` cases + reform cases + counts):

```ts
test('isValidPlayPile rejects a Jack top', () => {
  expect(isValidPlayPile([c('7','clubs'), c('9','hearts'), c('J','spades')])).toBe(false);
});
test('isValidPlayPile rejects equal top two', () => {
  expect(isValidPlayPile([c('7','clubs'), c('K','hearts'), c('K','spades')])).toBe(false);
});
test('isValidPlayPile accepts a normal pile', () => {
  expect(isValidPlayPile([c('7','clubs'), c('9','hearts'), c('K','spades')])).toBe(true);
});

test('deals 6 cards each and 4 to the play pile', () => {
  const { players, playPile, deck } = deal(createDeck(), mulberry32(1));
  expect(players[0].hand).toHaveLength(6);
  expect(players[1].hand).toHaveLength(6);
  expect(playPile).toHaveLength(4);
  expect(deck).toHaveLength(36);
});

test('reforms the pile when the top card is a Jack', () => {
  const deck = createDeck();
  [deck[10], deck[15]] = [deck[15], deck[10]]; // put clubs-J at index 15 (pile top)
  const { playPile } = deal(deck, mulberry32(1));
  expect(isValidPlayPile(playPile)).toBe(true);
});

test('reforms the pile when top two cards share rank', () => {
  const deck = createDeck();
  [deck[1], deck[15]] = [deck[15], deck[1]]; // put clubs-2 at index 15; index 14 is diamonds-2
  const { playPile } = deal(deck, mulberry32(2));
  expect(isValidPlayPile(playPile)).toBe(true);
});
```

---

### Task 1.4: Playing a card and capture resolution

**Objective:** The core turn mechanic — lay a card, resolve capture (match, Jack, or plain lay).

**Files:**
- Create: `server/src/game/capture.ts`
- Create: `server/src/game/play.ts`
- Create: `server/test/play.test.ts`

**Rules:**
- Play removes the card from the hand and places it on top of the pile.
- `shouldCapture`: pile non-empty AND (played is a Jack OR played rank == top rank).
- On capture, the player takes the **entire pile including their just-played card** into `capturePile`; pile empties; `lastCapturer` updates.
- Otherwise the card stays on top.
- If the pile was empty, the card starts a new pile.

**Step 1 — Failing tests** (matching capture, Jack capture, plain lay, playing onto empty table, turn alternation):

```ts
test('captures the whole pile on a rank match', () => {
  const state = makeState({ playPile: [c('K','hearts')], hand0: [c('K','spades')] });
  const result = playCard(state, 0, 'spades-K');
  expect(result.players[0].capturePile).toHaveLength(2);
  expect(result.playPile).toHaveLength(0);
  expect(result.lastCapturer).toBe(0);
});

test('a Jack captures regardless of rank', () => {
  const state = makeState({ playPile: [c('3','clubs')], hand0: [c('J','diamonds')] });
  const result = playCard(state, 0, 'diamonds-J');
  expect(result.players[0].capturePile).toHaveLength(2);
});

test('a non-matching, non-Jack card stays on the pile', () => {
  const state = makeState({ playPile: [c('3','clubs')], hand0: [c('9','spades')] });
  const result = playCard(state, 0, 'spades-9');
  expect(result.playPile).toHaveLength(2);
  expect(result.players[0].capturePile).toHaveLength(0);
});

test('playing onto an empty table starts a new pile', () => {
  const state = makeState({ playPile: [], hand0: [c('9','spades')] });
  const result = playCard(state, 0, 'spades-9');
  expect(result.playPile).toHaveLength(1);
  expect(result.lastCapturer).toBeNull();
});

test('turn alternates after a play', () => {
  const state = makeState({ hand0: [c('9','spades')], currentPlayer: 0 });
  const result = playCard(state, 0, 'spades-9');
  expect(result.currentPlayer).toBe(1);
});
```

---

### Task 1.5: The Xeri rule

**Objective:** Detect and record a "xeri" — capturing a lone card by matching its rank (or Jack-on-Jack), worth bonus points.

**Files:**
- Modify: `server/src/game/capture.ts` (add `isXeri`)
- Modify: `server/src/game/play.ts` (route the lone card to `xeriPile`)
- Create: `server/test/xeri.test.ts`

**Rules:**
- `isXeri`: play pile has exactly ONE card AND played rank == lone rank (a Jack-on-Jack is a rank match and thus a xeri; a non-matching Jack is *not*).
- On a xeri, the **lone card** goes to `xeriPile` (face-up, perpendicular) while the played card goes to `capturePile`; both count as captured cards.

**Step 1 — Failing tests:**

```ts
test('matching a lone card is a xeri', () => {
  const state = makeState({ playPile: [c('7','clubs')], hand0: [c('7','hearts')] });
  const result = playCard(state, 0, 'hearts-7');
  expect(result.players[0].xeriPile).toHaveLength(1);
  expect(result.players[0].capturePile).toHaveLength(1); // the played card
});

test('capturing a lone card with a non-matching Jack is NOT a xeri', () => {
  const state = makeState({ playPile: [c('7','clubs')], hand0: [c('J','spades')] });
  const result = playCard(state, 0, 'spades-J');
  expect(result.players[0].xeriPile).toHaveLength(0);
  expect(result.players[0].capturePile).toHaveLength(2); // lone + jack, still captured
});

test('Jack on a lone Jack IS a xeri', () => {
  const state = makeState({ playPile: [c('J','clubs')], hand0: [c('J','spades')] });
  const result = playCard(state, 0, 'spades-J');
  expect(result.players[0].xeriPile).toHaveLength(1);
});
```

---

### Task 1.6: Hand/round progression (talon, re-deal, end-of-round)

**Objective:** Model the flow of hands and the end-of-round board resolution.

**Files:**
- Modify: `server/src/game/deal.ts` (add `dealNextHand`) or `server/src/game/engine.ts`
- Create: `server/test/progression.test.ts`

**Rules:**
- When both hands are empty and the talon still has cards → deal a new 6-card hand to each player; the **same `startingPlayer` leads** each hand.
- When the talon and both hands are empty → remaining board cards go to `lastCapturer` (fallback: starting player if no capture ever happened); round ends.

**Step 1 — Failing tests** (re-deal when hands empty + talon non-empty, same starter each hand, board cards to last capturer, round ends when depleted).

---

### Task 1.7: Scoring

**Objective:** Compute round scores from captured cards and xeri captures.

**Files:**
- Create: `server/src/game/scoring.ts`
- Create: `server/test/scoring.test.ts`

**Rules:**
- **The cards (3 pts):** most cards captured; tie = 0 for both.
- **Face cards (20 pts):** 1 point each for every Ace, K, Q, J, 10 captured.
- **Good 10 (1 pt):** the 10♦.
- **Good 2 (1 pt):** the 2♣.
- **Xeri bonus:** +10 per xeri, +20 if the xeri card is a Jack.
- All counting considers `capturePile` + `xeriPile` together.

**Step 1 — Failing tests:**

```ts
test('face cards score 1 point each', () => {
  const captured = [c('A','spades'), c('K','hearts'), c('10','diamonds'), c('2','clubs')];
  expect(scoreFaceCards(captured)).toBe(3); // A + K + 10 (2 is not a face card)
});

test('the good 10 and good 2 are worth 1 point each', () => {
  expect(scoreGoodCards([c('10','diamonds'), c('2','clubs')])).toBe(2);
});

test('xeri Jack is worth 20, other xeri worth 10', () => {
  expect(xeriBonus([c('J','hearts')])).toBe(20);
  expect(xeriBonus([c('7','clubs')])).toBe(10);
});

test('"the cards" splits at 26-26', () => {
  expect(scoreCards(26, 26)).toEqual([0, 0]);
  expect(scoreCards(27, 25)).toEqual([3, 0]);
});
```

---

### Task 1.8: The game engine (pure reducer)

**Objective:** Tie everything together as a pure `(state, action) → state` reducer that the server will drive.

**Files:**
- Create: `server/src/game/engine.ts`
- Create: `server/src/game/index.ts` (barrel export)
- Create: `server/test/engine.test.ts`

**Actions:** `START_ROUND`, `PLAY_CARD { playerId, cardId }`. Hand/round progression runs automatically inside the reducer after each play. (Event emission is deferred to Phase 2's socket layer — the reducer just returns the new state, keeping Phase 1 minimal.)

**Step 1 — Failing tests:** full-game smoke test — drive a complete scripted game (fixed RNG, "always play first card in hand") until `roundOver`, then assert:
- `state.phase === 'roundOver'`
- total captured cards across both players === 52
- `scores[0] + scores[1] === 25 + (total xeri bonus)`.

**Step 2 — Implementation** of `createGame(rng)` (shuffle → deal → pick random `startingPlayer`) and `applyAction(state, action)` (validate → `playCard` → progress if hands empty).

**Step 3 — Commit:** `git commit -m "feat: core Xeri game rules with unit tests"`.

---

## Phase 2 — Server: HTTP + Socket.io + Lobby

### Task 2.1: Shared wire types and protocol

**Objective:** Define the message/event schema both client and server import.

**Files:**
- Create: `shared/src/types.ts`
- Modify: `server/src/game/types.ts` (re-export shared where sensible)

**Implementation sketch:**

```ts
// Client -> Server
export type ClientMessage =
  | { type: 'createRoom'; playerName: string }
  | { type: 'joinRoom'; roomId: string; playerName: string }
  | { type: 'leaveRoom' }
  | { type: 'startGame' }
  | { type: 'playCard'; cardId: string }
  | { type: 'playAgain' };

// Server -> Client
export type ServerEvent =
  | { type: 'roomCreated'; roomId: string; playerId: PlayerId }
  | { type: 'roomJoined'; roomId: string; playerId: PlayerId; players: string[] }
  | { type: 'playerLeft'; playerName: string }
  | { type: 'gameStarted'; state: PublicGameState }
  | { type: 'stateUpdate'; state: PublicGameState }
  | { type: 'roundOver'; scores: [number, number] }
  | { type: 'error'; message: string };
```

---

### Task 2.2: Room model and RoomManager

**Objective:** Manage the lobby — create rooms with a 4-char code, join, leave, and track players.

**Files:**
- Create: `server/src/rooms/Room.ts`
- Create: `server/src/rooms/RoomManager.ts`
- Create: `server/test/roomManager.test.ts`

**Behavior:** create/join (max 2)/leave; destroy empty rooms; `Room` holds the two sockets and an optional `GameState`.

---

### Task 2.3: Socket.io connection handling

**Objective:** Accept connections, parse/validate messages, route them to the right room, and broadcast `ServerEvent`s to the room's sockets.

**Files:**
- Create: `server/src/socket/server.ts`
- Create: `server/src/socket/connection.ts`
- Create: `server/src/protocol/messages.ts`

**Behavior:** a socket is anonymous until `createRoom`/`joinRoom`; `playCard` is validated via `isValidAction` (only the `currentPlayer`, only a card they hold) before applying — anti-cheat. Broadcasts go to the room via Socket.io room channels. `playAgain` re-initializes the game state for a fresh round.

---

### Task 2.4: REST endpoints

**Objective:** Minimal REST for health and public lobby listing.

**Files:**
- Create: `server/src/http/app.ts`
- Modify: `server/src/index.ts`

**Endpoints:** `GET /health` → `{ ok: true }`; `GET /rooms` → list of open (1-player) rooms.

---

### Task 2.5: Server entrypoint and boot

**Objective:** Wire Express + Socket.io together on a single port.

**Files:**
- Create: `server/src/index.ts`
- Modify: `server/package.json` (scripts: `dev` = `tsx watch src/index.ts`, `start` = `node dist/index.js`, `build` = `tsc`)

**Verify:** `npm run dev --workspace server`; health check passes; two Socket.io clients create/join a room.

**Commit:** `git commit -m "feat: lobby + realtime room server"`.

---

## Phase 3 — Client: Svelte + Tailwind SPA

### Task 3.1: Scaffold the Svelte app with Tailwind

**Objective:** Set up Vite + Svelte + Tailwind with a Hearthstone-inspired design token set.

**Files:** `client/package.json`, `client/vite.config.ts`, `client/tailwind.config.js`, `client/postcss.config.js`, `client/index.html`, `client/src/main.ts`, `client/src/App.svelte`

**Verify:** `npm run dev --workspace client` renders a placeholder at `localhost:5173`.

---

### Task 3.2: Socket client and game-state store

**Objective:** A typed Socket.io client wrapper and Svelte stores holding the latest `PublicGameState`.

**Files:** `client/src/lib/socket.ts`, `client/src/lib/api.ts`, `client/src/lib/store.ts`

**Behavior:** `socket.ts` reconnects with backoff, exposes `emit(msg)`/`on(event, cb)`; `store.ts` exposes Svelte stores (`gameState`, `playerId`, `roomId`) and action helpers (`createRoom`, `joinRoom`, `playCard`, `playAgain`); `api.ts` wraps `GET /rooms`.

---

### Task 3.3: Lobby and room screens

**Objective:** UI to create a room, see its code, share it, and join — via listing or code.

**Files:** `client/src/components/Lobby.svelte`, `client/src/components/RoomLobby.svelte`, modify `client/src/App.svelte`

**Behavior:** Lobby shows name field + "Create Room", an open-rooms list (join buttons), and a join-by-code field. RoomLobby shows the code prominently, both player names, and a "Start Game" button (host-only, once 2 players present). All labels in English.

---

### Task 3.4: Game table UI

**Objective:** Render the game — opponent's hand (face-down), own hand (face-up, playable), the play pile, both capture piles (xeri cards face-up perpendicular), and a scoreboard.

**Files:** `GameTable.svelte`, `PlayerHand.svelte`, `OpponentHand.svelte`, `PlayPile.svelte`, `CapturePile.svelte`, `Card.svelte`, `ScoreBoard.svelte`

**Behavior:** your cards clickable only on your turn; play pile shows top card(s); capture pile shows face-down count + xeri cards sticking out; scoreboard shows live counts and final scores on round over.

---

### Task 3.5: Round-over screen + Play Again + polish

**Objective:** Show the round result and a **"Play Again" button** (emits `playAgain`); add Hearthstone-like animations.

**Files:** modify `client/src/components/*.svelte`; create `client/src/lib/transitions.ts`

**Behavior:** on `roundOver`, show winner + scores + "Play Again"; use Svelte `transition`/`flip` for card dealing, capture swoop, turn indicator glow, and a "xeri" badge. No Three.js yet.

---

## Phase 4 — End-to-End Tests (Playwright)

### Task 4.1: Playwright configuration

**Objective:** Configure Playwright to boot both server and client and run two browser contexts.

**Files:** `playwright.config.ts` (two `webServer` entries; `use: { headless: true }`).

---

### Task 4.2: Full-game E2E spec

**Objective:** Automate a complete two-player game and assert the end state.

**Files:** `client/e2e/xeri.spec.ts`

**Scenarios:**
1. Two contexts create/join a room (one via listing, one via code); both see "Start Game".
2. Play a full scripted game to completion; assert `roundOver` with the correct winner and score sum (25 + xeri bonuses).
3. A capture and a xeri are both visually reflected.
4. Clicking "Play Again" starts a fresh round.

---

## Phase 5 — Docs & Finalization

### Task 5.1: README — setup, scripts, rules summary, architecture.

### Task 5.2: Final review — `npm run build`, `npm test`, `npm run test:e2e` all green; review against the code standards in `IDEA.md`.

---

## Files Likely to Change (summary)

- **New:** the entire `shared/`, `server/`, `client/` trees listed above, plus `playwright.config.ts` and root config files.
- **Existing:** `IDEA.md` (untouched), `PLAN.md` (this file).

## Testing & Validation

- **Unit (Vitest):** every function in `server/src/game/*` has a matching test in `server/test/`. Run `npm run test --workspace server`.
- **Server integration:** Socket.io message round-trip tests booting the server on an ephemeral port.
- **E2E (Playwright):** full two-player game across two browser contexts.
- **Manual:** `npm run dev`, open two tabs, play a round, hit "Play Again".

## Risks, Tradeoffs, Open Questions

- **Pile-reform loop (Task 1.3):** the "reshuffle until valid" rule can, in theory, repeat; cap iterations and, on the pathological case, redeal from scratch. Covered by an explicit validity assertion in the tests.
- **In-memory state:** rooms live in process memory only — fine for a demo/multi-browser test; a DB/Redis is a later concern. A server restart drops games (acceptable per spec).
- **"Same starter each hand" vs "next match other player first":** within a single round the *same* player leads every hand; v1 ships a single round (with Play Again re-picking a random starter). A multi-round "match" flow is a stretch goal.
- **Authoritative server vs. rendering-only client:** the client never computes rules, only sends intents — prevents cheating, keeps logic in one testable place.
- **Three.js:** deferred — the spec says "if you need 3D"; v1 is 2D with CSS/Svelte animations. Add 3D only if visuals demand it.
