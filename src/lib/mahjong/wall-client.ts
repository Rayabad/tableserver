import { isValidPlan } from "./wall-plan";
import type { WallPlan } from "./wall-plan";

/** Ask the server for the stored wall of this room and round. Null on any
 * failure, so the game can fall back to a local shuffle and keep going. */
export async function fetchWallPlan(
  room: string,
  key: string,
  round: number,
  dealer: number,
): Promise<WallPlan | null> {
  try {
    const res = await fetch("/api/wall", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ room, key, round, dealer }),
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { plan?: unknown };
    return isValidPlan(data.plan) ? data.plan : null;
  } catch {
    return null;
  }
}
