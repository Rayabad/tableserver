/**
 * The wall as a real table has it: 144 tiles in a ring of four walls (36 tiles
 * each, 18 stacks of two). The mano rolls two dice. One of the four walls is
 * chosen at random (see pickFor) and the roll counts that many stacks from its
 * left or right end; that point is the break. Tiles before the break (the counted stacks)
 * are the bonus wall for flower replacements. Tiles from the break onward are
 * the draw wall, dealt 8 at a time starting with the mano, then each player
 * counter-clockwise, twice (16 each). The mano then takes one more tile.
 *
 * A WallPlan is just the shuffled ring plus the dice, so it can be stored in the
 * database and replayed exactly.
 */
import { createWall, fisherYates, mulberry32 } from "./tiles";
import type { Seat, Tile } from "./types";

export const WALL_TILES = 144;
export const WALL_SIDE = 36;

export interface WallPlan {
  /** Tile ids around the ring: wall 0 first (36 tiles), then wall 1, 2, 3. */
  order: string[];
  /** The mano's two dice, each 1-6. */
  dice: [number, number];
}

export interface WallBreak {
  total: number;
  wallSeat: Seat;
  /** Index in `order` of the first tile of the draw wall. */
  breakIndex: number;
  /** True when the count starts at the wall's left end and runs against the ring (clockwise); false: from the right end, with the ring. */
  reversed: boolean;
}

export function tileFromId(id: string): Tile {
  return { id, kind: id.slice(0, id.lastIndexOf("-")) };
}

const FULL_SET_IDS = new Set(createWall(1).map((t) => t.id));

export function isValidPlan(plan: unknown): plan is WallPlan {
  if (!plan || typeof plan !== "object") return false;
  const { order, dice } = plan as WallPlan;
  if (!Array.isArray(order) || order.length !== WALL_TILES) return false;
  if (!Array.isArray(dice) || dice.length !== 2) return false;
  if (!dice.every((d) => Number.isInteger(d) && d >= 1 && d <= 6)) return false;
  const seen = new Set<string>();
  for (const id of order) {
    if (typeof id !== "string" || !FULL_SET_IDS.has(id) || seen.has(id)) return false;
    seen.add(id);
  }
  return true;
}

/**
 * The mano's choice of wall and of the end to count from. It comes out of the shuffle itself, so it is random,
 * replayable from the stored ring, and needs nothing extra stored. Four walls to choose from: the mano's own,
 * the right one, the one opposite, the left one. The count then starts at the left or the right end of it.
 */
export function pickFor(plan: Pick<WallPlan, "order">): { wallRel: 0 | 1 | 2 | 3; fromLeft: boolean } {
  let h = 2166136261;
  for (const id of plan.order) {
    for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619) >>> 0;
  }
  h = (h ^ (h >>> 15)) >>> 0;
  return { wallRel: (h % 4) as 0 | 1 | 2 | 3, fromLeft: ((h >>> 2) & 1) === 1 };
}

/**
 * Which wall is broken, and where. Seen from the table, the ring runs to the left (counter-clockwise), so counting
 * from the RIGHT end of a wall runs with the ring and counting from the LEFT end runs against it. The draw carries
 * on the way the count went.
 */
export function breakFor(plan: Pick<WallPlan, "order" | "dice">, dealer: Seat): WallBreak {
  const total = plan.dice[0] + plan.dice[1];
  const { wallRel, fromLeft } = pickFor(plan);
  const wallSeat = ((dealer + wallRel) % 4) as Seat;
  const reversed = fromLeft;
  const breakIndex = reversed ? (wallSeat + 1) * WALL_SIDE - total * 2 : wallSeat * WALL_SIDE + total * 2;
  return { total, wallSeat, breakIndex, reversed };
}

/** A fresh shuffled ring and a dice roll from any random source. */
export function planFromRandom(rnd: () => number): WallPlan {
  const order = fisherYates(createWall(1), rnd).map((t) => t.id);
  const die = () => 1 + Math.floor(rnd() * 6);
  return { order, dice: [die(), die()] };
}

export function planFromSeed(seed: number): WallPlan {
  return planFromRandom(mulberry32(seed));
}

export interface DealtWall {
  /** Draw wall; the next tile to draw is the LAST element (pop). */
  wall: Tile[];
  /** Bonus wall for flower replacements (pop). */
  dead: Tile[];
  /** Per-seat tiles, in the order they were taken. The mano's list has 17. */
  hands: [Tile[], Tile[], Tile[], Tile[]];
  breakInfo: WallBreak;
}

export function dealFromPlan(plan: WallPlan, dealer: Seat): DealtWall {
  const breakInfo = breakFor(plan, dealer);
  // Run the ring away from the mano: backwards when the broken wall is the one just before the mano's.
  const ring = plan.order.map(tileFromId);
  const tiles = breakInfo.reversed ? ring.slice().reverse() : ring;
  const seatPos = breakInfo.reversed ? 3 - breakInfo.wallSeat : breakInfo.wallSeat;
  const start = seatPos * WALL_SIDE;
  const breakAt = start + breakInfo.total * 2;
  const dead = tiles.slice(start, breakAt);
  const draw = tiles.slice(breakAt).concat(tiles.slice(0, start));
  const hands: DealtWall["hands"] = [[], [], [], []];
  let at = 0;
  for (let pass = 0; pass < 2; pass++) {
    for (let k = 0; k < 4; k++) {
      const seat = ((dealer + k) % 4) as Seat;
      for (let n = 0; n < 8; n++) hands[seat].push(draw[at++]);
    }
  }
  hands[dealer].push(draw[at++]);
  return { wall: draw.slice(at).reverse(), dead, hands, breakInfo };
}
