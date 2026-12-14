/**
 * Cosmetic physics for dice and tiles.
 *
 * The game engine decides every result. This file only decides how a result
 * looks while it moves: the throw, the bounces, the spin, and the settle onto
 * the face the engine chose. Nothing here affects game state.
 */

export type DieFrame = { t: number; x: number; y: number; z: number; rx: number; ry: number; rz: number };
export type Impact = { t: number; strength: number };
export type DieTrack = { frames: DieFrame[]; impacts: Impact[]; duration: number };

/**
 * Rotation in degrees (around x, then y) that turns each face toward the viewer.
 * Must match the face layout in dice-roll.tsx: front 1, top 2, right 3, left 4, back 5, bottom 6.
 */
export const FACE_ROTATION: Record<number, [number, number]> = {
  1: [0, 0],
  2: [-90, 0],
  3: [0, -90],
  4: [0, 90],
  5: [0, 180],
  6: [90, 0],
};

const GRAVITY = 2200; // pixels per second squared (screen pixels)
const HALF_TRAY = 64; // tray half-width in pixels
const HALF_DIE = 22; // die half-size in pixels
const RESTITUTION = 0.42; // share of speed kept after a bounce
const FPS = 60;
const SETTLE_S = 0.4; // final seconds spent easing onto the chosen face

/** Seeded random numbers in [0, 1): the same seed always gives the same throw. */
export function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Two dice values from 1 to 6, derived from the round so every player gets the same roll. */
export function diceValues(seed: number, round: number): [number, number] {
  const r = seededRandom((Math.imul(seed, 31) + Math.imul(round, 7919) + 17) | 0);
  return [1 + Math.floor(r() * 6), 1 + Math.floor(r() * 6)];
}

const smooth = (k: number) => {
  const c = Math.min(1, Math.max(0, k));
  return c * c * (3 - 2 * c);
};

/**
 * Simulates one die thrown into the tray and settling on `value`.
 * Physics runs in fixed 1/60 s steps: gravity pulls the die down, each floor
 * contact bounces it with some energy lost and a random spin kick, friction
 * slows it, and the tray walls stop it. For the last SETTLE_S seconds it eases
 * onto the chosen face. Impacts are returned so sound can play on each bounce.
 */
export function simulateDie(seed: number, value: number, duration = 1.5): DieTrack {
  const r = seededRandom(seed);
  let x = (r() - 0.5) * 60;
  let y = 60 + r() * 20; // starts near the near edge, as if shaken from the hand
  let z = 0;
  let vx = (r() - 0.5) * 260;
  let vy = -(620 + r() * 260); // thrown toward the far wall
  let vz = 620 + r() * 260; // and upward
  let rx = r() * 360;
  let ry = r() * 360;
  let rz = r() * 360;
  let wx = (r() < 0.5 ? -1 : 1) * (600 + r() * 500);
  let wy = (r() < 0.5 ? -1 : 1) * (600 + r() * 500);
  let wz = (r() < 0.5 ? -1 : 1) * (400 + r() * 400);

  const [tx, ty] = FACE_ROTATION[value] ?? [0, 0];
  const restX = (r() - 0.5) * 30;
  const restY = (r() - 0.5) * 30;
  const limit = HALF_TRAY - HALF_DIE;
  const dt = 1 / FPS;
  const settleStart = duration - SETTLE_S;
  const steps = Math.round(duration * FPS);

  const frames: DieFrame[] = [];
  const impacts: Impact[] = [];
  let captured: { x: number; y: number; z: number; rx: number; ry: number; rz: number } | null = null;

  for (let i = 0; i <= steps; i++) {
    const t = i * dt;

    if (t >= settleStart) {
      if (!captured) captured = { x, y, z, rx, ry, rz };
      const k = smooth((t - settleStart) / SETTLE_S);
      // Turn the nearest way to the target face, so the die never spins backward.
      const tX = tx + 360 * Math.round((captured.rx - tx) / 360);
      const tY = ty + 360 * Math.round((captured.ry - ty) / 360);
      const tZ = 360 * Math.round(captured.rz / 360);
      frames.push({
        t,
        x: captured.x + (restX - captured.x) * k,
        y: captured.y + (restY - captured.y) * k,
        z: captured.z * (1 - k),
        rx: captured.rx + (tX - captured.rx) * k,
        ry: captured.ry + (tY - captured.ry) * k,
        rz: captured.rz + (tZ - captured.rz) * k,
      });
      continue;
    }

    frames.push({ t, x, y, z, rx, ry, rz });

    // Height: gravity, then a bounce when the die reaches the floor.
    vz -= GRAVITY * dt;
    z += vz * dt;
    if (z <= 0) {
      z = 0;
      const speed = -vz;
      if (speed > 60) {
        impacts.push({ t, strength: Math.min(1, speed / 900) });
        vz = speed * RESTITUTION;
        vx *= 0.8;
        vy *= 0.8;
        wx = wx * 0.7 + (r() - 0.5) * 600;
        wy = wy * 0.7 + (r() - 0.5) * 600;
        wz = wz * 0.7 + (r() - 0.5) * 400;
      } else {
        vz = 0;
      }
    }

    // Sliding on the floor, and the tray walls.
    const grip = z > 0 ? 0.3 : 1.6;
    vx *= Math.exp(-grip * dt);
    vy *= Math.exp(-grip * dt);
    x += vx * dt;
    y += vy * dt;
    if (Math.abs(x) > limit) {
      x = Math.sign(x) * limit;
      vx = -vx * 0.5;
    }
    if (Math.abs(y) > limit) {
      y = Math.sign(y) * limit;
      vy = -vy * 0.5;
    }

    // Spin, which slows faster on the floor than in the air.
    const spinDamp = Math.exp(-(z > 0 ? 0.5 : 2.2) * dt);
    wx *= spinDamp;
    wy *= spinDamp;
    wz *= spinDamp;
    rx += wx * dt;
    ry += wy * dt;
    rz += wz * dt;
  }

  return { frames, impacts, duration };
}
