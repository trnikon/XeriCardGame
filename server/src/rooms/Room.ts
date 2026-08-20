import type { GameState, PlayerId } from '../game/types';

export interface RoomPlayer {
  id: string; // socket id
  name: string;
}

/**
 * A two-player room. Holds the two occupants and, once started, the live
 * game state. Slot 0 is the host.
 */
export class Room {
  readonly id: string;
  players: [RoomPlayer | null, RoomPlayer | null] = [null, null];
  game: GameState | null = null;
  started = false;

  constructor(id: string) {
    this.id = id;
  }

  get isFull(): boolean {
    return this.players[0] !== null && this.players[1] !== null;
  }

  get isEmpty(): boolean {
    return this.players[0] === null && this.players[1] === null;
  }

  /** Adds a player to the first free slot; throws if the room is full. */
  addPlayer(socketId: string, name: string): PlayerId {
    if (this.players[0] === null) {
      this.players[0] = { id: socketId, name };
      return 0;
    }
    if (this.players[1] === null) {
      this.players[1] = { id: socketId, name };
      return 1;
    }
    throw new Error('Room is full');
  }

  /** Removes a player; returns their slot, or null if not present. */
  removePlayer(socketId: string): PlayerId | null {
    for (const i of [0, 1] as const) {
      if (this.players[i]?.id === socketId) {
        this.players[i] = null;
        return i;
      }
    }
    return null;
  }

  playerIdOf(socketId: string): PlayerId | null {
    for (const i of [0, 1] as const) {
      if (this.players[i]?.id === socketId) return i;
    }
    return null;
  }

  names(): string[] {
    return this.players.filter((p): p is RoomPlayer => p !== null).map((p) => p.name);
  }
}
