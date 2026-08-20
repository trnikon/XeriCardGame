import { describe, it, expect } from 'vitest';
import { RoomManager } from '../src/rooms/RoomManager';
import { mulberry32 } from './helpers';

describe('RoomManager', () => {
  it('creates a room with a 4-char code and the creator as player 0', () => {
    const rm = new RoomManager(mulberry32(1));
    const { room, playerId } = rm.createRoom('sock-a', 'Alice');
    expect(room.id).toMatch(/^[A-Z0-9]{4}$/);
    expect(playerId).toBe(0);
    expect(room.names()).toEqual(['Alice']);
  });

  it('lets a second player join as player 1', () => {
    const rm = new RoomManager(mulberry32(1));
    const { room } = rm.createRoom('sock-a', 'Alice');
    const { playerId } = rm.joinRoom(room.id, 'sock-b', 'Bob');
    expect(playerId).toBe(1);
    expect(room.isFull).toBe(true);
    expect(room.names()).toEqual(['Alice', 'Bob']);
  });

  it('rejects joining a full room', () => {
    const rm = new RoomManager(mulberry32(1));
    const { room } = rm.createRoom('sock-a', 'Alice');
    rm.joinRoom(room.id, 'sock-b', 'Bob');
    expect(() => rm.joinRoom(room.id, 'sock-c', 'Carol')).toThrow('Room is full');
  });

  it('rejects joining an unknown room', () => {
    const rm = new RoomManager(mulberry32(1));
    expect(() => rm.joinRoom('ZZZZ', 'sock-a', 'Alice')).toThrow('Room not found');
  });

  it('destroys a room when the last player leaves', () => {
    const rm = new RoomManager(mulberry32(1));
    const { room } = rm.createRoom('sock-a', 'Alice');
    rm.removeSocket('sock-a');
    expect(rm.getRoom(room.id)).toBeUndefined();
  });

  it('keeps the room when one of two players leaves', () => {
    const rm = new RoomManager(mulberry32(1));
    const { room } = rm.createRoom('sock-a', 'Alice');
    rm.joinRoom(room.id, 'sock-b', 'Bob');
    rm.removeSocket('sock-a');
    expect(rm.getRoom(room.id)).toBeDefined();
    expect(room.names()).toEqual(['Bob']);
  });

  it('lists only open (not full, not started) rooms', () => {
    const rm = new RoomManager(mulberry32(1));
    const a = rm.createRoom('sock-a', 'Alice').room;
    rm.createRoom('sock-b', 'Bob');
    rm.joinRoom(a.id, 'sock-c', 'Carol');

    expect(rm.listOpenRooms()).toHaveLength(1);
  });

  it('generates unique codes across many rooms', () => {
    const rm = new RoomManager(mulberry32(42));
    const codes = new Set<string>();
    for (let i = 0; i < 200; i++) {
      codes.add(rm.createRoom(`sock-${i}`, `P${i}`).room.id);
    }
    expect(codes.size).toBe(200);
  });
});
