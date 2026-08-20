import { io, type Socket } from 'socket.io-client';
import type { ClientMessage } from '@xeri/shared';

// In development, VITE_SERVER_URL points at the backend (set in .env.development).
// In production the built client is served from the same origin; the Socket.io path
// is derived from Vite's `base` so it works under a subpath (e.g. /xeri/socket.io).
const SERVER_URL = import.meta.env.VITE_SERVER_URL as string | undefined;
const BASE_URL = import.meta.env.BASE_URL as string;
const SOCKET_PATH = BASE_URL === '/' ? '/socket.io' : `${BASE_URL}socket.io`;

let socket: Socket | null = null;

export function connectSocket(): Socket {
  if (socket) return socket;
  socket = SERVER_URL
    ? io(SERVER_URL, { autoConnect: false })
    : io({ autoConnect: false, path: SOCKET_PATH });
  socket.connect();
  return socket;
}

export function send(msg: ClientMessage): void {
  socket?.emit('message', msg);
}
