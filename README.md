# Xeri Card Game

A real-time, two-player web implementation of the Greek card game **Xeri** (Ξερή), played with a standard 52-card deck. Features a game lobby with public room listing and join-by-code, a Hearthstone-style UI, and real-time play over WebSockets.

## Stack

- **Server:** Node.js, TypeScript, Express, Socket.io
- **Client:** Svelte + Vite, Tailwind CSS, Svelte stores
- **Tests:** Vitest (unit), Playwright (E2E)

## Run it with Docker (easiest)

```bash
docker compose up --build
```

or, without Compose:

```bash
docker build -t xeri .
docker run --rm -p 3000:3000 xeri
```

Then open **http://localhost:3000** in **two browser tabs** (or two devices on your network) and play.

## Run it for development

```bash
npm install
npm run dev        # starts server (3000) + client dev server (5173)
```

Open http://localhost:5173 in two tabs.

```bash
npm test           # unit + integration tests (Vitest)
npm run test:e2e   # Playwright E2E (requires: npx playwright install chromium)
```

## How to play (summary)

Two players capture cards from a shared play pile. On your turn, play a card:

- **Match** the rank of the card on top → capture the whole pile.
- Play a **Jack** → capture the whole pile regardless of rank.
- Otherwise the card stays on top.

Capturing a **lone** card by matching its rank is a **"xeri"** — worth a 10-point bonus (20 for a Jack). A round ends when the talon and both hands are empty; the player with the most points (25 base + xeri bonuses) wins. See `IDEA.md` for full rules.

## Project layout

```
shared/   # types shared between client and server
server/   # Node.js + Socket.io backend (game rules, rooms, lobby)
client/   # Svelte + Tailwind SPA
```

See `PLAN.md` for the full implementation plan.
