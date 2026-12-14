/**
 * The wall as a real table has it: 144 tiles in a ring of four walls (36 tiles
 * each, 18 stacks of two). The mano rolls two dice. The roll picks one of the
 * three walls that is not theirs and counts that many stacks from the start of
 * it; that point is the break. Tiles before the break (the counted stacks)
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

/** Which wall is broken, and where, for a given roll and mano. */
export function breakFor(dice: [number, number], dealer: Seat): WallBreak {
  const total = dice[0] + dice[1];
  const wallSeat = ((dealer + 1 + ((total - 1) % 3)) % 4) as Seat;
  return { total, wallSeat, breakIndex: wallSeat * WALL_SIDE + total * 2 };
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
  const breakInfo = breakFor(plan.dice, dealer);
  const start = breakInfo.wallSeat * WALL_SIDE;
  const tiles = plan.order.map(tileFromId);
  const dead = tiles.slice(start, breakInfo.breakIndex);
  const draw = tiles.slice(breakInfo.breakIndex).concat(tiles.slice(0, start));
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
