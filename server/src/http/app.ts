import cors from 'cors';
import express from 'express';
import fs from 'fs';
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

  // Serve the built client when present (single-origin production deployment).
  const clientDist = process.env.CLIENT_DIST_PATH;
  if (clientDist && fs.existsSync(clientDist)) {
    app.use(express.static(clientDist));
  }

  return app;
}
