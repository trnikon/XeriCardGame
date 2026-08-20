import http from 'http';
import type { Express } from 'express';
import type { Server as SocketIOServer } from 'socket.io';
import { createApp } from './http/app';
import { createSocketServer } from './socket/server';
import { RoomManager } from './rooms/RoomManager';

export interface XeriServer {
  httpServer: http.Server;
  io: SocketIOServer;
  app: Express;
  roomManager: RoomManager;
}

/**
 * Wires up the Express app and Socket.io server without listening, so tests
 * can boot it on an ephemeral port. `rng` is only used for room-code generation.
 */
export function createXeriServer(rng: () => number = Math.random): XeriServer {
  const roomManager = new RoomManager(rng);
  const app = createApp(roomManager);
  const httpServer = http.createServer(app);
  const io = createSocketServer(httpServer, roomManager);
  return { httpServer, io, app, roomManager };
}
