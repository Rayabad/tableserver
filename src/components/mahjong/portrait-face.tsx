import { useEffect, useId, useState } from "react";

/**
 * A painted portrait that comes alive, classic cartoon style: the mouth flaps while the player talks,
 * both eyes blink every few seconds, and now and then one eye winks. The painting stays as it is;
 * the eyelids, lips and mouth are drawn over it in skin and lip colours sampled from the picture.
 */
type Eye = { cx: number; cy: number; rx: number; ry: number; skin: string };
type Blob = { cx: number; cy: number; rx: number; ry: number };
type Face = {
  w: number;
  h: number;
  eyes: [Eye, Eye];
  mouth: { cx: number; cy: number; rx: number; ry: number; tilt: number; lip: string };
  head: Blob & { px: number; py: number }; // head patch and the neck point it turns around
  hands: Blob[]; // hand patches that fidget and gesture
  x: number; // which side of the table: -1 left, 0 middle, 1 right
};

const FACES: Record<"north" | "west" | "east", Face> = {
  north: {
    w: 520,
    h: 627,
    eyes: [
      { cx: 248, cy: 121.5, rx: 15.5, ry: 8, skin: "#cf9669" },
      { cx: 306.5, cy: 125.5, rx: 15, ry: 8, skin: "#c28a5f" },
    ],
    mouth: { cx: 272, cy: 187, rx: 24, ry: 10, tilt: 0, lip: "#b86a57" },
    head: { cx: 265, cy: 105, rx: 108, ry: 122, px: 270, py: 215 },
    hands: [{ cx: 322, cy: 528, rx: 100, ry: 58 }],
    x: 0,
  },
  west: {
    w: 520,
    h: 643,
    eyes: [
      { cx: 261, cy: 120, rx: 14.5, ry: 8.5, skin: "#d39e74" },
      { cx: 310, cy: 125, rx: 12.5, ry: 8, skin: "#cf9567" },
    ],
    mouth: { cx: 277, cy: 183, rx: 22, ry: 9, tilt: 6, lip: "#cd7e67" },
    head: { cx: 235, cy: 110, rx: 132, ry: 128, px: 232, py: 230 },
    hands: [
      { cx: 360, cy: 530, rx: 92, ry: 52 },
      { cx: 290, cy: 468, rx: 66, ry: 40 },
    ],
    x: -1,
  },
  east: {
    w: 520,
    h: 637,
    eyes: [
      { cx: 215.5, cy: 129, rx: 12.5, ry: 7.5, skin: "#b8795a" },
      { cx: 259.5, cy: 124, rx: 13.5, ry: 8, skin: "#d09b73" },
    ],
    mouth: { cx: 241, cy: 187, rx: 21, ry: 9.5, tilt: -6, lip: "#b66b55" },
    head: { cx: 275, cy: 105, rx: 138, ry: 122, px: 265, py: 225 },
    hands: [{ cx: 120, cy: 485, rx: 108, ry: 62 }],
    x: 1,
  },
};

export function PortraitFace({
  where,
  src,
  alt,
  talking,
  mood,
  gaze = "pile",
}: {
  where: "north" | "west" | "east";
  src: string;
  alt: string;
  talking: boolean;
  mood?: string;
  /** Where the player looks: the discard pile, or the seat of whoever is playing. */
  gaze?: "pile" | "north" | "west" | "east" | "south";
}) {
  const f = FACES[where];
  const uid = useId().replace(/:/g, "");
  const [wink, setWink] = useState<0 | 1 | null>(null);
  // Each face blinks on its own rhythm so the three never blink together.
  const [rhythm] = useState(() => ({ dur: 3.8 + Math.random() * 2.6, del: Math.random() * 3 }));

  // An occasional wink, with a cheeky one right away when the player is excited.
  useEffect(() => {
    let off: number | undefined;
    let next: number | undefined;
    const go = () => {
      setWink(Math.random() < 0.5 ? 0 : 1);
      off = window.setTimeout(() => setWink(null), 800);
      next = window.setTimeout(go, 6000 + Math.random() * 6000);
    };
    next = window.setTimeout(go, 2500 + Math.random() * 5000);
    return () => {
      if (off) window.clearTimeout(off);
      if (next) window.clearTimeout(next);
    };
  }, []);
  useEffect(() => {
    if (mood !== "excited") return;
    setWink(1);
    const t = window.setTimeout(() => setWink(null), 800);
    return () => window.clearTimeout(t);
  }, [mood]);

  // Keep them busy: now and then glance away from the pile, at the other players or at their own hands.
  const [glance, setGlance] = useState(0);
  useEffect(() => {
    let t: number;
    const go = () => {
      setGlance(Math.random() < 0.45 ? (Math.random() < 0.5 ? 1 : 2) : 0);
      t = window.setTimeout(go, 1800 + Math.random() * 3200);
    };
    t = window.setTimeout(go, 1500 + Math.random() * 2500);
    return () => window.clearTimeout(t);
  }, []);
  const SIDE = { west: -1, north: 0, east: 1, south: 0 } as const;
  let dx = gaze === "pile" ? -f.x : Math.sign(SIDE[gaze] - f.x);
  let dy = gaze === "south" ? 1.4 : gaze === "pile" ? 1.1 : 0.2;
  if (glance === 1) {
    dx = -dx || (f.x === 0 ? 1 : 0);
    dy = 0.1;
  } else if (glance === 2) {
    dx = 0;
    dy = 2; // eyes down at their own tiles
  }
  const pct = (v: number, t: number) => `${(v / t) * 100}%`;
  const blobMask = (b: Blob) =>
    `radial-gradient(ellipse ${pct(b.rx, f.w)} ${pct(b.ry, f.h)} at ${pct(b.cx, f.w)} ${pct(b.cy, f.h)}, #000 78%, transparent 100%)`;
  const layerBg: React.CSSProperties = { backgroundImage: `url(${src})`, backgroundSize: "100% 100%" };
  const m = f.mouth;
  const openTop = m.cy - m.ry * 0.7;
  return (
    <span className={`pface${talking ? " talking" : ""}${mood === "excited" ? " hyped" : ""}`}>
      <img src={src} alt={alt} draggable={false} />
      {f.hands.map((h, i) => (
        <span
          key={`h${i}`}
          className={`pf-hand h${i}`}
          style={{ WebkitMaskImage: blobMask(h), maskImage: blobMask(h), transformOrigin: `${pct(h.cx, f.w)} ${pct(h.cy, f.h)}`, "--hd": `${3.2 + Math.random() * 0 + i * 1.3}s`, "--hdel": `${i * 0.9}s` } as React.CSSProperties}
        >
          <span className="pf-hand-in" style={layerBg} />
        </span>
      ))}
      <span
        className="pf-head"
        style={{
          WebkitMaskImage: blobMask(f.head),
          maskImage: blobMask(f.head),
          transformOrigin: `${pct(f.head.px, f.w)} ${pct(f.head.py, f.h)}`,
          transform: `translate(${dx * 0.9}%, ${dy * 0.5}%) rotate(${dx * 2.6 + (glance === 2 ? 0 : 0)}deg)`,
        }}
      >
        <span className="pf-head-in" style={{ transformOrigin: `${pct(f.head.px, f.w)} ${pct(f.head.py, f.h)}` }}>
          <span className="pf-bg" style={layerBg} />
          <svg viewBox={`0 0 ${f.w} ${f.h}`} aria-hidden="true">
        <defs>
          <filter id={`soft-${uid}`} x="-20%" y="-30%" width="140%" height="160%">
            <feGaussianBlur stdDeviation="0.9" />
          </filter>
        </defs>
        {f.eyes.map((e, i) => (
          <g
            key={i}
            className={`lid blink${wink === i ? " wink" : ""}`}
            style={{ "--bd": `${rhythm.dur}s`, "--bdel": `${rhythm.del}s` } as React.CSSProperties}
          >
            <ellipse cx={e.cx} cy={e.cy} rx={e.rx + 1.5} ry={e.ry} fill={e.skin} filter={`url(#soft-${uid})`} />
            <path
              d={`M${e.cx - e.rx} ${e.cy + e.ry * 0.25} Q${e.cx} ${e.cy + e.ry * 1.05} ${e.cx + e.rx} ${e.cy + e.ry * 0.25}`}
              fill="none"
              stroke="#2b190f"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          </g>
        ))}
        <g transform={`translate(${m.cx} ${openTop}) rotate(${m.tilt})`} className="mouth-wrap">
          <ellipse cx="0" cy={m.ry * 0.7} rx={m.rx + 4} ry={m.ry + 4} fill={m.lip} filter={`url(#soft-${uid})`} className="mouth-cover" />
          <g className="mouth">
            <ellipse cx="0" cy={m.ry * 0.9} rx={m.rx + 2.5} ry={m.ry + 1.5} fill={m.lip} stroke="#7a3329" strokeWidth="1.2" />
            <ellipse cx="0" cy={m.ry * 0.9} rx={m.rx - 2.5} ry={m.ry - 1} fill="#3a0f12" />
            <ellipse cx="0" cy={m.ry * 1.45} rx={m.rx * 0.5} ry={m.ry * 0.42} fill="#d0605c" />
            <rect x={-(m.rx - 6)} y={m.ry * 0.1} width={(m.rx - 6) * 2} height={m.ry * 0.28} rx="1.5" fill="#f6efe2" />
          </g>
        </g>
          </svg>
        </span>
      </span>
    </span>
  );
}
