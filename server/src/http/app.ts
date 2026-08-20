import cors from 'cors';
import express from 'express';
import type { RoomManager } from '../rooms/RoomManager';

export function createApp(roomManager: RoomManager): express.Express {
  const app = express();
  app.use(cors());
  app.use(express.json());

  app.get('/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.get('/rooms', (_req, res) => {
    res.json(roomManager.listOpenRooms());
  });

  return app;
}
