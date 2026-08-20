import { io, type Socket } from 'socket.io-client';
import type { ClientMessage } from '@xeri/shared';

const SERVER_URL =
  (import.meta.env.VITE_SERVER_URL as string | undefined) ?? 'http://localhost:3000';

let socket: Socket | null = null;

export function connectSocket(): Socket {
  if (socket) return socket;
  socket = io(SERVER_URL, { autoConnect: false });
  socket.connect();
  return socket;
}

export function send(msg: ClientMessage): void {
  socket?.emit('message', msg);
}
