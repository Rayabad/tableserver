import { cn } from "@/lib/utils";
import { atlasCss } from "@/components/mahjong/tile-face-3d";
import { rankOf, suitOf } from "@/lib/mahjong/tiles";
import type { Tile as TileData } from "@/lib/mahjong/types";

const RED = "#c42a2a";
const GREEN = "#1c8a3c";
const TEAL = "#1b7d5c";
const BLUE = "#1a4fa0";
const INK = "#1a1612";
const IVORY = "#f6efe0";
const BAMBOO_TAN = "#c9a05a";
const SPARROW = "#8a5a32";
const SPARROW_LIT = "#c4a06a";
const SPARROW_DK = "#5a3818";

function Corner({ n, fill = INK }: { n: number; fill?: string }) {
  return (
    <text
      x="7"
      y="13.5"
      fill={fill}
      fontSize="11"
      fontFamily="ui-sans-serif, system-ui, sans-serif"
      fontWeight={700}
    >
      {n}
    </text>
  );
}

function Coin({
  cx,
  cy,
  r,
  fill,
}: {
  cx: number;
  cy: number;
  r: number;
  fill: string;
}) {
  const ring = Math.max(1.2, r * 0.18);
  return (
    <g>
      <circle cx={cx} cy={cy} r={r} fill={fill} />
      <circle cx={cx} cy={cy} r={r * 0.62} fill="none" stroke={IVORY} strokeWidth={ring} />
      <circle cx={cx} cy={cy} r={r * 0.18} fill={IVORY} />
    </g>
  );
}

function Dots({ n }: { n: number }) {
  if (n === 1) {
    const cx = 37;
    const cy = 54;
    return (
      <g>
        <Corner n={1} />
        <circle cx={cx} cy={cy} r={22.5} fill={TEAL} />
        <circle cx={cx} cy={cy} r={18.2} fill="none" stroke={IVORY} strokeWidth="2.3" />
        <circle cx={cx} cy={cy} r={15} fill="#21956e" />
        {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => {
          const rad = (a * Math.PI) / 180;
          const px = cx + Math.cos(rad) * 7.2;
          const py = cy + Math.sin(rad) * 7.2;
          return (
            <ellipse
              key={a}
              cx={px}
              cy={py}
              rx={4}
              ry={5.4}
              fill={IVORY}
              transform={`rotate(${a + 90} ${px} ${py})`}
            />
          );
        })}
        <circle cx={cx} cy={cy} r={4.6} fill={TEAL} />
        <circle cx={cx} cy={cy} r={2} fill={IVORY} />
      </g>
    );
  }
  const colorAt = (i: number) => {
    if (n === 5 && i === 4) return RED;
    if (n === 7 && i === 3) return RED;
    if (n === 8) return i % 2 === 0 ? TEAL : RED;
    if (n === 9) return i % 3 === 1 ? RED : TEAL;
    return TEAL;
  };
  const cells: [number, number][] = [];
  const placeGrid = (cols: number, rows: number, xs: number[], ys: number[]) => {
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) cells.push([xs[c], ys[r]]);
  };
  if (n === 2) cells.push([35, 30], [35, 70]);
  else if (n === 3) cells.push([22, 28], [35, 52], [48, 76]);
  else if (n === 4) placeGrid(2, 2, [22, 48], [32, 68]);
  else if (n === 5) cells.push([22, 28], [48, 28], [22, 72], [48, 72], [35, 50]);
  else if (n === 6) placeGrid(2, 3, [22, 48], [26, 52, 78]);
  else if (n === 7) cells.push([22, 24], [48, 24], [22, 50], [35, 50], [48, 50], [22, 76], [48, 76]);
  else if (n === 8) placeGrid(2, 4, [22, 48], [22, 42, 62, 82]);
  else placeGrid(3, 3, [18, 35, 52], [24, 52, 80]);
  const r = n >= 8 ? 6.3 : n >= 6 ? 7 : 7.6;
  return (
    <g>
      <Corner n={n} />
      {cells.slice(0, n).map(([x, y], i) => (
        <Coin key={i} cx={x} cy={y} r={r} fill={colorAt(i)} />
      ))}
    </g>
  );
}

function Stick({
  x,
  y,
  h = 28,
  color = GREEN,
  angle = 0,
}: {
  x: number;
  y: number;
  h?: number;
  color?: string;
  angle?: number;
}) {
  const cx = x;
  const cy = y + h / 2;
  const cap = Math.min(6.2, h * 0.28);
  const w = 6.6;
  return (
    <g transform={angle ? `rotate(${angle} ${cx} ${cy})` : undefined}>
      <ellipse cx={x} cy={y + cap * 0.48} rx={w * 0.48} ry={cap * 0.5} fill={color} />
      <rect x={x - w * 0.28} y={y + cap * 0.35} width={w * 0.56} height={h - cap * 0.7} fill={color} />
      <ellipse cx={x} cy={y + h - cap * 0.48} rx={w * 0.48} ry={cap * 0.5} fill={color} />
      <ellipse cx={x} cy={y + h * 0.33} rx={w * 0.36} ry={1.35} fill={IVORY} opacity={0.88} />
      <ellipse cx={x} cy={y + h * 0.67} rx={w * 0.36} ry={1.35} fill={IVORY} opacity={0.88} />
    </g>
  );
}

function StickSpan({
  x1,
  y1,
  x2,
  y2,
  color = GREEN,
}: {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color?: string;
}) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const h = Math.hypot(dx, dy);
  const cx = (x1 + x2) / 2;
  const cy = (y1 + y2) / 2;
  const angle = (-Math.atan2(dx, dy) * 180) / Math.PI;
  return <Stick x={cx} y={cy - h / 2} h={h} angle={angle} color={color} />;
}

function BamBird() {
  return (
    <g>
      <Corner n={1} />
      <ellipse cx={50} cy={60} rx={9} ry={4.2} fill={SPARROW_DK} transform="rotate(18 50 60)" />
      <ellipse cx={48} cy={57} rx={6} ry={3} fill={SPARROW} transform="rotate(16 48 57)" />
      <ellipse cx={34} cy={58} rx={15} ry={12} fill={SPARROW} />
      <ellipse cx={32} cy={55} rx={11} ry={8.5} fill={SPARROW_LIT} />
      <ellipse cx={38} cy={60} rx={10} ry={6.5} fill={SPARROW_DK} transform="rotate(-8 38 60)" />
      <circle cx={22} cy={48} r={8.2} fill={SPARROW} />
      <circle cx={21} cy={47} r={6.4} fill={SPARROW_LIT} />
      <path d="M14.2 48.2 L7.5 49.5 L14.2 51.6 Z" fill="#d4a017" />
      <circle cx={19.2} cy={45.6} r={1.7} fill={INK} />
      <circle cx={18.7} cy={45.1} r={0.5} fill={IVORY} />
      <path d="M30 69 L28 80" stroke={SPARROW_DK} strokeWidth="1.5" strokeLinecap="round" />
      <path d="M40 69 L43 80" stroke={SPARROW_DK} strokeWidth="1.5" strokeLinecap="round" />
      <rect x={20} y={80} width={30} height={3.2} rx={1.2} fill={GREEN} />
    </g>
  );
}

function Bams({ n }: { n: number }) {
  if (n === 1) return <BamBird />;
  if (n === 8) {
    return (
      <g>
        <Corner n={8} />
        <StickSpan x1={26} y1={22} x2={14} y2={50} />
        <StickSpan x1={26} y1={22} x2={35} y2={50} />
        <StickSpan x1={46} y1={22} x2={35} y2={50} />
        <StickSpan x1={46} y1={22} x2={56} y2={50} />
        <StickSpan x1={14} y1={52} x2={26} y2={82} />
        <StickSpan x1={35} y1={52} x2={26} y2={82} />
        <StickSpan x1={35} y1={52} x2={46} y2={82} />
        <StickSpan x1={56} y1={52} x2={46} y2={82} />
      </g>
    );
  }
  const layout: [number, number][] = [];
  if (n === 2) layout.push([35, 22], [35, 56]);
  else if (n === 3) layout.push([24, 22], [46, 22], [35, 56]);
  else if (n === 4) layout.push([24, 22], [46, 22], [24, 56], [46, 56]);
  else if (n === 5) layout.push([24, 18], [46, 18], [35, 44], [24, 68], [46, 68]);
  else if (n === 6) layout.push([24, 16], [46, 16], [24, 44], [46, 44], [24, 70], [46, 70]);
  else if (n === 7)
    layout.push([20, 16], [50, 16], [20, 44], [35, 44], [50, 44], [20, 70], [50, 70]);
  else
    layout.push(
      [20, 16],
      [35, 16],
      [50, 16],
      [20, 42],
      [35, 42],
      [50, 42],
      [20, 68],
      [35, 68],
      [50, 68],
    );
  const h = n >= 9 ? 20 : 28;
  return (
    <g>
      <Corner n={n} />
      {layout.slice(0, n).map(([x, y], i) => (
        <Stick key={i} x={x} y={y} h={h} color={GREEN} />
      ))}
    </g>
  );
}

const NUM = ["", "一", "二", "三", "四", "伍", "六", "七", "八", "九"];
const WIND = ["", "東", "南", "西", "北"];

function Glyph({
  text,
  fill,
  y = 52,
  x = 35,
  size = 36,
}: {
  text: string;
  fill: string;
  y?: number;
  x?: number;
  size?: number;
}) {
  return (
    <text
      x={x}
      y={y}
      textAnchor="middle"
      dominantBaseline="middle"
      fill={fill}
      fontSize={size}
      fontFamily="var(--font-cjk), 'Noto Serif SC', serif"
      fontWeight={900}
    >
      {text}
    </text>
  );
}

function PetalFlower({
  cx,
  cy,
  color,
  petals = 5,
  r = 14,
}: {
  cx: number;
  cy: number;
  color: string;
  petals?: number;
  r?: number;
}) {
  const items = Array.from({ length: petals }, (_, i) => {
    const a = (i * 360) / petals - 90;
    const rad = (a * Math.PI) / 180;
    const px = cx + Math.cos(rad) * r * 0.55;
    const py = cy + Math.sin(rad) * r * 0.55;
    return (
      <ellipse
        key={i}
        cx={px}
        cy={py}
        rx={r * 0.42}
        ry={r * 0.55}
        fill={color}
        transform={`rotate(${a + 90} ${px} ${py})`}
      />
    );
  });
  return (
    <g>
      {items}
      <circle cx={cx} cy={cy} r={r * 0.28} fill="#e6c14a" />
    </g>
  );
}

function FlowerArt({ rank }: { rank: number }) {
  if (rank === 1) {
    return (
      <g>
        <Glyph text="梅" fill={RED} y={16} size={13} />
        <PetalFlower cx={24} cy={48} color="#d45a6a" petals={5} r={11} />
        <PetalFlower cx={46} cy={58} color="#c42a2a" petals={5} r={13} />
        <PetalFlower cx={32} cy={78} color="#e07888" petals={5} r={9} />
      </g>
    );
  }
  if (rank === 2) {
    return (
      <g>
        <Glyph text="蘭" fill={RED} y={16} size={13} />
        <path d="M35 88 L35 40" fill="none" stroke={GREEN} strokeWidth="2.2" strokeLinecap="round" />
        <path d="M35 58 Q22 48 18 36" fill="none" stroke={GREEN} strokeWidth="1.6" />
        <path d="M35 52 Q48 42 52 30" fill="none" stroke={GREEN} strokeWidth="1.6" />
        <ellipse cx={35} cy={34} rx={6} ry={12} fill="#c45a8a" />
        <ellipse cx={22} cy={40} rx={5.5} ry={11} fill="#c45a8a" transform="rotate(-38 22 40)" />
        <ellipse cx={48} cy={36} rx={5.5} ry={11} fill="#d4789c" transform="rotate(36 48 36)" />
      </g>
    );
  }
  if (rank === 3) {
    const petals = Array.from({ length: 18 }, (_, i) => {
      const a = (i * 360) / 18;
      const rad = ((a - 90) * Math.PI) / 180;
      const px = 35 + Math.cos(rad) * 11;
      const py = 52 + Math.sin(rad) * 11;
      return (
        <ellipse
          key={i}
          cx={px}
          cy={py}
          rx={3}
          ry={10}
          fill="#e0a020"
          transform={`rotate(${a} ${px} ${py})`}
        />
      );
    });
    return (
      <g>
        <Glyph text="菊" fill={RED} y={16} size={13} />
        {petals}
        <circle cx={35} cy={52} r={5.5} fill="#f0d060" />
      </g>
    );
  }
  return (
    <g>
      <Glyph text="竹" fill={RED} y={16} size={13} />
      <Stick x={26} y={28} h={52} />
      <Stick x={40} y={34} h={46} />
      <Stick x={48} y={40} h={38} />
      <ellipse cx={18} cy={40} rx={8} ry={2.6} fill={GREEN} transform="rotate(-28 18 40)" />
      <ellipse cx={56} cy={48} rx={8} ry={2.6} fill={GREEN} transform="rotate(30 56 48)" />
    </g>
  );
}

function SeasonArt({ rank }: { rank: number }) {
  if (rank === 1) {
    return (
      <g>
        <Glyph text="春" fill={RED} y={16} size={13} />
        <PetalFlower cx={35} cy={52} color="#e0789c" petals={5} r={16} />
        <PetalFlower cx={18} cy={72} color="#d45a7a" petals={5} r={8} />
        <PetalFlower cx={52} cy={74} color="#e898b0" petals={5} r={7} />
      </g>
    );
  }
  if (rank === 2) {
    return (
      <g>
        <Glyph text="夏" fill={GREEN} y={16} size={13} />
        <ellipse cx={35} cy={58} rx={18} ry={8} fill="#3a8fd4" opacity={0.55} />
        <ellipse cx={35} cy={46} rx={13} ry={9} fill="#e8a0b4" />
        <ellipse cx={35} cy={44} rx={9} ry={6} fill="#f0c0cc" />
        <circle cx={35} cy={44} r={3.2} fill="#f0d060" />
        <rect x={33} y={54} width={4} height={14} rx={1} fill={GREEN} />
      </g>
    );
  }
  if (rank === 3) {
    return (
      <g>
        <Glyph text="秋" fill="#c45c28" y={16} size={13} />
        <path d="M35 28 L46 58 L24 58 Z" fill="#c45c28" />
        <path d="M35 36 L54 64 L16 64 Z" fill="#d97838" />
        <path d="M22 48 L32 70 L12 70 Z" fill="#e09040" />
        <rect x={33} y={64} width={4} height={16} rx={1} fill="#6b3a18" />
      </g>
    );
  }
  return (
    <g>
      <Glyph text="冬" fill={BLUE} y={42} size={36} />
      <path d="M14 78 Q35 68 56 78" fill="none" stroke="#cfd8e4" strokeWidth="3.2" strokeLinecap="round" />
    </g>
  );
}

export function TileFace({ kind }: { kind: string }) {
  const suit = suitOf(kind);
  const rank = rankOf(kind);
  if (suit === "dots") return <Dots n={rank} />;
  if (suit === "bams") return <Bams n={rank} />;
  if (suit === "cracks") {
    const fill = rank === 1 || rank === 5 || rank === 9 ? RED : INK;
    return (
      <g>
        <Corner n={rank} fill={fill} />
        <Glyph text={NUM[rank] ?? String(rank)} fill={fill} y={42} size={rank === 5 ? 28 : 34} />
        <Glyph text="萬" fill={fill} y={76} size={24} />
      </g>
    );
  }
  if (suit === "wind") return <Glyph text={WIND[rank] ?? ""} fill={BLUE} size={46} />;
  if (suit === "dragon") {
    if (rank === 1) return <Glyph text="中" fill={RED} size={48} />;
    if (rank === 2) return <Glyph text="發" fill={GREEN} size={44} />;
    return <Glyph text="白" fill={BLUE} size={48} />;
  }
  if (suit === "flower") return <FlowerArt rank={rank} />;
  return <SeasonArt rank={rank} />;
}

function TileBack() {
  return (
    <g>
      <rect x="11" y="13" width="48" height="74" rx="3" fill="none" stroke={BAMBOO_TAN} strokeWidth="1.3" opacity={0.7} />
      <rect x="16" y="18" width="38" height="64" rx="2" fill="none" stroke={BAMBOO_TAN} strokeWidth="0.8" opacity={0.45} />
    </g>
  );
}

type Size = "hand" | "meld" | "discard" | "wall" | "tiny";

const SIZE: Record<Size, string> = {
  hand: "w-[2.65rem] h-[3.7rem] sm:w-[3.15rem] sm:h-[4.4rem]",
  meld: "w-[1.85rem] h-[2.55rem] sm:w-[2.1rem] sm:h-[2.95rem]",
  discard: "w-[1.7rem] h-[2.35rem] sm:w-[1.9rem] sm:h-[2.65rem]",
  wall: "w-[1.15rem] h-[1.6rem]",
  tiny: "w-[1.35rem] h-[1.9rem]",
};

export function MahjongTile({
  tile,
  faceUp = true,
  selected = false,
  dimmed = false,
  size = "hand",
  onClick,
  title,
  dataId,
  className,
  style,
  onPointerDown,
}: {
  tile?: TileData;
  faceUp?: boolean;
  selected?: boolean;
  dimmed?: boolean;
  size?: Size;
  onClick?: () => void;
  title?: string;
  dataId?: string;
  className?: string;
  style?: React.CSSProperties;
  onPointerDown?: (e: React.PointerEvent) => void;
}) {
  const inner = (
    <span
      className={cn(
        "tile-body relative block h-full w-full",
        selected && "selected",
        dimmed && "opacity-45",
        !faceUp && "facedown",
      )}
      title={title}
    >
      {faceUp && tile && atlasCss(tile.kind) ? (
        <span className="tile-atlas block h-full w-full rounded-[10%]" style={atlasCss(tile.kind)!} aria-hidden>
          {suitOf(tile.kind) === "cracks" ? <span className="tile-num">{rankOf(tile.kind)}</span> : null}
        </span>
      ) : (
        <svg viewBox="0 0 70 100" className="h-full w-full" aria-hidden>
          {faceUp && tile ? <TileFace kind={tile.kind} /> : <TileBack />}
        </svg>
      )}
    </span>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={cn("tile-btn", SIZE[size], selected && "z-10", className)}
        aria-pressed={selected}
        aria-label={title ?? tile?.kind ?? "tile"}
        data-tile-id={dataId}
        style={style}
        onPointerDown={onPointerDown}
      >
        {inner}
      </button>
    );
  }
  return (
    <span className={cn("tile-btn pointer-events-none", SIZE[size], className)} data-tile-id={dataId}>
      {inner}
    </span>
  );
}
