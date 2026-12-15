import { createFileRoute } from "@tanstack/react-router";
import { listOpenRooms } from "@/lib/multiplayer/signaling.server";
import { streetFromCode } from "@/lib/multiplayer/streets";

/** The lobby's list of tables waiting for players. Names and counts only; anyone may look. */
const handle = async () => {
  const rooms = (await listOpenRooms())
    .filter((r) => r.room.startsWith("mesa-"))
    .map((r) => {
      const code = r.room.slice(5);
      const street = streetFromCode(code);
      return street ? { code, name: street, players: r.players, joker: r.joker } : null;
    })
    .filter((r): r is { code: string; name: string; players: number; joker: boolean } => r !== null);
  return new Response(JSON.stringify({ rooms }), {
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });
};

export const Route = createFileRoute("/api/rooms")({ server: { handlers: { GET: handle } } });
