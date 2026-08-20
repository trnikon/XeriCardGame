import type http from 'http';
import { Server as SocketIOServer } from 'socket.io';
import type { RoomManager } from '../rooms/RoomManager';
import { registerConnection } from './connection';

export function createSocketServer(
  httpServer: http.Server,
  roomManager: RoomManager,
): SocketIOServer {
  const io = new SocketIOServer(httpServer, {
    cors: { origin: '*', methods: ['GET', 'POST'] },
  });

  io.on('connection', (socket) => {
    registerConnection(io, socket, roomManager);
  });

  return io;
}
