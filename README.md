# Xeri Card Game (Ξερή)

A real-time, two-player web implementation of the Greek card game **Xeri**, played with a standard 52-card deck. Create a room, share the code, and capture cards over WebSockets in a playful, Hearthstone-inspired UI.

## Features

- **Lobby** with public room listing and join-by-code (4-character codes).
- **Real-time play** over Socket.io — two browsers, one authoritative game state.
- **Drag-and-drop** play: drag a card onto the pile (a quick tap also works).
- **Playful UI**: felt table, floating card-suit backdrop, deal/capture animations, card shadows, xeri particle bursts, and win confetti.
- **Mobile-first**: responsive, touch-friendly layout that fits a phone screen.
- **Single round** with a "Play Again" button.
- **i18n**: English (default) + Greek, with a language switcher in the header.

## Stack

| Layer | Tech |
| --- | --- |
| Shared | TypeScript wire + game types |
| Server | Node.js, Express, Socket.io, tsx |
| Client | Svelte + Vite, Tailwind CSS, Svelte stores |
| Tests | Vitest (unit/integration), Playwright (E2E) |

## Quick start (Docker)

```bash
docker compose up --build
# or, without Compose:
# docker build -t xeri . && docker run --rm -p 3000:3000 xeri
```

Open **http://localhost:3000** in **two browser tabs** (or two devices), create a room in one, join with the code in the other, and play.

## Development

Requires Node.js ≥ 20.

```bash
npm install
npm run dev        # starts the server (:3000) + client dev server (:5173) together
```

Open http://localhost:5173 in two tabs.

### Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Server + client dev servers (concurrently) |
| `npm run build` | Type-checks the server/shared code and builds the client |
| `npm test` | Server unit + integration tests (Vitest) |
| `npm run test:e2e` | Full two-player E2E game (Playwright) |
| `npm run typecheck --workspace server` | `tsc --noEmit` over the server + shared types |

The first E2E run needs the browser installed: `npx playwright install chromium`.

## Deploying behind nginx at a subpath

To serve the app at `https://casualgamer.gr/xeri`, nginx reverse-proxies to the
Node backend (unchanged, on `127.0.0.1:3000`) and the client is built with a
matching base path:

```bash
VITE_BASE=/xeri/ npm run build --workspace client
```

Then run the server with `CLIENT_DIST_PATH` pointing at that `client/dist` build
(the Docker image already does this — build the image with the base baked in, or
mount the prebuilt `dist`).

`nginx.conf` holds the two `location` blocks you need. `casualgamer.gr` already
serves its own site, so **add those locations inside the existing
`server { server_name casualgamer.gr; … }` block** (don't create a second server
block for the same domain), then `nginx -t && systemctl reload nginx`.

`nginx.conf` strips the `/xeri` prefix when forwarding (`/xeri/rooms` → `/rooms`,
`/xeri/socket.io/` → `/socket.io/` with WebSocket upgrade headers), so the backend
needs no changes. The client derives its REST and Socket.io paths from Vite's
`base`, so the same source serves at `/` (standalone/Docker) or `/xeri/` (nginx).

## How to play (rules summary)

Two players take turns capturing cards from a shared play pile. On your turn, **drag a card onto the pile**:

- **Match the top card's rank** → capture the whole pile.
- Play a **Jack** → capture the whole pile regardless of rank.
- Otherwise the card stays on top.

Capturing a **lone** card by matching its rank is a **"xeri"** — worth a 10-point bonus (20 for a Jack). When both hands empty, a new 6-card hand is dealt from the talon until it runs out. At the end, remaining board cards go to the last capturer.

**Scoring (25 base points + xeri bonuses):**

- **3 pts** for "the cards" (most cards captured; a 26–26 split scores 0).
- **1 pt** for each Ace, King, Queen, Jack, or 10 captured (20 total).
- **1 pt** for the 10 of diamonds ("good 10").
- **1 pt** for the 2 of clubs ("good 2").
- **+10** per xeri (**+20** for a Jack xeri).

The higher score wins the round. See `IDEA.md` for the full rules.

## Architecture

The code follows clean-architecture principles — small, single-purpose modules with the game rules isolated as pure functions:

- **`shared/`** — TypeScript types shared by both sides (cards, game state, socket protocol).
- **`server/`**
  - `game/` — the entire ruleset as **pure, framework-free functions** (`deck`, `deal`, `capture`, `play`, `scoring`, `engine`), with no I/O and injected RNG for deterministic tests.
  - `rooms/` — in-memory room model + `RoomManager` (create/join/leave).
  - `socket/` — Socket.io connection lifecycle and message dispatch; every move is validated (`isValidAction`) before it is applied.
  - `http/` — Express REST (`/health`, `/rooms`) and production static-client serving.
- **`client/`**
  - `lib/` — Socket.io wrapper, Svelte stores, and drag-and-drop state.
  - `components/` — Svelte views (lobby, room, game table, cards, effects).

The **server is authoritative**: the client never computes game rules — it renders state and sends intents (e.g. `playCard`), which the server validates against the current turn and hand. This keeps the logic in one testable place and prevents cheating.

## Project layout

```
XeriCardGame/
├── shared/            # shared types
├── server/            # Node + Socket.io backend (rules, rooms, lobby)
│   └── src/game/      # pure ruleset (deck, deal, capture, play, scoring, engine)
├── client/            # Svelte + Tailwind SPA
│   ├── src/lib/       # socket, stores, drag state
│   ├── src/components/# lobby, room, game table, cards, effects
│   └── e2e/           # Playwright tests
├── Dockerfile
├── docker-compose.yml
├── IDEA.md            # original game spec
└── PLAN.md            # implementation plan
```
