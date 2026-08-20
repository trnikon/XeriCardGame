import { Room } from './Room';
import type { PlayerId } from '../game/types';

// Excludes confusing characters (I, O, 0, 1).
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/**
 * Tracks all live rooms and the mapping from socket id -> room.
 * Rooms are held in memory only (acceptable for this demo per the plan).
 */
export class RoomManager {
  private rooms = new Map<string, Room>();

  constructor(private rng: () => number = Math.random) {}

  createRoom(socketId: string, name: string): { room: Room; playerId: PlayerId } {
    const room = new Room(this.generateCode());
    const playerId = room.addPlayer(socketId, name);
    this.rooms.set(room.id, room);
    return { room, playerId };
  }

  joinRoom(roomId: string, socketId: string, name: string): { room: Room; playerId: PlayerId } {
    const room = this.rooms.get(roomId);
    if (!room) throw new Error('Room not found');
    const playerId = room.addPlayer(socketId, name);
    return { room, playerId };
  }

  getRoom(roomId: string): Room | undefined {
    return this.rooms.get(roomId);
  }

  roomOfSocket(socketId: string): { room: Room; playerId: PlayerId } | null {
    for (const room of this.rooms.values()) {
      const playerId = room.playerIdOf(socketId);
      if (playerId !== null) return { room, playerId };
    }
    return null;
  }

  /** Removes a socket from its room; deletes the room if it becomes empty. */
  removeSocket(socketId: string): { room: Room; playerId: PlayerId } | null {
    for (const room of this.rooms.values()) {
      const playerId = room.removePlayer(socketId);
      if (playerId !== null) {
        if (room.isEmpty) this.rooms.delete(room.id);
        return { room, playerId };
      }
    }
    return null;
  }

  /** Rooms that another player can still join (not full, not started). */
  listOpenRooms(): { id: string; players: string[] }[] {
    return [...this.rooms.values()]
      .filter((room) => !room.isFull && !room.started)
      .map((room) => ({ id: room.id, players: room.names() }));
  }

  private generateCode(): string {
    for (let attempt = 0; attempt < 100; attempt++) {
      let code = '';
      for (let i = 0; i < 4; i++) {
        code += CODE_ALPHABET[Math.floor(this.rng() * CODE_ALPHABET.length)];
      }
      if (!this.rooms.has(code)) return code;
    }
    throw new Error('Could not generate a unique room code');
  }
}
