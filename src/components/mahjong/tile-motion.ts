// Motion for discards. A tile you play slides from your hand to the pile, and a
// tile from anyone else drops onto it. Both settle with a small bounce, a
// random resting angle, and a clack when they land.
import { sfxTileClack } from "@/lib/mahjong/audio";

let flight: { id: string; rect: DOMRect } | null = null;

/** Remember where a tile was when it was played, so its landing can start there. */
export function rememberFlight(id: string, el: HTMLElement | null) {
  flight = el ? { id, rect: el.getBoundingClientRect() } : null;
}

/** Return the start position for this tile if we remembered one, then forget it. */
export function takeFlight(id: string): DOMRect | null {
  const hit = flight && flight.id === id ? flight.rect : null;
  flight = null;
  return hit;
}

function reducedMotion(): boolean {
  return typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Animate a newly placed discard. `from` is where it started (our hand), or null
 * when it was played by someone else, in which case it drops in from just above.
 */
export function landTile(el: HTMLElement, from: DOMRect | null) {
  el.style.rotate = `${(Math.random() * 6 - 3).toFixed(1)}deg`;
  if (reducedMotion()) {
    sfxTileClack();
    return;
  }
  const to = el.getBoundingClientRect();
  let anim: Animation;
  if (from && to.width > 0) {
    const dx = from.left + from.width / 2 - (to.left + to.width / 2);
    const dy = from.top + from.height / 2 - (to.top + to.height / 2);
    const s = from.width / to.width;
    anim = el.animate(
      [
        { translate: `${dx}px ${dy}px`, scale: `${s}`, offset: 0 },
        { translate: `${dx * 0.5}px ${dy * 0.5 - 34}px`, scale: `${(1 + s) / 2}`, offset: 0.55 },
        { translate: "0px -3px", scale: "1.04", offset: 0.85 },
        { translate: "0px 0px", scale: "1", offset: 1 },
      ],
      { duration: 420, easing: "cubic-bezier(0.2, 0.7, 0.3, 1)" },
    );
  } else {
    anim = el.animate(
      [
        { translate: "0px -18px", offset: 0 },
        { translate: "0px 2px", offset: 0.55 },
        { translate: "0px -3px", offset: 0.8 },
        { translate: "0px 0px", offset: 1 },
      ],
      { duration: 260, easing: "ease-out" },
    );
  }
  anim.onfinish = () => sfxTileClack();
}
