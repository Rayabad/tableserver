// 3D-only tile faces, drawn straight onto the texture canvas (512 x 732).
// Bolder ivory body, heavier glyphs and dots so the faces read at table distance.
// The flat view and classic layout keep using the SVG in tile.tsx.
import type React from "react";
import * as THREE from "three";
import { rankOf, suitOf } from "@/lib/mahjong/tiles";

// 9 columns x 5 rows sprite sheet: row 0 characters, 1 dots, 2 bamboo,
// 3 winds (cols 0-3) and dragons (cols 4-6), 4 flowers (cols 0-3) and seasons (cols 4-7).
const ATLAS_URL = "/tiles/mahjong-atlas.png";
const COLS = 9;
const ROWS = 5;
const INSET_X = 0.006; // keeps neighbouring tile borders from bleeding in
const INSET_Y = 0.010;

/** CSS background (sprite sheet) that shows one tile face, cropped like the 3D tiles. */
export function atlasCss(kind: string): React.CSSProperties | null {
  const cell = atlasCell(kind);
  if (!cell) return null;
  const [col, row] = cell;
  const w = 1 / COLS - INSET_X * 2;
  const h = 1 / ROWS - INSET_Y * 2;
  return {
    backgroundImage: `url(${ATLAS_URL})`,
    backgroundSize: `${100 / w}% ${100 / h}%`,
    backgroundPosition: `${((col / COLS + INSET_X) / (1 - w)) * 100}% ${((row / ROWS + INSET_Y) / (1 - h)) * 100}%`,
    backgroundRepeat: "no-repeat",
  };
}

let atlasBase: THREE.Texture | null = null;
let atlasState: "idle" | "loading" | "ready" | "failed" = "idle";
let atlasPromise: Promise<boolean> | null = null;

/** Loads the sheet once. Resolves true when ready, false when it failed (the Canvas fallback is used then). */
export function ensureAtlas(): Promise<boolean> {
  if (atlasPromise) return atlasPromise;
  atlasState = "loading";
  atlasPromise = new Promise((resolve) => {
    new THREE.TextureLoader().load(
      ATLAS_URL,
      (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 8;
        tex.wrapS = THREE.ClampToEdgeWrapping;
        tex.wrapT = THREE.ClampToEdgeWrapping;
        atlasBase = tex;
        atlasState = "ready";
        resolve(true);
      },
      undefined,
      () => {
        atlasState = "failed";
        resolve(false);
      },
    );
  });
  return atlasPromise;
}

/** Grid cell [col, row] for a tile kind, or null when the sheet has no art for it. */
export function atlasCell(kind: string): [number, number] | null {
  const suit = suitOf(kind as never);
  const rank = rankOf(kind as never);
  switch (suit) {
    case "cracks": return [rank - 1, 0];
    case "dots": return [rank - 1, 1];
    case "bams": return [rank - 1, 2];
    case "wind": return [rank - 1, 3];
    case "dragon": return [4 + (rank - 1), 3];
    case "flower": return [rank - 1, 4];
    case "season": return [4 + (rank - 1), 4];
    default: return null;
  }
}

/** A texture showing one tile's cell of the sheet, or null if the sheet isn't ready. */
export function atlasTexture(kind: string): THREE.Texture | null {
  if (atlasState !== "ready" || !atlasBase) return null;
  const cell = atlasCell(kind);
  if (!cell) return null;
  const [col, row] = cell;
  const tex = atlasBase.clone();
  tex.repeat.set(1 / COLS - INSET_X * 2, 1 / ROWS - INSET_Y * 2);
  tex.offset.set(col / COLS + INSET_X, 1 - (row + 1) / ROWS + INSET_Y);
  tex.needsUpdate = true;
  return tex;
}


const W = 512;
const H = 732;
const IVORY = "#fdf8ea";
const EDGE = "#c9bd9c";
const RED = "#c42a2a";
const GREEN = "#1c8a3c";
const TEAL = "#1b7d5c";
const BLUE = "#1a4fa0";
const INK = "#1a1612";
const NUM = ["", "一", "二", "三", "四", "伍", "六", "七", "八", "九"];
const WIND = ["", "東", "南", "西", "北"];
const FONT = '"Noto Sans CJK SC","Noto Sans SC","Microsoft YaHei","PingFang SC","Hiragino Sans GB",serif';

function glyph(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, color: string) {
  ctx.fillStyle = color;
  ctx.font = `900 ${size}px ${FONT}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, x, y);
}

// Dot centres for 1..9 dots, in canvas pixels.
const DOTS: Record<number, [number, number][]> = {
  1: [[256, 366]],
  2: [[256, 250], [256, 482]],
  3: [[256, 210], [256, 366], [256, 522]],
  4: [[180, 250], [332, 250], [180, 482], [332, 482]],
  5: [[180, 240], [332, 240], [256, 366], [180, 492], [332, 492]],
  6: [[180, 220], [332, 220], [180, 366], [332, 366], [180, 512], [332, 512]],
  7: [[256, 200], [180, 310], [332, 310], [180, 430], [332, 430], [180, 550], [332, 550]],
  8: [[180, 200], [332, 200], [180, 300], [332, 300], [180, 400], [332, 400], [180, 500], [332, 500]],
  9: [[160, 200], [256, 200], [352, 200], [160, 366], [256, 366], [352, 366], [160, 532], [256, 532], [352, 532]],
};

function dot(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = TEAL; ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, r * 0.78, 0, Math.PI * 2); ctx.fillStyle = IVORY; ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, r * 0.52, 0, Math.PI * 2); ctx.fillStyle = RED; ctx.fill();
}

function stick(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  ctx.fillStyle = GREEN;
  ctx.beginPath(); ctx.roundRect(x - w / 2, y - h / 2, w, h, w / 2); ctx.fill();
  ctx.strokeStyle = IVORY; ctx.lineWidth = 5;
  for (const f of [0.33, 0.66]) {
    ctx.beginPath(); ctx.moveTo(x - w / 2 + 4, y - h / 2 + h * f); ctx.lineTo(x + w / 2 - 4, y - h / 2 + h * f); ctx.stroke();
  }
}

// Stick centres for bamboo 2..9, in canvas pixels.
const BAMBOO: Record<number, [number, number][]> = {
  2: [[256, 240], [256, 492]],
  3: [[256, 200], [256, 366], [256, 532]],
  4: [[196, 250], [316, 250], [196, 482], [316, 482]],
  5: [[196, 240], [316, 240], [256, 366], [196, 492], [316, 492]],
  6: [[160, 250], [256, 250], [352, 250], [160, 482], [256, 482], [352, 482]],
  7: [[256, 200], [160, 350], [256, 350], [352, 350], [160, 512], [256, 512], [352, 512]],
  8: [[176, 250], [240, 250], [304, 250], [368, 250], [176, 482], [240, 482], [304, 482], [368, 482]],
  9: [[160, 200], [256, 200], [352, 200], [160, 366], [256, 366], [352, 366], [160, 532], [256, 532], [352, 532]],
};

/** Draws a 3D face onto ctx. Returns false for flowers and seasons (caller uses the SVG). */
export function drawTileFace3D(ctx: CanvasRenderingContext2D, kind: string): boolean {
  const suit = suitOf(kind as never);
  const rank = rankOf(kind as never);
  if (!["cracks", "dots", "bams", "wind", "dragon"].includes(suit)) return false;

  // Ivory body with a warm edge, like the real set.
  ctx.fillStyle = IVORY;
  ctx.beginPath(); ctx.roundRect(0, 0, W, H, 40); ctx.fill();
  ctx.strokeStyle = EDGE; ctx.lineWidth = 14;
  ctx.beginPath(); ctx.roundRect(20, 20, W - 40, H - 40, 26); ctx.stroke();

  if (suit === "cracks") {
    const color = rank === 1 || rank === 5 || rank === 9 ? RED : INK;
    glyph(ctx, NUM[rank] ?? String(rank), 256, 250, rank === 5 ? 170 : 200, color);
    glyph(ctx, "萬", 256, 575, 170, RED);
    // A plain 1-9 in the corner, so the Chinese numeral is easy to read for anyone who doesn't know it.
    ctx.fillStyle = color;
    ctx.font = "900 110px ui-sans-serif, system-ui, sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.fillText(String(rank), 58, 150);
  } else if (suit === "dots") {
    const pts = DOTS[rank] ?? [];
    // Bigger dots, weighted to match the wan characters and winds at camera distance.
    const r = pts.length <= 4 ? 60 : pts.length <= 6 ? 52 : 46;
    for (const [x, y] of pts) dot(ctx, x, y, r);
  } else if (suit === "bams") {
    if (rank === 1) {
      // The bird on the one bamboo.
      ctx.fillStyle = GREEN;
      ctx.beginPath(); ctx.ellipse(256, 380, 90, 120, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = RED;
      ctx.beginPath(); ctx.arc(256, 250, 46, 0, Math.PI * 2); ctx.fill();
    } else {
      // Real groupings: stacked pairs, 2x2 blocks, two rows of three, and so on.
      const pts = BAMBOO[rank] ?? [];
      const h = rank >= 6 ? 120 : 140;
      for (const [x, y] of pts) stick(ctx, x, y, 42, h);
    }
  } else if (suit === "wind") {
    glyph(ctx, WIND[rank] ?? "", 256, 380, 270, BLUE);
  } else {
    // Dragons: 1 = red 中, 2 = green 發, 3 = blank with a blue frame.
    if (rank === 1) glyph(ctx, "中", 256, 380, 280, RED);
    else if (rank === 2) glyph(ctx, "發", 256, 380, 260, GREEN);
    else {
      ctx.strokeStyle = BLUE; ctx.lineWidth = 22;
      ctx.beginPath(); ctx.roundRect(90, 150, W - 180, H - 300, 18); ctx.stroke();
    }
  }
  return true;
}
