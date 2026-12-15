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

export function isWinningHand(concealed: Tile[], exposed: Meld[], joker?: Kind | null): boolean {
  if (joker && concealed.some((t) => t.kind === joker)) return isWinningHandWild(concealed, exposed, joker);
  const needSets = 5 - exposed.length;
  const n = concealed.length;
  if (needSets < 0) return false;
  if (isSevenPairsPattern(concealed, exposed)) return true;
  if (needSets === 0) return n === 2 && concealed[0].kind === concealed[1].kind;
  return isStandardWin(concealed);
}

/**
 * Every tile kind that would complete the hand. Winds, dragons and flowers are bonus tiles in Filipino mahjong,
 * so only the 27 suited kinds can ever be a wait. With a joker kind, any joker tile in the hand is wild.
 */
export function winningTiles(concealed: Tile[], exposed: Meld[], joker?: Kind | null): Kind[] {
  const hits: Kind[] = [];
  for (const suit of SUITS) {
    for (let r = 1; r <= 9; r++) {
      const kind = suitedKind(suit, r);
      const ghost: Tile = { id: `wait-${kind}`, kind };
      if (isWinningHand([...concealed, ghost], exposed, joker)) hits.push(kind);
    }
  }
  return hits;
}

/** The waits with how many copies could still be out there, given the tiles you can already see. */
export function waitOuts(
  concealed: Tile[],
  exposed: Meld[],
  joker: Kind | null | undefined,
  seen: Map<Kind, number>,
): { kind: Kind; left: number }[] {
  return winningTiles(concealed, exposed, joker).map((kind) => ({ kind, left: Math.max(0, 4 - (seen.get(kind) ?? 0)) }));
}

// ---------------------------------------------------------------------------------------------
// Joker (wild tile) support. A joker tile can stand for any suited tile that completes the hand.
// ---------------------------------------------------------------------------------------------

const KIND_INDEX = new Map<Kind, number>();
const KIND_AT: Kind[] = [];
for (const suit of SUITS) for (let r = 1; r <= 9; r++) {
  KIND_INDEX.set(suitedKind(suit, r), KIND_AT.length);
  KIND_AT.push(suitedKind(suit, r));
}

/** Can the real (non-joker) tiles, filled out by `wild` jokers, form exactly `sets` sets plus one pair? */
function wildSolve(c: number[], wild: number, sets: number, pairUsed: boolean, memo: Map<string, boolean>): boolean {
  let i = 0;
  while (i < 27 && c[i] === 0) i++;
  if (i === 27) return wild === 3 * sets + (pairUsed ? 0 : 2);
  const key = c.join("") + "|" + wild + "|" + sets + "|" + (pairUsed ? 1 : 0);
  const hit = memo.get(key);
  if (hit !== undefined) return hit;
  let ok = false;

  if (!pairUsed) {
    const take = Math.min(2, c[i]);
    const need = 2 - take;
    if (need <= wild) {
      c[i] -= take;
      ok = wildSolve(c, wild - need, sets, true, memo);
      c[i] += take;
    }
  }
  if (!ok && sets > 0) {
    const take = Math.min(3, c[i]);
    const need = 3 - take;
    if (need <= wild) {
      c[i] -= take;
      ok = wildSolve(c, wild - need, sets - 1, pairUsed, memo);
      c[i] += take;
    }
  }
  if (!ok && sets > 0) {
    const rank = (i % 9) + 1;
    const base = i - (rank - 1);
    // Runs that contain this tile. Anything lower than it is a joker, because i is the lowest tile left.
    for (let start = Math.max(1, rank - 2); start <= Math.min(7, rank) && !ok; start++) {
      let need = 0;
      const used: number[] = [];
      for (let m = start; m < start + 3; m++) {
        const idx = base + m - 1;
        if (c[idx] > 0 && !used.includes(idx)) used.push(idx);
        else need++;
      }
      if (need > wild) continue;
      for (const idx of used) c[idx] -= 1;
      ok = wildSolve(c, wild - need, sets - 1, pairUsed, memo);
      for (const idx of used) c[idx] += 1;
    }
  }
  memo.set(key, ok);
  return ok;
}

/** Pairs only (seven pairs): each odd kind needs one joker, and leftover jokers pair up with each other. */
function wildAllPairs(c: number[], wild: number): boolean {
  let odd = 0;
  for (const n of c) if (n % 2 === 1) odd++;
  return wild >= odd && (wild - odd) % 2 === 0;
}

function isWinningHandWild(concealed: Tile[], exposed: Meld[], joker: Kind): boolean {
  const needSets = 5 - exposed.length;
  if (needSets < 0) return false;
  const c: number[] = new Array(27).fill(0);
  let wild = 0;
  for (const t of concealed) {
    if (t.kind === joker) wild++;
    else {
      const i = KIND_INDEX.get(t.kind);
      if (i === undefined) return false;
      c[i]++;
    }
  }
  const n = concealed.length;

  // Seven pairs (one exposed set and 14 hidden tiles), or seven pairs plus one set (17 hidden tiles).
  if (exposed.length === 1 && n === 14 && wildAllPairs(c, wild)) return true;
  if (exposed.length === 0 && n === 17) {
    for (let i = 0; i < 27; i++) {
      // a pung of kind i
      const take = Math.min(3, c[i]);
      if (3 - take <= wild) {
        c[i] -= take;
        const good = wildAllPairs(c, wild - (3 - take));
        c[i] += take;
        if (good) return true;
      }
      const rank = (i % 9) + 1;
      if (rank <= 7) {
        const taken = [i, i + 1, i + 2].filter((idx) => c[idx] > 0);
        const need = 3 - taken.length;
        if (need <= wild) {
          for (const idx of taken) c[idx]--;
          const good = wildAllPairs(c, wild - need);
          for (const idx of taken) c[idx]++;
          if (good) return true;
        }
      }
    }
  }
  if (n !== 3 * needSets + 2) return false;
  return wildSolve(c, wild, needSets, false, new Map());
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
