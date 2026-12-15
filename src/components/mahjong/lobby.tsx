import { useEffect, useState } from "react";
import { sparkleAtElement } from "@/lib/mahjong/sparkle";
import { Button } from "@/components/ui/button";
import { MahjongTile } from "@/components/mahjong/tile";
import type { Tile } from "@/lib/mahjong/types";
import { ArrowRight } from "lucide-react";
import { fetchRooms, type OpenTable } from "@/lib/multiplayer/rooms-client";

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

/** Friends type the code from a text: "tandang sora", "Tandang-Sora" and "TANDANG SORA" all mean TANDANG-SORA. */
export const cleanCode = (raw: string) =>
  raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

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
  onSit: (joker?: boolean) => void;
  onOpen: (joker?: boolean) => void;
  onJoin: (code: string) => void;
  onHelp: () => void;
}) {
  const [code, setCode] = useState("");
  const [joinOpen, setJoinOpen] = useState(false);
  const [tables, setTables] = useState<OpenTable[]>([]);
  // Tables waiting for players, refreshed while the lobby is open.
  useEffect(() => {
    let alive = true;
    const load = () => fetchRooms().then((t) => alive && setTables(t)).catch(() => {});
    void load();
    const id = window.setInterval(load, 5000);
    return () => {
      alive = false;
      window.clearInterval(id);
    };
  }, []);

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
          lands in a shower of sparkles. Sit down with Arnold, Danny and Mendra.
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
          <Button size="lg" onClick={(e) => { sparkleAtElement(e.currentTarget, { count: 28, spread: 110 }); onSit(); }} className="play-big magic-btn">
            Play with Arnold, Danny and Mendra
            <ArrowRight size={22} />
          </Button>
          <Button size="lg" onClick={(e) => { sparkleAtElement(e.currentTarget, { count: 28, spread: 110 }); onSit(true); }} className="play-big magic-btn joker-btn">
            Play the Joker Table with Victor
            <ArrowRight size={22} />
          </Button>
        </div>

        {tables.length ? (
          <ul className="open-tables" aria-label="Tables waiting for players">
            {tables.map((t) => (
              <li key={t.code}>
                <span className="open-table-name">{t.name}{t.joker ? <em className="open-table-joker">Joker</em> : null}</span>
                <span className="open-table-count">
                  {t.players} {t.players === 1 ? "player" : "players"} waiting
                </span>
                <Button size="sm" onClick={() => onJoin(t.code)}>
                  Join
                </Button>
              </li>
            ))}
          </ul>
        ) : null}

        <div className="join-row">
          <button type="button" className="text-link" onClick={() => onOpen(false)}>
            Open a table for friends
          </button>
          <button type="button" className="text-link" onClick={() => onOpen(true)}>
            Open a Joker table for friends
          </button>
          {joinOpen ? (
            <form
              className="join-form"
              onSubmit={(e) => {
                e.preventDefault();
                const c = cleanCode(code);
                if (c.length >= 3) onJoin(c);
              }}
            >
              <input
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="TABLE CODE, e.g. TANDANG-SORA"
                maxLength={24}
                autoCapitalize="characters"
                className="code-input"
                aria-label="Table code"
              />
              <Button type="submit" disabled={cleanCode(code).length < 3}>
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
