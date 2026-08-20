import { afterAll, beforeAll, describe, it, expect } from 'vitest';
import type { AddressInfo } from 'net';
import { io as createClient, type Socket as ClientSocket } from 'socket.io-client';
import { createXeriServer } from '../src/server';

let server: ReturnType<typeof createXeriServer>;
let port: number;
const clients: ClientSocket[] = [];

beforeAll(async () => {
  server = createXeriServer();
  await new Promise<void>((resolve) => server.httpServer.listen(0, resolve));
  port = (server.httpServer.address() as AddressInfo).port;
});

afterAll(async () => {
  for (const c of clients) c.disconnect();
  server.io.close();
  await new Promise<void>((resolve) => {
    const timer = setTimeout(resolve, 1000); // safety net so a stray socket can't hang the suite
    server.httpServer.close(() => {
      clearTimeout(timer);
      resolve();
    });
  });
});

function connect(): Promise<ClientSocket> {
  const socket = createClient(`http://localhost:${port}`, {
    transports: ['websocket'],
    forceNew: true,
  });
  clients.push(socket);
  return new Promise((resolve, reject) => {
    socket.on('connect', () => resolve(socket));
    socket.on('connect_error', (err) => reject(err));
  });
}

/** Resolves with the next `message` event whose `type` matches. */
function nextEvent(socket: ClientSocket, type: string, timeoutMs = 3000): Promise<any> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      socket.off('message', handler);
      reject(new Error(`Timed out waiting for "${type}"`));
    }, timeoutMs);
    function handler(payload: any) {
      if (payload?.type === type) {
        clearTimeout(timer);
        socket.off('message', handler);
        resolve(payload);
      }
    }
    socket.on('message', handler);
  });
}

describe('socket integration', () => {
  it('two players create/join, start, and play a card', async () => {
    const a = await connect();
    const b = await connect();

    a.emit('message', { type: 'createRoom', playerName: 'Alice' });
    const created = await nextEvent(a, 'roomCreated');
    const roomId = created.roomId as string;

    // Attach both handlers before emitting, to avoid a race with the
    // simultaneous roomJoined/playerJoined broadcasts.
    const joinedP = nextEvent(b, 'roomJoined');
    const joinedHostP = nextEvent(a, 'playerJoined');
    b.emit('message', { type: 'joinRoom', roomId, playerName: 'Bob' });
    const joined = await joinedP;
    const joinedHost = await joinedHostP;

    expect(joined.players).toEqual(['Alice', 'Bob']);
    expect(joinedHost.players).toEqual(['Alice', 'Bob']);

    a.emit('message', { type: 'startGame' });
    const [sa, sb] = await Promise.all([
      nextEvent(a, 'gameStarted'),
      nextEvent(b, 'gameStarted'),
    ]);

    const stateA = sa.state;
    const stateB = sb.state;
    expect(stateA.phase).toBe('playing');
    // Each player sees only their own hand.
    expect(stateA.players[0].hand).toHaveLength(6);
    expect(stateA.players[1].hand).toBeNull();
    expect(stateB.players[1].hand).toHaveLength(6);
    expect(stateB.players[0].hand).toBeNull();

    // Play a legal card as whoever is to move.
    const current = stateA.currentPlayer as 0 | 1;
    const curSocket = current === 0 ? a : b;
    const curState = current === 0 ? stateA : stateB;
    const cardId = curState.players[current].hand[0].id as string;
    curSocket.emit('message', { type: 'playCard', cardId });

    const [ua, ub] = await Promise.all([
      nextEvent(a, 'stateUpdate'),
      nextEvent(b, 'stateUpdate'),
    ]);
    const uStateA = ua.state;
    const uStateB = ub.state;

    // The mover sees their hand shrink to 5; the other player sees it hidden.
    const moverView = current === 0 ? uStateA : uStateB;
    const otherView = current === 0 ? uStateB : uStateA;
    expect(moverView.players[current].hand).toHaveLength(5);
    expect(otherView.players[current].hand).toBeNull();
    expect(uStateA.currentPlayer).not.toBe(current);

    a.disconnect();
    b.disconnect();
  });

  it('rejects a non-host trying to start the game', async () => {
    const a = await connect();
    const b = await connect();

    a.emit('message', { type: 'createRoom', playerName: 'Alice' });
    const created = await nextEvent(a, 'roomCreated');
    const roomId = created.roomId as string;

    const joinedP = nextEvent(b, 'roomJoined');
    const joinedHostP = nextEvent(a, 'playerJoined');
    b.emit('message', { type: 'joinRoom', roomId, playerName: 'Bob' });
    await joinedP;
    await joinedHostP;

    b.emit('message', { type: 'startGame' }); // Bob is player 1, not the host
    const err = await nextEvent(b, 'error');
    expect(err.message).toMatch(/host/i);

    a.disconnect();
    b.disconnect();
  });

  it('rejects playing out of turn', async () => {
    const a = await connect();
    const b = await connect();

    a.emit('message', { type: 'createRoom', playerName: 'Alice' });
    const created = await nextEvent(a, 'roomCreated');
    const roomId = created.roomId as string;

    const joinedP = nextEvent(b, 'roomJoined');
    const joinedHostP = nextEvent(a, 'playerJoined');
    b.emit('message', { type: 'joinRoom', roomId, playerName: 'Bob' });
    await joinedP;
    await joinedHostP;

    a.emit('message', { type: 'startGame' });
    const [sa] = await Promise.all([
      nextEvent(a, 'gameStarted'),
      nextEvent(b, 'gameStarted'),
    ]);

    const current = sa.state.currentPlayer as 0 | 1;
    const wrongPlayer = current === 0 ? 1 : 0;
    const wrongSocket = wrongPlayer === 0 ? a : b;
    wrongSocket.emit('message', { type: 'playCard', cardId: 'not-a-real-card' });

    const err = await nextEvent(wrongSocket, 'error');
    expect(err.message).toMatch(/Invalid action/);

    a.disconnect();
    b.disconnect();
  });
});
