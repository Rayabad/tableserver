import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { MahjongTile } from "@/components/mahjong/tile";
import { labelKind } from "@/lib/mahjong/tiles";
import type { ClaimKind, ClientAction, ClientView, Seat } from "@/lib/mahjong/types";
import { SEAT_WIND } from "@/lib/mahjong/types";
import { cn } from "@/lib/utils";
import { BookOpen, Volume2, VolumeX, X } from "lucide-react";

function relativeSeat(you: Seat, seat: Seat): "south" | "west" | "north" | "east" {
  const d = (((seat - you) % 4) + 4) % 4;
  if (d === 0) return "south";
  if (d === 1) return "east";
  if (d === 2) return "north";
  return "west";
}

function phaseCopy(view: ClientView): string {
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

function SeatRack({
  view,
  seat,
  where,
}: {
  view: ClientView;
  seat: Seat;
  where: "north" | "east" | "west";
}) {
  const p = view.players[seat];
  const active =
    (view.phase.t === "draw" || view.phase.t === "discard") && view.phase.seat === seat;
  const isDealer = view.dealer === seat;
  return (
    <div
      className={cn(
        "seat-rack",
        where === "north" && "seat-north",
        where === "east" && "seat-east",
        where === "west" && "seat-west",
        active && "is-active",
      )}
    >
      <div className="seat-meta">
        <span className="seat-name">
          {p.name}
          {isDealer ? <span className="seat-mano">Mano</span> : null}
        </span>
        <span className="seat-chips tabular-nums">{p.chips}</span>
      </div>
      <div className={cn("seat-tiles", where !== "north" && "seat-tiles-side")}>
        {p.melds.map((m, i) => (
          <span key={`m-${i}`} className="meld-group">
            {m.tiles.map((t) => (
              <MahjongTile key={t.id} tile={t} size="tiny" faceUp={!m.concealed} />
            ))}
          </span>
        ))}
        {where === "north" ? (
          <span className="hidden-hand">
            {Array.from({ length: Math.min(p.handCount, 16) }).map((_, i) => (
              <MahjongTile key={i} size="tiny" faceUp={false} />
            ))}
          </span>
        ) : (
          <span className="hand-count tabular-nums">{p.handCount} tiles</span>
        )}
      </div>
      {p.flowers.length ? (
        <div className="flower-row">
          {p.flowers.map((t) => (
            <MahjongTile key={t.id} tile={t} size="tiny" />
          ))}
        </div>
      ) : null}
    </div>
  );
}

export function MahjongTable({
  view,
  selectedId,
  onSelect,
  onAction,
  onLeave,
  onHelp,
  muted,
  onToggleMute,
}: {
  view: ClientView;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  onAction: (a: ClientAction) => void;
  onLeave: () => void;
  onHelp: () => void;
  muted: boolean;
  onToggleMute: () => void;
}) {
  const you = view.you;
  const yours = view.players[you];
  const yourTurnDiscard = view.phase.t === "discard" && view.phase.seat === you;
  const yourTurnDraw = view.phase.t === "draw" && view.phase.seat === you;
  const claiming = view.phase.t === "claims" && view.phase.humanSeats.includes(you);
  const claims = view.legalClaims;
  const has = (k: ClaimKind) => claims.some((c) => c.kind === k);
  const chows = claims.filter((c) => c.kind === "chow");
  const [chowPick, setChowPick] = useState(false);

  useEffect(() => {
    setChowPick(false);
  }, [view.phase]);

  const byRel = useMemo(() => {
    const map = { north: 2 as Seat, east: 1 as Seat, west: 3 as Seat, south: you };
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

  return (
    <div className="table-shell">
      <header className="table-hud">
        <div className="hud-left">
          <p className="hud-kicker">Round {view.round}</p>
          <p className="hud-status">{phaseCopy(view)}</p>
        </div>
        <div className="hud-mid">
          <span className="hud-stat">
            Wall <strong className="tabular-nums">{view.wallLeft}</strong>
          </span>
          <span className="hud-stat">
            {SEAT_WIND[view.dealer]} wind
          </span>
          {view.waiting ? <span className="hud-wait">Waiting</span> : null}
        </div>
        <div className="hud-right">
          <button type="button" className="icon-btn" onClick={onToggleMute} aria-label={muted ? "Unmute" : "Mute"}>
            {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
          </button>
          <button type="button" className="icon-btn" onClick={onHelp} aria-label="How to play">
            <BookOpen size={18} />
          </button>
          <button type="button" className="icon-btn" onClick={onLeave} aria-label="Leave table">
            <X size={18} />
          </button>
        </div>
      </header>

      <div className="felt-wrap">
        <SeatRack view={view} seat={byRel.north} where="north" />
        <SeatRack view={view} seat={byRel.west} where="west" />
        <SeatRack view={view} seat={byRel.east} where="east" />

        <div className="felt-center">
          <div className="discard-grid">
            {view.discards.map((d, i) => (
              <MahjongTile
                key={d.tile.id}
                tile={d.tile}
                size="discard"
                dimmed={i < view.discards.length - 1 && view.phase.t === "claims"}
              />
            ))}
            {view.discards.length === 0 ? (
              <p className="discard-empty">Discards fall here</p>
            ) : null}
          </div>
        </div>
      </div>

      <div className="player-panel">
        <div className="player-meta">
          <div>
            <p className="seat-name">
              {yours.name}
              {view.dealer === you ? <span className="seat-mano">Mano</span> : null}
            </p>
            <p className="chips-line tabular-nums">{yours.chips} chips</p>
          </div>
          {yours.flowers.length ? (
            <div className="flower-row mine">
              {yours.flowers.map((t) => (
                <MahjongTile key={t.id} tile={t} size="tiny" />
              ))}
            </div>
          ) : (
            <p className="muted-note">No flowers</p>
          )}
        </div>

        {yours.melds.length ? (
          <div className="my-melds">
            {yours.melds.map((m, i) => (
              <button
                type="button"
                key={i}
                className="meld-group"
                disabled={!view.canSagasa.includes(i)}
                onClick={() => onAction({ type: "sagasa", seat: you, meldIndex: i })}
                title={view.canSagasa.includes(i) ? "Sagasa — kang this pung" : m.type}
              >
                {m.tiles.map((t) => (
                  <MahjongTile key={t.id} tile={t} size="meld" faceUp={!m.concealed} />
                ))}
              </button>
            ))}
          </div>
        ) : null}

        <div className="hand-rack" aria-label="Your hand">
          {view.hand.map((t) => (
            <MahjongTile
              key={t.id}
              tile={t}
              size="hand"
              selected={selectedId === t.id}
              onClick={() => {
                if (!yourTurnDiscard) {
                  onSelect(selectedId === t.id ? null : t.id);
                  return;
                }
                if (selectedId === t.id) onAction({ type: "discard", seat: you, tileId: t.id });
                else onSelect(t.id);
              }}
              title={labelKind(t.kind)}
            />
          ))}
        </div>

        <div className="call-bar">
          {yourTurnDraw ? (
            <Button size="lg" onClick={() => onAction({ type: "draw", seat: you })}>
              Draw
            </Button>
          ) : null}
          {yourTurnDiscard ? (
            <Button
              size="lg"
              disabled={!selectedId}
              onClick={() => selectedId && onAction({ type: "discard", seat: you, tileId: selectedId })}
            >
              Discard
            </Button>
          ) : null}
          {view.canSecretKong.map((kind) => (
            <Button
              key={kind}
              variant="claim"
              onClick={() => onAction({ type: "secret_kong", seat: you, kind })}
            >
              Secret kang
            </Button>
          ))}
          {claiming || has("mahjong") ? (
            <>
              <Button variant="claim" disabled={!has("chow")} onClick={() => {
                if (chows.length > 1) setChowPick(true);
                else {
                  const c = chows[0];
                  onAction({
                    type: "claim",
                    seat: you,
                    kind: "chow",
                    chowTileIds: c?.chowTiles ? [c.chowTiles[0].id, c.chowTiles[1].id] : undefined,
                  });
                }
              }}>
                Chow
              </Button>
              <Button
                variant="claim"
                disabled={!has("pung")}
                onClick={() => onAction({ type: "claim", seat: you, kind: "pung" })}
              >
                Pong
              </Button>
              <Button
                variant="claim"
                disabled={!has("kong")}
                onClick={() => onAction({ type: "claim", seat: you, kind: "kong" })}
              >
                Kang
              </Button>
              <Button
                variant="mahjong"
                disabled={!has("mahjong")}
                onClick={() => onAction({ type: "claim", seat: you, kind: "mahjong" })}
              >
                Mahjong
              </Button>
              {claiming ? (
                <Button variant="ghost" onClick={() => onAction({ type: "pass", seat: you })}>
                  Pass
                </Button>
              ) : null}
            </>
          ) : null}
        </div>
        {claiming && claimTile ? (
          <p className="claim-hint">
            {labelKind(claimTile.kind)} was discarded
            {view.phase.t === "claims" ? " — call or pass" : ""}
          </p>
        ) : yourTurnDiscard && selectedId ? (
          <p className="claim-hint">Tap again to discard</p>
        ) : null}

        {chowPick ? (
          <div className="chow-pick">
            {chows.map((c, i) => (
              <button
                key={i}
                type="button"
                className="chow-option"
                onClick={() => {
                  onAction({
                    type: "claim",
                    seat: you,
                    kind: "chow",
                    chowTileIds: c.chowTiles ? [c.chowTiles[0].id, c.chowTiles[1].id] : undefined,
                  });
                  setChowPick(false);
                }}
              >
                {c.chowTiles?.map((t) => (
                  <MahjongTile key={t.id} tile={t} size="meld" />
                ))}
                {claimTile ? <MahjongTile tile={claimTile} size="meld" /> : null}
              </button>
            ))}
          </div>
        ) : null}
      </div>

      {view.phase.t === "result" ? (
        <ResultOverlay view={view} onNext={() => onAction({ type: "next_round" })} onLeave={onLeave} />
      ) : null}
    </div>
  );
}

function ResultOverlay({
  view,
  onNext,
  onLeave,
}: {
  view: ClientView;
  onNext: () => void;
  onLeave: () => void;
}) {
  if (view.phase.t !== "result") return null;
  const r = view.phase.result;
  const winner = r.winner != null ? view.players[r.winner] : null;
  return (
    <div className="result-scrim">
      <div className="result-card" role="dialog" aria-labelledby="result-title">
        <p className="hud-kicker">{r.way === "draw" ? "Patay" : r.way === "bisaklat" ? "Bisaklat" : "Mahjong"}</p>
        <h2 id="result-title" className="result-title">
          {winner ? `${winner.name} wins` : "The wall is gone"}
        </h2>
        {r.patterns.length ? (
          <p className="result-patterns">{r.patterns.join(" · ")}</p>
        ) : null}
        {r.hand.length ? (
          <div className="result-hand">
            {r.melds.map((m, i) => (
              <span key={i} className="meld-group">
                {m.tiles.map((t) => (
                  <MahjongTile key={t.id} tile={t} size="meld" faceUp={!m.concealed} />
                ))}
              </span>
            ))}
            {r.hand.map((t) => (
              <MahjongTile key={t.id} tile={t} size="meld" />
            ))}
          </div>
        ) : null}
        <ul className="pay-list">
          {view.players.map((p) => (
            <li key={p.seat}>
              <span>{p.name}</span>
              <span className={cn("tabular-nums", r.payments[p.seat] > 0 && "text-win", r.payments[p.seat] < 0 && "text-danger")}>
                {r.payments[p.seat] > 0 ? "+" : ""}
                {r.payments[p.seat]}
              </span>
            </li>
          ))}
        </ul>
        <div className="result-actions">
          <Button size="lg" onClick={onNext}>
            Next round
          </Button>
          <Button variant="ghost" onClick={onLeave}>
            Leave table
          </Button>
        </div>
      </div>
    </div>
  );
}
