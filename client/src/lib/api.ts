// In development, VITE_SERVER_URL points at the backend (set in .env.development).
// In production the client is served from the same origin, so we use relative URLs.
const API_BASE = (import.meta.env.VITE_SERVER_URL as string | undefined) ?? '';

export interface OpenRoom {
  id: string;
  players: string[];
}

export async function listRooms(): Promise<OpenRoom[]> {
  const res = await fetch(`${API_BASE}/rooms`);
  if (!res.ok) throw new Error(`Failed to fetch rooms: ${res.status}`);
  return res.json();
}
