# Xeri Card Game

A real-time, two-player web implementation of the Greek card game **Xeri** (Ξερή), played with a standard 52-card deck. Features a game lobby with public room listing and join-by-code, a Hearthstone-style UI, and real-time play over WebSockets.

> ⚠️ Work in progress. See `PLAN.md` for the implementation plan and `IDEA.md` for the full game rules.

## Stack

- **Server:** Node.js, TypeScript, Express, Socket.io
- **Client:** Svelte + Vite, Tailwind CSS, Svelte stores
- **Tests:** Vitest (unit), Playwright (E2E)

## Quick start

```bash
npm install
npm run dev        # starts server + client dev servers
npm test           # unit tests
npm run test:e2e   # Playwright E2E
```

## How to play (summary)

Two players capture cards from a shared play pile. On your turn, play a card:

- **Match** the rank of the card on top → capture the whole pile.
- Play a **Jack** → capture the whole pile regardless of rank.
- Otherwise the card stays on top.

Capturing a **lone** card by matching its rank is a **"xeri"** — worth a 10-point bonus (20 for a Jack). A round ends when the talon and both hands are empty; the player with the most points (25 base + xeri bonuses) wins. See `IDEA.md` for full rules.
