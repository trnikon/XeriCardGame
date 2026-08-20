const API_URL =
  (import.meta.env.VITE_SERVER_URL as string | undefined) ?? 'http://localhost:3000';

export interface OpenRoom {
  id: string;
  players: string[];
}

export async function listRooms(): Promise<OpenRoom[]> {
  const res = await fetch(`${API_URL}/rooms`);
  if (!res.ok) throw new Error(`Failed to fetch rooms: ${res.status}`);
  return res.json();
}
