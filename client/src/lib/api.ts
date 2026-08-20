// In development, VITE_SERVER_URL points at the backend (set in .env.development).
// In production the client is served from the same origin, so we derive the base from
// Vite's `base` (e.g. `/xeri/`) and use relative URLs — this keeps the app working
// under a subpath behind nginx.
const rawBase =
  (import.meta.env.VITE_SERVER_URL as string | undefined) ?? (import.meta.env.BASE_URL as string);
const API_BASE = rawBase.endsWith('/') ? rawBase : `${rawBase}/`;

export interface OpenRoom {
  id: string;
  players: string[];
}

export async function listRooms(): Promise<OpenRoom[]> {
  const res = await fetch(`${API_BASE}rooms`);
  if (!res.ok) throw new Error(`Failed to fetch rooms: ${res.status}`);
  return res.json();
}
