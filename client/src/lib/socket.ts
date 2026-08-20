import { io, type Socket } from 'socket.io-client';
import type { ClientMessage } from '@xeri/shared';

// In development, VITE_SERVER_URL points at the backend (set in .env.development).
// In production the built client is served from the same origin as the server, so
// we omit the URL and let Socket.io connect to the current origin.
const SERVER_URL = import.meta.env.VITE_SERVER_URL as string | undefined;

let socket: Socket | null = null;

export function connectSocket(): Socket {
  if (socket) return socket;
  socket = SERVER_URL ? io(SERVER_URL, { autoConnect: false }) : io({ autoConnect: false });
  socket.connect();
  return socket;
}

export function send(msg: ClientMessage): void {
  socket?.emit('message', msg);
}
