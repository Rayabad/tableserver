import { isSuited, rankOf, suitOf, suitedKind, countKinds } from "./tiles";
import type { Kind, Meld, Tile } from "./types";
import { SUITS } from "./tiles";

function dec(counts: Map<Kind, number>, kind: Kind, n: number) {
  const v = (counts.get(kind) ?? 0) - n;
  if (v > 0) counts.set(kind, v);
  else counts.delete(kind);
}

/**
 * The lowest tile left (suits in a fixed order, ranks ascending). The set search always starts from the lowest
 * tile, because a run can only begin there; starting from whatever tile came first in the hand missed
 * runs that begin on a lower tile (for example a 5-6 waiting on 4).
 */
const SUIT_ORDER: Record<string, number> = { dots: 0, bams: 1, cracks: 2 };
function kindOrder(kind: Kind): number {
  return (SUIT_ORDER[suitOf(kind)] ?? 9) * 10 + rankOf(kind);
}
function firstKind(counts: Map<Kind, number>): Kind | null {
  let best: Kind | null = null;
  let bestOrder = Infinity;
  for (const k of counts.keys()) {
    const o = kindOrder(k);
    if (o < bestOrder) {
      bestOrder = o;
      best = k;
    }
  }
  return best;
}

function leftoverAfter(counts: Map<Kind, number>, tiles: Tile[]): Tile[] {
  const leftover: Tile[] = [];
  const used = new Map<Kind, number>();
  for (const t of tiles) {
    const remain = counts.get(t.kind) ?? 0;
    const u = used.get(t.kind) ?? 0;
    if (u < remain) {
      leftover.push(t);
      used.set(t.kind, u + 1);
    }
  }
  return leftover;
}

function canMakeSets(counts: Map<Kind, number>): boolean {
  const kind = firstKind(counts);
  if (!kind) return true;
  const n = counts.get(kind) ?? 0;

  if (n >= 4) {
    dec(counts, kind, 4);
    if (canMakeSets(counts)) return true;
    counts.set(kind, (counts.get(kind) ?? 0) + 4);
  }
  if (n >= 3) {
    dec(counts, kind, 3);
    if (canMakeSets(counts)) return true;
    counts.set(kind, (counts.get(kind) ?? 0) + 3);
  }
  if (isSuited(kind)) {
    const suit = suitOf(kind) as (typeof SUITS)[number];
    const r = rankOf(kind);
    if (r <= 7) {
      const k2 = suitedKind(suit, r + 1);
      const k3 = suitedKind(suit, r + 2);
      if ((counts.get(k2) ?? 0) >= 1 && (counts.get(k3) ?? 0) >= 1) {
        dec(counts, kind, 1);
        dec(counts, k2, 1);
        dec(counts, k3, 1);
        if (canMakeSets(counts)) return true;
        counts.set(kind, (counts.get(kind) ?? 0) + 1);
        counts.set(k2, (counts.get(k2) ?? 0) + 1);
        counts.set(k3, (counts.get(k3) ?? 0) + 1);
      }
    }
  }
  return false;
}

function isAllPairs(tiles: Tile[], pairCount: number): boolean {
  if (tiles.length !== pairCount * 2) return false;
  const c = countKinds(tiles);
  let pairs = 0;
  for (const n of c.values()) {
    if (n === 2) pairs += 1;
    else if (n === 4) pairs += 2;
    else return false;
  }
  return pairs === pairCount;
}

function isSevenPairsPlusSet(tiles: Tile[]): boolean {
  if (tiles.length !== 17) return false;
  const base = countKinds(tiles);
  for (const [kind, n] of base) {
    if (n >= 3) {
      const c = new Map(base);
      dec(c, kind, 3);
      if (isAllPairs(leftoverAfter(c, tiles), 7)) return true;
    }
  }
  for (const kind of base.keys()) {
    if (!isSuited(kind)) continue;
    const suit = suitOf(kind) as (typeof SUITS)[number];
    const r = rankOf(kind);
    if (r > 7) continue;
    const k2 = suitedKind(suit, r + 1);
    const k3 = suitedKind(suit, r + 2);
    if ((base.get(k2) ?? 0) < 1 || (base.get(k3) ?? 0) < 1) continue;
    const c = new Map(base);
    dec(c, kind, 1);
    dec(c, k2, 1);
    dec(c, k3, 1);
    if (isAllPairs(leftoverAfter(c, tiles), 7)) return true;
  }
  return false;
}

export function isStandardWin(concealed: Tile[]): boolean {
  const n = concealed.length;
  if (n < 2 || (n - 2) % 3 !== 0) return false;
  const counts = countKinds(concealed);
  for (const [kind, num] of counts) {
    if (num >= 2) {
      const c = new Map(counts);
      dec(c, kind, 2);
      if (canMakeSets(c)) return true;
    }
  }
  return false;
}

export function isSevenPairsPattern(concealed: Tile[], exposed: Meld[]): boolean {
  if (exposed.length === 1 && concealed.length === 14) return isAllPairs(concealed, 7);
  if (exposed.length === 0 && concealed.length === 17) return isSevenPairsPlusSet(concealed);
  return false;
}

export function isWinningHand(concealed: Tile[], exposed: Meld[]): boolean {
  const needSets = 5 - exposed.length;
  const n = concealed.length;
  if (needSets < 0) return false;
  if (isSevenPairsPattern(concealed, exposed)) return true;
  if (needSets === 0) return n === 2 && concealed[0].kind === concealed[1].kind;
  return isStandardWin(concealed);
}

export function winningTiles(concealed: Tile[], exposed: Meld[]): Kind[] {
  const hits: Kind[] = [];
  for (const suit of SUITS) {
    for (let r = 1; r <= 9; r++) {
      const kind = suitedKind(suit, r);
      const ghost: Tile = { id: `wait-${kind}`, kind };
      if (isWinningHand([...concealed, ghost], exposed)) hits.push(kind);
    }
  }
  return hits;
}

export function hasEscalera(concealed: Tile[], exposed: Meld[]): boolean {
  const all = [...concealed];
  for (const m of exposed) if (m.type === "chow") all.push(...m.tiles);
  for (const suit of SUITS) {
    const poolOf = () => all.filter((t) => suitOf(t.kind) === suit).map((t) => rankOf(t.kind));
    const takeSeq = (ranks: number[], a: number) => {
      for (const x of [a, a + 1, a + 2]) {
        const i = ranks.indexOf(x);
        if (i < 0) return false;
        ranks.splice(i, 1);
      }
      return true;
    };
    const ranks = poolOf();
    if (takeSeq(ranks, 1) && takeSeq(ranks, 4) && takeSeq(ranks, 7)) return true;
  }
  return false;
}

export function isFlush(concealed: Tile[], exposed: Meld[]): boolean {
  const suits = new Set<string>();
  const consider = (k: Kind) => {
    if (isSuited(k)) suits.add(suitOf(k));
  };
  for (const t of concealed) consider(t.kind);
  for (const m of exposed) for (const t of m.tiles) consider(t.kind);
  return suits.size === 1;
}

function pungsOnly(counts: Map<Kind, number>): boolean {
  const kind = firstKind(counts);
  if (!kind) return true;
  const n = counts.get(kind) ?? 0;
  if (n >= 4) {
    dec(counts, kind, 4);
    if (pungsOnly(counts)) return true;
    counts.set(kind, (counts.get(kind) ?? 0) + 4);
  }
  if (n >= 3) {
    dec(counts, kind, 3);
    if (pungsOnly(counts)) return true;
    counts.set(kind, (counts.get(kind) ?? 0) + 3);
  }
  return false;
}

function chowsOnly(counts: Map<Kind, number>): boolean {
  const kind = firstKind(counts);
  if (!kind) return true;
  if (!isSuited(kind)) return false;
  const suit = suitOf(kind) as (typeof SUITS)[number];
  const r = rankOf(kind);
  if (r > 7) return false;
  const k2 = suitedKind(suit, r + 1);
  const k3 = suitedKind(suit, r + 2);
  if ((counts.get(k2) ?? 0) < 1 || (counts.get(k3) ?? 0) < 1) return false;
  dec(counts, kind, 1);
  dec(counts, k2, 1);
  dec(counts, k3, 1);
  return chowsOnly(counts);
}

export function isAllPungs(concealed: Tile[], exposed: Meld[]): boolean {
  if (exposed.some((m) => m.type === "chow")) return false;
  const counts = countKinds(concealed);
  for (const [kind, num] of counts) {
    if (num >= 2) {
      const c = new Map(counts);
      dec(c, kind, 2);
      if (pungsOnly(c)) return true;
    }
  }
  return false;
}

export function isAllChows(concealed: Tile[], exposed: Meld[]): boolean {
  if (exposed.some((m) => m.type !== "chow")) return false;
  const counts = countKinds(concealed);
  for (const [kind, num] of counts) {
    if (num >= 2) {
      const c = new Map(counts);
      dec(c, kind, 2);
      if (chowsOnly(c)) return true;
    }
  }
  return false;
}

export function runWinSelfTest(): string[] {
  const fails: string[] = [];
  const T = (kind: Kind, i: number): Tile => ({ id: `${kind}-t${i}`, kind });
  const many = (kind: Kind, n: number) => Array.from({ length: n }, (_, i) => T(kind, i));
  const seq = (suit: "dots" | "bams" | "cracks", a: number, tag: number) => [
    T(suitedKind(suit, a), tag),
    T(suitedKind(suit, a + 1), tag),
    T(suitedKind(suit, a + 2), tag),
  ];

  const pungs = [
    ...many("dots-1", 3),
    ...many("dots-2", 3),
    ...many("dots-3", 3),
    ...many("dots-4", 3),
    ...many("dots-5", 3),
    ...many("dots-6", 2),
  ];
  if (!isWinningHand(pungs, [])) fails.push("all pungs");

  const mixed = [
    ...seq("dots", 1, 0),
    ...seq("dots", 4, 0),
    ...seq("dots", 7, 0),
    ...seq("bams", 1, 0),
    ...seq("bams", 4, 0),
    ...many("cracks-8", 2),
  ];
  if (!isWinningHand(mixed, [])) fails.push("escalera mixed");
  if (!hasEscalera(mixed, [])) fails.push("detect escalera");

  const notWin = [...many("dots-1", 3), ...many("dots-9", 2), ...many("bams-3", 3)];
  if (isWinningHand(notWin, [])) fails.push("false positive short");

  const seven = [
    ...many("dots-1", 2),
    ...many("dots-3", 2),
    ...many("dots-5", 2),
    ...many("dots-7", 2),
    ...many("bams-2", 2),
    ...many("bams-4", 2),
    ...many("bams-6", 2),
    ...many("cracks-1", 3),
  ];
  if (!isWinningHand(seven, [])) fails.push("siete pares");

  const waits = winningTiles(
    [
      ...many("dots-1", 3),
      ...many("dots-2", 3),
      ...many("dots-3", 3),
      ...many("dots-4", 3),
      ...many("dots-8", 2),
      T("dots-9", 0),
    ],
    [],
  );
  if (!waits.includes("dots-9")) fails.push("waiting 9 dots");

  return fails;
}
