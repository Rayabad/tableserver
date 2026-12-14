import { useState } from "react";
import { sparkleAtElement } from "@/lib/mahjong/sparkle";
import { Button } from "@/components/ui/button";
import { MahjongTile } from "@/components/mahjong/tile";
import type { Tile } from "@/lib/mahjong/types";
import { ArrowRight, Users } from "lucide-react";

const SAMPLE: Tile[] = [
  { id: "s1", kind: "dots-1" },
  { id: "s2", kind: "bams-1" },
  { id: "s3", kind: "bams-8" },
  { id: "s4", kind: "cracks-1" },
  { id: "s5", kind: "cracks-5" },
  { id: "s6", kind: "dragon-3" },
];

/** A field of twinkling stars behind the lobby (fixed positions, so the page renders the same everywhere). */
function MagicSky() {
  const stars = Array.from({ length: 46 }, (_, i) => {
    const r = (n: number) => ((Math.sin(i * 12.9898 + n * 78.233) * 43758.5453) % 1 + 1) % 1;
    return { x: r(1) * 100, y: r(2) * 100, s: 6 + r(3) * 14, d: r(4) * 5, t: 2.4 + r(5) * 3, c: ["#fff3b0", "#ffd36b", "#ff9ee0", "#9fe3ff"][i % 4] };
  });
  return (
    <div className="magic-sky" aria-hidden>
      {stars.map((s, i) => (
        <i key={i} style={{ left: `${s.x}%`, top: `${s.y}%`, width: s.s, height: s.s, background: s.c, animationDelay: `${s.d}s`, animationDuration: `${s.t}s`, filter: `drop-shadow(0 0 6px ${s.c})` }} />
      ))}
    </div>
  );
}

export function Lobby({
  name,
  onName,
  onSit,
  onOpen,
  onJoin,
  onHelp,
}: {
  name: string;
  onName: (v: string) => void;
  onSit: () => void;
  onOpen: () => void;
  onJoin: (code: string) => void;
  onHelp: () => void;
}) {
  const [code, setCode] = useState("");
  const [joinOpen, setJoinOpen] = useState(false);

  return (
    <div className="lobby">
      <MagicSky />
      <div className="lobby-inner">
        <p className="lobby-kicker">✦ Filipino mahjong, with a little magic ✦</p>
        <h1 className="lobby-title" aria-label="Magic Mahjong">
          <span className="magic-word">Magic</span> <span className="magic-word">Mahjong</span>
        </h1>
        <p className="lobby-lede">
          Sixteen tiles. Five bahay and a pair. The wall rises from the table, your friends summon their tiles, and every move
          lands in a shower of sparkles. Sit against the house, or open a table for friends.
        </p>

        <div className="lobby-sample" aria-hidden>
          {SAMPLE.map((t, i) => (
            <span key={t.id} className="float-tile" style={{ animationDelay: `${i * 0.35}s` }}>
              <MahjongTile tile={t} size="hand" />
            </span>
          ))}
        </div>

        <label className="name-field">
          <span>Your name</span>
          <input
            value={name}
            maxLength={18}
            onChange={(e) => onName(e.target.value)}
            placeholder="Name"
            autoComplete="nickname"
          />
        </label>

        <div className="lobby-actions">
          <Button size="lg" onClick={(e) => { sparkleAtElement(e.currentTarget, { count: 22, spread: 90 }); onSit(); }} className="w-full sm:w-auto magic-btn">
            Sit versus house
            <ArrowRight size={16} />
          </Button>
          <Button size="lg" variant="outline" onClick={(e) => { sparkleAtElement(e.currentTarget, { count: 22, spread: 90 }); onOpen(); }} className="w-full sm:w-auto magic-btn">
            <Users size={16} />
            Open a table
          </Button>
        </div>

        <div className="join-row">
          {joinOpen ? (
            <form
              className="join-form"
              onSubmit={(e) => {
                e.preventDefault();
                const c = code.trim().toUpperCase();
                if (c.length >= 3) onJoin(c);
              }}
            >
              <input
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="TABLE CODE"
                maxLength={8}
                autoCapitalize="characters"
                className="code-input"
                aria-label="Table code"
              />
              <Button type="submit" disabled={code.trim().length < 3}>
                Join
              </Button>
            </form>
          ) : (
            <button type="button" className="text-link" onClick={() => setJoinOpen(true)}>
              Join with a code
            </button>
          )}
          <button type="button" className="text-link" onClick={onHelp}>
            How Filipino mahjong works
          </button>
        </div>
      </div>
    </div>
  );
}
