// Helpers for the player's own hand arrangement: which tiles already form a complete set (a "house").
import { isSuited, rankOf, suitOf } from "./tiles";
import type { Tile } from "./types";

/** Three tiles that make a pung (same tile) or a chow (same suit, three in a row), in any order. */
export function isHouse(a: Tile, b: Tile, c: Tile): boolean {
  if (a.kind === b.kind && b.kind === c.kind) return true;
  if (![a, b, c].every((t) => isSuited(t.kind))) return false;
  const suit = suitOf(a.kind);
  if (suitOf(b.kind) !== suit || suitOf(c.kind) !== suit) return false;
  const r = [rankOf(a.kind), rankOf(b.kind), rankOf(c.kind)].sort((x, y) => x - y);
  return r[1] === r[0] + 1 && r[2] === r[1] + 1;
}

/**
 * Reads the hand the way the player laid it out: left to right, three tiles at a time. 5,6,7,6,7,8 reads as two houses,
 * where the sorted 5,6,6,7,7,8 does not. Returns the groups and the ids they cover.
 */
export function findHouses(hand: Tile[]): { groups: Tile[][]; ids: Set<string>; starts: Set<string>; afters: Set<string> } {
  const groups: Tile[][] = [];
  const ids = new Set<string>();
  const starts = new Set<string>();
  const afters = new Set<string>();
  let i = 0;
  while (i < hand.length) {
    if (i + 2 < hand.length && isHouse(hand[i], hand[i + 1], hand[i + 2])) {
      const g = [hand[i], hand[i + 1], hand[i + 2]];
      groups.push(g);
      for (const t of g) ids.add(t.id);
      starts.add(g[0].id);
      if (hand[i + 3]) afters.add(hand[i + 3].id);
      i += 3;
    } else i++;
  }
  return { groups, ids, starts, afters };
}
