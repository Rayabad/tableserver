import type React from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { renderToStaticMarkup } from "react-dom/server";
import { TileFace } from "@/components/mahjong/tile";
import { atlasTexture, drawTileFace3D, ensureAtlas } from "@/components/mahjong/tile-face-3d";
import { PlayerAvatar, type Reaction } from "@/components/mahjong/avatar";
import { PortraitFace } from "@/components/mahjong/portrait-face";
import { RigPortrait } from "@/components/mahjong/rig-portrait";

/** Seats whose character is a rigged pack (see public/characters). The rest use the older painted portraits. */
const RIG_PACKS: Partial<Record<"north" | "west" | "east", string>> = { north: "/characters/arnold", east: "/characters/danny", west: "/characters/mendra" };
const SEAT_X = { west: -1, north: 0, east: 1, south: 0 } as const;
/** Where a character at seat `w` looks, as -1..1 sideways and down: at the discard pile, or at another player. */
function rigLook(w: "north" | "west" | "east", at: "pile" | "hand" | "north" | "west" | "east" | "south") {
  // Danny is drawn in profile already facing the table, so he only turns to face the viewer when he looks at you (south).
  if (w === "east" || w === "west") {
    if (at === "pile") return { x: -0.05, y: 0.3 };
    if (at === "hand") return { x: -0.05, y: 0.75 };
    if (at === "south") return { x: 0.9, y: 0.5 };
    return { x: -0.3, y: 0.1 };
  }
  if (at === "pile") return { x: -SEAT_X[w] * 0.6, y: 0.3 };
  if (at === "hand") return { x: 0, y: 0.8 };
  return { x: Math.sign(SEAT_X[at] - SEAT_X[w]) * 0.9, y: at === "south" ? 0.8 : 0.1 };
}
import type { ClientView, Seat, Tile } from "@/lib/mahjong/types";
import { HAND_SHIFT_X, HAND_SPACING, WALL_SCALE, discardSlot, handScale, WALL_STACKS, handAlong, wallTile, type WallSide } from "@/components/mahjong/table-coords";
import { chimeBreak, chimeCountEnd, chimeCountFloat, chimeCountHop, chimeCountLeap, chimeDealCast, chimeDealDone, chimeDealFly, chimeDealStand, chimeFlip, chimeFlower, chimeJoin, chimePixel, chimeReveal, chimeSwoosh, chimeThrow, chimeYourTurn } from "@/lib/mahjong/audio";
import { COUNT_HOP, COUNT_LEAP, COUNT_LEVITATE, bonusStackAt, breakPoint, buildCount, buildDeal, buildFlowers, laidSlot, standYawFor, type CountPlan, type DealSpec, type FlowerSpec } from "@/components/mahjong/deal-anim";

/** Shared clock for the deal: `t0` is when it began (three.js seconds); `done` once it is over. */
export type DealClock = { t0: number; on: boolean; done: boolean; round: number };

const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

// Soft glowing star used for the magic dust that follows every summoned tile.
let glowTexCache: THREE.Texture | null = null;
function glowTex(): THREE.Texture {
  if (glowTexCache) return glowTexCache;
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d")!;
  const rg = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  rg.addColorStop(0, "rgba(255,255,255,1)");
  rg.addColorStop(0.25, "rgba(255,236,160,.7)");
  rg.addColorStop(1, "rgba(255,200,120,0)");
  g.fillStyle = rg;
  g.fillRect(0, 0, 64, 64);
  g.strokeStyle = "rgba(255,255,255,.95)";
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(32, 2); g.lineTo(32, 62); g.moveTo(2, 32); g.lineTo(62, 32);
  g.stroke();
  glowTexCache = new THREE.CanvasTexture(c);
  return glowTexCache;
}
const SPARK_COLORS = ["#fff3b0", "#ffb7ec", "#a6e6ff", "#ffd36b", "#ffffff"];

// Gold summoning circle drawn once: rings, a star and rune dots.
let circleTexCache: THREE.Texture | null = null;
function circleTex(): THREE.Texture {
  if (circleTexCache) return circleTexCache;
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d")!;
  g.translate(128, 128);
  g.strokeStyle = "#ffe08a";
  g.shadowColor = "#ffb84d";
  g.shadowBlur = 8;
  g.lineWidth = 3;
  for (const r of [118, 100, 70]) { g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.stroke(); }
  g.lineWidth = 2;
  g.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (i * 4 * Math.PI) / 6 - Math.PI / 2;
    g[i ? "lineTo" : "moveTo"](Math.cos(a) * 100, Math.sin(a) * 100);
  }
  g.closePath(); g.stroke();
  g.fillStyle = "#fff3b0";
  for (let i = 0; i < 24; i++) {
    const a = (i * Math.PI * 2) / 24;
    g.beginPath(); g.arc(Math.cos(a) * 109, Math.sin(a) * 109, i % 2 ? 2.2 : 3.6, 0, Math.PI * 2); g.fill();
  }
  circleTexCache = new THREE.CanvasTexture(c);
  return circleTexCache;
}

function applyFlower(g: THREE.Group, f: FlowerSpec, el: number) {
  if (el < f.start) {
    g.visible = false;
    return;
  }
  g.visible = true;
  const u = Math.min(1, (el - f.start) / f.fly);
  const e = easeInOut(u);
  g.position.set(lerp(f.from[0], f.to[0], e), lerp(f.from[1], f.to[1], e) + Math.sin(Math.PI * u) * 1.6, lerp(f.from[2], f.to[2], e));
  g.rotation.set((1 - e) * (Math.PI / 2), lerp(f.fromYaw, f.toYaw, e), 0, "YXZ");
  g.scale.setScalar(lerp(f.fromScale, 1, e));
}

function dealElapsed(clk: DealClock, now: number): number {
  return clk.on ? now - clk.t0 : clk.done ? 1e9 : -1;
}

function applyDeal(g: THREE.Group, d: DealSpec, el: number) {
  if (el < d.start) {
    g.visible = false;
    return;
  }
  g.visible = true;
  let x: number, y: number, z: number, sc: number, rx = 0, yaw = d.yaw;
  if (el < d.standAt) {
    const u = Math.min(1, (el - d.start) / d.fly);
    const e = easeInOut(u);
    x = lerp(d.from[0], d.pile[0], e);
    z = lerp(d.from[2], d.pile[2], e);
    y = lerp(d.from[1], d.pile[1], e) + Math.sin(Math.PI * u) * 1.1;
    sc = lerp(d.fromScale, 1, e);
  } else {
    const u = Math.min(1, (el - d.standAt) / d.standDur);
    const e = easeInOut(u);
    x = lerp(d.pile[0], d.slot[0], e);
    z = lerp(d.pile[2], d.slot[2], e);
    y = lerp(d.pile[1], d.slot[1], e) + Math.sin(Math.PI * u) * 0.5;
    rx = e * (Math.PI / 2);
    yaw = lerp(d.yaw, d.standYaw, e);
    sc = lerp(1, d.scale, e);
  }
  g.position.set(x, y, z);
  g.rotation.set(rx, yaw, 0, "YXZ");
  g.scale.setScalar(sc);
}

/**
 * A 3D mahjong table in the browser (three.js through React Three Fiber).
 * Tiles are real 3D blocks whose faces are the same tile art as the 2D view.
 * Each opponent has a cartoon face above their seat. Your tiles are at the
 * front: tap one to select it, tap again to discard it (the same rules as the
 * flat view). The game logic is unchanged: this only draws the table.
 */

const TILE_W = 0.56;
const TILE_D = 0.77; // 0.56 x 0.77 is a 1 : 1.375 face
const TILE_H = 0.22; // chunky tiles: sage backing below, ivory face above
const TILE_GAP = 0.02; // thin gap between neighbouring tiles
const TILE_Y = TILE_H / 2;

// Seat positions on the table (world units). You are at the front (south).
const SEAT_POS: Record<"south" | "north" | "west" | "east", [number, number, number]> = {
  south: [0, 0, 4.6],
  north: [0, 0, -4.3],
  west: [-5.9, 0, 0],
  east: [5.9, 0, 0],
};
const SEAT_ROT: Record<"south" | "north" | "west" | "east", number> = {
  south: 0,
  north: Math.PI,
  west: Math.PI / 2,
  east: -Math.PI / 2,
};
const AVATAR_POS: Record<"south" | "north" | "west" | "east", [number, number, number]> = {
  south: [-6.6, 1.2, 4.6],
  north: [6.6, 1.2, -4.6],
  west: [-7.0, 1.2, 0],
  east: [7.0, 1.2, 0],
};

// Textures are cached by tile kind, so each face is only drawn once.
const texCache = new Map<string, THREE.Texture>();
let sideMat: THREE.MeshPhysicalMaterial | null = null;
let backMat: THREE.MeshPhysicalMaterial | null = null;
const GLOSS = { roughness: 0.28, metalness: 0.05, clearcoat: 0.35, clearcoatRoughness: 0.3 };

// Ivory body and the sage backing band, both glossy so the edges catch the table light.
function getSideMat(): THREE.MeshPhysicalMaterial {
  if (!sideMat) sideMat = new THREE.MeshPhysicalMaterial({ color: "#f6efe0", ...GLOSS });
  return sideMat;
}

function getBackMat(): THREE.MeshPhysicalMaterial {
  if (!backMat) backMat = new THREE.MeshPhysicalMaterial({ color: "#3f7352", ...GLOSS });
  return backMat;
}

function tileTexture(kind: string | null): THREE.Texture {
  const key = kind ?? "back";
  const hit = texCache.get(key);
  if (hit) return hit;

  // Faces come from the sprite sheet once it has loaded; the Canvas drawing below is the fallback.
  if (kind) {
    const fromAtlas = atlasTexture(kind);
    if (fromAtlas) {
      texCache.set(key, fromAtlas);
      return fromAtlas;
    }
  }

  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 732;
  const ctx = canvas.getContext("2d");
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8; // keeps the faces crisp at the low angles of the table view
  texCache.set(key, tex);

  if (!kind) {
    // Back of a tile: sage green with a darker green frame, as on the real set.
    if (ctx) {
      ctx.fillStyle = "#5e9b5e";
      ctx.fillRect(0, 0, 512, 732);
      ctx.strokeStyle = "#3f7a45";
      ctx.lineWidth = 32;
      ctx.strokeRect(44, 44, 424, 644);
    }
    return tex;
  }

  // Bold 3D faces drawn on the canvas; flowers and seasons fall back to the shared SVG.
  if (ctx && drawTileFace3D(ctx, kind)) {
    tex.needsUpdate = true;
    return tex;
  }
  // Draw the same SVG the flat view uses, onto the canvas.
  const markup = renderToStaticMarkup(
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 70 100" width="512" height="732">
      <rect width="70" height="100" rx="6" fill="#f7f0de" />
      <TileFace kind={kind} />
    </svg>,
  );
  const img = new Image();
  img.onload = () => {
    ctx?.drawImage(img, 0, 0, 512, 732);
    tex.needsUpdate = true;
  };
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup)}`;
  return tex;
}

/** World offset (x, z) of a point `d` along a rack that is turned by `rot` around the y axis. */
function rackOffset(rot: number, d: number): [number, number, number] {
  return [d * Math.cos(rot), 0, -d * Math.sin(rot)];
}

// Soft-cornered slab, shared between tiles with the same height. Radius is capped by the slab's own height.
const slabCache = new Map<number, RoundedBoxGeometry>();
function tileSlab(height: number): RoundedBoxGeometry {
  const key = Math.round(height * 1000);
  let g = slabCache.get(key);
  if (!g) {
    g = new RoundedBoxGeometry(TILE_W - TILE_GAP, height, TILE_D - TILE_GAP, 3, Math.min(0.045, height / 2 - 0.002));
    slabCache.set(key, g);
  }
  return g;
}

// How far below its resting height a rising tile starts: its top is under the felt.
const RISE_DEPTH = 0.7;
// The walls come up one side after another, stack by stack, each tile in under a second.
const RISE_SIDE_GAP = 0.5;
const RISE_STACK_GAP = 0.06;
const RISE_DUR = 0.7;
export const RISE_TOTAL_MS = (3 * RISE_SIDE_GAP + 16 * RISE_STACK_GAP + 0.05 + RISE_DUR) * 1000 + 250;

function Tile3D({
  kind,
  faceUp,
  position,
  rotation = 0,
  lift = false,
  onPick,
  wall = false,
  scale = 1,
  rise,
  upright = false,
  deal,
  dealClock,
  hideAt,
  flower,
  flowerClock,
  flowerHideAt,
  onHover,
  peekKind,
}: {
  kind: string | null;
  /** X-ray: the tile stays face down, but hovering it shows what it is in the magnifier. */
  peekKind?: string | null;
  faceUp: boolean;
  position: [number, number, number];
  rotation?: number;
  lift?: boolean;
  onPick?: () => void;
  wall?: boolean;
  scale?: number;
  /** Comes up through the felt from below the table: starts after `delay` seconds and takes `dur`. */
  rise?: { delay: number; dur: number };
  /** Stands on its long edge with its face toward the owner (a rack tile). */
  upright?: boolean;
  /** Part of the deal: flies from the wall to a pile, then is waved upright into the rack. */
  deal?: DealSpec;
  dealClock?: React.MutableRefObject<DealClock>;
  /** A wall tile that the deal takes at this many seconds. */
  hideAt?: number;
  /** A flower that flies out of a rack and lies flat at the player's left. */
  flower?: FlowerSpec;
  flowerClock?: React.MutableRefObject<DealClock>;
  /** A bonus-wall tile that is called away at this many seconds on the flower clock. */
  flowerHideAt?: number;
  /** Pointer over this tile (kind + screen position), or off it (null): drives the magnifier. */
  onHover?: (kind: string | null, x: number, y: number) => void;
}) {
  // Wall tiles show more cream body beneath the green backing than hand tiles do.
  const hoverKind = faceUp ? kind : peekKind ?? null;
  const backRatio = wall ? 0.2 : 0.35;
  const bodyRatio = 1 - backRatio;
  const group = useRef<THREE.Group>(null);
  // The face art is drawn after render (not during it), so React is never rendering two trees at once.
  const [topTex, setTopTex] = useState<THREE.Texture | null>(null);
  // A dealt tile turns to show its face only once it stands up.
  const [revealed, setRevealed] = useState(!deal);
  useEffect(() => {
    let alive = true;
    // Wait for the sheet to load (or fail) before choosing the face.
    ensureAtlas().then(() => {
      if (alive) setTopTex(tileTexture(faceUp && revealed && kind ? kind : null));
    });
    return () => {
      alive = false;
    };
  }, [kind, faceUp, revealed]);
  const euler = useMemo(() => new THREE.Euler(upright ? Math.PI / 2 : 0, rotation, 0, "YXZ"), [upright, rotation]);
  const taken = useRef(false);
  const sparks = useRef<THREE.Group>(null);
  const topMat = useMemo(
    () => (topTex ? new THREE.MeshPhysicalMaterial({ map: topTex, ...GLOSS }) : getSideMat()),
    [topTex],
  );
  const sides = getSideMat();
  const back = getBackMat();

  // Selected tiles rise a little: ease toward the target height each frame.
  const dealSnd = useRef({ fly: false, stand: false });
  const born = useRef<number | null>(null);
  const risen = useRef(!rise);
  useFrame((state) => {
    const g = group.current;
    if (!g) return;
    if (deal && dealClock) {
      const el = dealElapsed(dealClock.current, state.clock.elapsedTime);
      applyDeal(g, deal, el);
      if (deal.vanishAt !== undefined && flowerClock && dealElapsed(flowerClock.current, state.clock.elapsedTime) >= deal.vanishAt) {
        g.visible = false;
      }
      if (el >= deal.start && !dealSnd.current.fly) { dealSnd.current.fly = true; chimeDealFly(); }
      if (el >= deal.standAt && !dealSnd.current.stand) { dealSnd.current.stand = true; chimeDealStand(); }
      const sp = sparks.current;
      if (sp) {
        const flying = el >= deal.start && el < deal.start + deal.fly + 0.3;
        const standing = el >= deal.standAt && el < deal.standAt + deal.standDur + 0.3;
        sp.visible = flying || standing;
        if (sp.visible) {
          sp.children.forEach((c, i) => {
            const k = 0.55 + 0.45 * Math.sin(el * 14 + i * 1.7);
            c.scale.setScalar(0.18 + 0.32 * k);
            ((c as THREE.Sprite).material as THREE.SpriteMaterial).opacity = Math.max(0, k);
          });
        }
      }
      if (!revealed && el >= deal.revealAt) { setRevealed(true); chimeFlip(); }
      return;
    }
    if (flower && flowerClock) {
      const el = dealElapsed(flowerClock.current, state.clock.elapsedTime);
      applyFlower(g, flower, el);
      if (el >= flower.start && !dealSnd.current.fly) { dealSnd.current.fly = true; chimeFlower(); }
      const sp = sparks.current;
      if (sp) {
        sp.visible = el >= flower.start && el < flower.start + flower.fly + 0.3;
        if (sp.visible) {
          sp.children.forEach((c, i) => {
            const k = 0.55 + 0.45 * Math.sin(el * 14 + i * 1.7);
            c.scale.setScalar(0.18 + 0.32 * k);
            ((c as THREE.Sprite).material as THREE.SpriteMaterial).opacity = Math.max(0, k);
          });
        }
      }
      return;
    }
    if (flowerHideAt !== undefined && flowerClock) {
      if (dealElapsed(flowerClock.current, state.clock.elapsedTime) >= flowerHideAt) taken.current = true;
    }
    if (hideAt !== undefined && dealClock) {
      if (dealElapsed(dealClock.current, state.clock.elapsedTime) >= hideAt) taken.current = true;
    }
    if (taken.current) {
      g.visible = false;
      return;
    }
    if (!risen.current && rise) {
      if (born.current == null) born.current = state.clock.elapsedTime;
      const t = Math.min(1, Math.max(0, (state.clock.elapsedTime - born.current - rise.delay) / rise.dur));
      const ease = 1 - Math.pow(1 - t, 3);
      g.visible = t > 0;
      g.position.y = position[1] - RISE_DEPTH * (1 - ease);
      if (t >= 1) risen.current = true;
      return;
    }
    const target = position[1] + (lift ? 0.45 : 0);
    g.position.y += (target - g.position.y) * 0.25;
  });

  return (
    <group
      ref={group}
      position={[position[0], rise ? position[1] - RISE_DEPTH : position[1], position[2]]}
      visible={!rise && !deal && !flower}
      rotation={euler}
      scale={scale}
      onPointerOver={
        onHover && hoverKind
          ? (e) => {
              e.stopPropagation();
              onHover(hoverKind, e.nativeEvent.clientX, e.nativeEvent.clientY);
            }
          : undefined
      }
      onPointerMove={
        onHover && hoverKind
          ? (e) => {
              e.stopPropagation();
              onHover(hoverKind, e.nativeEvent.clientX, e.nativeEvent.clientY);
            }
          : undefined
      }
      onPointerOut={onHover && hoverKind ? () => onHover(null, 0, 0) : undefined}
    >
      {deal || flower ? (
        <group ref={sparks} visible={false}>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <sprite key={i} position={[((i % 3) - 1) * 0.28, 0.12 + (i % 2) * 0.22, (i < 3 ? -1 : 1) * 0.3]}>
              <spriteMaterial map={glowTex()} color={SPARK_COLORS[i % SPARK_COLORS.length]} blending={THREE.AdditiveBlending} transparent depthWrite={false} />
            </sprite>
          ))}
        </group>
      ) : null}
      <mesh
        position={[0, -TILE_H / 2 + (TILE_H * backRatio) / 2, 0]}
        castShadow
        receiveShadow
        onClick={(e) => {
          if (!onPick) return;
          e.stopPropagation();
          onPick();
        }}
        material={back}
      >
        {/* Sage backing: the lower slice of the thickness */}
        <primitive object={tileSlab(TILE_H * backRatio)} attach="geometry" />
      </mesh>
      <mesh
        position={[0, TILE_H / 2 - (TILE_H * bodyRatio) / 2, 0]}
        castShadow
        receiveShadow
        onClick={(e) => {
          if (!onPick) return;
          e.stopPropagation();
          onPick();
        }}
        material={[sides, sides, topMat, sides, sides, sides]}
      >
        {/* Ivory body with the face on top */}
        <primitive object={tileSlab(TILE_H * bodyRatio)} attach="geometry" />
      </mesh>
    </group>
  );
}

/** Starts the deal clock on the first frame of the deal and marks it done when it ends. */
function DealClockSync({ clock, dealing }: { clock: React.MutableRefObject<DealClock>; dealing: boolean }) {
  useFrame((state) => {
    const c = clock.current;
    if (dealing && !c.on && !c.done) {
      c.on = true;
      c.t0 = state.clock.elapsedTime;
    } else if (!dealing && c.on) {
      c.on = false;
      c.done = true;
      chimeDealDone();
    }
  });
  return null;
}

/** The magic counter: the dice sum floats over the roller, leaps onto the wall and hops stack by stack to the break. */
function CountOrb({ plan }: { plan: CountPlan }) {
  const group = useRef<THREE.Group>(null);
  const orb = useRef<THREE.Sprite>(null);
  const trail = useRef<THREE.Group>(null);
  const t0 = useRef<number | null>(null);
  const hist = useRef<THREE.Vector3[]>([]);
  const [label, setLabel] = useState<string>(String(plan.total));
  const lastLabel = useRef(label);
  const leapSnd = useRef(false);
  useFrame((state) => {
    const g = group.current;
    if (!g) return;
    if (t0.current == null) t0.current = state.clock.elapsedTime;
    const el = state.clock.elapsedTime - t0.current;
    const { home, path } = plan;
    let x = home[0], y = home[1], z = home[2], text = String(plan.total), pulse = 1;
    if (el < COUNT_LEVITATE) {
      y += Math.sin(el * 4) * 0.18 + el * 0.15;
      pulse = 1 + 0.1 * Math.sin(el * 9);
    } else {
      const e = el - COUNT_LEVITATE;
      const from0: [number, number, number] = [home[0], home[1] + 0.15 * COUNT_LEVITATE, home[2]];
      if (e < COUNT_LEAP) {
        const u = easeInOut(e / COUNT_LEAP);
        x = lerp(from0[0], path[0][0], u); z = lerp(from0[2], path[0][2], u);
        y = lerp(from0[1], path[0][1], u) + Math.sin(Math.PI * u) * 2.2;
        text = String(plan.total);
      } else {
        const h = (e - COUNT_LEAP) / COUNT_HOP;
        const k = Math.floor(h);
        if (k < path.length - 1) {
          const u = h - k;
          const a = path[k], b = path[k + 1];
          x = lerp(a[0], b[0], u); z = lerp(a[2], b[2], u);
          y = lerp(a[1], b[1], u) + Math.sin(Math.PI * u) * 0.9;
          text = String(k + 1);
          pulse = 1 + 0.35 * Math.max(0, 1 - u * 4);
        } else {
          const last = path[path.length - 1];
          x = last[0]; y = last[1] + 0.12 * Math.sin(el * 7); z = last[2];
          text = "✦";
          pulse = 1.5 + 0.25 * Math.sin(el * 8);
        }
      }
    }
    g.position.set(x, y, z);
    if (orb.current) orb.current.scale.setScalar(1.3 * pulse);
    // A short comet tail made of the counter's earlier positions.
    hist.current.unshift(new THREE.Vector3(x, y, z));
    hist.current.length = Math.min(hist.current.length, 16);
    trail.current?.children.forEach((c, i) => {
      const hp = hist.current[Math.min(hist.current.length - 1, (i + 1) * 3)];
      if (hp) c.position.set(hp.x - x, hp.y - y, hp.z - z);
      c.scale.setScalar(0.5 - i * 0.07);
    });
    if (text !== lastLabel.current) {
      lastLabel.current = text;
      setLabel(text);
      if (text === "✦") chimeCountEnd();
      else if (text !== String(plan.total) || el > COUNT_LEVITATE + COUNT_LEAP) chimeCountHop(parseInt(text, 10) || 1);
    }
    if (el >= COUNT_LEVITATE && !leapSnd.current) { leapSnd.current = true; chimeCountLeap(); }
  });
  useEffect(() => { chimeCountFloat(); }, []);
  return (
    <group ref={group} position={plan.home}>
      <sprite ref={orb}>
        <spriteMaterial map={glowTex()} color="#ffe9a0" blending={THREE.AdditiveBlending} transparent depthWrite={false} depthTest={false} />
      </sprite>
      <group ref={trail}>
        {[0, 1, 2, 3, 4].map((i) => (
          <sprite key={i}>
            <spriteMaterial map={glowTex()} color={SPARK_COLORS[i % 4]} blending={THREE.AdditiveBlending} transparent opacity={0.7 - i * 0.1} depthWrite={false} depthTest={false} />
          </sprite>
        ))}
      </group>
      <Html center distanceFactor={9} zIndexRange={[20, 10]} style={{ pointerEvents: "none" }}>
        <div className="count-orb-label">{label}</div>
      </Html>
    </group>
  );
}

/** The flower-wall marker: a glowing pink-gold gem that always sits on the next stack the flower pick comes from. */
function FlowerMarker({
  positions,
  times,
  finalConsumed,
  ready,
  clock,
}: {
  positions: [number, number, number][];
  times: number[];
  finalConsumed: number;
  ready: boolean;
  clock: React.MutableRefObject<DealClock>;
}) {
  const g = useRef<THREE.Group>(null);
  const gem = useRef<THREE.Mesh>(null);
  useFrame((state) => {
    const grp = g.current;
    if (!grp || !positions.length) return;
    const c = clock.current;
    let n = 0;
    if (c.on) {
      const el = state.clock.elapsedTime - c.t0;
      n = times.filter((t) => t <= el).length;
    } else if (ready || c.done) {
      n = finalConsumed;
    }
    const target = positions[Math.min(n, positions.length - 1)];
    grp.position.x += (target[0] - grp.position.x) * 0.2;
    grp.position.z += (target[2] - grp.position.z) * 0.2;
    grp.position.y = target[1] + 0.75 + Math.sin(state.clock.elapsedTime * 3) * 0.1;
    if (gem.current) gem.current.rotation.y = state.clock.elapsedTime * 2;
  });
  return (
    <group ref={g} position={positions[0] ?? [0, 1, 0]}>
      <sprite scale={[1.3, 1.3, 1]}>
        <spriteMaterial map={glowTex()} color="#ffb7ec" blending={THREE.AdditiveBlending} transparent depthWrite={false} depthTest={false} />
      </sprite>
      <mesh ref={gem}>
        <octahedronGeometry args={[0.26]} />
        <meshBasicMaterial color="#ff7fd0" />
      </mesh>
      <mesh position={[0, -0.45, 0]}>
        <cylinderGeometry args={[0.025, 0.025, 0.9, 8]} />
        <meshBasicMaterial color="#ffb7ec" transparent opacity={0.5} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
    </group>
  );
}

/** A house player's discard: the tile lifts from their rack, shows its face glowing in the air, then settles flat on the table. */
const THROW_RISE = 0.6;
const THROW_HOLD = 1.0;
const THROW_FALL = 0.55;
const JOIN_FLY = 0.8;
const DRAW_RISE = 1.4;
const DRAW_HOLD = 6.2; // 0.4 s turn over + 5 s of feeling out the face + a short look; a click ends it sooner
const DRAW_INTO = 0.9;
/** Your draw: the tile leaves the wall face down, turns over high above the table, shows itself for three seconds, then slides to your rack. */
function DrawFly({ kind, from, onDone }: { kind: string; from: [number, number, number]; onDone: () => void }) {
  const g = useRef<THREE.Group>(null);
  const back = useRef<THREE.Group>(null);
  const face = useRef<THREE.Group>(null);
  const glow = useRef<THREE.Sprite>(null);
  const t0 = useRef<number | null>(null);
  const done = useRef(false);
  const hover: [number, number, number] = [0, 2.5, 1.0];
  useEffect(() => { chimeSwoosh(); }, []);
  // The face is felt out "pixel by pixel": a sage mask lies over the face and is cleared cell by cell, like a
  // fingertip reading the grooves of a tile, with the freshest cells glowing gold.
  const reveal = useMemo(() => {
    const CW = 24, CH = 34;
    const canvas = document.createElement("canvas");
    canvas.width = CW;
    canvas.height = CH;
    const c2 = canvas.getContext("2d")!;
    const paintMask = () => {
      c2.clearRect(0, 0, CW, CH);
      c2.fillStyle = "#5e9b5e";
      c2.fillRect(0, 0, CW, CH);
      c2.fillStyle = "#4d8a50";
      for (let y = 1; y < CH; y += 2) c2.fillRect(0, y, CW, 1);
    };
    paintMask();
    const tex = new THREE.CanvasTexture(canvas);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;
    tex.colorSpace = THREE.SRGBColorSpace;
    const order = Array.from({ length: CW * CH }, (_, i) => ({ i, k: Math.floor(i / CW) + Math.random() * 9 }))
      .sort((a, b) => a.k - b.k)
      .map((o) => o.i);
    return { CW, CH, c2, tex, order, done: 0, mat: null as THREE.MeshBasicMaterial | null };
  }, []);
  const maskMesh = useRef<THREE.Mesh>(null);
  const holdEnd = useRef(DRAW_RISE + DRAW_HOLD);
  const skipped = useRef(false);
  const clockNow = useRef(0);
  // A click anywhere shows the whole face at once and drops the tile into your hand.
  useEffect(() => {
    const skip = () => { skipped.current = true; };
    window.addEventListener("pointerdown", skip, true);
    return () => window.removeEventListener("pointerdown", skip, true);
  }, []);
  const to: [number, number, number] = [SEAT_POS.south[0], 0.9, SEAT_POS.south[2] + 1.6];
  useFrame((state) => {
    const grp = g.current;
    if (!grp || done.current) return;
    if (t0.current == null) t0.current = state.clock.elapsedTime;
    const el = state.clock.elapsedTime - t0.current;
    clockNow.current = el;
    if (skipped.current && el >= DRAW_RISE && holdEnd.current > el + 0.5) {
      // show the finished face for a heartbeat, then drop into the hand
      holdEnd.current = el + 0.5;
      reveal.done = reveal.order.length;
      reveal.c2.clearRect(0, 0, reveal.CW, reveal.CH);
      reveal.tex.needsUpdate = true;
      chimeReveal();
    }
    const clamp = (u: number) => Math.min(1, Math.max(0, u));
    let pos: [number, number, number];
    let tilt: number;
    let sc: number;
    let glowOn: number;
    let flip = 1;
    let showFace = true;
    if (el < DRAW_RISE) {
      const u = clamp(el / DRAW_RISE);
      const k = 1 - Math.pow(1 - u, 3);
      pos = [
        from[0] + (hover[0] - from[0]) * k,
        from[1] + (hover[1] - from[1]) * k + Math.sin(Math.PI * k) * 0.7,
        from[2] + (hover[2] - from[2]) * k,
      ];
      tilt = 0.95 * k;
      sc = 1 + 1.1 * k;
      glowOn = k * 0.8;
      showFace = false; // it rises face down
    } else if (el < holdEnd.current) {
      const h = el - DRAW_RISE;
      const fu = clamp(h / 0.4);
      flip = Math.max(0.06, Math.abs(Math.cos(Math.PI * fu))); // turns over, the face still hidden under the mask
      showFace = fu > 0.5;
      const p = clamp((h - 0.45) / 5.0);
      const target = Math.floor(p * reveal.order.length);
      if (target > reveal.done) {
        const { c2, CW, CH, order } = reveal;
        for (let n = reveal.done; n < target; n++) {
          const idx = order[n], cx = idx % CW, cy = Math.floor(idx / CW);
          c2.clearRect(cx, cy, 1, 1);
          c2.fillStyle = "rgba(255,226,138,0.85)";
          c2.fillRect(cx, cy, 1, 1);
          const old = n - 60;
          if (old >= 0) c2.clearRect(order[old] % CW, Math.floor(order[old] / CW), 1, 1);
        }
        reveal.done = target;
        void CH;
        reveal.tex.needsUpdate = true;
        chimePixel(p);
        if (target >= order.length) {
          c2.clearRect(0, 0, CW, CH);
          reveal.tex.needsUpdate = true;
          chimeReveal();
        }
      }
      if (maskMesh.current) maskMesh.current.visible = reveal.done < reveal.order.length;
      pos = [hover[0] + Math.sin(h * 1.3) * 0.12, hover[1] + Math.sin(h * 2.6) * 0.1, hover[2]];
      tilt = 0.95;
      sc = 2.1;
      glowOn = 0.8 + 0.2 * Math.sin(h * 7);
    } else {
      const u = clamp((el - holdEnd.current) / DRAW_INTO);
      const k = u * u * (3 - 2 * u);
      pos = [hover[0] + (to[0] - hover[0]) * k, hover[1] + (to[1] - hover[1]) * k, hover[2] + (to[2] - hover[2]) * k];
      tilt = 0.95 * (1 - k * 0.5);
      sc = 2.1 - 1.0 * k;
      glowOn = 1 - k;
      if (u >= 1) {
        done.current = true;
        onDone();
      }
    }
    grp.position.set(pos[0], pos[1], pos[2]);
    grp.rotation.set(tilt, 0, 0);
    grp.scale.set(sc * flip, sc, sc);
    if (back.current) back.current.visible = !showFace;
    if (face.current) face.current.visible = showFace;
    if (glow.current) {
      glow.current.scale.setScalar(1.2 + 1.6 * glowOn);
      (glow.current.material as THREE.SpriteMaterial).opacity = 0.5 * glowOn;
    }
  });
  return (
    <group ref={g} position={[from[0], from[1], from[2]]}>
      <group ref={back}>
        <Tile3D kind={kind} faceUp={false} position={[0, 0, 0]} rotation={0} />
      </group>
      <group ref={face} visible={false}>
        <Tile3D kind={kind} faceUp position={[0, 0, 0]} rotation={0} />
        <mesh ref={maskMesh} position={[0, TILE_H / 2 + 0.006, 0]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={4}>
          <planeGeometry args={[TILE_W - 0.05, TILE_D - 0.05]} />
          <meshBasicMaterial map={reveal.tex} transparent depthWrite={false} toneMapped={false} />
        </mesh>
      </group>
      <sprite ref={glow} position={[0, -0.5, 0]} renderOrder={-1}>
        <spriteMaterial map={glowTex()} color="#ffe28a" blending={THREE.AdditiveBlending} transparent depthWrite={false} depthTest />
      </sprite>
    </group>
  );
}

function DiscardThrow({
  kind,
  from,
  to,
  wait,
  joinTo,
  onJoined,
  onDone,
}: {
  kind: string;
  from: [number, number, number];
  to: [number, number, number];
  /** True while you still have a Pong, Chow, Kang or Mahjong to decide: the tile stays hovering. */
  wait: boolean;
  /** Where the tile goes if somebody claimed it (their new set), else null and it lands on the pile. */
  joinTo: [number, number, number] | null;
  onJoined: (at: [number, number, number]) => void;
  onDone: () => void;
}) {
  useEffect(() => { chimeThrow(); }, []);
  const g = useRef<THREE.Group>(null);
  const glow = useRef<THREE.Sprite>(null);
  const t0 = useRef<number | null>(null);
  const tEnd = useRef<number | null>(null);
  const done = useRef(false);
  const waitRef = useRef(wait);
  waitRef.current = wait;
  const joinRef = useRef(joinTo);
  joinRef.current = joinTo;
  const hover: [number, number, number] = [from[0] * 0.3 + to[0] * 0.2, 2.1, from[2] * 0.3 + to[2] * 0.2 + 0.3];
  useFrame((state) => {
    const grp = g.current;
    if (!grp || done.current) return;
    if (t0.current == null) t0.current = state.clock.elapsedTime;
    const el = state.clock.elapsedTime - t0.current;
    const ease = (u: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, u)), 3);
    let pos: [number, number, number];
    let tilt: number;
    let sc: number;
    let glowOn: number;
    if (el < THROW_RISE) {
      const k = ease(el / THROW_RISE);
      pos = [from[0] + (hover[0] - from[0]) * k, from[1] + 0.5 + (hover[1] - from[1] - 0.5) * k, from[2] + (hover[2] - from[2]) * k];
      tilt = 1.0 * k;
      sc = 1 + 1.3 * k;
      glowOn = k;
    } else if (tEnd.current == null && (waitRef.current || el < THROW_RISE + THROW_HOLD)) {
      // Hovering: it stays here, glowing, for as long as you are deciding.
      const h = el - THROW_RISE;
      pos = [hover[0], hover[1] + Math.sin(h * 5) * 0.06, hover[2]];
      tilt = 1.0;
      sc = 2.3;
      glowOn = 0.75 + 0.25 * Math.sin(h * 9);
    } else {
      if (tEnd.current == null) tEnd.current = el;
      const goal = joinRef.current;
      const u = (el - tEnd.current) / (goal ? JOIN_FLY : THROW_FALL);
      const k = u * u * (3 - 2 * u);
      const dest = goal ?? to;
      const arc = goal ? Math.sin(Math.min(1, u) * Math.PI) * 0.9 : 0;
      pos = [hover[0] + (dest[0] - hover[0]) * k, hover[1] + (dest[1] - hover[1]) * k + arc, hover[2] + (dest[2] - hover[2]) * k];
      tilt = 1.0 * (1 - k);
      sc = 2.3 - 1.3 * k;
      glowOn = goal ? 1 : 1 - k;
      if (u >= 1) {
        done.current = true;
        if (goal) onJoined(goal);
        onDone();
      }
    }
    grp.position.set(pos[0], pos[1], pos[2]);
    grp.rotation.set(tilt, 0, 0);
    grp.scale.setScalar(sc);
    if (glow.current) {
      glow.current.scale.setScalar(1.2 + 1.4 * glowOn);
      (glow.current.material as THREE.SpriteMaterial).opacity = 0.5 * glowOn;
    }
  });
  return (
    <group ref={g} position={[from[0], from[1] + 0.5, from[2]]}>
      <Tile3D kind={kind} faceUp position={[0, 0, 0]} rotation={0} />
      <sprite ref={glow} position={[0, -0.5, 0]} renderOrder={-1}>
        <spriteMaterial map={glowTex()} color="#ffe28a" blending={THREE.AdditiveBlending} transparent depthWrite={false} depthTest />
      </sprite>
    </group>
  );
}

/** A gold celebration where a claimed tile joins its set: sparks fly out, rise, and fade. */
function JoinCelebration({ at, onDone }: { at: [number, number, number]; onDone: () => void }) {
  const N = 22;
  const parts = useMemo(
    () =>
      Array.from({ length: N }, (_, i) => {
        const a = (i / N) * Math.PI * 2 + Math.random() * 0.4;
        const sp = 1.2 + Math.random() * 1.6;
        return { vx: Math.cos(a) * sp, vz: Math.sin(a) * sp * 0.7, vy: 1.6 + Math.random() * 1.8, size: 0.25 + Math.random() * 0.3, hue: i % 3 };
      }),
    [],
  );
  useEffect(() => { chimeJoin(); }, []);
  const refs = useRef<(THREE.Sprite | null)[]>([]);
  const ring = useRef<THREE.Mesh>(null);
  const t0 = useRef<number | null>(null);
  const done = useRef(false);
  useFrame((state) => {
    if (done.current) return;
    if (t0.current == null) t0.current = state.clock.elapsedTime;
    const t = state.clock.elapsedTime - t0.current;
    const life = 1.3;
    parts.forEach((p, i) => {
      const sp = refs.current[i];
      if (!sp) return;
      sp.position.set(p.vx * t * 0.6, p.vy * t - 2.4 * t * t, p.vz * t * 0.6);
      const f = Math.max(0, 1 - t / life);
      sp.scale.setScalar(p.size * (0.6 + f));
      (sp.material as THREE.SpriteMaterial).opacity = f;
    });
    if (ring.current) {
      const r = 0.3 + t * 2.2;
      ring.current.scale.set(r, r, r);
      (ring.current.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.9 - t / 0.9);
    }
    if (t > life) {
      done.current = true;
      onDone();
    }
  });
  const colors = ["#ffe28a", "#fff6c9", "#ff9fd0"];
  return (
    <group position={at}>
      <mesh ref={ring} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.85, 1, 40]} />
        <meshBasicMaterial color="#ffd36a" transparent opacity={0.9} depthWrite={false} blending={THREE.AdditiveBlending} />
      </mesh>
      {parts.map((p, i) => (
        <sprite key={i} ref={(el) => void (refs.current[i] = el)}>
          <spriteMaterial map={glowTex()} color={colors[p.hue]} blending={THREE.AdditiveBlending} transparent depthWrite={false} depthTest={false} />
        </sprite>
      ))}
    </group>
  );
}

/** The break: a gold bar laid across the top of the wall where the draw wall begins, with a bobbing arrow and a small label. */
function BreakMarker({ pos, dir }: { pos: [number, number, number]; dir: [number, number, number] }) {
  const arrow = useRef<THREE.Group>(null);
  useEffect(() => { chimeBreak(); }, []);
  useFrame((state) => {
    if (arrow.current) arrow.current.position.y = 1.0 + Math.sin(state.clock.elapsedTime * 2.6) * 0.1;
  });
  const yaw = Math.atan2(dir[0], dir[2]);
  return (
    <group position={[pos[0], pos[1], pos[2]]} rotation={[0, yaw, 0]}>
      <mesh position={[0, 0.16, 0]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={3}>
        <planeGeometry args={[1.0, 0.13]} />
        <meshBasicMaterial color="#ffd36a" transparent opacity={0.95} depthTest={false} depthWrite={false} side={THREE.DoubleSide} toneMapped={false} />
      </mesh>
      <group ref={arrow} position={[0, 1.0, 0]}>
        <sprite scale={[1.5, 1.5, 1]}>
          <spriteMaterial map={glowTex()} color="#ffd36a" blending={THREE.AdditiveBlending} transparent depthWrite={false} depthTest={false} />
        </sprite>
        <mesh rotation={[Math.PI, 0, 0]} renderOrder={4}>
          <coneGeometry args={[0.26, 0.55, 4]} />
          <meshBasicMaterial color="#ffcf4d" toneMapped={false} depthTest={false} />
        </mesh>
      </group>
    </group>
  );
}

/** A spinning gold summoning circle on the felt where each pile is about to be called. */
function MagicCircle({ at, center, clock }: { at: number; center: [number, number, number]; clock: React.MutableRefObject<DealClock> }) {
  const mesh = useRef<THREE.Mesh>(null);
  const cast = useRef(false);
  useFrame((state) => {
    const m = mesh.current;
    if (!m) return;
    const el = dealElapsed(clock.current, state.clock.elapsedTime);
    const u = (el - (at - 0.3)) / 2.4;
    if (u > 0 && !cast.current) { cast.current = true; chimeDealCast(); }
    const on = u > 0 && u < 1;
    m.visible = on;
    if (!on) return;
    (m.material as THREE.MeshBasicMaterial).opacity = Math.sin(Math.PI * u) * 0.95;
    m.scale.setScalar(0.7 + 0.5 * Math.sin(Math.min(1, u * 1.6) * Math.PI * 0.5));
    m.rotation.set(-Math.PI / 2, 0, el * 1.6);
    m.position.y = 0.09;
  });
  return (
    <mesh ref={mesh} position={center} rotation={[-Math.PI / 2, 0, 0]} visible={false} renderOrder={2}>
      <planeGeometry args={[3.1, 3.1]} />
      <meshBasicMaterial map={circleTex()} transparent depthWrite={false} depthTest={false} side={THREE.DoubleSide} toneMapped={false} blending={THREE.AdditiveBlending} />
    </mesh>
  );
}

function Table() {
  return (
    <group>
      {/* Clean wooden frame: a warm rim with a lighter top edge */}
      <mesh position={[0, -0.26, 0]} receiveShadow>
        <boxGeometry args={[16.4, 0.46, 12.4]} />
        <meshStandardMaterial color="#7a4b2a" roughness={0.55} />
      </mesh>
      <mesh position={[0, -0.02, 0]}>
        <boxGeometry args={[16.1, 0.08, 12.1]} />
        <meshStandardMaterial color="#9a6236" roughness={0.45} />
      </mesh>
      {/* Felt: one even green, no pattern */}
      <mesh position={[0, 0.03, 0]} receiveShadow>
        <boxGeometry args={[15, 0.06, 11]} />
        <meshStandardMaterial color="#2a7458" roughness={0.9} />
      </mesh>
    </group>
  );
}

/** Sets the camera distance so the whole table fits, in portrait and landscape. */
const REF_DIST = 12.9; // camera distance of the reference layout (about a 1500px-wide window)
function FitCamera() {
  const { camera, size, gl } = useThree();
  useFrame(() => {
    const aspect = size.width / Math.max(1, size.height);
    const fovRad = ((camera as THREE.PerspectiveCamera).fov * Math.PI) / 180;
    const needWidth = 18;
    const distW = needWidth / (2 * Math.tan(fovRad / 2) * aspect);
    // Never zoom in past the reference view, so the table (and the hand against its front frame) keeps one size on wide windows.
    const d = Math.max(REF_DIST, distW);
    const target = new THREE.Vector3(0, 0, 0.4);
    const pos = new THREE.Vector3(0, d * 0.52, d * 0.86).add(target);
    if (camera.position.distanceTo(pos) > 0.01) {
      camera.position.copy(pos);
      camera.lookAt(target);
    }
    // Tell the page where the table's front wood frame lands, so the hand and controls stay fastened to it.
    const main = gl.domElement.closest(".table-main") as HTMLElement | null;
    if (main) {
      camera.updateMatrixWorld();
      const edge = new THREE.Vector3(0, -0.03, TABLE_SHIFT_Z + 6.2 * TABLE_SCALE).project(camera);
      const below = size.height - ((1 - edge.y) / 2) * size.height; // px between the frame and the canvas bottom
      const k = REF_DIST / d;
      const prev = parseFloat(main.style.getPropertyValue("--below-frame"));
      if (!(Math.abs(prev - below) < 0.5)) {
        main.style.setProperty("--below-frame", `${below.toFixed(1)}px`);
        main.style.setProperty("--frame-k", k.toFixed(3));
      }
    }
  });
  return null;
}

const WIND_NAME: Record<"north" | "east" | "west", string> = { north: "North", east: "East", west: "West" };

// Painted portraits stand behind the three opponents' seats (the desktop layout).
// The table is drawn at TABLE_SCALE of its design size, which leaves dark-green room around the players.
const TABLE_SCALE = 0.64;
// Every tile (wall, racks, melds, discards) is drawn at this fraction of its layout size, around the table centre.
const TILE_LAYER_SCALE = 0.8;
const TABLE_SHIFT_Z = 4.4; // the table sits this far toward the viewer
const PORTRAIT_POS: Record<"north" | "east" | "west", [number, number, number]> = {
  north: [0, -1.1, -8.6],
  east: [7.0, 0.6, 0.2],
  west: [-6.9, 0.6, 0.2],
};

export function Table3D({
  view,
  seatOf,
  moods,
  selectedId,
  onHandTile,
  portraits = false,
  handsReady = true,
  dealing = false,
  counting = false,
  flowering = false,
  castWhere = null,
  drawFly = null,
  onDrawFlyDone,
  onMagnify,
  peekHands,
}: {
  view: ClientView;
  seatOf: Record<"south" | "north" | "west" | "east", Seat>;
  moods: Record<number, Reaction>;
  selectedId: string | null;
  onHandTile: (t: Tile) => void;
  /** Hovering a discard or a face-up laid tile: the page shows an enlarged copy. */
  onMagnify?: (kind: string | null, x: number, y: number) => void;
  /** X-ray: every seat's real hand, so hovering an opponent's face-down tile can show it. */
  peekHands?: { kind: string }[][];
  portraits?: boolean;
  /** False while the wall rises and the dice roll: hands and discards stay hidden. */
  handsReady?: boolean;
  /** True while the slow deal plays: piles fly from the wall and are waved upright. */
  dealing?: boolean;
  /** True while the dice sum floats over the roller and hops along the wall to the break. */
  counting?: boolean;
  /** True while flowers are laid at each player's left and replacements are summoned from the flower wall. */
  flowering?: boolean;
  /** The seat whose avatar is casting the current pile. */
  /** Your freshly drawn tile: it flies from the wall over the table, shows its face, then heads to your rack. */
  drawFly?: { id: string; kind: string } | null;
  onDrawFlyDone?: () => void;
  castWhere?: "south" | "north" | "west" | "east" | null;
}) {
  const dealClock = useRef<DealClock>({ t0: 0, on: false, done: false, round: -1 });
  const flowerClock = useRef<DealClock>({ t0: 0, on: false, done: false, round: -1 });
  if (dealClock.current.round !== view.round) {
    dealClock.current = { t0: 0, on: false, done: false, round: view.round };
    flowerClock.current = { t0: 0, on: false, done: false, round: view.round };
  }
  const you = seatOf.south;
  const yours = view.players[you];

  // Where tile ti of meld mi sits: sets are laid side by side in front of the rack, nearer the centre.
  const meldSlot = (where: "south" | "north" | "west" | "east", mi: number, ti: number, len: number, nm: number): [number, number, number] => {
    const pos = SEAT_POS[where];
    const rot = SEAT_ROT[where];
    const toC = new THREE.Vector3(-pos[0], 0, -pos[2]).normalize();
    const base: [number, number, number] = [pos[0] + toC.x * 1.05, 0, pos[2] + toC.z * 1.05];
    const start = -((len - 1) * TILE_W) / 2 + (mi - (nm - 1) / 2) * (3.6 * TILE_W);
    const al = rackOffset(rot, start + ti * TILE_W);
    return [base[0] + al[0], TILE_Y, base[2] + al[2]];
  };

  // One set of tiles per seat: hidden tiles (or your hand), then melds closer to the centre.
  // Tiles run along the seat's rack; rackOffset turns a distance along the rack into world space.
  const seatTiles = (where: "south" | "north" | "west" | "east") => {
    const seat = seatOf[where];
    const p = view.players[seat];
    const pos = SEAT_POS[where];
    const rot = SEAT_ROT[where];
    const toCentre = new THREE.Vector3(-pos[0], 0, -pos[2]).normalize();
    const meldBase: [number, number, number] = [pos[0] + toCentre.x * 1.05, 0, pos[2] + toCentre.z * 1.05];
    const count = where === "south" ? view.hand.length : Math.min(p.handCount, 16);
    const isHand = where === "south";
    const hs = isHand ? handScale(count) : 1;
    const step = isHand ? HAND_SPACING * hs : TILE_W;
    const dx = isHand ? HAND_SHIFT_X : 0;
    const along = (i: number) => handAlong(i, count, step, isHand);

    return (
      <group key={where}>
        {where === "south"
          ? view.hand.map((t, i) => {
              const off = rackOffset(rot, along(i));
              return (
                <Tile3D
                  key={t.id}
                  kind={t.kind}
                  faceUp
                  position={[pos[0] + dx + off[0], (TILE_D / 2) * hs, pos[2] + off[2]]}
                  rotation={standYawFor(where)}
                  upright
                  scale={hs}
                  lift={selectedId === t.id}
                  onPick={() => onHandTile(t)}
                />
              );
            })
          : Array.from({ length: count }).map((_, i) => {
              const off = rackOffset(rot, along(i));
              return (
                <Tile3D
                  key={i}
                  kind={null}
                  faceUp={false}
                  position={[pos[0] + dx + off[0], TILE_D / 2, pos[2] + off[2]]}
                  rotation={standYawFor(where)}
                  upright
                  peekKind={peekHands?.[seat]?.[i]?.kind ?? null}
                  onHover={peekHands ? onMagnify : undefined}
                />
              );
            })}
        {p.flowers.map((t, i) => (
          <Tile3D key={`lf-${t.id}`} kind={t.kind} faceUp position={laidSlot(where, i)} rotation={standYawFor(where)} onHover={onMagnify} />
        ))}
        {p.melds.map((m, mi) => {
          return m.tiles.map((t, ti) => {
            if (throwing && throwing.id === t.id) return null; // still flying in
            const slot = meldSlot(where, mi, ti, m.tiles.length, p.melds.length);
            return (
              <Tile3D
                key={`${t.id}-${mi}`}
                kind={t.kind}
                faceUp={!m.concealed}
                position={slot}
                rotation={rot}
                onHover={onMagnify}
              />
            );
          });
        })}
      </group>
    );
  };

  // A house player's newest discard flies up, glows, then settles on the table.
  const [throwing, setThrowing] = useState<{ id: string; kind: string; from: [number, number, number]; to: [number, number, number] } | null>(null);
  const lastDiscardId = useRef<string | null>(null);
  useEffect(() => {
    const n = view.discards.length;
    const newest = n ? view.discards[n - 1] : null;
    if (!newest) {
      lastDiscardId.current = null;
      setThrowing(null);
      return;
    }
    if (newest.tile.id === lastDiscardId.current) return;
    const first = lastDiscardId.current === null && n > 1;
    lastDiscardId.current = newest.tile.id;
    if (first || newest.from === view.you || !handsReady || dealing) return;
    const where = (["south", "north", "west", "east"] as const).find((w) => seatOf[w] === newest.from);
    if (!where) return;
    const sp = SEAT_POS[where];
    setThrowing({ id: newest.tile.id, kind: newest.tile.kind, from: [sp[0], TILE_Y, sp[2]], to: discardSlot(n - 1) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view.discards.length, view.round]);

  // While you may still claim the discard it stays in the air. When someone claims it, it flies to their new set; otherwise it lands on the pile.
  const [celebrate, setCelebrate] = useState<{ at: [number, number, number]; key: number } | null>(null);
  const waitForYou =
    !!throwing && view.phase.t === "claims" && view.phase.tile.id === throwing.id && view.phase.humanSeats.includes(view.you);
  const joinTo: [number, number, number] | null = (() => {
    if (!throwing || waitForYou) return null;
    for (const w of ["south", "north", "west", "east"] as const) {
      const pl = view.players[seatOf[w]];
      for (let mi = 0; mi < pl.melds.length; mi++) {
        const ti = pl.melds[mi].tiles.findIndex((t) => t.id === throwing.id);
        if (ti >= 0) return meldSlot(w, mi, ti, pl.melds[mi].tiles.length, pl.melds.length);
      }
    }
    return null;
  })();

  // Discards on the felt, in rows of nine.
  const discards = view.discards.map((d, i) => {
    if (throwing && throwing.id === d.tile.id) return null;
    const row = Math.floor(i / 9);
    const col = i % 9;
    return (
      <Tile3D
        key={d.tile.id}
        kind={d.tile.kind}
        faceUp
        position={[(col - 4) * (TILE_W + 0.06), TILE_Y, -1.6 + row * (TILE_D + 0.06)]}
        rotation={0}
        onHover={onMagnify}
      />
    );
  });

  const seats = ["south", "north", "west", "east"] as const;
  // Whose turn it is: the seat that must draw or discard glows with a little magic.
  const turnSeat = view.phase.t === "draw" || view.phase.t === "discard" ? view.phase.seat : null;
  const turnWhere = turnSeat === null ? null : (seats.find((w) => seatOf[w] === turnSeat) ?? null);
  // counters that change once per turn / per call, so each one fires a fresh hand gesture
  const turnN = useRef(0), lastTurnW = useRef<string | null>(null), castN = useRef(0), lastCastW = useRef<string | null>(null);
  useEffect(() => { if (turnWhere === "south") chimeYourTurn(); }, [turnWhere]);
  if (turnWhere !== lastTurnW.current) { lastTurnW.current = turnWhere; if (turnWhere) turnN.current++; }
  if (castWhere !== lastCastW.current) { lastCastW.current = castWhere ?? null; if (castWhere) castN.current++; }
  // Everyone watches their own tiles and the table; only when it is YOUR move do they look up at you.
  const gazeFor = (w: "north" | "west" | "east"): "pile" | "hand" | "south" =>
    throwing ? "pile" : turnWhere === "south" ? "south" : turnWhere === w ? "hand" : "pile";
  const turnSparks = (
    <>
      <i className="turn-aura" />
      <i className="turn-spark a" />
      <i className="turn-spark b" />
      <i className="turn-spark c" />
    </>
  );
  const showTiles = view.phase.t !== "idle";
  const handsVisible = showTiles && handsReady;

  // The double wall: 17 stacks a side, two tiles high, shown face down.
  const deal = useMemo(
    () => (view.dice ? buildDeal(view, seatOf) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [view.round, view.dice?.[0], view.dice?.[1], view.breakSeat],
  );
  const flowerSig = view.players.map((p) => p.flowers.length).join(",");
  const flowerPlan = useMemo(
    () => (view.dice ? buildFlowers(view, seatOf) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [view.round, view.dice?.[0], view.dice?.[1], view.breakSeat, flowerSig, view.hand.length],
  );
  const deadTotal = view.dice ? (view.dice[0] + view.dice[1]) * 2 : 0;
  const markerPositions = useMemo(() => {
    if (!view.dice) return [] as [number, number, number][];
    return Array.from({ length: deadTotal }, (_, n) => {
      const b = bonusStackAt(view, seatOf, n);
      const p = wallTile(b.where, b.stack, 1);
      return p as [number, number, number];
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view.round, view.dice?.[0], view.dice?.[1], view.breakSeat]);
  const breakAt = useMemo(
    () => (view.dice ? breakPoint(view, seatOf) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [view.round, view.dice?.[0], view.dice?.[1], view.breakSeat],
  );
  const countPlan = useMemo(
    () => (view.dice ? buildCount(view, seatOf) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [view.round, view.dice?.[0], view.dice?.[1], view.breakSeat],
  );
  const wallNodes = useMemo(() => {
    const sides: WallSide[] = ["south", "north", "west", "east"];
    const out: React.ReactElement[] = [];
    for (const [sideIndex, side] of sides.entries()) {
      const rot = side === "west" || side === "east" ? Math.PI / 2 : 0;
      for (let stack = 0; stack < WALL_STACKS; stack++) {
        for (const level of [0, 1] as const) {
          out.push(
            <Tile3D
              key={`wall-${view.round}-${side}-${stack}-${level}`}
              kind={null}
              faceUp={false}
              position={wallTile(side, stack, level)}
              rotation={rot}
              wall
              scale={WALL_SCALE}
              rise={{ delay: sideIndex * RISE_SIDE_GAP + stack * RISE_STACK_GAP + level * 0.05, dur: RISE_DUR }}
              dealClock={dealClock}
              hideAt={deal?.hide.get(`${side}-${stack}-${level}`)}
              flowerClock={flowerClock}
              flowerHideAt={flowerPlan?.hide.get(`${side}-${stack}-${level}`)}
            />,
          );
        }
      }
    }
    return out;
  }, [view.round, deal, flowerPlan]);

  return (
    <Canvas shadows dpr={[1, 2]} camera={{ fov: 40, position: [0, 13, 12], near: 0.1, far: 100 }} style={{ width: "100%", height: "100%" }}>
      <color attach="background" args={["#173a2b"]} />
      <ambientLight intensity={1.05} />
      <directionalLight
        position={[4, 12, 8]}
        intensity={0.9}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-11}
        shadow-camera-right={11}
        shadow-camera-top={9}
        shadow-camera-bottom={-9}
        shadow-bias={-0.0008}
        shadow-radius={4}
      />
      <FitCamera />
      <DealClockSync clock={dealClock} dealing={dealing} />
      <DealClockSync clock={flowerClock} dealing={flowering} />
      {/* The whole table (rim, felt, wall, hands, discards) shares one scale, so every
          coordinate in table-coords.ts stays valid; the portraits sit outside it. */}
      <group scale={TABLE_SCALE} position={[0, 0, TABLE_SHIFT_Z]}>
        <Table />
        {/* Before the round starts the table is empty: no tiles, wall or discards. */}
        <group scale={TILE_LAYER_SCALE}>
          {handsVisible && seats.map((w) => seatTiles(w))}
          {counting && countPlan ? <CountOrb key={`co-${view.round}`} plan={countPlan} /> : null}
          {dealing && deal?.castTimes.map((c, i) => <MagicCircle key={`mc-${view.round}-${i}`} at={c.at} center={c.center} clock={dealClock} />)}
          {(dealing || flowering) &&
            deal?.tiles.map((t) => (
              <Tile3D
                key={`${view.round}-${t.key}`}
                kind={t.kind}
                faceUp
                position={[0, 0, 0]}
                rotation={t.spec.yaw}
                deal={t.spec}
                dealClock={dealClock}
                flowerClock={flowerClock}
              />
            ))}
          {flowering &&
            flowerPlan?.flowers.map((f) => (
              <Tile3D key={`${view.round}-${f.key}`} kind={f.spec.kind} faceUp position={[0, 0, 0]} flower={f.spec} flowerClock={flowerClock} />
            ))}
          {flowering &&
            flowerPlan?.replacements.map((t) => (
              <Tile3D
                key={`${view.round}-${t.key}`}
                kind={t.kind}
                faceUp
                position={[0, 0, 0]}
                rotation={t.spec.yaw}
                deal={t.spec}
                dealClock={flowerClock}
              />
            ))}
          {flowering &&
            flowerPlan?.castTimes.map((c, i) => <MagicCircle key={`fc-${view.round}-${i}`} at={c.at} center={[c.center[0], 0.07, c.center[2]]} clock={flowerClock} />)}
          {showTiles && deal && markerPositions.length ? (
            <FlowerMarker
              key={`fm-${view.round}`}
              positions={markerPositions}
              times={flowerPlan?.replaceTimes ?? []}
              finalConsumed={Math.max(0, Math.min(deadTotal - 1, deadTotal - view.deadLeft))}
              ready={handsReady}
              clock={flowerClock}
            />
          ) : null}
          {handsVisible && discards}
          {drawFly ? (
            <DrawFly
              key={`df-${drawFly.id}`}
              kind={drawFly.kind}
              from={breakAt ? [breakAt.pos[0], breakAt.pos[1] + 0.3, breakAt.pos[2]] : [0, 1, -3]}
              onDone={() => onDrawFlyDone?.()}
            />
          ) : null}
          {throwing ? (
            <DiscardThrow
              key={`dt-${throwing.id}`}
              kind={throwing.kind}
              from={throwing.from}
              to={throwing.to}
              wait={waitForYou}
              joinTo={joinTo}
              onJoined={(at) => setCelebrate({ at, key: Date.now() })}
              onDone={() => setThrowing(null)}
            />
          ) : null}
          {celebrate ? <JoinCelebration key={celebrate.key} at={celebrate.at} onDone={() => setCelebrate(null)} /> : null}
          {showTiles && wallNodes}
          {showTiles && !counting && breakAt ? <BreakMarker key={`bk-${view.round}`} pos={breakAt.pos} dir={breakAt.dir} /> : null}
        </group>
      </group>
      {seats.map((w) => {
        const seat = seatOf[w];
        const p = view.players[seat];
        const r = moods[seat] ?? { talking: false, mood: "calm" as const };
        if (portraits && w !== "south") {
          return (
            <Html key={`pt-${w}`} position={PORTRAIT_POS[w]} center distanceFactor={w === "north" ? 11.25 : 9.45} zIndexRange={[10, 0]}>
              <div className={`portrait3d is-${w}${r.dance ? " is-dancing" : ""}${RIG_PACKS[w] ? " is-rig" : ""}${castWhere === w ? " casting" : ""}${turnWhere === w ? " turn" : ""}`}>
                {turnWhere === w ? turnSparks : null}
                {RIG_PACKS[w] ? (
                  <RigPortrait
                    pack={view.jokerMode && w === "north" ? "/characters/victor" : view.jokerMode && w === "east" ? "/characters/orlan" : RIG_PACKS[w]!}
                    talking={r.talking}
                    mood={r.mood}
                    lookX={rigLook(w, gazeFor(w)).x}
                    lookY={rigLook(w, gazeFor(w)).y}
                    face={r.face}
                    gesture={r.gesture ? r.gesture.name : throwing && turnWhere === w ? "push" : castWhere === w ? "point" : turnWhere === w ? "reach" : undefined}
                    gestureId={r.gesture ? 2000 + r.gesture.id : throwing && turnWhere === w ? [...throwing.id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7) : castWhere === w ? 1000 + castN.current : turnN.current}
                  />
                ) : (
                  <PortraitFace where={w} src={`/portraits/${w}.png`} alt={p.name} talking={r.talking} mood={r.mood} gaze={gazeFor(w) === "south" ? "south" : "pile"} />
                )}
                <i className="cast-orb a" />
                <i className="cast-orb b" />
                {r.say ? (
                  <span key={r.say.id} className="av-say portrait-say" aria-live="polite">
                    {r.say.text}
                  </span>
                ) : null}
                <span className="portrait3d-plate">
                  <span className="portrait3d-av">
                    <PlayerAvatar name={p.name} mood={r.mood} talking={r.talking} size={46} />
                  </span>
                  <b>{p.name}</b>
                  <span>
                    {WIND_NAME[w]} • {p.chips} chips
                  </span>
                </span>
              </div>
            </Html>
          );
        }
        return (
          <Html key={`av-${w}`} position={AVATAR_POS[w]} center distanceFactor={6.5} zIndexRange={[10, 0]}>
            <div className={`av3d${r.dance ? " is-dancing" : ""}${castWhere === w ? " casting" : ""}${turnWhere === w ? " turn" : ""}`}>
              {turnWhere === w ? turnSparks : null}
              <PlayerAvatar name={p.name} mood={r.mood} talking={r.talking} size={60} say={r.say} />
              <span className="av3d-name">
                {p.name} · {p.chips}
              </span>
            </div>
          </Html>
        );
      })}
    </Canvas>
  );
}
