import { useEffect, useRef } from "react";
import { sparkleAtElement, sparkleBurst } from "@/lib/mahjong/sparkle";
import { sfxDiceImpact } from "@/lib/mahjong/audio";
import { diceValues, simulateDie, type DieTrack } from "@/lib/mahjong/physics";

// Which of the 9 cells of a 3x3 face carry a pip, for each value.
const PIPS: Record<number, number[]> = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

// Face layout: front 1, top 2, right 3, left 4, back 5, bottom 6 (see FACE_ROTATION in physics.ts).
const FACES: { value: number; cls: string }[] = [
  { value: 1, cls: "f-front" },
  { value: 2, cls: "f-top" },
  { value: 3, cls: "f-right" },
  { value: 4, cls: "f-left" },
  { value: 5, cls: "f-back" },
  { value: 6, cls: "f-bottom" },
];

function Cube({ cubeRef }: { cubeRef: React.RefObject<HTMLDivElement | null> }) {
  return (
    <div ref={cubeRef} className="die-cube">
      {FACES.map(({ value, cls }) => (
        <div key={value} className={`die-face ${cls}`} data-value={value}>
          {Array.from({ length: 9 }, (_, i) => (
            <span key={i} className={PIPS[value].includes(i) ? "" : "off"} />
          ))}
        </div>
      ))}
    </div>
  );
}

/**
 * Two dice that tumble into the tray at the start of a deal. The motion comes
 * from simulateDie; this component only writes transforms each frame and plays
 * a click on every bounce. It calls onDone when the roll is finished.
 */
export function DiceRoll({
  seed,
  round,
  values: given,
  onDone,
}: {
  seed: number;
  round: number;
  /** The stored roll to land on; without it the dice follow the seed. */
  values?: [number, number] | null;
  onDone: () => void;
}) {
  const outerRefs = [useRef<HTMLDivElement>(null), useRef<HTMLDivElement>(null)];
  const cubeRefs = [useRef<HTMLDivElement>(null), useRef<HTMLDivElement>(null)];
  const shadowRefs = [useRef<HTMLDivElement>(null), useRef<HTMLDivElement>(null)];

  useEffect(() => {
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    const values = given ?? diceValues(seed, round);
    const tracks: DieTrack[] = values.map((v, i) =>
      simulateDie(seed + i * 977 + 1, v, reduce ? 0.02 : 1.5),
    );
    const pending = tracks.map((tr) => [...tr.impacts]);
    const endMs = Math.max(...tracks.map((tr) => tr.duration)) * 1000 + 350;
    const start = performance.now();
    // The pair is summoned: a flash of stars where they appear.
    const tray = outerRefs[0].current?.closest(".dice-tray");
    if (tray) {
      const r = tray.getBoundingClientRect();
      sparkleBurst(r.left + r.width / 2, r.top + r.height / 2, { count: 30, spread: 130, size: 20 });
    }
    let raf = 0;
    let finished = false;

    const frame = (now: number) => {
      const elapsed = (now - start) / 1000;
      tracks.forEach((tr, i) => {
        const f = tr.frames[Math.min(tr.frames.length - 1, Math.floor(elapsed * 60))];
        const outer = outerRefs[i].current;
        const cube = cubeRefs[i].current;
        const shadow = shadowRefs[i].current;
        if (f && outer && cube && shadow) {
          // Height shows as the die moving up the screen and growing slightly.
          // Summoned: they swell out of a point of light and spin up in the first half second.
          const sum = Math.min(1, elapsed / 0.5);
          const pop = 1 - Math.pow(1 - sum, 3);
          outer.style.transform = `translate(${f.x}px, ${f.y - f.z * 0.55}px) scale(${pop * (1 + f.z / 700)})`;
          cube.style.transform = `rotateX(${f.rx + (1 - pop) * 360}deg) rotateY(${f.ry + (1 - pop) * 540}deg) rotateZ(${f.rz}deg)`;
          shadow.style.transform = `translate(${f.x}px, ${f.y}px) scale(${1 - f.z / 500})`;
          shadow.style.opacity = String(Math.max(0.15, 0.45 - f.z / 900));
        }
        while (pending[i].length && pending[i][0].t <= elapsed) {
          const imp = pending[i].shift()!;
          sfxDiceImpact(imp.strength);
          sparkleAtElement(outer, { count: imp.strength > 0.5 ? 12 : 6, spread: 55, size: 13 });
        }
      });
      if (elapsed * 1000 < endMs) {
        raf = requestAnimationFrame(frame);
      } else if (!finished) {
        finished = true;
        onDone();
      }
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
    // The roll is fixed by seed and round; onDone is only called when it ends.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seed, round]);

  return (
    <div className="dice-tray" aria-hidden>
      {[0, 1].map((i) => (
        <div key={i}>
          <div ref={shadowRefs[i]} className="die-shadow" />
          <div ref={outerRefs[i]} className="die">
            <Cube cubeRef={cubeRefs[i]} />
          </div>
        </div>
      ))}
    </div>
  );
}
