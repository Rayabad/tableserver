// The slow "magic" deal: for each seat, in deal order, a pile of 4 stacks of 2 tiles is pulled
// from the broken wall to the front of the seat, and when both piles are there they are waved
// upright into a standing rack that faces the owner. Pure timing and positions; table-3d.tsx draws it.
import {
  HAND_SHIFT_X,
  HAND_SPACING,
  SEAT_POS,
  SEAT_ROT,
  TILE_D,
  TILE_H,
  TILE_W,
  TILE_Y,
  WALL_SCALE,
  handAlong,
  handScale,
  rackOffset,
  wallTile,
  type WallSide,
} from "@/components/mahjong/table-coords";
import type { ClientView, Seat } from "@/lib/mahjong/types";

export type Where = WallSide;
export type V3 = [number, number, number];

export const DEAL_BLOCK0 = 1.0; // seconds before the first pile is pulled
export const DEAL_BLOCK_GAP = 2.0; // seconds between piles
export const DEAL_FLY = 0.8; // seconds one tile takes to travel
const STACK_GAP = 0.22; // delay between the four stacks of a pile
const LEVEL_GAP = 0.06; // delay between the two tiles of a stack
export const DEAL_STAND = 0.9; // seconds the wave takes to stand a rack up
const STAND_STAGGER = 0.045; // delay between neighbouring tiles of a rack
const AFTER_BLOCK = 1.7; // wait after a seat's last pile lands before the wave
export const DEAL_TOTAL_S = DEAL_BLOCK0 + 8 * DEAL_BLOCK_GAP + DEAL_FLY + DEAL_STAND + 0.5;
export const DEAL_TOTAL_MS = Math.round(DEAL_TOTAL_S * 1000);

export type DealSpec = {
  start: number;
  fly: number;
  from: V3;
  fromScale: number;
  pile: V3;
  slot: V3;
  yaw: number;
  standYaw: number;
  scale: number;
  standAt: number;
  standDur: number;
  revealAt: number;
  /** A flower standing in the rack: it vanishes (on the flower clock) when its own copy flies out. */
  vanishAt?: number;
};

/** A flower that flies out of a rack and lies flat, face up, at the player's left. */
export type FlowerSpec = {
  start: number;
  fly: number;
  from: V3;
  to: V3;
  fromYaw: number;
  toYaw: number;
  fromScale: number;
  kind: string;
};

export type DealTile = { key: string; where: Where; kind: string | null; spec: DealSpec };
export type FlowerTile = { key: string; where: Where; spec: FlowerSpec };

/** Visible wall sides in counter-clockwise order, and whether a rising stack index runs that way. */
const CCW: Where[] = ["south", "east", "north", "west"];
const STACK_FORWARD: Record<Where, boolean> = { south: true, west: true, north: false, east: false };
const RING_STACKS = 18; // 36 tiles a wall in the stored plan; the picture draws 17 stacks

/** The count and the draw run with the ring (counting from the wall's right end) or against it (from its left end). */
function runDir(view: ClientView): 1 | -1 {
  return view.breakReversed ? -1 : 1;
}
/** The stack the count starts on: the right or left end of the broken wall. */
function runStart(view: ClientView): number {
  const bs = (view.breakSeat ?? 1) as number;
  return runDir(view) === 1 ? bs * RING_STACKS : bs * RING_STACKS + 16;
}

/** Where a ring stack (0-71) is drawn on the table. */
function ringStack(s: number, whereOfSeat: Record<number, Where>): { where: Where; stack: number } {
  const n = ((s % 72) + 72) % 72;
  const seat = Math.floor(n / RING_STACKS);
  const where = whereOfSeat[seat];
  const i = Math.min(n % RING_STACKS, 16);
  return { where, stack: STACK_FORWARD[where] ? i : 16 - i };
}

/** Along-rack distance of a tile in a seat's standing rack, and the rack's yaw. */
export function standYawFor(where: Where): number {
  const rot = SEAT_ROT[where];
  return where === "west" || where === "east" ? rot + Math.PI : rot;
}

export function dealSeatAt(dealer: number, block: number): number {
  return (dealer + (block % 4)) % 4;
}

export function buildDeal(
  view: ClientView,
  seatOf: Record<Where, Seat>,
): { tiles: DealTile[]; hide: Map<string, number>; castTimes: { at: number; where: Where; center: V3 }[] } {
  const whereOfSeat: Record<number, Where> = {};
  for (const w of CCW) whereOfSeat[seatOf[w] as number] = w;
  const total = view.dice ? view.dice[0] + view.dice[1] : 7;
  const dir = runDir(view);
  const startStack = runStart(view) + dir * total;

  const tiles: DealTile[] = [];
  const hide = new Map<string, number>();
  const castTimes: { at: number; where: Where; center: V3 }[] = [];
  const mark = (where: Where, stack: number, level: number, at: number) => {
    const k = `${where}-${stack}-${level}`;
    const prev = hide.get(k);
    if (prev === undefined || at < prev) hide.set(k, at);
  };

  const countOf = (where: Where) =>
    where === "south" ? view.hand.length : Math.min(view.players[seatOf[where]].handCount, 16);

  const slotFor = (where: Where, idx: number, count: number): { pos: V3; scale: number } => {
    const isHand = where === "south";
    const hs = isHand ? handScale(count) : 1;
    const step = isHand ? HAND_SPACING * hs : TILE_W;
    const off = rackOffset(SEAT_ROT[where], handAlong(idx, count, step, isHand));
    const p = SEAT_POS[where];
    const dx = isHand ? HAND_SHIFT_X : 0;
    return { pos: [p[0] + dx + off[0], (TILE_D / 2) * hs, p[2] + off[2]], scale: hs };
  };

  // Flowers wait in the last slots of the rack until their own flight (flower clock).
  const flowerCount = (where: Where) => Math.min(view.players[seatOf[where]].flowers.length, countOf(where));
  const isFlowerSlot = (where: Where, idx: number, count: number) => idx >= count - flowerCount(where);
  const rackKind = (where: Where, idx: number, count: number): string | null => {
    const f = flowerCount(where);
    if (idx >= count - f) return view.players[seatOf[where]].flowers[idx - (count - f)]?.kind ?? null;
    return where === "south" ? (view.hand[idx]?.kind ?? null) : null;
  };
  const flowerVanish = flowerTimes(view, seatOf).vanish;

  for (let b = 0; b < 8; b++) {
    const seat = dealSeatAt(view.dealer as number, b);
    const where = whereOfSeat[seat];
    const pass = Math.floor(b / 4);
    const rot = SEAT_ROT[where];
    const sp = SEAT_POS[where];
    const toC = Math.hypot(sp[0], sp[2]) || 1;
    const px = sp[0] - (sp[0] / toC) * 1.7 + (where === "south" ? HAND_SHIFT_X : 0);
    const pz = sp[2] - (sp[2] / toC) * 1.7;
    const count = countOf(where);
    const t0 = DEAL_BLOCK0 + b * DEAL_BLOCK_GAP;
    const cc = rackOffset(rot, (pass === 0 ? -1 : 1) * 1.45);
    castTimes.push({ at: t0, where, center: [px + cc[0], 0.07, pz + cc[2]] });
    const lastBlockOfSeat = DEAL_BLOCK0 + (4 + (b % 4)) * DEAL_BLOCK_GAP;
    const standAt = lastBlockOfSeat + AFTER_BLOCK;
    for (let s = 0; s < 4; s++) {
      const rs = ringStack(startStack + dir * (b * 4 + s), whereOfSeat);
      for (let l = 0; l < 2; l++) {
        const delay = s * STACK_GAP + l * LEVEL_GAP;
        mark(rs.where, rs.stack, l, t0 + delay);
        const along = (pass === 0 ? -1 : 1) * 1.45 + (s - 1.5) * TILE_W * 1.04;
        const off = rackOffset(rot, along);
        const idx = pass * 8 + s * 2 + l;
        const slot = slotFor(where, idx, count);
        tiles.push({
          key: `d-${b}-${s}-${l}`,
          where,
          kind: where === "south" ? rackKind(where, idx, count) : isFlowerSlot(where, idx, count) ? rackKind(where, idx, count) : null,
          spec: {
            start: t0 + delay,
            fly: DEAL_FLY,
            from: wallTile(rs.where, rs.stack, l as 0 | 1),
            fromScale: WALL_SCALE,
            pile: [px + off[0], TILE_Y + l * TILE_H, pz + off[2]],
            slot: slot.pos,
            yaw: rot,
            standYaw: standYawFor(where),
            scale: slot.scale,
            standAt: standAt + idx * STAND_STAGGER,
            standDur: DEAL_STAND,
            revealAt: standAt + idx * STAND_STAGGER + DEAL_STAND * 0.55,
            vanishAt: isFlowerSlot(where, idx, count) ? flowerVanish.get(`${where}-${idx}`) : undefined,
          },
        });
      }
    }
  }

  // The mano's own 17th tile (the "bunot") comes last and goes straight into the rack. Only you see it.
  const dealerWhere = whereOfSeat[view.dealer as number];
  if (dealerWhere === "south" && view.hand.length > 16) {
    const t0 = DEAL_BLOCK0 + 8 * DEAL_BLOCK_GAP;
    const rs = ringStack(startStack + dir * 32, whereOfSeat);
    mark(rs.where, rs.stack, 1, t0);
    const slot = slotFor("south", 16, view.hand.length);
    tiles.push({
      key: "d-17",
      where: "south",
      kind: view.hand[16]?.kind ?? null,
      spec: {
        start: t0,
        fly: DEAL_FLY,
        from: wallTile(rs.where, rs.stack, 1),
        fromScale: WALL_SCALE,
        pile: [slot.pos[0], TILE_Y, slot.pos[2] - 1.6],
        slot: slot.pos,
        yaw: 0,
        standYaw: 0,
        scale: slot.scale,
        standAt: t0 + DEAL_FLY + 0.1,
        standDur: DEAL_STAND,
        revealAt: t0 + DEAL_FLY + 0.1 + DEAL_STAND * 0.55,
        vanishAt: isFlowerSlot("south", 16, view.hand.length) ? flowerVanish.get("south-16") : undefined,
      },
    });
  }
  return { tiles, hide, castTimes };
}

// ---- The magic counter: the dice sum levitates over the roller, then hops stack by stack along the wall. ----
export const COUNT_LEVITATE = 1.1; // seconds the sum floats over the roller
export const COUNT_LEAP = 0.8; // seconds to leap onto the first stack
export const COUNT_HOP = 0.45; // seconds per stack
export const COUNT_END = 1.1; // seconds the counter glows on the break

export type CountPlan = { roller: Where; total: number; home: V3; path: V3[]; seconds: number };

export function countSeconds(total: number): number {
  return COUNT_LEVITATE + COUNT_LEAP + Math.max(0, total - 1) * COUNT_HOP + COUNT_END;
}

export function buildCount(view: ClientView, seatOf: Record<Where, Seat>): CountPlan | null {
  if (!view.dice) return null;
  const whereOfSeat: Record<number, Where> = {};
  for (const w of CCW) whereOfSeat[seatOf[w] as number] = w;
  const total = view.dice[0] + view.dice[1];
  const path: V3[] = [];
  for (let k = 0; k < total; k++) {
    const rs = ringStack(runStart(view) + runDir(view) * k, whereOfSeat);
    const p = wallTile(rs.where, rs.stack, 1);
    path.push([p[0], p[1] + 0.8, p[2]]);
  }
  const roller = whereOfSeat[view.dealer as number];
  const sp = SEAT_POS[roller];
  return { roller, total, home: [sp[0] * 0.75, 2.5, sp[2] * 0.75], path, seconds: countSeconds(total) };
}


/** The break itself: the line between the last bonus-wall stack and the first draw-wall stack. */
export function breakPoint(view: ClientView, seatOf: Record<Where, Seat>): { pos: V3; dir: V3 } | null {
  if (!view.dice) return null;
  const whereOfSeat: Record<number, Where> = {};
  for (const w of CCW) whereOfSeat[seatOf[w] as number] = w;
  const total = view.dice[0] + view.dice[1];
  const dir = runDir(view);
  const start = runStart(view) + dir * total;
  const a = ringStack(start - dir, whereOfSeat);
  const b = ringStack(start, whereOfSeat);
  const pa = wallTile(a.where, a.stack, 1);
  const pb = wallTile(b.where, b.stack, 1);
  const dx = pb[0] - pa[0];
  const dz = pb[2] - pa[2];
  const len = Math.hypot(dx, dz) || 1;
  return { pos: [(pa[0] + pb[0]) / 2, pa[1], (pa[2] + pb[2]) / 2], dir: [dx / len, 0, dz / len] };
}

// ---- Flowers: after the deal, each player in turn lays their flowers flat at their left and
// summons a replacement from the flower wall (the end of the bonus wall, always marked). ----
export const FLOWER_STEP = 0.12; // seconds between one player's flowers, laid almost together
const FLOWER_SEAT_OFFSET = 0.18; // seconds between seats
const FLOWER_ROUND_GAP = 2.0; // seconds before the next replacement round
const FLOWER_SEAT_PAUSE = 0.35; // seconds for a seat with nothing to lay

/** Flat slot at a player's left, in front of the rack, for the n-th laid flower. */
export function laidSlot(where: Where, n: number): V3 {
  const rot = SEAT_ROT[where];
  const sp = SEAT_POS[where];
  const toC = Math.hypot(sp[0], sp[2]) || 1;
  const sign = where === "south" || where === "north" ? -1 : 1; // which way along the rack is the player's left
  const level = Math.floor(n / 12);
  const m = n % 12;
  const col = m % 6;
  const row = Math.floor(m / 6);
  const off = rackOffset(rot, sign * (2.0 + col * TILE_W * 1.05));
  const ahead = 0.62 + row * 0.8;
  return [
    sp[0] + (where === "south" ? HAND_SHIFT_X : 0) + off[0] - (sp[0] / toC) * ahead,
    TILE_Y + level * TILE_H,
    sp[2] + off[2] - (sp[2] / toC) * ahead,
  ];
}

/** Which bonus-wall stack the n-th replacement (0-based) is taken from: counting back from the break. */
export function bonusStackAt(view: ClientView, seatOf: Record<Where, Seat>, n: number): { where: Where; stack: number; level: 0 | 1 } {
  const whereOfSeat: Record<number, Where> = {};
  for (const w of CCW) whereOfSeat[seatOf[w] as number] = w;
  const total = view.dice ? view.dice[0] + view.dice[1] : 7;
  const dir = runDir(view);
  const startStack = runStart(view) + dir * total;
  const rs = ringStack(startStack - dir * (1 + Math.floor(n / 2)), whereOfSeat);
  return { where: rs.where, stack: rs.stack, level: (n % 2 === 0 ? 1 : 0) as 0 | 1 };
}

type FlowerStep = { where: Where; seatIdx: number; j: number; at: number; n: number };

function flowerSteps(view: ClientView, seatOf: Record<Where, Seat>): { steps: FlowerStep[]; total: number; seats: { where: Where; at: number }[] } {
  const whereOfSeat: Record<number, Where> = {};
  for (const w of CCW) whereOfSeat[seatOf[w] as number] = w;
  const steps: FlowerStep[] = [];
  const seats: { where: Where; at: number }[] = [];
  // Real play: everyone lays all their flowers at once and the replacements come in a single
  // pass. Seats and flowers are only offset by a hair so the chimes ring as a quick run, not a pile-up.
  let n = 0;
  let last = 0;
  for (let k = 0; k < 4; k++) {
    const where = whereOfSeat[dealSeatAt(view.dealer as number, k)];
    const f = view.players[seatOf[where]].flowers.length;
    if (!f) continue;
    const base = 0.4 + k * FLOWER_SEAT_OFFSET;
    seats.push({ where, at: base });
    // Which replacement round each flower was laid in (a flower drawn as a replacement is laid in the next round).
    const passes = view.flowerPasses?.[seatOf[where] as number] ?? [];
    const roundOf: number[] = [];
    passes.forEach((cnt, r) => { for (let q = 0; q < cnt; q++) roundOf.push(r); });
    for (let j = 0; j < f; j++) {
      const at = base + (roundOf[j] ?? 0) * FLOWER_ROUND_GAP + (j - roundOf.indexOf(roundOf[j] ?? 0)) * FLOWER_STEP;
      steps.push({ where, seatIdx: k, j, at, n });
      last = Math.max(last, at);
      n++;
    }
  }
  return { steps, total: last + 2.5, seats };
}

function flowerTimes(view: ClientView, seatOf: Record<Where, Seat>) {
  const vanish = new Map<string, number>();
  const { steps } = flowerSteps(view, seatOf);
  for (const st of steps) {
    const count = st.where === "south" ? view.hand.length : Math.min(view.players[seatOf[st.where]].handCount, 16);
    const f = Math.min(view.players[seatOf[st.where]].flowers.length, count);
    vanish.set(`${st.where}-${count - f + st.j}`, st.at);
  }
  return { vanish };
}

export function flowerSeconds(view: ClientView, seatOf: Record<Where, Seat>): number {
  const { steps, total } = flowerSteps(view, seatOf);
  return steps.length ? total : 0;
}

export function buildFlowers(view: ClientView, seatOf: Record<Where, Seat>) {
  const { steps, total, seats } = flowerSteps(view, seatOf);
  const flowers: FlowerTile[] = [];
  const replacements: DealTile[] = [];
  const hide = new Map<string, number>();
  const replaceTimes: number[] = [];
  const laidCount: Record<string, number> = { south: 0, north: 0, west: 0, east: 0 };
  for (const st of steps) {
    const where = st.where;
    const p = view.players[seatOf[where]];
    const count = where === "south" ? view.hand.length : Math.min(p.handCount, 16);
    const f = Math.min(p.flowers.length, count);
    const idx = count - f + st.j;
    const isHand = where === "south";
    const hs = isHand ? handScale(count) : 1;
    const step = isHand ? HAND_SPACING * hs : TILE_W;
    const off = rackOffset(SEAT_ROT[where], handAlong(idx, count, step, isHand));
    const sp = SEAT_POS[where];
    const slot: V3 = [sp[0] + (isHand ? HAND_SHIFT_X : 0) + off[0], (TILE_D / 2) * hs, sp[2] + off[2]];
    const yaw = standYawFor(where);
    const to = laidSlot(where, laidCount[where]++);
    flowers.push({
      key: `f-${st.n}`,
      where,
      spec: { start: st.at, fly: 0.85, from: slot, to, fromYaw: yaw, toYaw: yaw, fromScale: hs, kind: p.flowers[st.j]?.kind ?? "flower-1" },
    });
    // The replacement is called from the flower wall and stands up in the empty slot.
    const b = bonusStackAt(view, seatOf, st.n);
    const from = wallTile(b.where, b.stack, b.level);
    const rs = st.at + 0.55;
    replaceTimes.push(rs);
    const hk = `${b.where}-${b.stack}-${b.level}`;
    if (!hide.has(hk)) hide.set(hk, rs);
    replacements.push({
      key: `r-${st.n}`,
      where,
      kind: isHand ? (view.hand[count - f + st.j]?.kind ?? null) : null,
      spec: {
        start: rs,
        fly: 0.85,
        from,
        fromScale: WALL_SCALE,
        pile: [slot[0], TILE_Y, slot[2]],
        slot,
        yaw: SEAT_ROT[where],
        standYaw: yaw,
        scale: hs,
        standAt: rs + 0.9,
        standDur: 0.6,
        revealAt: rs + 0.9 + 0.3,
      },
    });
  }
  const castTimes = seats.map((s) => ({ at: s.at, where: s.where, center: laidSlot(s.where, 0) }));
  return { flowers, replacements, hide, replaceTimes, castTimes, total: steps.length ? total : 0 };
}
