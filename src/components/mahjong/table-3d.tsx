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
import type { ClientView, Seat, Tile } from "@/lib/mahjong/types";
import { HAND_SHIFT_X, HAND_SPACING, WALL_SCALE, handScale, WALL_STACKS, handAlong, wallTile, type WallSide } from "@/components/mahjong/table-coords";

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
}: {
  kind: string | null;
  faceUp: boolean;
  position: [number, number, number];
  rotation?: number;
  lift?: boolean;
  onPick?: () => void;
  wall?: boolean;
  scale?: number;
  /** Comes up through the felt from below the table: starts after `delay` seconds and takes `dur`. */
  rise?: { delay: number; dur: number };
}) {
  // Wall tiles show more cream body beneath the green backing than hand tiles do.
  const backRatio = wall ? 0.2 : 0.35;
  const bodyRatio = 1 - backRatio;
  const group = useRef<THREE.Group>(null);
  // The face art is drawn after render (not during it), so React is never rendering two trees at once.
  const [topTex, setTopTex] = useState<THREE.Texture | null>(null);
  useEffect(() => {
    let alive = true;
    // Wait for the sheet to load (or fail) before choosing the face.
    ensureAtlas().then(() => {
      if (alive) setTopTex(tileTexture(faceUp && kind ? kind : null));
    });
    return () => {
      alive = false;
    };
  }, [kind, faceUp]);
  const topMat = useMemo(
    () => (topTex ? new THREE.MeshPhysicalMaterial({ map: topTex, ...GLOSS }) : getSideMat()),
    [topTex],
  );
  const sides = getSideMat();
  const back = getBackMat();

  // Selected tiles rise a little: ease toward the target height each frame.
  const born = useRef<number | null>(null);
  const risen = useRef(!rise);
  useFrame((state) => {
    const g = group.current;
    if (!g) return;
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
      visible={!rise}
      rotation={[0, rotation, 0]}
      scale={scale}
    >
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
function FitCamera() {
  const { camera, size } = useThree();
  useFrame(() => {
    const aspect = size.width / Math.max(1, size.height);
    const fovRad = ((camera as THREE.PerspectiveCamera).fov * Math.PI) / 180;
    const needWidth = 18;
    const distW = needWidth / (2 * Math.tan(fovRad / 2) * aspect);
    const d = Math.max(10.5, distW);
    const target = new THREE.Vector3(0, 0, 0.4);
    const pos = new THREE.Vector3(0, d * 0.52, d * 0.86).add(target);
    if (camera.position.distanceTo(pos) > 0.01) {
      camera.position.copy(pos);
      camera.lookAt(target);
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
  north: [0, -2.0, -8.6],
  east: [6.3, -0.5, 0.5],
  west: [-6.2, -0.5, 0.5],
};

export function Table3D({
  view,
  seatOf,
  moods,
  selectedId,
  onHandTile,
  portraits = false,
  handsReady = true,
}: {
  view: ClientView;
  seatOf: Record<"south" | "north" | "west" | "east", Seat>;
  moods: Record<number, Reaction>;
  selectedId: string | null;
  onHandTile: (t: Tile) => void;
  portraits?: boolean;
  /** False while the wall rises and the dice roll: hands and discards stay hidden. */
  handsReady?: boolean;
}) {
  const you = seatOf.south;
  const yours = view.players[you];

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
                  position={[pos[0] + dx + off[0], TILE_Y * hs, pos[2] + off[2]]}
                  rotation={rot}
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
                  position={[pos[0] + dx + off[0], TILE_Y, pos[2] + off[2]]}
                  rotation={rot}
                />
              );
            })}
        {p.melds.map((m, mi) => {
          const meldLen = m.tiles.length;
          const meldStart = -((meldLen - 1) * TILE_W) / 2;
          return m.tiles.map((t, ti) => {
            const along = rackOffset(rot, meldStart + ti * TILE_W + mi * 0);
            return (
              <Tile3D
                key={`${t.id}-${mi}`}
                kind={t.kind}
                faceUp={!m.concealed}
                position={[meldBase[0] + along[0], TILE_Y, meldBase[2] + along[2]]}
                rotation={rot}
              />
            );
          });
        })}
      </group>
    );
  };

  // Discards on the felt, in rows of nine.
  const discards = view.discards.map((d, i) => {
    const row = Math.floor(i / 9);
    const col = i % 9;
    return (
      <Tile3D
        key={d.tile.id}
        kind={d.tile.kind}
        faceUp
        position={[(col - 4) * (TILE_W + 0.06), TILE_Y, -1.6 + row * (TILE_D + 0.06)]}
        rotation={0}
      />
    );
  });

  const seats = ["south", "north", "west", "east"] as const;
  const showTiles = view.phase.t !== "idle";
  const handsVisible = showTiles && handsReady;

  // The double wall: 17 stacks a side, two tiles high, shown face down.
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
            />,
          );
        }
      }
    }
    return out;
  }, [view.round]);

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
      {/* The whole table (rim, felt, wall, hands, discards) shares one scale, so every
          coordinate in table-coords.ts stays valid; the portraits sit outside it. */}
      <group scale={TABLE_SCALE} position={[0, 0, TABLE_SHIFT_Z]}>
        <Table />
        {/* Before the round starts the table is empty: no tiles, wall or discards. */}
        <group scale={TILE_LAYER_SCALE}>
          {handsVisible && seats.map((w) => seatTiles(w))}
          {handsVisible && discards}
          {showTiles && wallNodes}
        </group>
      </group>
      {seats.map((w) => {
        const seat = seatOf[w];
        const p = view.players[seat];
        const r = moods[seat] ?? { talking: false, mood: "calm" as const };
        if (portraits && w !== "south") {
          return (
            <Html key={`pt-${w}`} position={PORTRAIT_POS[w]} center distanceFactor={w === "north" ? 11.25 : 9.45} zIndexRange={[10, 0]}>
              <div className={`portrait3d is-${w}`}>
                <img src={`/portraits/${w}.png`} alt={p.name} draggable={false} />
                <span className="portrait3d-plate">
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
            <div className="av3d">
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
