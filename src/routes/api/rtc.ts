import { createFileRoute } from "@tanstack/react-router";
import { currentAccount } from "@/lib/account/account.server";
import { handleSignaling } from "@/lib/multiplayer/signaling.server";

// Online rooms need a signed-in player.
const handle = async ({ request }: { request: Request }) => {
  const me = await currentAccount(request);
  if (!me) {
    return new Response(JSON.stringify({ error: "Please sign in to play online." }), {
      status: 401,
      headers: { "content-type": "application/json", "cache-control": "no-store" },
    });
  }
  return handleSignaling(request);
};

export const Route = createFileRoute("/api/rtc")({
  server: { handlers: { GET: handle, POST: handle } },
});
