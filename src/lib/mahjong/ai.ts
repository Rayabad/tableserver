import { collectClaims, findChowOptions } from "./engine";
import { countKinds, isSuited, rankOf, suitOf } from "./tiles";
import type { Claim, ClientAction, Kind, MatchState, Seat, Tile } from "./types";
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

export function pickDiscard(hand: Tile[], melds: MatchState["players"][0]["melds"], joker?: Kind | null): Tile {
  let best = hand[0];
  let bestQ = -Infinity;
  for (const t of hand) {
    const rest = hand.filter((x) => x.id !== t.id);
    const waits = winningTiles(rest, melds, joker);
    // A wild tile is worth far more than any ordinary one: only throw it if there is nothing else.
    const q = waits.length * 80 + usefulness(rest) - (joker && t.kind === joker ? 400 : 0);
    if (q > bestQ) {
      bestQ = q;
      best = t;
    }
  }
  return best;
}

/** Discard help for you: the best tiles to throw, best first (one tile per kind, at most three kinds). */
export function discardHints(hand: Tile[], melds: MatchState["players"][0]["melds"], joker?: Kind | null): { id: string; best: boolean; jump: number }[] {
  const seen = new Set<string>();
  const scored: { id: string; q: number }[] = [];
  for (const t of hand) {
    if (seen.has(t.kind)) continue;
    seen.add(t.kind);
    const rest = hand.filter((x) => x.id !== t.id);
    scored.push({ id: t.id, q: winningTiles(rest, melds, joker).length * 80 + usefulness(rest) - (joker && t.kind === joker ? 400 : 0) });
  }
  scored.sort((a, b) => b.q - a.q);
  const top = scored[0]?.q ?? 0;
  const low = scored[scored.length - 1]?.q ?? 0;
  // jump: how far the tile hops, as a share of its own height. The least needed tile hops a full tile; the others in proportion.
  const jumpOf = (q: number) => (top === low ? 1 : Math.max(0.25, (q - low) / (top - low)));
  return scored.filter((s, i) => i < 3 && s.q >= top - 3).map((s) => ({ id: s.id, best: s.q === top, jump: jumpOf(s.q) }));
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
    if (isWinningHand(p.hand, p.melds, state.joker ?? null)) return { type: "claim", seat, kind: "mahjong" };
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
    const tile = pickDiscard(p.hand, p.melds, state.joker ?? null);
    return { type: "discard", seat, tileId: tile.id };
  }
  return null;
}

export function claimsForAi(state: MatchState, seat: Seat, tile: Tile, from: Seat): Claim[] {
  return collectClaims(state.players[seat], tile, from, state.joker ?? null);
}

export function chowHelp(hand: Tile[], discard: Tile): boolean {
  return findChowOptions(hand, discard).length > 0;
}
