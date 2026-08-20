import { writable } from 'svelte/store';
import type { PlayerId, PublicGameState, ServerEvent } from '@xeri/shared';
import { connectSocket, send } from './socket';
import { translate, errorText } from './i18n';

export type ConnectionStatus = 'connecting' | 'connected' | 'disconnected';

export const connectionStatus = writable<ConnectionStatus>('connecting');
export const roomId = writable<string | null>(null);
export const playerId = writable<PlayerId | null>(null);
export const playerName = writable<string>('');
export const roomPlayers = writable<string[]>([]);
export const gameState = writable<PublicGameState | null>(null);
export const errorMessage = writable<string | null>(null);

let errorTimer: ReturnType<typeof setTimeout> | null = null;

export function init(): void {
  const socket = connectSocket();

  socket.on('connect', () => connectionStatus.set('connected'));

  socket.on('disconnect', () => {
    connectionStatus.set('disconnected');
    resetLocal();
  });

  socket.on('message', (event: ServerEvent) => {
    switch (event.type) {
      case 'roomCreated':
        roomId.set(event.roomId);
        playerId.set(event.playerId);
        roomPlayers.set([]);
        break;
      case 'roomJoined':
        roomId.set(event.roomId);
        playerId.set(event.playerId);
        roomPlayers.set(event.players);
        break;
      case 'playerJoined':
        roomPlayers.set(event.players);
        break;
      case 'playerLeft':
        showError(translate('playerLeft', { name: event.playerName }));
        resetLocal();
        break;
      case 'gameStarted':
      case 'stateUpdate':
        gameState.set(event.state);
        break;
      case 'roundOver':
        // scores/winner are already carried by the final stateUpdate
        break;
      case 'error':
        showError(errorText(event.code, event.message));
        break;
    }
  });
}

function resetLocal(): void {
  roomId.set(null);
  playerId.set(null);
  gameState.set(null);
  roomPlayers.set([]);
}

function showError(message: string): void {
  errorMessage.set(message);
  if (errorTimer) clearTimeout(errorTimer);
  errorTimer = setTimeout(() => errorMessage.set(null), 4000);
}

// --- Actions ---
export function createRoom(name: string): void {
  playerName.set(name);
  send({ type: 'createRoom', playerName: name });
}

export function joinRoom(code: string, name: string): void {
  playerName.set(name);
  send({ type: 'joinRoom', roomId: code, playerName: name });
}

export function leaveRoom(): void {
  send({ type: 'leaveRoom' });
  resetLocal();
}

export function startGame(): void {
  send({ type: 'startGame' });
}

export function playCard(cardId: string): void {
  send({ type: 'playCard', cardId });
}

export function playAgain(): void {
  send({ type: 'playAgain' });
}
