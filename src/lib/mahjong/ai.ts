import { collectClaims, findChowOptions } from "./engine";
import { countKinds, isSuited, rankOf, suitOf } from "./tiles";
import type { Claim, ClientAction, MatchState, Seat, Tile } from "./types";
import { isWinningHand, winningTiles } from "./win";

function usefulness(hand: Tile[]): number {
  const c = countKinds(hand);
  let u = 0;
  for (const [kind, n] of c) {
    if (n >= 3) u += 14;
    else if (n === 2) u += 7;
    if (!isSuited(kind)) continue;
    const suit = suitOf(kind);
    const r = rankOf(kind);
    const has = (d: number) =>
      hand.some((t) => isSuited(t.kind) && suitOf(t.kind) === suit && rankOf(t.kind) === r + d);
    if (has(1) || has(-1)) u += 4;
    else if (has(2) || has(-2)) u += 2;
    if (r === 1 || r === 9) u -= 1;
  }
  return u;
}

export function pickDiscard(hand: Tile[], melds: MatchState["players"][0]["melds"]): Tile {
  let best = hand[0];
  let bestQ = -Infinity;
  for (const t of hand) {
    const rest = hand.filter((x) => x.id !== t.id);
    const waits = winningTiles(rest, melds);
    const q = waits.length * 80 + usefulness(rest);
    if (q > bestQ) {
      bestQ = q;
      best = t;
    }
  }
  return best;
}

export function pickAiClaim(claims: Claim[], hand: Tile[]): Claim | null {
  const mj = claims.find((c) => c.kind === "mahjong");
  if (mj) return mj;
  const kong = claims.find((c) => c.kind === "kong");
  if (kong) return kong;
  const pung = claims.find((c) => c.kind === "pung");
  if (pung) return pung;
  const chow = claims.find((c) => c.kind === "chow");
  if (!chow?.chowTiles) return null;
  const counts = countKinds(hand);
  if (chow.chowTiles.some((t) => (counts.get(t.kind) ?? 0) >= 3)) return null;
  return chow;
}

export function pickAiAction(state: MatchState, seat: Seat): ClientAction | null {
  const phase = state.phase;
  const p = state.players[seat];
  if (phase.t === "draw" && phase.seat === seat) return { type: "draw", seat };
  if (phase.t === "discard" && phase.seat === seat) {
    if (isWinningHand(p.hand, p.melds)) return { type: "claim", seat, kind: "mahjong" };
    const c = countKinds(p.hand);
    for (const [kind, n] of c) {
      if (n >= 4) return { type: "secret_kong", seat, kind };
    }
    for (let i = 0; i < p.melds.length; i++) {
      const m = p.melds[i];
      if (m.type === "pung" && p.hand.some((t) => t.kind === m.tiles[0]?.kind)) {
        return { type: "sagasa", seat, meldIndex: i };
      }
    }
    const tile = pickDiscard(p.hand, p.melds);
    return { type: "discard", seat, tileId: tile.id };
  }
  return null;
}

export function claimsForAi(state: MatchState, seat: Seat, tile: Tile, from: Seat): Claim[] {
  return collectClaims(state.players[seat], tile, from);
}

export function chowHelp(hand: Tile[], discard: Tile): boolean {
  return findChowOptions(hand, discard).length > 0;
}
