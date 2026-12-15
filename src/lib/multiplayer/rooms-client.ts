export type OpenTable = { code: string; name: string; players: number; joker?: boolean };

/** Tables waiting for players, for the lobby list. */
export async function fetchRooms(): Promise<OpenTable[]> {
  const res = await fetch("/api/rooms", { cache: "no-store" });
  if (!res.ok) throw new Error("rooms failed");
  const body = (await res.json()) as { rooms?: OpenTable[] };
  return body.rooms ?? [];
}
