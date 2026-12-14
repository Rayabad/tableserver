import { useEffect, useState } from "react";
import type { ManoDraw, PublicPlayer } from "@/lib/mahjong/types";
import { sparkleAtElement } from "@/lib/mahjong/sparkle";

const STEP_MS = 1500;
const PIPS: Record<number, number[]> = {
  1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8],
};

function Die({ n }: { n: number }) {
  return (
    <span className="mano-die" aria-label={`die ${n}`}>
      {Array.from({ length: 9 }, (_, i) => (
        <i key={i} className={PIPS[n].includes(i) ? "on" : ""} />
      ))}
    </span>
  );
}

/** Total time the roll-off overlay needs, so the table can wait for it. */
export function manoRollMs(draw: ManoDraw): number {
  return draw.passes.length * STEP_MS + 2200;
}

/** Round 1: each player in turn summons two dice; the highest total is mano. */
export function ManoRoll({ draw, players, onDone }: { draw: ManoDraw; players: PublicPlayer[]; onDone: () => void }) {
  const [pass, setPass] = useState(0);
  const [shown, setShown] = useState(0); // seats revealed in the current pass
  const [fin, setFin] = useState(false);

  useEffect(() => {
    const ids: number[] = [];
    let at = 400;
    draw.passes.forEach((p, pi) => {
      p.forEach((_, si) => {
        ids.push(window.setTimeout(() => { setPass(pi); setShown(si + 1); }, at));
        at += 650;
      });
      at += 700;
    });
    ids.push(window.setTimeout(() => setFin(true), at));
    ids.push(window.setTimeout(onDone, at + 1500));
    return () => ids.forEach(window.clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (fin) sparkleAtElement(document.querySelector(".mano-win"), { count: 40, spread: 160, size: 22 });
  }, [fin]);

  const rows = draw.passes[pass] ?? [];
  const name = (s: number) => players.find((p) => p.seat === s)?.name ?? `Seat ${s + 1}`;
  const top = Math.max(...rows.map((r) => r.dice[0] + r.dice[1]));
  return (
    <div className="mano-roll" role="status">
      <div className="mano-title">✦ Who is mano? ✦</div>
      {draw.passes.length > 1 && pass > 0 ? <div className="mano-sub">Tie — roll again</div> : null}
      <div className="mano-row">
        {rows.map((r, i) => {
          const visible = i < shown;
          const sum = r.dice[0] + r.dice[1];
          const win = fin && r.seat === draw.winner;
          return (
            <div key={`${pass}-${r.seat}`} className={`mano-seat${visible ? " shown" : ""}${win ? " mano-win" : ""}${visible && sum === top && i === rows.length - 1 && shown === rows.length ? " lead" : ""}`}>
              <div className="mano-name">{name(r.seat)}</div>
              <div className="mano-dice">{visible ? (<><Die n={r.dice[0]} /><Die n={r.dice[1]} /></>) : <span className="mano-wait">·</span>}</div>
              <div className="mano-sum">{visible ? sum : ""}</div>
            </div>
          );
        })}
      </div>
      {fin ? <div className="mano-result">{name(draw.winner)} is mano</div> : null}
    </div>
  );
}
