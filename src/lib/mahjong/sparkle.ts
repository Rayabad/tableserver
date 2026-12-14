// Magic sparkles: short bursts of flashing stars drawn over the page (DOM + Web Animations).
const COLORS = ["#fff3b0", "#ffd36b", "#ff9ee0", "#9fe3ff", "#ffffff"];

let layer: HTMLDivElement | null = null;
function getLayer(): HTMLDivElement {
  if (layer && layer.isConnected) return layer;
  layer = document.createElement("div");
  layer.setAttribute("aria-hidden", "true");
  layer.style.cssText = "position:fixed;inset:0;pointer-events:none;z-index:60;overflow:hidden";
  document.body.appendChild(layer);
  return layer;
}

/** A burst of flashing four-point stars around a screen point. */
export function sparkleBurst(x: number, y: number, opts: { count?: number; spread?: number; size?: number } = {}) {
  if (typeof document === "undefined") return;
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
  const { count = 16, spread = 70, size = 16 } = opts;
  const host = getLayer();
  for (let i = 0; i < count; i++) {
    const s = document.createElement("span");
    const px = size * (0.5 + Math.random());
    const color = COLORS[(Math.random() * COLORS.length) | 0];
    s.style.cssText = `position:absolute;left:${x}px;top:${y}px;width:${px}px;height:${px}px;margin:${-px / 2}px 0 0 ${-px / 2}px;background:${color};clip-path:polygon(50% 0,60% 40%,100% 50%,60% 60%,50% 100%,40% 60%,0 50%,40% 40%);filter:drop-shadow(0 0 6px ${color});opacity:0`;
    host.appendChild(s);
    const a = Math.random() * Math.PI * 2;
    const d = spread * (0.35 + Math.random() * 0.8);
    const dx = Math.cos(a) * d;
    const dy = Math.sin(a) * d - 12;
    const delay = Math.random() * 160;
    const anim = s.animate(
      [
        { opacity: 0, transform: "translate(0,0) scale(.2) rotate(0deg)" },
        { opacity: 1, transform: `translate(${dx * 0.5}px,${dy * 0.5}px) scale(1.15) rotate(90deg)`, offset: 0.35 },
        { opacity: 0.9, transform: `translate(${dx * 0.8}px,${dy * 0.8}px) scale(.7) rotate(150deg)`, offset: 0.7 },
        { opacity: 0, transform: `translate(${dx}px,${dy + 14}px) scale(.1) rotate(220deg)` },
      ],
      { duration: 650 + Math.random() * 450, delay, easing: "ease-out", fill: "both" },
    );
    anim.onfinish = () => s.remove();
  }
}

export function sparkleAtElement(el: Element | null, opts?: Parameters<typeof sparkleBurst>[2]) {
  if (!el) return;
  const r = el.getBoundingClientRect();
  sparkleBurst(r.left + r.width / 2, r.top + r.height / 2, opts);
}

/** A rolling shower of bursts, for a win. */
export function sparkleShower(ms = 2200) {
  if (typeof window === "undefined") return;
  const end = Date.now() + ms;
  const tick = () => {
    sparkleBurst(window.innerWidth * (0.15 + Math.random() * 0.7), window.innerHeight * (0.15 + Math.random() * 0.5), {
      count: 12,
      spread: 90,
      size: 20,
    });
    if (Date.now() < end) window.setTimeout(tick, 140);
  };
  tick();
}
