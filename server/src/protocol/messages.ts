import type { ClientMessage } from '@xeri/shared';

/**
 * Validates and narrows an arbitrary JSON value into a `ClientMessage`.
 * Returns null when the payload is malformed or has an unknown type.
 */
export function parseMessage(raw: unknown): ClientMessage | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const obj = raw as Record<string, unknown>;

  switch (obj.type) {
    case 'createRoom':
      return typeof obj.playerName === 'string'
        ? { type: 'createRoom', playerName: obj.playerName }
        : null;
    case 'joinRoom':
      return typeof obj.roomId === 'string' && typeof obj.playerName === 'string'
        ? { type: 'joinRoom', roomId: obj.roomId, playerName: obj.playerName }
        : null;
    case 'leaveRoom':
      return { type: 'leaveRoom' };
    case 'startGame':
      return { type: 'startGame' };
    case 'playCard':
      return typeof obj.cardId === 'string' ? { type: 'playCard', cardId: obj.cardId } : null;
    case 'playAgain':
      return { type: 'playAgain' };
    default:
      return null;
  }
}
