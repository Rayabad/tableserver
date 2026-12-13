import { o as __toESM } from "../_runtime.mjs";
import { L as require_react, v as require_jsx_runtime } from "../_libs/@tanstack/react-router+[...].mjs";
import { c as BookOpen, i as Users, l as ArrowRight, n as VolumeX, o as Copy, r as Volume2, s as Check, t as X } from "../_libs/lucide-react.mjs";
import { n as clsx, t as cva } from "../_libs/class-variance-authority+clsx.mjs";
import { t as twMerge } from "../_libs/tailwind-merge.mjs";
import { t as create } from "../_libs/zustand.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/routes-1KKZvyrJ.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function cn(...inputs) {
	return twMerge(clsx(inputs));
}
var buttonVariants = cva("inline-flex items-center justify-center gap-2 font-medium transition-[opacity,transform,background-color] duration-150 ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:pointer-events-none disabled:opacity-40 active:scale-[0.98] select-none", {
	variants: {
		variant: {
			primary: "bg-accent text-accent-fg hover:opacity-90",
			ghost: "bg-transparent text-fg hover:bg-fg/10",
			outline: "bg-transparent text-fg shadow-[var(--shadow-border)] hover:bg-fg/10",
			claim: "bg-elevated text-fg shadow-[var(--shadow-border)] hover:bg-fg/10",
			mahjong: "bg-ivory text-ink hover:opacity-90",
			danger: "bg-transparent text-danger hover:bg-danger/10"
		},
		size: {
			sm: "h-9 px-3 text-sm rounded-[var(--radius-sm)]",
			md: "h-11 px-4 text-sm rounded-[var(--radius-md)]",
			lg: "h-12 px-5 text-base rounded-[var(--radius-md)]",
			tile: "h-12 min-w-12 px-3 rounded-[var(--radius-sm)]"
		}
	},
	defaultVariants: {
		variant: "primary",
		size: "md"
	}
});
function Button({ className, variant, size, ...props }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
		className: cn(buttonVariants({
			variant,
			size
		}), className),
		...props
	});
}
function HowToPlay({ onClose }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "result-scrim",
		onClick: onClose,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "result-card how-card",
			role: "dialog",
			"aria-labelledby": "how-title",
			onClick: (e) => e.stopPropagation(),
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "how-head",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						id: "how-title",
						className: "result-title",
						children: "How to play"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						className: "icon-btn",
						onClick: onClose,
						"aria-label": "Close",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { size: 18 })
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "how-body",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: [
							"Filipino mahjong is a 16-tile game. You win with ",
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "five bahay" }),
							" (sets) and a pair — 17 tiles after the last draw or claim."
						] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ul", { children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Bahay" }), " — a pung (three alike), a chow (run in one suit), or a kang (four alike)."] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Flowers" }), " — winds, dragons, flowers, and seasons. Expose them and draw a replacement. They never live in a bahay."] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Chow" }),
								" only from the player before you. ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Pong" }),
								" and ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "kang" }),
								" from anyone."
							] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Mahjong" }), " beats every other call. Kang beats pong beats chow."] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [
								"Alternate hands: ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "siete pares" }),
								" (seven pairs and one set) and ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "eskalera" }),
								" ",
								"(1-2-3, 4-5-6, 7-8-9 in one suit) pay extra."
							] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Bunot" }),
								" is a self-drawn win. ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Mano" }),
								" (dealer) pays and receives double. Stay mano if you win; otherwise the deal passes right."
							] })
						] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: "Tap a tile to select, tap again to discard. When a tile is in the air, Chow / Pong / Kang / Mahjong light up if they are legal." })
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					onClick: onClose,
					children: "Back to the table"
				})
			]
		})
	});
}
var SUITS = [
	"dots",
	"bams",
	"cracks"
];
function isSuited(kind) {
	return kind.startsWith("dots-") || kind.startsWith("bams-") || kind.startsWith("cracks-");
}
function isBonus(kind) {
	return kind.startsWith("wind-") || kind.startsWith("dragon-") || kind.startsWith("flower-") || kind.startsWith("season-");
}
function suitOf(kind) {
	return kind.slice(0, kind.lastIndexOf("-"));
}
function rankOf(kind) {
	return Number(kind.slice(kind.lastIndexOf("-") + 1));
}
function suitedKind(suit, rank) {
	return `${suit}-${rank}`;
}
function mulberry32(seed) {
	let a = seed >>> 0;
	return () => {
		a |= 0;
		a = a + 1831565813 | 0;
		let t = Math.imul(a ^ a >>> 15, 1 | a);
		t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
		return ((t ^ t >>> 14) >>> 0) / 4294967296;
	};
}
function fisherYates(arr, rnd) {
	const a = arr.slice();
	for (let i = a.length - 1; i > 0; i--) {
		const j = Math.floor(rnd() * (i + 1));
		[a[i], a[j]] = [a[j], a[i]];
	}
	return a;
}
function createWall(seed) {
	const tiles = [];
	for (const suit of SUITS) for (let rank = 1; rank <= 9; rank++) for (let copy = 0; copy < 4; copy++) {
		const kind = suitedKind(suit, rank);
		tiles.push({
			id: `${kind}-${copy}`,
			kind
		});
	}
	for (let rank = 1; rank <= 4; rank++) for (let copy = 0; copy < 4; copy++) tiles.push({
		id: `wind-${rank}-${copy}`,
		kind: `wind-${rank}`
	});
	for (let rank = 1; rank <= 3; rank++) for (let copy = 0; copy < 4; copy++) tiles.push({
		id: `dragon-${rank}-${copy}`,
		kind: `dragon-${rank}`
	});
	for (let rank = 1; rank <= 4; rank++) {
		tiles.push({
			id: `flower-${rank}-0`,
			kind: `flower-${rank}`
		});
		tiles.push({
			id: `season-${rank}-0`,
			kind: `season-${rank}`
		});
	}
	return fisherYates(tiles, mulberry32(seed));
}
function countKinds(tiles) {
	const m = /* @__PURE__ */ new Map();
	for (const t of tiles) m.set(t.kind, (m.get(t.kind) ?? 0) + 1);
	return m;
}
function tilesOfKind(tiles, kind, n) {
	const out = [];
	for (const t of tiles) if (t.kind === kind) {
		out.push(t);
		if (out.length === n) break;
	}
	return out;
}
function removeIds(tiles, ids) {
	const kill = new Set(ids);
	const out = [];
	for (const t of tiles) if (kill.has(t.id)) kill.delete(t.id);
	else out.push(t);
	return out;
}
function sortHand(tiles) {
	const order = (k) => {
		if (k.startsWith("dots-")) return 100 + rankOf(k);
		if (k.startsWith("bams-")) return 200 + rankOf(k);
		if (k.startsWith("cracks-")) return 300 + rankOf(k);
		if (k.startsWith("wind-")) return 400 + rankOf(k);
		if (k.startsWith("dragon-")) return 500 + rankOf(k);
		if (k.startsWith("flower-")) return 600 + rankOf(k);
		return 700 + rankOf(k);
	};
	return tiles.slice().sort((a, b) => order(a.kind) - order(b.kind) || a.id.localeCompare(b.id));
}
var KIND_LABEL = {
	"wind-1": "East",
	"wind-2": "South",
	"wind-3": "West",
	"wind-4": "North",
	"dragon-1": "Red",
	"dragon-2": "Green",
	"dragon-3": "White",
	"flower-1": "Plum",
	"flower-2": "Orchid",
	"flower-3": "Chrysanthemum",
	"flower-4": "Bamboo",
	"season-1": "Spring",
	"season-2": "Summer",
	"season-3": "Autumn",
	"season-4": "Winter"
};
function labelKind(kind) {
	if (KIND_LABEL[kind]) return KIND_LABEL[kind];
	const suit = suitOf(kind);
	const rank = rankOf(kind);
	if (suit === "dots") return `${rank} Circles`;
	if (suit === "bams") return `${rank} Bamboo`;
	if (suit === "cracks") return `${rank} Characters`;
	return kind;
}
var RED = "#c42a2a";
var GREEN = "#1c8a3c";
var TEAL = "#1b7d5c";
var BLUE = "#1a4fa0";
var INK = "#1a1612";
var IVORY = "#f6efe0";
var BAMBOO_TAN = "#c9a05a";
var SPARROW = "#8a5a32";
var SPARROW_LIT = "#c4a06a";
var SPARROW_DK = "#5a3818";
function Corner({ n, fill = INK }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("text", {
		x: "7",
		y: "13.5",
		fill,
		fontSize: "11",
		fontFamily: "ui-sans-serif, system-ui, sans-serif",
		fontWeight: 700,
		children: n
	});
}
function Coin({ cx, cy, r, fill }) {
	const ring = Math.max(1.2, r * .18);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("g", { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
			cx,
			cy,
			r,
			fill
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
			cx,
			cy,
			r: r * .62,
			fill: "none",
			stroke: IVORY,
			strokeWidth: ring
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
			cx,
			cy,
			r: r * .18,
			fill: IVORY
		})
	] });
}
function Dots({ n }) {
	if (n === 1) {
		const cx = 37;
		const cy = 54;
		return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("g", { children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Corner, { n: 1 }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
				cx,
				cy,
				r: 22.5,
				fill: TEAL
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
				cx,
				cy,
				r: 18.2,
				fill: "none",
				stroke: IVORY,
				strokeWidth: "2.3"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
				cx,
				cy,
				r: 15,
				fill: "#21956e"
			}),
			[
				0,
				45,
				90,
				135,
				180,
				225,
				270,
				315
			].map((a) => {
				const rad = a * Math.PI / 180;
				const px = cx + Math.cos(rad) * 7.2;
				const py = cy + Math.sin(rad) * 7.2;
				return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ellipse", {
					cx: px,
					cy: py,
					rx: 4,
					ry: 5.4,
					fill: IVORY,
					transform: `rotate(${a + 90} ${px} ${py})`
				}, a);
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
				cx,
				cy,
				r: 4.6,
				fill: TEAL
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
				cx,
				cy,
				r: 2,
				fill: IVORY
			})
		] });
	}
	const colorAt = (i) => {
		if (n === 5 && i === 4) return RED;
		if (n === 7 && i === 3) return RED;
		if (n === 8) return i % 2 === 0 ? TEAL : RED;
		if (n === 9) return i % 3 === 1 ? RED : TEAL;
		return TEAL;
	};
	const cells = [];
	const placeGrid = (cols, rows, xs, ys) => {
		for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) cells.push([xs[c], ys[r]]);
	};
	if (n === 2) cells.push([35, 30], [35, 70]);
	else if (n === 3) cells.push([22, 28], [35, 52], [48, 76]);
	else if (n === 4) placeGrid(2, 2, [22, 48], [32, 68]);
	else if (n === 5) cells.push([22, 28], [48, 28], [22, 72], [48, 72], [35, 50]);
	else if (n === 6) placeGrid(2, 3, [22, 48], [
		26,
		52,
		78
	]);
	else if (n === 7) cells.push([22, 24], [48, 24], [22, 50], [35, 50], [48, 50], [22, 76], [48, 76]);
	else if (n === 8) placeGrid(2, 4, [22, 48], [
		22,
		42,
		62,
		82
	]);
	else placeGrid(3, 3, [
		18,
		35,
		52
	], [
		24,
		52,
		80
	]);
	const r = n >= 8 ? 6.3 : n >= 6 ? 7 : 7.6;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("g", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Corner, { n }), cells.slice(0, n).map(([x, y], i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Coin, {
		cx: x,
		cy: y,
		r,
		fill: colorAt(i)
	}, i))] });
}
function Stick({ x, y, h = 28, color = GREEN, angle = 0 }) {
	const cx = x;
	const cy = y + h / 2;
	const cap = Math.min(6.2, h * .28);
	const w = 6.6;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("g", {
		transform: angle ? `rotate(${angle} ${cx} ${cy})` : void 0,
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ellipse", {
				cx: x,
				cy: y + cap * .48,
				rx: w * .48,
				ry: cap * .5,
				fill: color
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
				x: x - w * .28,
				y: y + cap * .35,
				width: w * .56,
				height: h - cap * .7,
				fill: color
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ellipse", {
				cx: x,
				cy: y + h - cap * .48,
				rx: w * .48,
				ry: cap * .5,
				fill: color
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ellipse", {
				cx: x,
				cy: y + h * .33,
				rx: w * .36,
				ry: 1.35,
				fill: IVORY,
				opacity: .88
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ellipse", {
				cx: x,
				cy: y + h * .67,
				rx: w * .36,
				ry: 1.35,
				fill: IVORY,
				opacity: .88
			})
		]
	});
}
function StickSpan({ x1, y1, x2, y2, color = GREEN }) {
	const dx = x2 - x1;
	const dy = y2 - y1;
	const h = Math.hypot(dx, dy);
	const cx = (x1 + x2) / 2;
	const cy = (y1 + y2) / 2;
	const angle = -Math.atan2(dx, dy) * 180 / Math.PI;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stick, {
		x: cx,
		y: cy - h / 2,
		h,
		angle,
		color
	});
}
function BamBird() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("g", { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Corner, { n: 1 }),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ellipse", {
			cx: 50,
			cy: 60,
			rx: 9,
			ry: 4.2,
			fill: SPARROW_DK,
			transform: "rotate(18 50 60)"
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ellipse", {
			cx: 48,
			cy: 57,
			rx: 6,
			ry: 3,
			fill: SPARROW,
			transform: "rotate(16 48 57)"
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ellipse", {
			cx: 34,
			cy: 58,
			rx: 15,
			ry: 12,
			fill: SPARROW
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ellipse", {
			cx: 32,
			cy: 55,
			rx: 11,
			ry: 8.5,
			fill: SPARROW_LIT
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ellipse", {
			cx: 38,
			cy: 60,
			rx: 10,
			ry: 6.5,
			fill: SPARROW_DK,
			transform: "rotate(-8 38 60)"
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
			cx: 22,
			cy: 48,
			r: 8.2,
			fill: SPARROW
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
			cx: 21,
			cy: 47,
			r: 6.4,
			fill: SPARROW_LIT
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
			d: "M14.2 48.2 L7.5 49.5 L14.2 51.6 Z",
			fill: "#d4a017"
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
			cx: 19.2,
			cy: 45.6,
			r: 1.7,
			fill: INK
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
			cx: 18.7,
			cy: 45.1,
			r: .5,
			fill: IVORY
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
			d: "M30 69 L28 80",
			stroke: SPARROW_DK,
			strokeWidth: "1.5",
			strokeLinecap: "round"
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
			d: "M40 69 L43 80",
			stroke: SPARROW_DK,
			strokeWidth: "1.5",
			strokeLinecap: "round"
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
			x: 20,
			y: 80,
			width: 30,
			height: 3.2,
			rx: 1.2,
			fill: GREEN
		})
	] });
}
function Bams({ n }) {
	if (n === 1) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BamBird, {});
	if (n === 8) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("g", { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Corner, { n: 8 }),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(StickSpan, {
			x1: 26,
			y1: 22,
			x2: 14,
			y2: 50
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(StickSpan, {
			x1: 26,
			y1: 22,
			x2: 35,
			y2: 50
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(StickSpan, {
			x1: 46,
			y1: 22,
			x2: 35,
			y2: 50
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(StickSpan, {
			x1: 46,
			y1: 22,
			x2: 56,
			y2: 50
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(StickSpan, {
			x1: 14,
			y1: 52,
			x2: 26,
			y2: 82
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(StickSpan, {
			x1: 35,
			y1: 52,
			x2: 26,
			y2: 82
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(StickSpan, {
			x1: 35,
			y1: 52,
			x2: 46,
			y2: 82
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(StickSpan, {
			x1: 56,
			y1: 52,
			x2: 46,
			y2: 82
		})
	] });
	const layout = [];
	if (n === 2) layout.push([35, 22], [35, 56]);
	else if (n === 3) layout.push([24, 22], [46, 22], [35, 56]);
	else if (n === 4) layout.push([24, 22], [46, 22], [24, 56], [46, 56]);
	else if (n === 5) layout.push([24, 18], [46, 18], [35, 44], [24, 68], [46, 68]);
	else if (n === 6) layout.push([24, 16], [46, 16], [24, 44], [46, 44], [24, 70], [46, 70]);
	else if (n === 7) layout.push([20, 16], [50, 16], [20, 44], [35, 44], [50, 44], [20, 70], [50, 70]);
	else layout.push([20, 16], [35, 16], [50, 16], [20, 42], [35, 42], [50, 42], [20, 68], [35, 68], [50, 68]);
	const h = n >= 9 ? 20 : 28;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("g", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Corner, { n }), layout.slice(0, n).map(([x, y], i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stick, {
		x,
		y,
		h,
		color: GREEN
	}, i))] });
}
var NUM = [
	"",
	"一",
	"二",
	"三",
	"四",
	"伍",
	"六",
	"七",
	"八",
	"九"
];
var WIND = [
	"",
	"東",
	"南",
	"西",
	"北"
];
function Glyph({ text, fill, y = 52, x = 35, size = 36 }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("text", {
		x,
		y,
		textAnchor: "middle",
		dominantBaseline: "middle",
		fill,
		fontSize: size,
		fontFamily: "var(--font-cjk), 'Noto Serif SC', serif",
		fontWeight: 900,
		children: text
	});
}
function PetalFlower({ cx, cy, color, petals = 5, r = 14 }) {
	const items = Array.from({ length: petals }, (_, i) => {
		const a = i * 360 / petals - 90;
		const rad = a * Math.PI / 180;
		const px = cx + Math.cos(rad) * r * .55;
		const py = cy + Math.sin(rad) * r * .55;
		return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ellipse", {
			cx: px,
			cy: py,
			rx: r * .42,
			ry: r * .55,
			fill: color,
			transform: `rotate(${a + 90} ${px} ${py})`
		}, i);
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("g", { children: [items, /* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
		cx,
		cy,
		r: r * .28,
		fill: "#e6c14a"
	})] });
}
function FlowerArt({ rank }) {
	if (rank === 1) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("g", { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Glyph, {
			text: "梅",
			fill: RED,
			y: 16,
			size: 13
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PetalFlower, {
			cx: 24,
			cy: 48,
			color: "#d45a6a",
			petals: 5,
			r: 11
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PetalFlower, {
			cx: 46,
			cy: 58,
			color: "#c42a2a",
			petals: 5,
			r: 13
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PetalFlower, {
			cx: 32,
			cy: 78,
			color: "#e07888",
			petals: 5,
			r: 9
		})
	] });
	if (rank === 2) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("g", { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Glyph, {
			text: "蘭",
			fill: RED,
			y: 16,
			size: 13
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
			d: "M35 88 L35 40",
			fill: "none",
			stroke: GREEN,
			strokeWidth: "2.2",
			strokeLinecap: "round"
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
			d: "M35 58 Q22 48 18 36",
			fill: "none",
			stroke: GREEN,
			strokeWidth: "1.6"
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
			d: "M35 52 Q48 42 52 30",
			fill: "none",
			stroke: GREEN,
			strokeWidth: "1.6"
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ellipse", {
			cx: 35,
			cy: 34,
			rx: 6,
			ry: 12,
			fill: "#c45a8a"
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ellipse", {
			cx: 22,
			cy: 40,
			rx: 5.5,
			ry: 11,
			fill: "#c45a8a",
			transform: "rotate(-38 22 40)"
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ellipse", {
			cx: 48,
			cy: 36,
			rx: 5.5,
			ry: 11,
			fill: "#d4789c",
			transform: "rotate(36 48 36)"
		})
	] });
	if (rank === 3) {
		const petals = Array.from({ length: 18 }, (_, i) => {
			const a = i * 360 / 18;
			const rad = (a - 90) * Math.PI / 180;
			const px = 35 + Math.cos(rad) * 11;
			const py = 52 + Math.sin(rad) * 11;
			return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ellipse", {
				cx: px,
				cy: py,
				rx: 3,
				ry: 10,
				fill: "#e0a020",
				transform: `rotate(${a} ${px} ${py})`
			}, i);
		});
		return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("g", { children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Glyph, {
				text: "菊",
				fill: RED,
				y: 16,
				size: 13
			}),
			petals,
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
				cx: 35,
				cy: 52,
				r: 5.5,
				fill: "#f0d060"
			})
		] });
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("g", { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Glyph, {
			text: "竹",
			fill: RED,
			y: 16,
			size: 13
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stick, {
			x: 26,
			y: 28,
			h: 52
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stick, {
			x: 40,
			y: 34,
			h: 46
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stick, {
			x: 48,
			y: 40,
			h: 38
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ellipse", {
			cx: 18,
			cy: 40,
			rx: 8,
			ry: 2.6,
			fill: GREEN,
			transform: "rotate(-28 18 40)"
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ellipse", {
			cx: 56,
			cy: 48,
			rx: 8,
			ry: 2.6,
			fill: GREEN,
			transform: "rotate(30 56 48)"
		})
	] });
}
function SeasonArt({ rank }) {
	if (rank === 1) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("g", { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Glyph, {
			text: "春",
			fill: RED,
			y: 16,
			size: 13
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PetalFlower, {
			cx: 35,
			cy: 52,
			color: "#e0789c",
			petals: 5,
			r: 16
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PetalFlower, {
			cx: 18,
			cy: 72,
			color: "#d45a7a",
			petals: 5,
			r: 8
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PetalFlower, {
			cx: 52,
			cy: 74,
			color: "#e898b0",
			petals: 5,
			r: 7
		})
	] });
	if (rank === 2) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("g", { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Glyph, {
			text: "夏",
			fill: GREEN,
			y: 16,
			size: 13
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ellipse", {
			cx: 35,
			cy: 58,
			rx: 18,
			ry: 8,
			fill: "#3a8fd4",
			opacity: .55
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ellipse", {
			cx: 35,
			cy: 46,
			rx: 13,
			ry: 9,
			fill: "#e8a0b4"
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ellipse", {
			cx: 35,
			cy: 44,
			rx: 9,
			ry: 6,
			fill: "#f0c0cc"
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
			cx: 35,
			cy: 44,
			r: 3.2,
			fill: "#f0d060"
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
			x: 33,
			y: 54,
			width: 4,
			height: 14,
			rx: 1,
			fill: GREEN
		})
	] });
	if (rank === 3) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("g", { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Glyph, {
			text: "秋",
			fill: "#c45c28",
			y: 16,
			size: 13
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
			d: "M35 28 L46 58 L24 58 Z",
			fill: "#c45c28"
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
			d: "M35 36 L54 64 L16 64 Z",
			fill: "#d97838"
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
			d: "M22 48 L32 70 L12 70 Z",
			fill: "#e09040"
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
			x: 33,
			y: 64,
			width: 4,
			height: 16,
			rx: 1,
			fill: "#6b3a18"
		})
	] });
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("g", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Glyph, {
		text: "冬",
		fill: BLUE,
		y: 42,
		size: 36
	}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
		d: "M14 78 Q35 68 56 78",
		fill: "none",
		stroke: "#cfd8e4",
		strokeWidth: "3.2",
		strokeLinecap: "round"
	})] });
}
function TileFace({ kind }) {
	const suit = suitOf(kind);
	const rank = rankOf(kind);
	if (suit === "dots") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dots, { n: rank });
	if (suit === "bams") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bams, { n: rank });
	if (suit === "cracks") {
		const fill = rank === 1 || rank === 5 || rank === 9 ? RED : INK;
		return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("g", { children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Corner, {
				n: rank,
				fill
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Glyph, {
				text: NUM[rank] ?? String(rank),
				fill,
				y: 42,
				size: rank === 5 ? 28 : 34
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Glyph, {
				text: "萬",
				fill,
				y: 76,
				size: 24
			})
		] });
	}
	if (suit === "wind") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Glyph, {
		text: WIND[rank] ?? "",
		fill: BLUE,
		size: 46
	});
	if (suit === "dragon") {
		if (rank === 1) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Glyph, {
			text: "中",
			fill: RED,
			size: 48
		});
		if (rank === 2) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Glyph, {
			text: "發",
			fill: GREEN,
			size: 44
		});
		return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Glyph, {
			text: "白",
			fill: BLUE,
			size: 48
		});
	}
	if (suit === "flower") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FlowerArt, { rank });
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SeasonArt, { rank });
}
function TileBack() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("g", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
		x: "11",
		y: "13",
		width: "48",
		height: "74",
		rx: "3",
		fill: "none",
		stroke: BAMBOO_TAN,
		strokeWidth: "1.3",
		opacity: .7
	}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
		x: "16",
		y: "18",
		width: "38",
		height: "64",
		rx: "2",
		fill: "none",
		stroke: BAMBOO_TAN,
		strokeWidth: "0.8",
		opacity: .45
	})] });
}
var SIZE = {
	hand: "w-[2.65rem] h-[3.7rem] sm:w-[3.15rem] sm:h-[4.4rem]",
	meld: "w-[1.85rem] h-[2.55rem] sm:w-[2.1rem] sm:h-[2.95rem]",
	discard: "w-[1.7rem] h-[2.35rem] sm:w-[1.9rem] sm:h-[2.65rem]",
	wall: "w-[1.15rem] h-[1.6rem]",
	tiny: "w-[1.35rem] h-[1.9rem]"
};
function MahjongTile({ tile, faceUp = true, selected = false, dimmed = false, size = "hand", onClick, title }) {
	const inner = /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
		className: cn("tile-body relative block h-full w-full", selected && "selected", dimmed && "opacity-45", !faceUp && "facedown"),
		title,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("svg", {
			viewBox: "0 0 70 100",
			className: "h-full w-full",
			"aria-hidden": true,
			children: faceUp && tile ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TileFace, { kind: tile.kind }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TileBack, {})
		})
	});
	if (onClick) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
		type: "button",
		onClick,
		className: cn("tile-btn", SIZE[size], selected && "z-10"),
		"aria-pressed": selected,
		"aria-label": title ?? tile?.kind ?? "tile",
		children: inner
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
		className: cn("tile-btn pointer-events-none", SIZE[size]),
		children: inner
	});
}
var SAMPLE = [
	{
		id: "s1",
		kind: "dots-1"
	},
	{
		id: "s2",
		kind: "bams-1"
	},
	{
		id: "s3",
		kind: "bams-8"
	},
	{
		id: "s4",
		kind: "cracks-1"
	},
	{
		id: "s5",
		kind: "cracks-5"
	},
	{
		id: "s6",
		kind: "dragon-3"
	}
];
function Lobby({ name, onName, onSit, onOpen, onJoin, onHelp }) {
	const [code, setCode] = (0, import_react.useState)("");
	const [joinOpen, setJoinOpen] = (0, import_react.useState)(false);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "lobby",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "lobby-inner",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "lobby-kicker",
					children: "Filipino mahjong parlor"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "lobby-title",
					children: "Mesa"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "lobby-lede",
					children: "Sixteen tiles. Five bahay and a pair. Sit against the house, or open a table so friends can take the other chairs."
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "lobby-sample",
					"aria-hidden": true,
					children: SAMPLE.map((t) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MahjongTile, {
						tile: t,
						size: "hand"
					}, t.id))
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
					className: "name-field",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Your name" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						value: name,
						maxLength: 18,
						onChange: (e) => onName(e.target.value),
						placeholder: "Name",
						autoComplete: "nickname"
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "lobby-actions",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
						size: "lg",
						onClick: onSit,
						className: "w-full sm:w-auto",
						children: ["Sit versus house", /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { size: 16 })]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
						size: "lg",
						variant: "outline",
						onClick: onOpen,
						className: "w-full sm:w-auto",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, { size: 16 }), "Open a table"]
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "join-row",
					children: [joinOpen ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
						className: "join-form",
						onSubmit: (e) => {
							e.preventDefault();
							const c = code.trim().toUpperCase();
							if (c.length >= 3) onJoin(c);
						},
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							value: code,
							onChange: (e) => setCode(e.target.value.toUpperCase()),
							placeholder: "TABLE CODE",
							maxLength: 8,
							autoCapitalize: "characters",
							className: "code-input",
							"aria-label": "Table code"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							type: "submit",
							disabled: code.trim().length < 3,
							children: "Join"
						})]
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						className: "text-link",
						onClick: () => setJoinOpen(true),
						children: "Join with a code"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						className: "text-link",
						onClick: onHelp,
						children: "How Filipino mahjong works"
					})]
				})
			]
		})
	});
}
var SEAT_WIND = [
	"East",
	"South",
	"West",
	"North"
];
var HOUSE_NAMES = [
	"Rosa",
	"Jun",
	"Liza"
];
function relativeSeat(you, seat) {
	const d = ((seat - you) % 4 + 4) % 4;
	if (d === 0) return "south";
	if (d === 1) return "east";
	if (d === 2) return "north";
	return "west";
}
function phaseCopy(view) {
	const p = view.phase;
	if (p.t === "idle") return "Waiting to deal";
	if (p.t === "draw") {
		const name = view.players[p.seat]?.name ?? "Player";
		return p.seat === view.you ? "Draw a tile" : `${name} draws`;
	}
	if (p.t === "discard") {
		const name = view.players[p.seat]?.name ?? "Player";
		return p.seat === view.you ? "Discard a tile" : `${name} discards`;
	}
	if (p.t === "claims") return "A tile is in the air";
	if (p.t === "result") {
		const w = p.result.winner;
		if (w == null) return "The wall is gone";
		return `${view.players[w]?.name ?? "Player"} — Mahjong`;
	}
	return "";
}
function SeatRack({ view, seat, where }) {
	const p = view.players[seat];
	const active = (view.phase.t === "draw" || view.phase.t === "discard") && view.phase.seat === seat;
	const isDealer = view.dealer === seat;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: cn("seat-rack", where === "north" && "seat-north", where === "east" && "seat-east", where === "west" && "seat-west", active && "is-active"),
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "seat-meta",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: "seat-name",
					children: [p.name, isDealer ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "seat-mano",
						children: "Mano"
					}) : null]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "seat-chips tabular-nums",
					children: p.chips
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: cn("seat-tiles", where !== "north" && "seat-tiles-side"),
				children: [p.melds.map((m, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "meld-group",
					children: m.tiles.map((t) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MahjongTile, {
						tile: t,
						size: "tiny",
						faceUp: !m.concealed
					}, t.id))
				}, `m-${i}`)), where === "north" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "hidden-hand",
					children: Array.from({ length: Math.min(p.handCount, 16) }).map((_, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MahjongTile, {
						size: "tiny",
						faceUp: false
					}, i))
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: "hand-count tabular-nums",
					children: [p.handCount, " tiles"]
				})]
			}),
			p.flowers.length ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "flower-row",
				children: p.flowers.map((t) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MahjongTile, {
					tile: t,
					size: "tiny"
				}, t.id))
			}) : null
		]
	});
}
function MahjongTable({ view, selectedId, onSelect, onAction, onLeave, onHelp, muted, onToggleMute }) {
	const you = view.you;
	const yours = view.players[you];
	const yourTurnDiscard = view.phase.t === "discard" && view.phase.seat === you;
	const yourTurnDraw = view.phase.t === "draw" && view.phase.seat === you;
	const claiming = view.phase.t === "claims" && view.phase.humanSeats.includes(you);
	const claims = view.legalClaims;
	const has = (k) => claims.some((c) => c.kind === k);
	const chows = claims.filter((c) => c.kind === "chow");
	const [chowPick, setChowPick] = (0, import_react.useState)(false);
	(0, import_react.useEffect)(() => {
		setChowPick(false);
	}, [view.phase]);
	const byRel = (0, import_react.useMemo)(() => {
		const map = {
			north: 2,
			east: 1,
			west: 3,
			south: you
		};
		for (const p of view.players) {
			const r = relativeSeat(you, p.seat);
			if (r === "north") map.north = p.seat;
			if (r === "east") map.east = p.seat;
			if (r === "west") map.west = p.seat;
		}
		return map;
	}, [view.players, you]);
	const lastDiscard = view.discards[view.discards.length - 1];
	const claimTile = view.phase.t === "claims" ? view.phase.tile : lastDiscard?.tile;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "table-shell",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
				className: "table-hud",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "hud-left",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "hud-kicker",
							children: ["Round ", view.round]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "hud-status",
							children: phaseCopy(view)
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "hud-mid",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "hud-stat",
								children: ["Wall ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
									className: "tabular-nums",
									children: view.wallLeft
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "hud-stat",
								children: [SEAT_WIND[view.dealer], " wind"]
							}),
							view.waiting ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "hud-wait",
								children: "Waiting"
							}) : null
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "hud-right",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								className: "icon-btn",
								onClick: onToggleMute,
								"aria-label": muted ? "Unmute" : "Mute",
								children: muted ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(VolumeX, { size: 18 }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Volume2, { size: 18 })
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								className: "icon-btn",
								onClick: onHelp,
								"aria-label": "How to play",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BookOpen, { size: 18 })
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								className: "icon-btn",
								onClick: onLeave,
								"aria-label": "Leave table",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { size: 18 })
							})
						]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "felt-wrap",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SeatRack, {
						view,
						seat: byRel.north,
						where: "north"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SeatRack, {
						view,
						seat: byRel.west,
						where: "west"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SeatRack, {
						view,
						seat: byRel.east,
						where: "east"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "felt-center",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "discard-grid",
							children: [view.discards.map((d, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MahjongTile, {
								tile: d.tile,
								size: "discard",
								dimmed: i < view.discards.length - 1 && view.phase.t === "claims"
							}, d.tile.id)), view.discards.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "discard-empty",
								children: "Discards fall here"
							}) : null]
						})
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "player-panel",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "player-meta",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "seat-name",
							children: [yours.name, view.dealer === you ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "seat-mano",
								children: "Mano"
							}) : null]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "chips-line tabular-nums",
							children: [yours.chips, " chips"]
						})] }), yours.flowers.length ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flower-row mine",
							children: yours.flowers.map((t) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MahjongTile, {
								tile: t,
								size: "tiny"
							}, t.id))
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "muted-note",
							children: "No flowers"
						})]
					}),
					yours.melds.length ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "my-melds",
						children: yours.melds.map((m, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							className: "meld-group",
							disabled: !view.canSagasa.includes(i),
							onClick: () => onAction({
								type: "sagasa",
								seat: you,
								meldIndex: i
							}),
							title: view.canSagasa.includes(i) ? "Sagasa — kang this pung" : m.type,
							children: m.tiles.map((t) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MahjongTile, {
								tile: t,
								size: "meld",
								faceUp: !m.concealed
							}, t.id))
						}, i))
					}) : null,
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "hand-rack",
						"aria-label": "Your hand",
						children: view.hand.map((t) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MahjongTile, {
							tile: t,
							size: "hand",
							selected: selectedId === t.id,
							onClick: () => {
								if (!yourTurnDiscard) {
									onSelect(selectedId === t.id ? null : t.id);
									return;
								}
								if (selectedId === t.id) onAction({
									type: "discard",
									seat: you,
									tileId: t.id
								});
								else onSelect(t.id);
							},
							title: labelKind(t.kind)
						}, t.id))
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "call-bar",
						children: [
							yourTurnDraw ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								size: "lg",
								onClick: () => onAction({
									type: "draw",
									seat: you
								}),
								children: "Draw"
							}) : null,
							yourTurnDiscard ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								size: "lg",
								disabled: !selectedId,
								onClick: () => selectedId && onAction({
									type: "discard",
									seat: you,
									tileId: selectedId
								}),
								children: "Discard"
							}) : null,
							view.canSecretKong.map((kind) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								variant: "claim",
								onClick: () => onAction({
									type: "secret_kong",
									seat: you,
									kind
								}),
								children: "Secret kang"
							}, kind)),
							claiming || has("mahjong") ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									variant: "claim",
									disabled: !has("chow"),
									onClick: () => {
										if (chows.length > 1) setChowPick(true);
										else {
											const c = chows[0];
											onAction({
												type: "claim",
												seat: you,
												kind: "chow",
												chowTileIds: c?.chowTiles ? [c.chowTiles[0].id, c.chowTiles[1].id] : void 0
											});
										}
									},
									children: "Chow"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									variant: "claim",
									disabled: !has("pung"),
									onClick: () => onAction({
										type: "claim",
										seat: you,
										kind: "pung"
									}),
									children: "Pong"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									variant: "claim",
									disabled: !has("kong"),
									onClick: () => onAction({
										type: "claim",
										seat: you,
										kind: "kong"
									}),
									children: "Kang"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									variant: "mahjong",
									disabled: !has("mahjong"),
									onClick: () => onAction({
										type: "claim",
										seat: you,
										kind: "mahjong"
									}),
									children: "Mahjong"
								}),
								claiming ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									variant: "ghost",
									onClick: () => onAction({
										type: "pass",
										seat: you
									}),
									children: "Pass"
								}) : null
							] }) : null
						]
					}),
					claiming && claimTile ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "claim-hint",
						children: [
							labelKind(claimTile.kind),
							" was discarded",
							view.phase.t === "claims" ? " — call or pass" : ""
						]
					}) : yourTurnDiscard && selectedId ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "claim-hint",
						children: "Tap again to discard"
					}) : null,
					chowPick ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "chow-pick",
						children: chows.map((c, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							className: "chow-option",
							onClick: () => {
								onAction({
									type: "claim",
									seat: you,
									kind: "chow",
									chowTileIds: c.chowTiles ? [c.chowTiles[0].id, c.chowTiles[1].id] : void 0
								});
								setChowPick(false);
							},
							children: [c.chowTiles?.map((t) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MahjongTile, {
								tile: t,
								size: "meld"
							}, t.id)), claimTile ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MahjongTile, {
								tile: claimTile,
								size: "meld"
							}) : null]
						}, i))
					}) : null
				]
			}),
			view.phase.t === "result" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ResultOverlay, {
				view,
				onNext: () => onAction({ type: "next_round" }),
				onLeave
			}) : null
		]
	});
}
function ResultOverlay({ view, onNext, onLeave }) {
	if (view.phase.t !== "result") return null;
	const r = view.phase.result;
	const winner = r.winner != null ? view.players[r.winner] : null;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "result-scrim",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "result-card",
			role: "dialog",
			"aria-labelledby": "result-title",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "hud-kicker",
					children: r.way === "draw" ? "Patay" : r.way === "bisaklat" ? "Bisaklat" : "Mahjong"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					id: "result-title",
					className: "result-title",
					children: winner ? `${winner.name} wins` : "The wall is gone"
				}),
				r.patterns.length ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "result-patterns",
					children: r.patterns.join(" · ")
				}) : null,
				r.hand.length ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "result-hand",
					children: [r.melds.map((m, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "meld-group",
						children: m.tiles.map((t) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MahjongTile, {
							tile: t,
							size: "meld",
							faceUp: !m.concealed
						}, t.id))
					}, i)), r.hand.map((t) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MahjongTile, {
						tile: t,
						size: "meld"
					}, t.id))]
				}) : null,
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
					className: "pay-list",
					children: view.players.map((p) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: p.name }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: cn("tabular-nums", r.payments[p.seat] > 0 && "text-win", r.payments[p.seat] < 0 && "text-danger"),
						children: [r.payments[p.seat] > 0 ? "+" : "", r.payments[p.seat]]
					})] }, p.seat))
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "result-actions",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						size: "lg",
						onClick: onNext,
						children: "Next round"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "ghost",
						onClick: onLeave,
						children: "Leave table"
					})]
				})
			]
		})
	});
}
function dec(counts, kind, n) {
	const v = (counts.get(kind) ?? 0) - n;
	if (v > 0) counts.set(kind, v);
	else counts.delete(kind);
}
function firstKind(counts) {
	for (const k of counts.keys()) return k;
	return null;
}
function leftoverAfter(counts, tiles) {
	const leftover = [];
	const used = /* @__PURE__ */ new Map();
	for (const t of tiles) {
		const remain = counts.get(t.kind) ?? 0;
		const u = used.get(t.kind) ?? 0;
		if (u < remain) {
			leftover.push(t);
			used.set(t.kind, u + 1);
		}
	}
	return leftover;
}
function canMakeSets(counts) {
	const kind = firstKind(counts);
	if (!kind) return true;
	const n = counts.get(kind) ?? 0;
	if (n >= 4) {
		dec(counts, kind, 4);
		if (canMakeSets(counts)) return true;
		counts.set(kind, (counts.get(kind) ?? 0) + 4);
	}
	if (n >= 3) {
		dec(counts, kind, 3);
		if (canMakeSets(counts)) return true;
		counts.set(kind, (counts.get(kind) ?? 0) + 3);
	}
	if (isSuited(kind)) {
		const suit = suitOf(kind);
		const r = rankOf(kind);
		if (r <= 7) {
			const k2 = suitedKind(suit, r + 1);
			const k3 = suitedKind(suit, r + 2);
			if ((counts.get(k2) ?? 0) >= 1 && (counts.get(k3) ?? 0) >= 1) {
				dec(counts, kind, 1);
				dec(counts, k2, 1);
				dec(counts, k3, 1);
				if (canMakeSets(counts)) return true;
				counts.set(kind, (counts.get(kind) ?? 0) + 1);
				counts.set(k2, (counts.get(k2) ?? 0) + 1);
				counts.set(k3, (counts.get(k3) ?? 0) + 1);
			}
		}
	}
	return false;
}
function isAllPairs(tiles, pairCount) {
	if (tiles.length !== pairCount * 2) return false;
	const c = countKinds(tiles);
	let pairs = 0;
	for (const n of c.values()) if (n === 2) pairs += 1;
	else if (n === 4) pairs += 2;
	else return false;
	return pairs === pairCount;
}
function isSevenPairsPlusSet(tiles) {
	if (tiles.length !== 17) return false;
	const base = countKinds(tiles);
	for (const [kind, n] of base) if (n >= 3) {
		const c = new Map(base);
		dec(c, kind, 3);
		if (isAllPairs(leftoverAfter(c, tiles), 7)) return true;
	}
	for (const kind of base.keys()) {
		if (!isSuited(kind)) continue;
		const suit = suitOf(kind);
		const r = rankOf(kind);
		if (r > 7) continue;
		const k2 = suitedKind(suit, r + 1);
		const k3 = suitedKind(suit, r + 2);
		if ((base.get(k2) ?? 0) < 1 || (base.get(k3) ?? 0) < 1) continue;
		const c = new Map(base);
		dec(c, kind, 1);
		dec(c, k2, 1);
		dec(c, k3, 1);
		if (isAllPairs(leftoverAfter(c, tiles), 7)) return true;
	}
	return false;
}
function isStandardWin(concealed) {
	const n = concealed.length;
	if (n < 2 || (n - 2) % 3 !== 0) return false;
	const counts = countKinds(concealed);
	for (const [kind, num] of counts) if (num >= 2) {
		const c = new Map(counts);
		dec(c, kind, 2);
		if (canMakeSets(c)) return true;
	}
	return false;
}
function isSevenPairsPattern(concealed, exposed) {
	if (exposed.length === 1 && concealed.length === 14) return isAllPairs(concealed, 7);
	if (exposed.length === 0 && concealed.length === 17) return isSevenPairsPlusSet(concealed);
	return false;
}
function isWinningHand(concealed, exposed) {
	const needSets = 5 - exposed.length;
	const n = concealed.length;
	if (needSets < 0) return false;
	if (isSevenPairsPattern(concealed, exposed)) return true;
	if (needSets === 0) return n === 2 && concealed[0].kind === concealed[1].kind;
	return isStandardWin(concealed);
}
function winningTiles(concealed, exposed) {
	const hits = [];
	for (const suit of SUITS) for (let r = 1; r <= 9; r++) {
		const kind = suitedKind(suit, r);
		const ghost = {
			id: `wait-${kind}`,
			kind
		};
		if (isWinningHand([...concealed, ghost], exposed)) hits.push(kind);
	}
	return hits;
}
function hasEscalera(concealed, exposed) {
	const all = [...concealed];
	for (const m of exposed) if (m.type === "chow") all.push(...m.tiles);
	for (const suit of SUITS) {
		const poolOf = () => all.filter((t) => suitOf(t.kind) === suit).map((t) => rankOf(t.kind));
		const takeSeq = (ranks, a) => {
			for (const x of [
				a,
				a + 1,
				a + 2
			]) {
				const i = ranks.indexOf(x);
				if (i < 0) return false;
				ranks.splice(i, 1);
			}
			return true;
		};
		const ranks = poolOf();
		if (takeSeq(ranks, 1) && takeSeq(ranks, 4) && takeSeq(ranks, 7)) return true;
	}
	return false;
}
function isFlush(concealed, exposed) {
	const suits = /* @__PURE__ */ new Set();
	const consider = (k) => {
		if (isSuited(k)) suits.add(suitOf(k));
	};
	for (const t of concealed) consider(t.kind);
	for (const m of exposed) for (const t of m.tiles) consider(t.kind);
	return suits.size === 1;
}
function pungsOnly(counts) {
	const kind = firstKind(counts);
	if (!kind) return true;
	const n = counts.get(kind) ?? 0;
	if (n >= 4) {
		dec(counts, kind, 4);
		if (pungsOnly(counts)) return true;
		counts.set(kind, (counts.get(kind) ?? 0) + 4);
	}
	if (n >= 3) {
		dec(counts, kind, 3);
		if (pungsOnly(counts)) return true;
		counts.set(kind, (counts.get(kind) ?? 0) + 3);
	}
	return false;
}
function chowsOnly(counts) {
	const kind = firstKind(counts);
	if (!kind) return true;
	if (!isSuited(kind)) return false;
	const suit = suitOf(kind);
	const r = rankOf(kind);
	if (r > 7) return false;
	const k2 = suitedKind(suit, r + 1);
	const k3 = suitedKind(suit, r + 2);
	if ((counts.get(k2) ?? 0) < 1 || (counts.get(k3) ?? 0) < 1) return false;
	dec(counts, kind, 1);
	dec(counts, k2, 1);
	dec(counts, k3, 1);
	return chowsOnly(counts);
}
function isAllPungs(concealed, exposed) {
	if (exposed.some((m) => m.type === "chow")) return false;
	const counts = countKinds(concealed);
	for (const [kind, num] of counts) if (num >= 2) {
		const c = new Map(counts);
		dec(c, kind, 2);
		if (pungsOnly(c)) return true;
	}
	return false;
}
function isAllChows(concealed, exposed) {
	if (exposed.some((m) => m.type !== "chow")) return false;
	const counts = countKinds(concealed);
	for (const [kind, num] of counts) if (num >= 2) {
		const c = new Map(counts);
		dec(c, kind, 2);
		if (chowsOnly(c)) return true;
	}
	return false;
}
function runWinSelfTest() {
	const fails = [];
	const T = (kind, i) => ({
		id: `${kind}-t${i}`,
		kind
	});
	const many = (kind, n) => Array.from({ length: n }, (_, i) => T(kind, i));
	const seq = (suit, a, tag) => [
		T(suitedKind(suit, a), tag),
		T(suitedKind(suit, a + 1), tag),
		T(suitedKind(suit, a + 2), tag)
	];
	if (!isWinningHand([
		...many("dots-1", 3),
		...many("dots-2", 3),
		...many("dots-3", 3),
		...many("dots-4", 3),
		...many("dots-5", 3),
		...many("dots-6", 2)
	], [])) fails.push("all pungs");
	const mixed = [
		...seq("dots", 1, 0),
		...seq("dots", 4, 0),
		...seq("dots", 7, 0),
		...seq("bams", 1, 0),
		...seq("bams", 4, 0),
		...many("cracks-8", 2)
	];
	if (!isWinningHand(mixed, [])) fails.push("escalera mixed");
	if (!hasEscalera(mixed, [])) fails.push("detect escalera");
	if (isWinningHand([
		...many("dots-1", 3),
		...many("dots-9", 2),
		...many("bams-3", 3)
	], [])) fails.push("false positive short");
	if (!isWinningHand([
		...many("dots-1", 2),
		...many("dots-3", 2),
		...many("dots-5", 2),
		...many("dots-7", 2),
		...many("bams-2", 2),
		...many("bams-4", 2),
		...many("bams-6", 2),
		...many("cracks-1", 3)
	], [])) fails.push("siete pares");
	if (!winningTiles([
		...many("dots-1", 3),
		...many("dots-2", 3),
		...many("dots-3", 3),
		...many("dots-4", 3),
		...many("dots-8", 2),
		T("dots-9", 0)
	], []).includes("dots-9")) fails.push("waiting 9 dots");
	return fails;
}
function scoreWin(opts) {
	const { player, concealed, way, discardCount } = opts;
	const exposed = player.melds;
	const patterns = ["Mahjong"];
	let points = 20;
	if (way === "bunot") {
		points += 10;
		patterns.push("Bunot");
	}
	if (way === "bisaklat") {
		points += 40;
		patterns.push("Bisaklat");
	}
	if (discardCount < 5 && way !== "bisaklat") {
		points += 50;
		patterns.push("Before the fifth");
	}
	if (player.flowers.length === 0) {
		points += 25;
		patterns.push("No flowers");
	}
	if (exposed.length === 0) {
		points += 25;
		patterns.push("All up");
	}
	if (concealed.length <= 2 && exposed.length >= 5) {
		points += 25;
		patterns.push("All down");
	}
	if (isAllChows(concealed, exposed)) {
		points += 25;
		patterns.push("All chow");
	}
	if (isAllPungs(concealed, exposed)) {
		points += 25;
		patterns.push("All pung");
	}
	if (isFlush(concealed, exposed)) {
		points += 25;
		patterns.push("Flush");
	}
	if (hasEscalera(concealed, exposed)) {
		points += 50;
		patterns.push("Eskalera");
	}
	if (isSevenPairsPattern(concealed, exposed)) {
		points += 25;
		patterns.push("Siete pares");
	}
	if (way !== "bisaklat" && opts.winTile) {
		if (winningTiles(concealed.filter((t) => t.id !== opts.winTile?.id), exposed).length === 1) {
			points += 10;
			patterns.push("Single wait");
		}
	}
	if (player.seat === opts.dealer) patterns.push("Mano");
	return {
		points,
		patterns
	};
}
function settlePayments(opts) {
	const pay = [
		0,
		0,
		0,
		0
	];
	const { winner, points, way, from, dealer } = opts;
	const involved = (seat) => seat === dealer || winner === dealer ? 2 : 1;
	if (way === "bunot" || way === "bisaklat" || from == null) for (let s = 0; s < 4; s++) {
		if (s === winner) continue;
		const amt = points * involved(s);
		pay[s] -= amt;
		pay[winner] += amt;
	}
	else {
		const amt = points * 2 * involved(from);
		pay[from] -= amt;
		pay[winner] += amt;
	}
	return pay;
}
var AI_THINK_MS = 720;
var CLAIM_HUMAN_MS = 8e3;
function seatOf(n) {
	return (n % 4 + 4) % 4;
}
function clone(v) {
	return structuredClone(v);
}
function pushLog(state, text) {
	state.logSeq += 1;
	state.log = [...state.log.slice(-36), {
		id: state.logSeq,
		text
	}];
}
function thinkUntil(now, player) {
	return player.kind === "ai" ? now + AI_THINK_MS : now;
}
function findChowOptions(hand, discard) {
	if (!isSuited(discard.kind)) return [];
	const suit = suitOf(discard.kind);
	const r = rankOf(discard.kind);
	const pool = hand.filter((t) => isSuited(t.kind) && suitOf(t.kind) === suit);
	const options = [];
	const take = (a, b) => {
		const ta = pool.find((t) => rankOf(t.kind) === a);
		if (!ta) return;
		const tb = pool.find((t) => t.id !== ta.id && rankOf(t.kind) === b);
		if (ta && tb) options.push([ta, tb]);
	};
	if (r >= 3) take(r - 2, r - 1);
	if (r >= 2 && r <= 8) take(r - 1, r + 1);
	if (r <= 7) take(r + 1, r + 2);
	return options;
}
function collectClaims(player, discard, from) {
	if (player.seat === from) return [];
	const claims = [];
	const hand = player.hand;
	if (isWinningHand([...hand, discard], player.melds)) claims.push({
		seat: player.seat,
		kind: "mahjong"
	});
	const n = hand.filter((t) => t.kind === discard.kind).length;
	if (n >= 3) claims.push({
		seat: player.seat,
		kind: "kong"
	});
	if (n >= 2) claims.push({
		seat: player.seat,
		kind: "pung"
	});
	if (player.seat === seatOf(from + 1)) for (const pair of findChowOptions(hand, discard)) claims.push({
		seat: player.seat,
		kind: "chow",
		chowTiles: pair
	});
	return claims;
}
function bestClaim(queued, from) {
	const dist = (s) => seatOf(s - from + 4) || 4;
	const pick = (kind) => queued.filter((c) => c.kind === kind).sort((a, b) => dist(a.seat) - dist(b.seat))[0];
	return pick("mahjong") ?? pick("kong") ?? pick("pung") ?? pick("chow") ?? null;
}
function drawFrom(state, dead) {
	if (dead) {
		if (state.dead.length) return state.dead.pop() ?? null;
		if (state.wall.length) return state.wall.pop() ?? null;
		return null;
	}
	if (state.wall.length) return state.wall.pop() ?? null;
	return null;
}
function payEach(state, to, amount, reason) {
	for (let s = 0; s < 4; s++) {
		if (s === to) continue;
		state.players[s].chips -= amount;
		state.players[to].chips += amount;
	}
	pushLog(state, reason);
}
function replaceFlowersFor(state, seat) {
	const p = state.players[seat];
	let guard = 0;
	while (guard++ < 24) {
		const bonus = p.hand.filter((t) => isBonus(t.kind));
		if (!bonus.length) break;
		p.hand = p.hand.filter((t) => !isBonus(t.kind));
		p.flowers.push(...bonus);
		for (const f of bonus) {
			const repl = drawFrom(state, true);
			if (repl) p.hand.push(repl);
		}
		if (p.flowers.length >= 13 && p.flowers.length - bonus.length < 13) payEach(state, seat, 20, `${p.name} collects 13 flowers.`);
		if (p.flowers.length >= 16 && p.flowers.length - bonus.length < 16) payEach(state, seat, 20, `${p.name} collects 16 flowers.`);
	}
	p.hand = sortHand(p.hand);
}
function replaceAllFlowers(state) {
	for (let i = 0; i < 8; i++) {
		let any = false;
		for (let s = 0; s < 4; s++) if (state.players[s].hand.some((t) => isBonus(t.kind))) {
			any = true;
			replaceFlowersFor(state, s);
		}
		if (!any) break;
	}
}
function finishWin(state, winner, way, from, tile) {
	const player = state.players[winner];
	const { points, patterns } = scoreWin({
		player,
		concealed: player.hand,
		winTile: tile,
		way,
		discardCount: state.discards.length,
		dealer: state.dealer,
		from
	});
	const payments = settlePayments({
		winner,
		points,
		way,
		from,
		dealer: state.dealer
	});
	for (let s = 0; s < 4; s++) state.players[s].chips += payments[s];
	const result = {
		winner,
		way,
		from,
		tile,
		patterns,
		points,
		payments,
		hand: player.hand.slice(),
		melds: player.melds.slice(),
		flowers: player.flowers.slice()
	};
	pushLog(state, `${player.name} — Mahjong! ${patterns.filter((p) => p !== "Mahjong").join(" · ") || way}`);
	state.phase = {
		t: "result",
		result
	};
	return state;
}
function goDraw(state, seat, now) {
	if (state.wall.length === 0) {
		pushLog(state, "The wall is gone. Draw.");
		state.phase = {
			t: "result",
			result: {
				winner: null,
				way: "draw",
				from: null,
				tile: null,
				patterns: ["Patay"],
				points: 0,
				payments: [
					0,
					0,
					0,
					0
				],
				hand: [],
				melds: [],
				flowers: []
			}
		};
		return state;
	}
	state.phase = {
		t: "draw",
		seat,
		thinkUntil: thinkUntil(now, state.players[seat])
	};
	return state;
}
function goDiscard(state, seat, now) {
	state.phase = {
		t: "discard",
		seat,
		thinkUntil: thinkUntil(now, state.players[seat])
	};
	return state;
}
function enterClaims(state, from, tile, now) {
	const queued = [];
	const humanSeats = [];
	for (let s = 0; s < 4; s++) {
		const seat = s;
		if (seat === from) continue;
		const p = state.players[seat];
		const cs = collectClaims(p, tile, from);
		if (!cs.length) continue;
		if (p.kind === "ai") {
			const picked = pickQueuedAiClaim(cs, p);
			if (picked) queued.push(picked);
		} else humanSeats.push(seat);
	}
	if (humanSeats.length) {
		state.phase = {
			t: "claims",
			from,
			tile,
			deadline: now + CLAIM_HUMAN_MS,
			queued,
			humanSeats
		};
		return state;
	}
	return resolveQueued(state, from, tile, queued, now);
}
function pickQueuedAiClaim(cs, player) {
	const mj = cs.find((c) => c.kind === "mahjong");
	if (mj) return mj;
	const kong = cs.find((c) => c.kind === "kong");
	if (kong) return kong;
	const pung = cs.find((c) => c.kind === "pung");
	if (pung) return pung;
	const chow = cs.find((c) => c.kind === "chow");
	if (!chow?.chowTiles) return null;
	const counts = countKinds(player.hand);
	if (chow.chowTiles.some((t) => (counts.get(t.kind) ?? 0) >= 3)) return null;
	return chow;
}
function resolveQueued(state, from, tile, queued, now) {
	const claim = bestClaim(queued, from);
	if (!claim) return goDraw(state, seatOf(from + 1), now);
	const p = state.players[claim.seat];
	if (claim.kind === "mahjong") {
		p.hand = sortHand([...p.hand, tile]);
		state.discards = state.discards.filter((d) => d.tile.id !== tile.id);
		return finishWin(state, claim.seat, "discard", from, tile);
	}
	state.discards = state.discards.filter((d) => d.tile.id !== tile.id);
	if (claim.kind === "pung") {
		const taken = tilesOfKind(p.hand, tile.kind, 2);
		p.hand = removeIds(p.hand, taken.map((t) => t.id));
		p.melds.push({
			type: "pung",
			tiles: [...taken, tile],
			concealed: false,
			from
		});
		pushLog(state, `${p.name} pongs.`);
		return goDiscard(state, claim.seat, now);
	}
	if (claim.kind === "kong") {
		const taken = tilesOfKind(p.hand, tile.kind, 3);
		p.hand = removeIds(p.hand, taken.map((t) => t.id));
		p.melds.push({
			type: "kong",
			tiles: [...taken, tile],
			concealed: false,
			from
		});
		pushLog(state, `${p.name} kangs.`);
		payEach(state, claim.seat, 10, `${p.name} — exposed kang.`);
		const repl = drawFrom(state, true);
		if (repl) {
			p.hand.push(repl);
			replaceFlowersFor(state, claim.seat);
		}
		p.hand = sortHand(p.hand);
		if (isWinningHand(p.hand, p.melds)) return goDiscard(state, claim.seat, now);
		return goDiscard(state, claim.seat, now);
	}
	const pair = claim.chowTiles;
	if (!pair) return goDraw(state, seatOf(from + 1), now);
	p.hand = removeIds(p.hand, [pair[0].id, pair[1].id]);
	p.melds.push({
		type: "chow",
		tiles: sortHand([
			pair[0],
			pair[1],
			tile
		]),
		concealed: false,
		from
	});
	pushLog(state, `${p.name} chows.`);
	return goDiscard(state, claim.seat, now);
}
function dealWall(state, now) {
	const tiles = createWall(state.seed + state.round * 997);
	state.dead = tiles.slice(0, 16);
	state.wall = tiles.slice(16);
	state.discards = [];
	for (const p of state.players) {
		p.hand = [];
		p.flowers = [];
		p.melds = [];
	}
	for (let i = 0; i < 16; i++) for (let s = 0; s < 4; s++) {
		const t = state.wall.pop();
		if (t) state.players[s].hand.push(t);
	}
	const extra = state.wall.pop();
	if (extra) state.players[state.dealer].hand.push(extra);
	replaceAllFlowers(state);
	for (const p of state.players) p.hand = sortHand(p.hand);
	const dealer = state.players[state.dealer];
	if (isWinningHand(dealer.hand, dealer.melds)) {
		pushLog(state, `${dealer.name} — Bisaklat!`);
		return finishWin(state, state.dealer, "bisaklat", null, extra ?? null);
	}
	pushLog(state, `Round ${state.round}. ${dealer.name} is mano.`);
	return goDiscard(state, state.dealer, now);
}
function createMatch(opts) {
	const extras = opts.extras ?? [];
	const make = (seat) => {
		if (seat === 0) return {
			id: "you",
			name: opts.humanName || "You",
			kind: "human",
			seat,
			hand: [],
			flowers: [],
			melds: [],
			chips: 500
		};
		const extra = extras[seat - 1];
		const house = HOUSE_NAMES[(seat - 1) % HOUSE_NAMES.length];
		return {
			id: extra?.id ?? `ai-${seat}`,
			name: extra?.name ?? house,
			kind: extra?.kind ?? "ai",
			seat,
			hand: [],
			flowers: [],
			melds: [],
			chips: 500
		};
	};
	const players = [
		make(0),
		make(1),
		make(2),
		make(3)
	];
	return {
		seed: opts.seed,
		wall: [],
		dead: [],
		discards: [],
		players,
		dealer: 0,
		round: 1,
		phase: { t: "idle" },
		log: [],
		logSeq: 0,
		startedAt: opts.now ?? 0,
		humanSeat: 0
	};
}
function reduce(state, action, now) {
	const next = clone(state);
	const phase = next.phase;
	if (action.type === "deal") {
		if (phase.t !== "idle" && phase.t !== "result") return state;
		if (phase.t === "result") {}
		if (phase.t === "idle") return dealWall(next, now);
		return state;
	}
	if (action.type === "next_round") {
		if (phase.t !== "result") return state;
		const winner = phase.result.winner;
		if (winner != null && winner !== next.dealer) next.dealer = seatOf(next.dealer + 1);
		next.round += 1;
		next.seed = next.seed + 17 + next.round * 13 >>> 0;
		return dealWall(next, now);
	}
	if (action.type === "draw") {
		if (phase.t !== "draw" || phase.seat !== action.seat) return state;
		const p = next.players[action.seat];
		const tile = drawFrom(next, false);
		if (!tile) return goDraw(next, action.seat, now);
		p.hand.push(tile);
		replaceFlowersFor(next, action.seat);
		p.hand = sortHand(p.hand);
		return goDiscard(next, action.seat, now);
	}
	if (action.type === "discard") {
		if (phase.t !== "discard" || phase.seat !== action.seat) return state;
		const p = next.players[action.seat];
		const tile = p.hand.find((t) => t.id === action.tileId);
		if (!tile) return state;
		p.hand = sortHand(removeIds(p.hand, [tile.id]));
		next.discards.push({
			tile,
			from: action.seat
		});
		pushLog(next, `${p.name} discards ${labelShort(tile)}.`);
		return enterClaims(next, action.seat, tile, now);
	}
	if (action.type === "pass") {
		if (phase.t !== "claims") return state;
		if (!phase.humanSeats.includes(action.seat)) return state;
		const left = phase.humanSeats.filter((s) => s !== action.seat);
		if (left.length) {
			next.phase = {
				...phase,
				humanSeats: left
			};
			return next;
		}
		return resolveQueued(next, phase.from, phase.tile, phase.queued, now);
	}
	if (action.type === "claim") {
		if (action.kind === "mahjong" && phase.t === "discard" && phase.seat === action.seat) {
			const p = next.players[action.seat];
			if (!isWinningHand(p.hand, p.melds)) return state;
			return finishWin(next, action.seat, "bunot", null, p.hand[p.hand.length - 1] ?? null);
		}
		if (phase.t !== "claims") return state;
		if (!phase.humanSeats.includes(action.seat)) return state;
		const p = next.players[action.seat];
		const match = collectClaims(p, phase.tile, phase.from).find((c) => {
			if (c.kind !== action.kind) return false;
			if (c.kind === "chow") {
				if (!action.chowTileIds || !c.chowTiles) return true;
				return action.chowTileIds.includes(c.chowTiles[0].id) && action.chowTileIds.includes(c.chowTiles[1].id);
			}
			return true;
		});
		if (!match) return state;
		const queued = [...phase.queued, match];
		return resolveQueued(next, phase.from, phase.tile, queued, now);
	}
	if (action.type === "secret_kong") {
		if (phase.t !== "discard" || phase.seat !== action.seat) return state;
		const p = next.players[action.seat];
		const taken = tilesOfKind(p.hand, action.kind, 4);
		if (taken.length < 4) return state;
		p.hand = removeIds(p.hand, taken.map((t) => t.id));
		p.melds.push({
			type: "kong",
			tiles: taken,
			concealed: true,
			from: null
		});
		pushLog(next, `${p.name} — secret kang.`);
		payEach(next, action.seat, 20, `${p.name} collects for a secret kang.`);
		const repl = drawFrom(next, true);
		if (repl) {
			p.hand.push(repl);
			replaceFlowersFor(next, action.seat);
		}
		p.hand = sortHand(p.hand);
		return goDiscard(next, action.seat, now);
	}
	if (action.type === "sagasa") {
		if (phase.t !== "discard" || phase.seat !== action.seat) return state;
		const p = next.players[action.seat];
		const meld = p.melds[action.meldIndex];
		if (!meld || meld.type !== "pung") return state;
		const kind = meld.tiles[0]?.kind;
		const extra = p.hand.find((t) => t.kind === kind);
		if (!extra || !kind) return state;
		p.hand = removeIds(p.hand, [extra.id]);
		meld.type = "kong";
		meld.tiles = [...meld.tiles, extra];
		pushLog(next, `${p.name} — sagasa.`);
		payEach(next, action.seat, 10, `${p.name} collects for sagasa.`);
		const repl = drawFrom(next, true);
		if (repl) {
			p.hand.push(repl);
			replaceFlowersFor(next, action.seat);
		}
		p.hand = sortHand(p.hand);
		return goDiscard(next, action.seat, now);
	}
	return state;
}
function labelShort(tile) {
	if (tile.kind.startsWith("dots-")) return `${tile.kind.slice(5)} circles`;
	if (tile.kind.startsWith("bams-")) return `${tile.kind.slice(5)} bamboo`;
	if (tile.kind.startsWith("cracks-")) return `${tile.kind.slice(7)} characters`;
	return tile.kind;
}
function selectView(state, you) {
	const p = state.players[you];
	const legalClaims = state.phase.t === "claims" && state.phase.humanSeats.includes(you) ? collectClaims(p, state.phase.tile, state.phase.from) : state.phase.t === "discard" && state.phase.seat === you && isWinningHand(p.hand, p.melds) ? [{
		seat: you,
		kind: "mahjong"
	}] : [];
	const canSecretKong = [];
	const canSagasa = [];
	if (state.phase.t === "discard" && state.phase.seat === you) {
		const c = countKinds(p.hand);
		for (const [kind, n] of c) if (n >= 4) canSecretKong.push(kind);
		p.melds.forEach((m, i) => {
			if (m.type === "pung" && p.hand.some((t) => t.kind === m.tiles[0]?.kind)) canSagasa.push(i);
		});
	}
	return {
		you,
		players: state.players.map((pl) => ({
			id: pl.id,
			name: pl.name,
			kind: pl.kind,
			seat: pl.seat,
			handCount: pl.hand.length,
			flowers: pl.flowers,
			melds: pl.melds,
			chips: pl.chips
		})),
		hand: p.hand,
		discards: state.discards,
		phase: state.phase,
		wallLeft: state.wall.length,
		deadLeft: state.dead.length,
		log: state.log,
		round: state.round,
		dealer: state.dealer,
		legalClaims,
		canSecretKong,
		canSagasa,
		waiting: (state.phase.t === "draw" || state.phase.t === "discard" && state.phase.seat !== you) && winningTiles(p.hand, p.melds).length > 0
	};
}
function usefulness(hand) {
	const c = countKinds(hand);
	let u = 0;
	for (const [kind, n] of c) {
		if (n >= 3) u += 14;
		else if (n === 2) u += 7;
		if (!isSuited(kind)) continue;
		const suit = suitOf(kind);
		const r = rankOf(kind);
		const has = (d) => hand.some((t) => isSuited(t.kind) && suitOf(t.kind) === suit && rankOf(t.kind) === r + d);
		if (has(1) || has(-1)) u += 4;
		else if (has(2) || has(-2)) u += 2;
		if (r === 1 || r === 9) u -= 1;
	}
	return u;
}
function pickDiscard(hand, melds) {
	let best = hand[0];
	let bestQ = -Infinity;
	for (const t of hand) {
		const rest = hand.filter((x) => x.id !== t.id);
		const q = winningTiles(rest, melds).length * 80 + usefulness(rest);
		if (q > bestQ) {
			bestQ = q;
			best = t;
		}
	}
	return best;
}
function pickAiAction(state, seat) {
	const phase = state.phase;
	const p = state.players[seat];
	if (phase.t === "draw" && phase.seat === seat) return {
		type: "draw",
		seat
	};
	if (phase.t === "discard" && phase.seat === seat) {
		if (isWinningHand(p.hand, p.melds)) return {
			type: "claim",
			seat,
			kind: "mahjong"
		};
		const c = countKinds(p.hand);
		for (const [kind, n] of c) if (n >= 4) return {
			type: "secret_kong",
			seat,
			kind
		};
		for (let i = 0; i < p.melds.length; i++) {
			const m = p.melds[i];
			if (m.type === "pung" && p.hand.some((t) => t.kind === m.tiles[0]?.kind)) return {
				type: "sagasa",
				seat,
				meldIndex: i
			};
		}
		return {
			type: "discard",
			seat,
			tileId: pickDiscard(p.hand, p.melds).id
		};
	}
	return null;
}
var ctx = null;
var master = null;
var muted = false;
function getCtx() {
	if (typeof window === "undefined") return null;
	if (!ctx) {
		ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: "interactive" });
		master = ctx.createGain();
		master.gain.value = muted ? 0 : .22;
		master.connect(ctx.destination);
	}
	return ctx;
}
function unlockAudio() {
	const c = getCtx();
	if (!c) return;
	if (c.state === "suspended") c.resume();
}
function setMuted(v) {
	muted = v;
	if (master && ctx) master.gain.setTargetAtTime(v ? 0 : .22, ctx.currentTime, .02);
}
function isMuted() {
	return muted;
}
function beep(freq, dur, type, gain = .4) {
	const c = getCtx();
	if (!c || !master || muted) return;
	if (c.state === "suspended") return;
	const osc = c.createOscillator();
	const g = c.createGain();
	osc.type = type;
	osc.frequency.value = freq;
	g.gain.setValueAtTime(1e-4, c.currentTime);
	g.gain.exponentialRampToValueAtTime(gain, c.currentTime + .012);
	g.gain.exponentialRampToValueAtTime(1e-4, c.currentTime + dur);
	osc.connect(g);
	g.connect(master);
	osc.start();
	osc.stop(c.currentTime + dur + .02);
	osc.onended = () => {
		osc.disconnect();
		g.disconnect();
	};
}
function sfxDiscard() {
	beep(220 + Math.random() * 30, .07, "triangle", .35);
}
function sfxClaim() {
	beep(520, .08, "square", .18);
	setTimeout(() => beep(660, .09, "square", .16), 70);
}
function sfxWin() {
	beep(523, .12, "sine", .3);
	setTimeout(() => beep(659, .12, "sine", .28), 110);
	setTimeout(() => beep(784, .22, "sine", .32), 220);
}
var FAST_POLL_MS = 400;
var IDLE_POLL_MS = 2e3;
var PING_INTERVAL_MS = 2e3;
var STALL_MS = 1e4;
var MAX_RECOVERY_ATTEMPTS = 3;
var SIGNAL_RETRY_DELAYS_MS = [250, 750];
function defaultIceServers() {
	return [{ urls: ["stun:stun.l.google.com:19302", "stun:stun.cloudflare.com:3478"] }];
}
var P2PRoom = class {
	opts;
	peers = /* @__PURE__ */ new Map();
	/** Per-remote-peer signal delivery chains (order-preserving). */
	signalQueues = /* @__PURE__ */ new Map();
	cursor = 0;
	pollTimer = null;
	pingTimer = null;
	closed = false;
	everPolled = false;
	lastPeersFingerprint = "";
	constructor(opts) {
		this.opts = opts;
	}
	/**
	* The first poll IS the join: it registers this peer and returns the
	* roster. A failed first poll (cold DB, offline tab) must not strand the
	* room: the loop and timers start regardless and the next poll retries.
	*/
	async join() {
		try {
			await this.pollOnce();
		} catch {}
		if (this.closed) return;
		this.schedulePoll(this.anyPairConnecting() ? FAST_POLL_MS : IDLE_POLL_MS);
		this.pingTimer = setInterval(() => {
			this.pingAll();
			this.watchdog();
		}, PING_INTERVAL_MS);
	}
	close() {
		this.closed = true;
		if (this.pollTimer) clearTimeout(this.pollTimer);
		if (this.pingTimer) clearInterval(this.pingTimer);
		for (const slot of this.peers.values()) slot.pc.close();
		this.peers.clear();
		fetch("/api/rtc", {
			method: "POST",
			headers: { "content-type": "application/json" },
			body: JSON.stringify({
				op: "leave",
				room: this.opts.room,
				peer: this.opts.selfId
			}),
			keepalive: true
		}).catch(() => {});
	}
	/** Send on the unreliable game-state channel (drops stale packets). */
	broadcast(data) {
		const wire = JSON.stringify({
			t: "d",
			d: data
		});
		for (const slot of this.peers.values()) if (slot.state?.readyState === "open") slot.state.send(wire);
	}
	/** Send reliably (ordered) to one peer, or to all when peerId is omitted. */
	send(data, peerId) {
		const wire = JSON.stringify({
			t: "d",
			d: data
		});
		const targets = peerId ? [this.peers.get(peerId)] : [...this.peers.values()];
		for (const slot of targets) if (slot?.reliable?.readyState === "open") slot.reliable.send(wire);
	}
	peerList() {
		return [...this.peers.values()].map((s) => ({ ...s.info }));
	}
	schedulePoll(delay) {
		if (this.closed) return;
		if (this.pollTimer) clearTimeout(this.pollTimer);
		this.pollTimer = setTimeout(() => void this.poll(), delay);
	}
	anyPairConnecting() {
		for (const s of this.peers.values()) {
			if (s.terminal) continue;
			if (s.info.connectionState !== "connected") return true;
		}
		return false;
	}
	async pollOnce() {
		const params = new URLSearchParams({
			room: this.opts.room,
			peer: this.opts.selfId,
			name: this.opts.name ?? "",
			since: String(this.cursor)
		});
		const res = await fetch(`/api/rtc?${params}`);
		if (this.closed) return;
		if (!res.ok) throw new Error(`signaling poll failed: ${res.status}`);
		const body = await res.json();
		if (this.closed) return;
		if (!this.everPolled) {
			this.everPolled = true;
			this.opts.onConnected?.();
		}
		this.reconcileRoster(body.peers);
		const roster = new Set(body.peers.map((p) => p.id));
		for (const sig of body.signals) {
			this.cursor = Math.max(this.cursor, sig.id);
			await this.onSignal(sig.from, sig.kind, sig.payload, roster);
			if (this.closed) return;
		}
	}
	async poll() {
		if (this.closed) return;
		try {
			await this.pollOnce();
		} catch {}
		this.schedulePoll(this.anyPairConnecting() ? FAST_POLL_MS : IDLE_POLL_MS);
	}
	reconcileRoster(peers) {
		const alive = new Set(peers.map((p) => p.id));
		for (const p of peers) {
			if (p.id === this.opts.selfId) continue;
			const existing = this.peers.get(p.id);
			if (existing) existing.info.name = p.name;
			else this.connectTo(p.id, p.name, this.opts.selfId > p.id);
		}
		for (const [id, slot] of this.peers) if (!alive.has(id)) {
			slot.pc.close();
			this.peers.delete(id);
		}
		this.emitPeers();
	}
	connectTo(peerId, name, initiator) {
		if (this.closed) return null;
		const pc = new RTCPeerConnection({ iceServers: this.opts.iceServers ?? defaultIceServers() });
		const slot = {
			pc,
			makingOffer: false,
			ignoreOffer: false,
			pendingCandidates: [],
			lastProgressAt: Date.now(),
			recoveryAttempts: 0,
			info: {
				id: peerId,
				name,
				connectionState: pc.connectionState,
				candidateType: null,
				rttMs: null
			}
		};
		this.peers.set(peerId, slot);
		pc.onicecandidate = (e) => {
			if (e.candidate) this.sendSignal(peerId, "ice", e.candidate.toJSON());
		};
		pc.onconnectionstatechange = () => {
			slot.info.connectionState = pc.connectionState;
			if (pc.connectionState === "connecting" || pc.connectionState === "connected") slot.lastProgressAt = Date.now();
			if (pc.connectionState === "connected") {
				slot.recoveryAttempts = 0;
				slot.terminal = false;
				this.readCandidateType(slot);
			}
			this.emitPeers();
			if (pc.connectionState === "failed") pc.restartIce();
			if (pc.connectionState === "failed" || pc.connectionState === "disconnected") this.schedulePoll(FAST_POLL_MS);
		};
		pc.onnegotiationneeded = async () => {
			try {
				slot.makingOffer = true;
				await pc.setLocalDescription();
				await this.sendSignal(peerId, "offer", pc.localDescription.toJSON());
			} catch {} finally {
				slot.makingOffer = false;
			}
		};
		pc.ondatachannel = (e) => this.attachChannel(slot, e.channel);
		if (initiator) {
			this.attachChannel(slot, pc.createDataChannel("state", {
				ordered: false,
				maxRetransmits: 0
			}));
			this.attachChannel(slot, pc.createDataChannel("reliable", { ordered: true }));
		}
		return slot;
	}
	attachChannel(slot, channel) {
		if (channel.label === "state") slot.state = channel;
		else slot.reliable = channel;
		channel.onopen = () => {
			slot.lastProgressAt = Date.now();
		};
		channel.onmessage = (e) => {
			let msg;
			try {
				msg = JSON.parse(e.data);
			} catch {
				return;
			}
			if (msg.t === "ping") {
				if (slot.state?.readyState === "open") slot.state.send(JSON.stringify({ t: "pong" }));
			} else if (msg.t === "pong") {
				if (slot.pingSentAt) {
					slot.info.rttMs = Math.round(performance.now() - slot.pingSentAt);
					slot.pingSentAt = void 0;
					this.emitPeers();
				}
			} else this.opts.onMessage?.(slot.info.id, msg.d, channel.label === "state" ? "state" : "reliable");
		};
	}
	/** Apply buffered ICE candidates once a remote description is in place. */
	async flushPendingCandidates(slot) {
		while (slot.pendingCandidates.length > 0) {
			const candidate = slot.pendingCandidates.shift();
			try {
				await slot.pc.addIceCandidate(candidate);
			} catch (err) {
				if (!slot.ignoreOffer) console.warn("[p2p] addIceCandidate failed:", err);
			}
			if (this.closed) return;
		}
	}
	async onSignal(from, kind, payload, roster) {
		if (this.closed) return;
		let slot = this.peers.get(from);
		if (!slot) {
			if (!roster.has(from)) return;
			const created = this.connectTo(from, "", false);
			if (!created) return;
			slot = created;
		}
		const polite = this.opts.selfId < from;
		try {
			if (kind === "offer" || kind === "answer") {
				const description = payload;
				const collision = kind === "offer" && (slot.makingOffer || slot.pc.signalingState !== "stable");
				slot.ignoreOffer = !polite && collision;
				if (slot.ignoreOffer) return;
				try {
					await slot.pc.setRemoteDescription(description);
				} catch (err) {
					if (kind !== "offer" || slot.recreatedForOffer) throw err;
					const attempts = slot.recoveryAttempts;
					const name = slot.info.name;
					slot.pc.close();
					this.peers.delete(from);
					const fresh = this.connectTo(from, name, false);
					if (!fresh) return;
					fresh.recoveryAttempts = attempts;
					fresh.recreatedForOffer = true;
					slot = fresh;
					await slot.pc.setRemoteDescription(description);
				}
				if (this.closed) return;
				await this.flushPendingCandidates(slot);
				if (this.closed) return;
				if (kind === "offer") {
					await slot.pc.setLocalDescription();
					if (this.closed) return;
					await this.sendSignal(from, "answer", slot.pc.localDescription.toJSON());
				}
			} else if (kind === "ice") {
				const candidate = payload;
				if (!slot.pc.remoteDescription) {
					slot.pendingCandidates.push(candidate);
					return;
				}
				try {
					await slot.pc.addIceCandidate(candidate);
				} catch (err) {
					if (!slot.ignoreOffer) console.warn("[p2p] addIceCandidate failed:", err);
				}
			}
		} catch {}
	}
	/**
	* Signals are serialized per remote peer (a candidate must never overtake
	* its SDP into the DB) and retried on failure with short backoff.
	*/
	sendSignal(to, kind, payload) {
		const next = (this.signalQueues.get(to) ?? Promise.resolve()).then(() => this.postSignal(to, kind, payload));
		this.signalQueues.set(to, next.catch(() => {}));
		return next;
	}
	async postSignal(to, kind, payload) {
		for (let attempt = 0;; attempt++) {
			if (this.closed) return;
			try {
				const res = await fetch("/api/rtc", {
					method: "POST",
					headers: { "content-type": "application/json" },
					body: JSON.stringify({
						op: "signal",
						room: this.opts.room,
						from: this.opts.selfId,
						to,
						kind,
						payload
					})
				});
				if (res.ok) return;
				throw new Error(`signal POST failed: ${res.status}`);
			} catch (err) {
				if (attempt >= SIGNAL_RETRY_DELAYS_MS.length) {
					console.warn(`[p2p] signal ${kind} to ${to} failed after retries`, err);
					return;
				}
				await new Promise((r) => setTimeout(r, SIGNAL_RETRY_DELAYS_MS[attempt]));
			}
		}
	}
	pingAll() {
		const wire = JSON.stringify({ t: "ping" });
		for (const slot of this.peers.values()) {
			if (slot.state?.readyState !== "open") continue;
			const stale = slot.pingSentAt !== void 0 && performance.now() - slot.pingSentAt > 2 * PING_INTERVAL_MS;
			if (slot.pingSentAt === void 0 || stale) {
				slot.pingSentAt = performance.now();
				slot.state.send(wire);
			}
		}
	}
	/**
	* Stuck-pair recovery, piggybacked on the ping interval. A pair that has
	* made no progress for STALL_MS gets rebuilt by the dialer with a FRESH
	* RTCPeerConnection (new DTLS identity — fixes the suspend/resume
	* fingerprint wedge). After MAX_RECOVERY_ATTEMPTS the pair is terminal:
	* visible to the app as its last connectionState, ignored by fast-poll.
	*/
	watchdog() {
		if (this.closed) return;
		const now = Date.now();
		for (const [peerId, slot] of this.peers) {
			const live = slot.pc.connectionState;
			if (live !== slot.info.connectionState) {
				slot.info.connectionState = live;
				if (live === "connecting" || live === "connected") slot.lastProgressAt = now;
				this.emitPeers();
			}
			if (slot.terminal || live === "connected") continue;
			if (now - slot.lastProgressAt <= STALL_MS) continue;
			if (slot.recoveryAttempts >= MAX_RECOVERY_ATTEMPTS) {
				slot.terminal = true;
				this.emitPeers();
				continue;
			}
			slot.recoveryAttempts += 1;
			slot.lastProgressAt = now;
			if (this.opts.selfId > peerId) {
				const { name } = slot.info;
				const attempts = slot.recoveryAttempts;
				slot.pc.close();
				this.peers.delete(peerId);
				const fresh = this.connectTo(peerId, name, true);
				if (fresh) fresh.recoveryAttempts = attempts;
				this.schedulePoll(FAST_POLL_MS);
			}
		}
	}
	async readCandidateType(slot) {
		try {
			const stats = await slot.pc.getStats();
			let selected;
			stats.forEach((s) => {
				if (s.type === "candidate-pair" && s.nominated) selected = s;
			});
			const localId = selected?.localCandidateId;
			if (localId) {
				const local = stats.get(localId);
				slot.info.candidateType = local?.candidateType ?? null;
				this.emitPeers();
			}
		} catch {}
	}
	emitPeers() {
		const list = this.peerList();
		const fingerprint = JSON.stringify(list.map((p) => [
			p.id,
			p.name,
			p.connectionState,
			p.candidateType,
			p.rttMs
		]));
		if (fingerprint === this.lastPeersFingerprint) return;
		this.lastPeersFingerprint = fingerprint;
		this.opts.onPeersChanged?.(list);
	}
};
/**
* React binding for P2PRoom. Identity and room id are captured once on mount
* (useState initializers) so re-renders never tear down the mesh.
*/
function defaultRoom() {
	if (typeof window === "undefined") return "room-ssr";
	return `room-${window.location.hostname.split(".")[0]}`.slice(0, 64);
}
function useP2PRoom(options = {}) {
	const [selfId] = (0, import_react.useState)(() => `p-${Math.random().toString(36).slice(2, 10)}`);
	const [room] = (0, import_react.useState)(() => options.room ?? defaultRoom());
	const [name] = (0, import_react.useState)(() => options.name ?? selfId);
	const [peers, setPeers] = (0, import_react.useState)([]);
	const [joined, setJoined] = (0, import_react.useState)(false);
	const roomRef = (0, import_react.useRef)(null);
	const listeners = (0, import_react.useRef)(/* @__PURE__ */ new Set());
	(0, import_react.useEffect)(() => {
		const p2p = new P2PRoom({
			room,
			selfId,
			name,
			onPeersChanged: setPeers,
			onMessage: (from, data, channel) => {
				for (const fn of listeners.current) fn(from, data, channel);
			},
			onConnected: () => setJoined(true)
		});
		roomRef.current = p2p;
		p2p.join();
		return () => {
			roomRef.current = null;
			p2p.close();
		};
	}, [
		room,
		selfId,
		name
	]);
	return {
		selfId,
		room,
		peers,
		joined,
		broadcast: (0, import_react.useCallback)((data) => roomRef.current?.broadcast(data), []),
		send: (0, import_react.useCallback)((data, peerId) => roomRef.current?.send(data, peerId), []),
		onMessage: (0, import_react.useCallback)((fn) => {
			listeners.current.add(fn);
			return () => {
				listeners.current.delete(fn);
			};
		}, [])
	};
}
function isWire(v) {
	return !!v && typeof v === "object" && "t" in v && typeof v.t === "string";
}
function NetTable({ code, role, name, muted, onToggleMute, onLeave, onHelp }) {
	const p2p = useP2PRoom({
		room: `mesa-${code}`,
		name
	});
	const [match, setMatch] = (0, import_react.useState)(null);
	const [view, setView] = (0, import_react.useState)(null);
	const [selectedId, setSelectedId] = (0, import_react.useState)(null);
	const [copied, setCopied] = (0, import_react.useState)(false);
	const [roster, setRoster] = (0, import_react.useState)([]);
	const matchRef = (0, import_react.useRef)(null);
	const seatByPeer = (0, import_react.useRef)(/* @__PURE__ */ new Map());
	const p2pRef = (0, import_react.useRef)(p2p);
	p2pRef.current = p2p;
	matchRef.current = match;
	const connected = p2p.peers.filter((p) => p.connectionState === "connected");
	const pushViews = (0, import_react.useCallback)((state) => {
		const hostView = selectView(state, 0);
		setView(hostView);
		for (const [peerId, seat] of seatByPeer.current) p2pRef.current.send({
			t: "sync",
			view: selectView(state, seat)
		}, peerId);
	}, []);
	const applyHost = (0, import_react.useCallback)((action) => {
		const cur = matchRef.current;
		if (!cur) return;
		const prev = cur.phase.t;
		const next = reduce(cur, action, performance.now());
		if (next === cur) return;
		if (action.type === "discard") sfxDiscard();
		if (action.type === "claim") sfxClaim();
		if (next.phase.t === "result" && prev !== "result") sfxWin();
		matchRef.current = next;
		setMatch(next);
		setSelectedId(null);
		pushViews(next);
	}, [pushViews]);
	(0, import_react.useEffect)(() => {
		return p2p.onMessage((from, data) => {
			if (!isWire(data)) return;
			if (role === "host") {
				if (data.t === "hello") {
					const used = new Set(seatByPeer.current.values());
					const seat = [
						1,
						2,
						3
					].find((s) => !used.has(s));
					if (seat == null) return;
					seatByPeer.current.set(from, seat);
					setRoster((r) => {
						const next = r.filter((x) => x.id !== from).concat({
							id: from,
							name: data.name,
							seat
						});
						const seats = [{
							id: p2p.selfId,
							name,
							seat: 0,
							kind: "human"
						}, ...next.map((g) => ({
							id: g.id,
							name: g.name,
							seat: g.seat,
							kind: "remote"
						}))];
						for (const peer of p2pRef.current.peers) p2pRef.current.send({
							t: "roster",
							seats
						}, peer.id);
						return next.sort((a, b) => a.seat - b.seat);
					});
				}
				if (data.t === "action") {
					const seat = seatByPeer.current.get(from);
					if (seat == null || data.action.type === "deal") return;
					if ("seat" in data.action && data.action.seat !== seat) return;
					applyHost(data.action);
				}
			} else {
				if (data.t === "sync") {
					setView(data.view);
					setSelectedId(null);
				}
				if (data.t === "roster") setRoster(data.seats.map((s) => ({
					id: s.id,
					name: s.name,
					seat: s.seat
				})));
			}
		});
	}, [
		p2p,
		role,
		name,
		applyHost
	]);
	(0, import_react.useEffect)(() => {
		if (role !== "guest" || !p2p.joined) return;
		const timer = window.setTimeout(() => {
			p2p.send({
				t: "hello",
				name
			});
		}, 400);
		return () => window.clearTimeout(timer);
	}, [
		role,
		p2p,
		name,
		p2p.joined,
		connected.length
	]);
	(0, import_react.useEffect)(() => {
		if (role !== "host" || !match) return;
		let raf = 0;
		const loop = (now) => {
			const cur = matchRef.current;
			if (cur) {
				const phase = cur.phase;
				if (phase.t === "claims" && now >= phase.deadline && phase.humanSeats[0] != null) applyHost({
					type: "pass",
					seat: phase.humanSeats[0]
				});
				else if (phase.t === "draw" && now >= phase.thinkUntil) applyHost({
					type: "draw",
					seat: phase.seat
				});
				else if (phase.t === "discard" && cur.players[phase.seat].kind === "ai" && now >= phase.thinkUntil) {
					const action = pickAiAction(cur, phase.seat);
					if (action) applyHost(action);
				}
			}
			raf = requestAnimationFrame(loop);
		};
		raf = requestAnimationFrame(loop);
		return () => cancelAnimationFrame(raf);
	}, [
		role,
		match,
		applyHost
	]);
	function deal(fillHouse) {
		unlockAudio();
		const extras = [
			1,
			2,
			3
		].map((s) => {
			const seat = s;
			const guest = roster.find((r) => r.seat === seat);
			if (guest) return {
				id: guest.id,
				name: guest.name,
				kind: "remote"
			};
			return {
				id: `ai-${seat}`,
				name: HOUSE_NAMES[seat - 1],
				kind: "ai"
			};
		});
		const now = performance.now();
		const dealt = reduce(createMatch({
			seed: (Date.now() ^ Math.random() * 65535) >>> 0,
			humanName: name,
			now,
			extras
		}), { type: "deal" }, now);
		matchRef.current = dealt;
		setMatch(dealt);
		pushViews(dealt);
	}
	const guestAction = (action) => {
		p2p.send({
			t: "action",
			action
		});
	};
	const seats = (0, import_react.useMemo)(() => {
		const names = [
			name,
			"—",
			"—",
			"—"
		];
		names[0] = role === "host" ? name : names[0];
		for (const r of roster) names[r.seat] = r.name;
		if (role === "guest") names[0] = roster.find((r) => r.seat === 0)?.name ?? "Host";
		return names;
	}, [
		roster,
		name,
		role
	]);
	if (!view) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "wait-room",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "lobby-kicker",
				children: ["Table ", code]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
				className: "lobby-title",
				children: "Four chairs"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "lobby-lede",
				children: role === "host" ? "Share the code. Empty chairs become house players when you deal." : p2p.joined ? "Waiting for the host to deal." : "Finding the table…"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "code-pill",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "tabular-nums",
					children: code
				}), role === "host" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					className: "icon-btn",
					"aria-label": "Copy table code",
					onClick: async () => {
						try {
							await navigator.clipboard.writeText(code);
							setCopied(true);
							setTimeout(() => setCopied(false), 1200);
						} catch {}
					},
					children: copied ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { size: 16 }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Copy, { size: 16 })
				}) : null]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
				className: "chair-list",
				children: seats.map((n, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "chair-wind",
					children: [
						"Mano",
						"South",
						"West",
						"North"
					][i]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: n })] }, i))
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "muted-note",
				children: [
					connected.length,
					" connected · ",
					p2p.peers.filter((p) => p.connectionState === "failed").length,
					" failed"
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "lobby-actions",
				children: [role === "host" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					size: "lg",
					onClick: () => deal(true),
					children: "Deal — fill empty chairs"
				}) : null, /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					variant: "ghost",
					onClick: onLeave,
					children: "Leave"
				})]
			})
		]
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MahjongTable, {
		view,
		selectedId,
		onSelect: setSelectedId,
		onAction: role === "host" ? applyHost : guestAction,
		onLeave,
		onHelp,
		muted,
		onToggleMute
	});
}
var tested = false;
function ensureTests() {
	if (tested) return;
	tested = true;
	const fails = runWinSelfTest();
	if (fails.length) console.warn("[mesa] win self-test", fails);
}
function loadName() {
	if (typeof window === "undefined") return "You";
	return localStorage.getItem("mesa:name") || "You";
}
function derive(match, you) {
	return selectView(match, you);
}
var useMahjong = create((set, get) => ({
	screen: "lobby",
	name: "You",
	match: null,
	view: null,
	selectedId: null,
	muted: false,
	roomCode: null,
	setName: (name) => {
		const trimmed = name.slice(0, 18);
		if (typeof window !== "undefined") localStorage.setItem("mesa:name", trimmed);
		set({ name: trimmed });
	},
	sitVsHouse: () => {
		ensureTests();
		unlockAudio();
		const now = performance.now();
		const match = reduce(createMatch({
			seed: (Date.now() ^ Math.random() * 65535) >>> 0,
			humanName: get().name || "You",
			now
		}), { type: "deal" }, now);
		set({
			screen: "table",
			match,
			view: derive(match, match.humanSeat),
			selectedId: null,
			roomCode: null
		});
	},
	dispatch: (action) => {
		const { match } = get();
		if (!match) return;
		const prevPhase = match.phase.t;
		const next = reduce(match, action, performance.now());
		if (next === match) return;
		if (action.type === "discard") sfxDiscard();
		if (action.type === "claim") sfxClaim();
		if (next.phase.t === "result" && prevPhase !== "result") sfxWin();
		set({
			match: next,
			view: derive(next, next.humanSeat),
			selectedId: null
		});
	},
	selectTile: (id) => set({ selectedId: id }),
	tick: (now) => {
		const { match } = get();
		if (!match) return;
		const phase = match.phase;
		if (phase.t === "claims" && now >= phase.deadline) {
			for (const seat of phase.humanSeats) get().dispatch({
				type: "pass",
				seat
			});
			return;
		}
		if (phase.t === "draw" && now >= phase.thinkUntil) {
			get().dispatch({
				type: "draw",
				seat: phase.seat
			});
			return;
		}
		if (phase.t === "discard" && match.players[phase.seat].kind === "ai" && now >= phase.thinkUntil) {
			const action = pickAiAction(match, phase.seat);
			if (action) get().dispatch(action);
		}
	},
	leave: () => set({
		screen: "lobby",
		match: null,
		view: null,
		selectedId: null,
		roomCode: null
	})
}));
function hydrateName() {
	useMahjong.setState({ name: loadName() });
}
function makeCode() {
	const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
	let s = "";
	for (let i = 0; i < 4; i++) s += alphabet[Math.floor(Math.random() * 32)];
	return s;
}
function GameApp() {
	const screen = useMahjong((s) => s.screen);
	const name = useMahjong((s) => s.name);
	const view = useMahjong((s) => s.view);
	const selectedId = useMahjong((s) => s.selectedId);
	const [help, setHelp] = (0, import_react.useState)(false);
	const [muted, setMutedState] = (0, import_react.useState)(false);
	const [net, setNet] = (0, import_react.useState)(null);
	(0, import_react.useEffect)(() => {
		hydrateName();
	}, []);
	(0, import_react.useEffect)(() => {
		if (screen !== "table" || net) return;
		let raf = 0;
		const loop = (now) => {
			useMahjong.getState().tick(now);
			raf = requestAnimationFrame(loop);
		};
		raf = requestAnimationFrame(loop);
		return () => cancelAnimationFrame(raf);
	}, [screen, net]);
	const toggleMute = () => {
		const next = !isMuted();
		setMuted(next);
		setMutedState(next);
	};
	if (net) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(NetTable, {
		code: net.code,
		role: net.role,
		name: name || "You",
		muted,
		onToggleMute: toggleMute,
		onLeave: () => setNet(null),
		onHelp: () => setHelp(true)
	}, `${net.role}-${net.code}`), help ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(HowToPlay, { onClose: () => setHelp(false) }) : null] });
	if (screen === "table" && view) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MahjongTable, {
		view,
		selectedId,
		onSelect: (id) => useMahjong.getState().selectTile(id),
		onAction: (a) => useMahjong.getState().dispatch(a),
		onLeave: () => useMahjong.getState().leave(),
		onHelp: () => setHelp(true),
		muted,
		onToggleMute: toggleMute
	}), help ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(HowToPlay, { onClose: () => setHelp(false) }) : null] });
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lobby, {
		name,
		onName: (v) => useMahjong.getState().setName(v),
		onSit: () => useMahjong.getState().sitVsHouse(),
		onOpen: () => {
			unlockAudio();
			setNet({
				role: "host",
				code: makeCode()
			});
		},
		onJoin: (code) => {
			unlockAudio();
			setNet({
				role: "guest",
				code
			});
		},
		onHelp: () => setHelp(true)
	}), help ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(HowToPlay, { onClose: () => setHelp(false) }) : null] });
}
function Home() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(GameApp, {});
}
//#endregion
export { Home as component };
