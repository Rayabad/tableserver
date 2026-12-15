import { createFileRoute } from "@tanstack/react-router";
import { handleAccount } from "@/lib/account/account.server";

const handle = ({ request }: { request: Request }) => handleAccount(request);

export const Route = createFileRoute("/api/account")({
  server: { handlers: { GET: handle, POST: handle } },
});
