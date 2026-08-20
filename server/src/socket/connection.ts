import type { Server, Socket } from 'socket.io';
import { winnerOf } from '@xeri/shared';
import type { ClientMessage, ErrorCode, ServerEvent } from '@xeri/shared';
import { applyAction, createGame } from '../game/engine';
import { toPublicState } from '../game/view';
import type { Room } from '../rooms/Room';
import type { RoomManager } from '../rooms/RoomManager';
import { parseMessage } from '../protocol/messages';

export function registerConnection(io: Server, socket: Socket, roomManager: RoomManager): void {
  socket.on('message', (raw: unknown) => {
    const msg = parseMessage(raw);
    if (!msg) {
      sendError(socket, 'invalidMessage', 'Invalid message');
      return;
    }
    handleMessage(io, socket, roomManager, msg);
  });

  socket.on('disconnect', () => {
    handleLeave(io, socket, roomManager);
  });
}

function handleMessage(io: Server, socket: Socket, roomManager: RoomManager, msg: ClientMessage): void {
  switch (msg.type) {
    case 'createRoom':
      return handleCreateRoom(socket, roomManager, msg.playerName);
    case 'joinRoom':
      return handleJoinRoom(io, socket, roomManager, msg.roomId, msg.playerName);
    case 'leaveRoom':
      return handleLeave(io, socket, roomManager);
    case 'startGame':
      return handleStartGame(io, socket, roomManager);
    case 'playCard':
      return handlePlayCard(io, socket, roomManager, msg.cardId);
    case 'playAgain':
      return handlePlayAgain(io, socket, roomManager);
  }
}

function handleCreateRoom(socket: Socket, roomManager: RoomManager, playerName: string): void {
  if (roomManager.roomOfSocket(socket.id)) {
    sendError(socket, 'alreadyInRoom', 'Already in a room');
    return;
  }
  const { room, playerId } = roomManager.createRoom(socket.id, playerName);
  socket.join(room.id);
  send(socket, { type: 'roomCreated', roomId: room.id, playerId });
}

function handleJoinRoom(
  io: Server,
  socket: Socket,
  roomManager: RoomManager,
  roomId: string,
  playerName: string,
): void {
  if (roomManager.roomOfSocket(socket.id)) {
    sendError(socket, 'alreadyInRoom', 'Already in a room');
    return;
  }
  try {
    const { room, playerId } = roomManager.joinRoom(roomId.toUpperCase(), socket.id, playerName);
    socket.join(room.id);
    send(socket, { type: 'roomJoined', roomId: room.id, playerId, players: room.names() });

    const host = room.players[0];
    if (host && host.id !== socket.id) {
      sendTo(io, host.id, { type: 'playerJoined', players: room.names() });
    }
  } catch (e) {
    sendError(socket, errorCodeOf((e as Error).message), (e as Error).message);
  }
}

function handleStartGame(io: Server, socket: Socket, roomManager: RoomManager): void {
  const found = roomManager.roomOfSocket(socket.id);
  if (!found) {
    sendError(socket, 'notInRoom', 'Not in a room');
    return;
  }
  const { room, playerId } = found;

  if (playerId !== 0) {
    sendError(socket, 'hostOnly', 'Only the host can start the game');
    return;
  }
  if (!room.isFull) {
    sendError(socket, 'waitingPlayer', 'Waiting for another player');
    return;
  }

  room.game = createGame();
  room.started = true;
  broadcastGame(io, room, 'gameStarted');
}

function handlePlayCard(io: Server, socket: Socket, roomManager: RoomManager, cardId: string): void {
  const found = roomManager.roomOfSocket(socket.id);
  if (!found) {
    sendError(socket, 'notInRoom', 'Not in a room');
    return;
  }
  const { room, playerId } = found;
  if (!room.game) {
    sendError(socket, 'gameNotStarted', 'Game has not started');
    return;
  }

  try {
    room.game = applyAction(room.game, { type: 'PLAY_CARD', playerId, cardId });
  } catch (e) {
    sendError(socket, errorCodeOf((e as Error).message), (e as Error).message);
    return;
  }

  broadcastGame(io, room, 'stateUpdate');
}

function handlePlayAgain(io: Server, socket: Socket, roomManager: RoomManager): void {
  const found = roomManager.roomOfSocket(socket.id);
  if (!found) {
    sendError(socket, 'notInRoom', 'Not in a room');
    return;
  }
  const { room } = found;
  if (!room.started || !room.game || room.game.phase !== 'roundOver') {
    sendError(socket, 'cannotRestart', 'Cannot restart right now');
    return;
  }

  room.game = createGame();
  broadcastGame(io, room, 'gameStarted');
}

function handleLeave(io: Server, socket: Socket, roomManager: RoomManager): void {
  const found = roomManager.roomOfSocket(socket.id);
  if (!found) return;
  const { room, playerId } = found;

  const name = room.players[playerId]?.name ?? 'A player';
  socket.leave(room.id);
  roomManager.removeSocket(socket.id);

  room.game = null;
  room.started = false;

  const other = room.players[playerId === 0 ? 1 : 0];
  if (other) {
    sendTo(io, other.id, { type: 'playerLeft', playerName: name });
  }
}

function broadcastGame(io: Server, room: Room, eventType: 'gameStarted' | 'stateUpdate'): void {
  const game = room.game;
  if (!game) return;

  for (const playerId of [0, 1] as const) {
    const player = room.players[playerId];
    if (!player) continue;
    const state = toPublicState(game, playerId);
    const event: ServerEvent =
      eventType === 'gameStarted'
        ? { type: 'gameStarted', state }
        : { type: 'stateUpdate', state };
    sendTo(io, player.id, event);
  }

  if (eventType === 'stateUpdate' && game.phase === 'roundOver') {
    const roundOver: ServerEvent = {
      type: 'roundOver',
      scores: game.scores,
      winner: winnerOf(game.scores),
    };
    for (const player of room.players) {
      if (player) sendTo(io, player.id, roundOver);
    }
  }
}

function errorCodeOf(message: string): ErrorCode {
  if (message === 'Room is full') return 'roomFull';
  if (message === 'Room not found') return 'roomNotFound';
  if (message === 'Invalid action for the current game state') return 'invalidAction';
  return 'unknown';
}

function sendError(socket: Socket, code: ErrorCode, message: string): void {
  send(socket, { type: 'error', code, message });
}

function send(socket: Socket, event: ServerEvent): void {
  socket.emit('message', event);
}

function sendTo(io: Server, socketId: string, event: ServerEvent): void {
  io.to(socketId).emit('message', event);
}
