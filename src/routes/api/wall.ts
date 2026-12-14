import { createFileRoute } from "@tanstack/react-router";
import { handleWall } from "@/lib/mahjong/wall-store.server";

export const Route = createFileRoute("/api/wall")({
  server: { handlers: { POST: ({ request }: { request: Request }) => handleWall(request) } },
});
