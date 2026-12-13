import { useState } from "react";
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
      <div className="lobby-inner">
        <p className="lobby-kicker">Filipino mahjong parlor</p>
        <h1 className="lobby-title">Mesa</h1>
        <p className="lobby-lede">
          Sixteen tiles. Five bahay and a pair. Sit against the house, or open a table so friends can take the other chairs.
        </p>

        <div className="lobby-sample" aria-hidden>
          {SAMPLE.map((t) => (
            <MahjongTile key={t.id} tile={t} size="hand" />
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
          <Button size="lg" onClick={onSit} className="w-full sm:w-auto">
            Sit versus house
            <ArrowRight size={16} />
          </Button>
          <Button size="lg" variant="outline" onClick={onOpen} className="w-full sm:w-auto">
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
