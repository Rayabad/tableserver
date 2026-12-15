// Table positions (world units) used to time the hand animation and its sounds.
// Values mirror table-3d.tsx; keep them in step if the layout changes.
export const TILE_W = 0.56;
export const TILE_D = 0.77; // 0.56 x 0.77 is a 1 : 1.375 face
export const TILE_H = 0.22; // keep in step with table-3d.tsx
export const TILE_Y = TILE_H / 2; // half a tile's height, so tiles rest on the felt

export type Seat = "south" | "north" | "west" | "east";

export const SEAT_POS: Record<Seat, [number, number, number]> = {
  south: [0, 0, 4.6],
  north: [0, 0, -4.3],
  west: [-5.9, 0, 0],
  east: [5.9, 0, 0],
};

export const SEAT_ROT: Record<Seat, number> = {
  south: 0,
  north: Math.PI,
  west: Math.PI / 2,
  east: -Math.PI / 2,
};

// Turns a distance along a seat's rack into a world position.
export function rackOffset(rot: number, d: number): [number, number, number] {
  return [d * Math.cos(rot), 0, -d * Math.sin(rot)];
}

// Your hand is 4% tighter than the other racks and sits 0.1 left, clear of both side walls.
export const HAND_SPACING = TILE_W * 0.96;
export const HAND_SHIFT_X = -0.25;

// Extra space before the newest tile of your hand (hand.length % 3 === 2), so it reads as the drawn tile.
export const HAND_GAP = 0.18;
// Widest your hand may be between the side walls.
const HAND_MAX_SPAN = 7.7;

export function handHasGap(count: number): boolean {
  return count % 3 === 2;
}

// Full width of a hand of `count` tiles at scale 1.
function handSpan(count: number): number {
  return (count - 1) * HAND_SPACING + (handHasGap(count) ? HAND_GAP : 0) + TILE_W;
}

// Big hands (16 or 17 tiles) shrink a little so they stay clear of both side walls.
export function handScale(count: number): number {
  return Math.min(1, HAND_MAX_SPAN / handSpan(count));
}

// Distance along a rack of tile `index` in a rack of `count` tiles, centred on the seat.
// `step` is the tile spacing; for your own hand it is already scaled by handScale.
export function handAlong(index: number, count: number, step: number, withGap: boolean): number {
  const gap = withGap && handHasGap(count) ? HAND_GAP * (step / HAND_SPACING) : 0;
  const start = -((count - 1) * step + gap) / 2;
  return start + index * step + (gap && index === count - 1 ? gap : 0);
}

// Position of rack slot `index` in a rack holding `count` tiles.
export function rackSlot(seat: Seat, index: number, count: number): [number, number, number] {
  const isHand = seat === "south";
  const step = isHand ? HAND_SPACING * handScale(count) : TILE_W;
  const off = rackOffset(SEAT_ROT[seat], handAlong(index, count, step, isHand));
  const p = SEAT_POS[seat];
  const dx = seat === "south" ? HAND_SHIFT_X : 0;
  return [p[0] + dx + off[0], TILE_Y, p[2] + off[2]];
}

// Where a newly drawn tile lands: the slot after the last tile.
export function drawSlot(seat: Seat, countBefore: number): [number, number, number] {
  return rackSlot(seat, countBefore, countBefore + 1);
}

// Discard pile slot `i` (9 per row, filled left to right, then the next row).
export function discardSlot(i: number): [number, number, number] {
  const row = Math.floor(i / 9);
  const col = i % 9;
  return [(col - 4) * (TILE_W + 0.06), TILE_Y, -1.6 + row * (TILE_D + 0.06)];
}

// Double wall: four sides of 17 stacks, two tiles high, 136 tiles in all.
// Tiles lie flat. The top tile of every stack is shifted the same way along the
// wall: +1 shifts all tops to the right, -1 shifts all to the left.
export type WallSide = "south" | "north" | "west" | "east";
export const WALL_STACKS = 17;
export const WALL_LEVELS = 2;
export const WALL_STAGGER_DIR: 1 | -1 = 1; // 1 = all right, -1 = all left
// A true square: each side is 17 stacks centred on its edge, and the edges sit just far enough out
// (half a side plus half a tile's depth) that every corner butts up to its neighbour without overlapping.
const WALL_HALF = ((WALL_STACKS * TILE_W) / 2) + TILE_D / 2;
const WALL_EDGE: Record<WallSide, number> = { south: WALL_HALF, north: -WALL_HALF, west: -WALL_HALF, east: WALL_HALF };
export const WALL_SHIFT = 0;
const WALL_RUN: Record<WallSide, number> = { north: 0, east: 0, south: 0, west: 0 };

// The square is scaled down so all four sides fit between the racks, and sits a little back (-Z) of centre.
export const WALL_SCALE = 0.64;
export const WALL_CENTRE_Z = -0.35;

export function wallTile(side: WallSide, stack: number, level: 0 | 1): [number, number, number] {
  const along = (stack - (WALL_STACKS - 1) / 2) * TILE_W + WALL_RUN[side] * WALL_SHIFT;
  const step = 0; // both wall layers line up exactly
  const y = TILE_Y + level * TILE_H;
  const edge = WALL_EDGE[side];
  const [x, z] = side === "south" || side === "north" ? [along + step, edge] : [edge, along + step];
  return [x * WALL_SCALE, y, z * WALL_SCALE + WALL_CENTRE_Z];
}
