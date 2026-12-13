import type { Kind, Tile } from "./types";

export const SUITS = ["dots", "bams", "cracks"] as const;

export function isSuited(kind: Kind): boolean {
  return kind.startsWith("dots-") || kind.startsWith("bams-") || kind.startsWith("cracks-");
}

export function isBonus(kind: Kind): boolean {
  return (
    kind.startsWith("wind-") ||
    kind.startsWith("dragon-") ||
    kind.startsWith("flower-") ||
    kind.startsWith("season-")
  );
}

export function suitOf(kind: Kind): string {
  return kind.slice(0, kind.lastIndexOf("-"));
}

export function rankOf(kind: Kind): number {
  return Number(kind.slice(kind.lastIndexOf("-") + 1));
}

export function suitedKind(suit: (typeof SUITS)[number], rank: number): Kind {
  return `${suit}-${rank}`;
}

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function fisherYates<T>(arr: T[], rnd: () => number): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function createWall(seed: number): Tile[] {
  const tiles: Tile[] = [];
  for (const suit of SUITS) {
    for (let rank = 1; rank <= 9; rank++) {
      for (let copy = 0; copy < 4; copy++) {
        const kind = suitedKind(suit, rank);
        tiles.push({ id: `${kind}-${copy}`, kind });
      }
    }
  }
  for (let rank = 1; rank <= 4; rank++) {
    for (let copy = 0; copy < 4; copy++) {
      tiles.push({ id: `wind-${rank}-${copy}`, kind: `wind-${rank}` });
    }
  }
  for (let rank = 1; rank <= 3; rank++) {
    for (let copy = 0; copy < 4; copy++) {
      tiles.push({ id: `dragon-${rank}-${copy}`, kind: `dragon-${rank}` });
    }
  }
  for (let rank = 1; rank <= 4; rank++) {
    tiles.push({ id: `flower-${rank}-0`, kind: `flower-${rank}` });
    tiles.push({ id: `season-${rank}-0`, kind: `season-${rank}` });
  }
  return fisherYates(tiles, mulberry32(seed));
}

export function countKinds(tiles: Tile[]): Map<Kind, number> {
  const m = new Map<Kind, number>();
  for (const t of tiles) m.set(t.kind, (m.get(t.kind) ?? 0) + 1);
  return m;
}

export function tilesOfKind(tiles: Tile[], kind: Kind, n: number): Tile[] {
  const out: Tile[] = [];
  for (const t of tiles) {
    if (t.kind === kind) {
      out.push(t);
      if (out.length === n) break;
    }
  }
  return out;
}

export function removeIds(tiles: Tile[], ids: string[]): Tile[] {
  const kill = new Set(ids);
  const out: Tile[] = [];
  for (const t of tiles) {
    if (kill.has(t.id)) kill.delete(t.id);
    else out.push(t);
  }
  return out;
}

export function sortHand(tiles: Tile[]): Tile[] {
  const order = (k: Kind) => {
    if (k.startsWith("dots-")) return 100 + rankOf(k);
    if (k.startsWith("bams-")) return 200 + rankOf(k);
    if (k.startsWith("cracks-")) return 300 + rankOf(k);
    if (k.startsWith("wind-")) return 400 + rankOf(k);
    if (k.startsWith("dragon-")) return 500 + rankOf(k);
    if (k.startsWith("flower-")) return 600 + rankOf(k);
    return 700 + rankOf(k);
  };
  return tiles.slice().sort((a, b) => order(a.kind) - order(b.kind) || a.id.localeCompare(b.id));
}

export const KIND_LABEL: Record<string, string> = {
  "wind-1": "East",
  "wind-2": "South",
  "wind-3": "West",
  "wind-4": "North",
  "dragon-1": "Red",
  "dragon-2": "Green",
  "dragon-3": "White",
  "flower-1": "Plum",
  "flower-2": "Orchid",
  "flower-3": "Chrysanthemum",
  "flower-4": "Bamboo",
  "season-1": "Spring",
  "season-2": "Summer",
  "season-3": "Autumn",
  "season-4": "Winter",
};

export function labelKind(kind: Kind): string {
  if (KIND_LABEL[kind]) return KIND_LABEL[kind];
  const suit = suitOf(kind);
  const rank = rankOf(kind);
  if (suit === "dots") return `${rank} Circles`;
  if (suit === "bams") return `${rank} Bamboo`;
  if (suit === "cracks") return `${rank} Characters`;
  return kind;
}
