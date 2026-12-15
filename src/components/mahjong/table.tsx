import { useEffect, useMemo, useRef, useState } from "react";
import { DiceRoll } from "@/components/mahjong/dice-roll";
import { ManoRoll } from "@/components/mahjong/mano-roll";
import { landTile, rememberFlight, takeFlight } from "@/components/mahjong/tile-motion";
import { sfxCoins, sfxTileClack } from "@/lib/mahjong/audio";
import { aiHold } from "@/lib/mahjong/ai-hold";
import { sparkleAtElement, sparkleBurst, sparkleShower } from "@/lib/mahjong/sparkle";
import { PlayerAvatar, useSeatMoods, type Reaction } from "@/components/mahjong/avatar";
import { DEAL_TOTAL_MS, buildDeal, buildFlowers, countSeconds, flowerSeconds } from "@/components/mahjong/deal-anim";
import { RISE_TOTAL_MS, Table3D } from "@/components/mahjong/table-3d";
import { Button } from "@/components/ui/button";
import { MahjongTile } from "@/components/mahjong/tile";
import { labelKind } from "@/lib/mahjong/tiles";
import { discardHints } from "@/lib/mahjong/ai";
import { findHouses } from "@/lib/mahjong/arrange";
import type { ClaimKind, ClientAction, ClientView, Seat, Tile } from "@/lib/mahjong/types";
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
    return p.seat === view.you ? (p.replacement ? "Bunot again: from the flower wall" : "Bunot: draw a tile") : `${name} draws${p.replacement ? " again" : ""}`;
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
  reaction,
  showFlowers = true,
}: {
  view: ClientView;
  seat: Seat;
  where: "north" | "east" | "west";
  reaction: Reaction;
  /** False until the flower phase has laid them. */
  showFlowers?: boolean;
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
      <div className="seat-id">
        <PlayerAvatar name={p.name} mood={reaction.mood} talking={reaction.talking} size={40} say={reaction.say} />
        <div className="seat-meta">
          <span className="seat-name">
            {p.name}
            {isDealer ? <span className="seat-mano">Mano</span> : null}
          </span>
          <span className="seat-chips tabular-nums">{p.chips}</span>
        </div>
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
      {p.flowers.length && showFlowers ? (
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
  onAnimating,
  xrayHands,
  tableName,
  autoOn,
  onToggleAuto,
}: {
  view: ClientView;
  /** Online tables show their name (a Manila street, or the code) in the top bar. */
  tableName?: string;
  /** Online friends tables: let the house play your seat while you step away. */
  autoOn?: boolean;
  onToggleAuto?: () => void;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  onAction: (a: ClientAction) => void;
  onLeave: () => void;
  onHelp: () => void;
  muted: boolean;
  onToggleMute: () => void;
  /** True while the intro animations play, so the house waits. */
  onAnimating?: (busy: boolean) => void;
  /** Solo play only: every seat's real hand, for the secret X-ray (click your small avatar). */
  xrayHands?: { kind: string }[][];
}) {
  const you = view.you;
  const yours = view.players[you];
  const yourTurnDiscard = view.phase.t === "discard" && view.phase.seat === you;
  const yourTurnDraw = view.phase.t === "draw" && view.phase.seat === you;
  const claiming = view.phase.t === "claims" && view.phase.humanSeats.includes(you);
  const claims = view.legalClaims;
  const has = (k: ClaimKind) => claims.some((c) => c.kind === k);
  const chows = claims.filter((c) => c.kind === "chow");
  const moods = useSeatMoods(view);
  const [mode3d, setMode3d] = useState(() => (typeof window === "undefined" ? true : localStorage.getItem("mesa:3d") !== "0"));
  const [portraits, setPortraits] = useState(() => {
    if (typeof window === "undefined") return true;
    const saved = localStorage.getItem("mesa:portraits");
    return saved ? saved === "1" : window.matchMedia("(min-width: 1024px)").matches;
  });
  const togglePortraits = () => {
    setPortraits((v) => {
      localStorage.setItem("mesa:portraits", v ? "0" : "1");
      return !v;
    });
  };
  const toggleMode = () => {
    setMode3d((v) => {
      localStorage.setItem("mesa:3d", v ? "0" : "1");
      return !v;
    });
  };
  // Tap a tile in your hand: select it, or discard it if it is already selected (same as the flat view).
  const onHandTile = (t: { id: string }) => {
    if (!yourTurnDiscard) {
      onSelect(selectedId === t.id ? null : t.id);
      return;
    }
    if (selectedId === t.id) doDiscard(t.id);
    else onSelect(t.id);
  };
  // Secret: click your small avatar to see opponents' tiles when you hover over them (solo play only).
  const [xray, setXray] = useState(false);
  const [chowPick, setChowPick] = useState(false);
  // Tile kinds you have switched off for the chow: click a glowing tile to turn it off or on.
  const [chowOff, setChowOff] = useState<string[]>([]);

  // Close the chow picker only when the claim itself changes. `view.phase` is rebuilt on every tick,
  // so depending on the object closed the picker a moment after it opened, leaving the chow stuck.
  const phaseKey = view.phase.t === "claims" ? `claims:${view.phase.tile.id}` : view.phase.t;
  useEffect(() => {
    setChowPick(false);
    setChowOff([]);
  }, [phaseKey]);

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

  // Dice roll once at the start of each round: when the table shows a fresh deal
  // (no discards yet). Joining a game mid-round does not roll.
  // On the 3D table the wall rises first, then the dice roll, then the hands show.
  const [stage, setStage] = useState<"ready" | "choosing" | "rising" | "rolling" | "counting" | "dealing" | "flowers" | "joker">("ready");
  const rolling = stage === "rolling";
  // Hover magnifier: an enlarged copy of a discard or a laid tile follows the pointer.
  const [magnify, setMagnify] = useState<{ kind: string; x: number; y: number } | null>(null);
  useEffect(() => {
    onAnimating?.(stage !== "ready");
  }, [stage, onAnimating]);
  const rolledKey = useRef<string | null>(null);
  useEffect(() => {
    const key = `${view.round}-${view.seed}`;
    if (view.phase.t !== "idle" && view.discards.length === 0 && rolledKey.current !== key) {
      rolledKey.current = key;
      setStage(view.round === 1 && view.manoDraw ? "choosing" : mode3d ? "rising" : "rolling");
    }
  }, [view.round, view.seed, view.phase.t, view.discards.length, mode3d]);
  // Joker table: once the deal and flowers are over, the mano rolls the dice to find the wild tile.
  const [jokerShown, setJokerShown] = useState<string | null>(null);
  // The house waits while the deal, flowers and joker roll play: the mano goes first, and you see it.
  useEffect(() => {
    aiHold.on = stage !== "ready";
    if (stage === "ready") aiHold.until = performance.now() + 1200;
  }, [stage]);
  useEffect(
    () => () => {
      aiHold.on = false;
      aiHold.until = 0;
    },
    [],
  );
  const [jokerFlash, setJokerFlash] = useState(false);
  const dealSeen = useRef<string | null>(null);
  const roundKey = `${view.round}-${view.seed}`;
  useEffect(() => {
    if (stage !== "ready" && stage !== "joker") dealSeen.current = roundKey;
    if (stage === "ready" && view.jokerMode && view.jokerDice && dealSeen.current === roundKey && jokerShown !== roundKey) {
      setStage("joker");
    }
  }, [stage, view.jokerMode, view.jokerDice, roundKey, jokerShown]);
  useEffect(() => {
    if (stage !== "rising") return;
    const id = window.setTimeout(() => setStage("rolling"), RISE_TOTAL_MS);
    return () => window.clearTimeout(id);
  }, [stage]);

  // The magic counter hops along the wall to the break, then the deal begins.
  useEffect(() => {
    if (stage !== "counting") return;
    const total = view.dice ? view.dice[0] + view.dice[1] : 7;
    const id = window.setTimeout(() => setStage("dealing"), countSeconds(total) * 1000);
    return () => window.clearTimeout(id);
  }, [stage, view.dice]);

  // The deal: each pile is cast by that seat's avatar, then everything stands up. Skip jumps to the end.
  const [castWhere, setCastWhere] = useState<"south" | "north" | "west" | "east" | null>(null);
  useEffect(() => {
    if (stage !== "dealing") {
      setCastWhere(null);
      return;
    }
    const seatMap = { south: you, north: byRel.north, west: byRel.west, east: byRel.east };
    const plan = buildDeal(view, seatMap);
    const ids: number[] = [];
    for (const c of plan.castTimes) {
      ids.push(window.setTimeout(() => setCastWhere(c.where), c.at * 1000));
      ids.push(window.setTimeout(() => setCastWhere(null), c.at * 1000 + 1700));
    }
    const fs = flowerSeconds(view, seatMap);
    ids.push(window.setTimeout(() => setStage(fs > 0 ? "flowers" : "ready"), DEAL_TOTAL_MS));
    return () => ids.forEach((id) => window.clearTimeout(id));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage]);

  // Flowers: each player in turn lays theirs flat at their left and a replacement is summoned.
  useEffect(() => {
    if (stage !== "flowers") return;
    const seatMap = { south: you, north: byRel.north, west: byRel.west, east: byRel.east };
    const plan = buildFlowers(view, seatMap);
    const ids: number[] = [];
    for (const c of plan.castTimes) {
      ids.push(window.setTimeout(() => setCastWhere(c.where), c.at * 1000));
    }
    for (const t of plan.replaceTimes) {
      ids.push(window.setTimeout(() => setCastWhere(null), t * 1000 + 1500));
    }
    ids.push(window.setTimeout(() => setStage("ready"), plan.total * 1000));
    return () => ids.forEach((id) => window.clearTimeout(id));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage]);

  // Remember where a tile started so its landing can slide from there.
  const [drawFly, setDrawFly] = useState<{ id: string; kind: string } | null>(null);
  const [justIn, setJustIn] = useState<string | null>(null);
  const handBeforeDraw = useRef<string[] | null>(null);
  useEffect(() => {
    if (yourTurnDraw) {
      handBeforeDraw.current = view.hand.map((t) => t.id);
      return;
    }
    const before = handBeforeDraw.current;
    handBeforeDraw.current = null;
    if (yourTurnDiscard && before) {
      const fresh = view.hand.find((t) => !before.includes(t.id));
      if (fresh && mode3d && stage === "ready") setDrawFly({ id: fresh.id, kind: fresh.kind });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [yourTurnDraw, yourTurnDiscard, view.hand]);
  // Safety: never leave the drawn tile hidden if the 3D table goes away mid-flight.
  useEffect(() => {
    if (!drawFly) return;
    const id = window.setTimeout(() => setDrawFly(null), 7000);
    return () => window.clearTimeout(id);
  }, [drawFly]);
  const finishDrawFly = () => {
    if (!drawFly) return;
    setJustIn(drawFly.id);
    setDrawFly(null);
    window.setTimeout(() => setJustIn(null), 1200);
  };
  // Discard help: the best tiles to throw glow and jump while you decide.
  // Your own arrangement: drag tiles to lay the hand out your way (5,6,7 6,7,8 ...). Until you do, it stays sorted.
  const [arrangement, setArrangement] = useState<string[] | null>(null);
  useEffect(() => setArrangement(null), [view.round]);
  const arranged = useMemo<Tile[]>(() => {
    if (!arrangement) return view.hand;
    const byId = new Map(view.hand.map((t) => [t.id, t]));
    const out: Tile[] = [];
    for (const id of arrangement) {
      const t = byId.get(id);
      if (t) {
        out.push(t);
        byId.delete(id);
      }
    }
    for (const t of view.hand) if (byId.has(t.id)) out.push(t);
    return out;
  }, [arrangement, view.hand]);
  const arrangedRef = useRef(arranged);
  arrangedRef.current = arranged;
  const houses = useMemo(() => findHouses(arranged), [arranged]);
  // Tiles already sitting in a complete set never jump: if a hinted kind has a spare copy outside a set, that copy jumps instead.
  const hints = useMemo(() => {
    if (!yourTurnDiscard || drawFly || !yours) return [];
    const kindOf = new Map(view.hand.map((t) => [t.id, t.kind]));
    const out: ReturnType<typeof discardHints> = [];
    for (const h of discardHints(view.hand, yours.melds)) {
      const kind = kindOf.get(h.id);
      const free = view.hand.find((t) => t.kind === kind && !houses.ids.has(t.id));
      if (free) out.push({ ...h, id: free.id });
    }
    return out;
  }, [yourTurnDiscard, drawFly, view.hand, yours, houses]);
  const rackRef = useRef<HTMLDivElement>(null);
  const suppressClick = useRef(false);
  const [drag, setDrag] = useState<{ id: string; dx: number; dy: number; target: number } | null>(null);
  const onTilePointerDown = (e: React.PointerEvent, id: string) => {
    if (drawFly || e.button !== 0) return;
    const st = { x: e.clientX, y: e.clientY, active: false, target: 0 };
    const move = (ev: PointerEvent) => {
      const dx = ev.clientX - st.x;
      const dy = ev.clientY - st.y;
      if (!st.active && Math.hypot(dx, dy) < 8) return;
      st.active = true;
      const rack = rackRef.current;
      if (!rack) return;
      let target = 0;
      rack.querySelectorAll<HTMLElement>("[data-tile-id]").forEach((el) => {
        if (el.dataset.tileId === id) return;
        const r = el.getBoundingClientRect();
        if (ev.clientX > r.left + r.width / 2) target++;
      });
      st.target = target;
      setDrag({ id, dx, dy, target });
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      if (!st.active) return;
      suppressClick.current = true;
      window.setTimeout(() => (suppressClick.current = false), 0);
      const ids = arrangedRef.current.map((t) => t.id).filter((x) => x !== id);
      ids.splice(st.target, 0, id);
      setArrangement(ids);
      setDrag(null);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  };
  // Chow options: use copies that are NOT inside a complete set when you hold a spare, so a chow never breaks a house by accident.
  const chowChoices = useMemo(() => {
    return chows.map((c) => {
      const used = new Set<string>();
      const tiles = (c.chowTiles ?? []).map((orig) => {
        const free = arranged.find((t) => t.kind === orig.kind && !used.has(t.id) && !houses.ids.has(t.id));
        const pick = free ?? arranged.find((t) => t.id === orig.id) ?? orig;
        used.add(pick.id);
        return pick;
      }) as [Tile, Tile];
      return { claim: c, tiles, breaksHouse: tiles.some((t) => houses.ids.has(t.id)) };
    });
  }, [chows, arranged, houses]);
  const chowCandKinds = useMemo(() => new Set(chowChoices.flatMap((c) => c.tiles.map((t) => t.kind as string))), [chowChoices]);
  const activeChows = useMemo(() => chowChoices.filter((c) => !c.tiles.some((t) => chowOff.includes(t.kind as string))), [chowChoices, chowOff]);
  const toggleChowKind = (kind: string) => setChowOff((cur) => (cur.includes(kind) ? cur.filter((k) => k !== kind) : [...cur, kind]));
  // Pong / chow on offer: the hand tiles it would use glow and wiggle. If they already sit in a complete set of yours, you may want to pass.
  const claimUse = useMemo(() => {
    const use = new Set<string>();
    if (!claiming) return use;
    const last = view.discards[view.discards.length - 1]?.tile;
    for (const c of claims) {
      if (c.kind === "chow") activeChows.find((x) => x.claim === c)?.tiles.forEach((t) => use.add(t.id));
      if ((c.kind === "pung" || c.kind === "kong") && last) {
        let n = 0;
        for (const t of arranged) if (t.kind === last.kind && n < (c.kind === "pung" ? 2 : 3)) (use.add(t.id), n++);
      }
    }
    return use;
  }, [claiming, claims, view.discards, arranged, activeChows]);
  const claimBreaksHouse = [...claimUse].some((id) => houses.ids.has(id));
  const doDiscard = (id: string) => {
    if (drawFly) return;
    const el = document.querySelector<HTMLElement>(`[data-tile-id="${id}"]`);
    rememberFlight(id, el);
    onAction({ type: "discard", seat: you, tileId: id });
  };

  // Every new discard lands with a bounce and a clack, on every device.
  const discardCount = view.discards.length;
  const lastDiscardCount = useRef(discardCount);
  useEffect(() => {
    if (discardCount > lastDiscardCount.current) {
      const id = view.discards[discardCount - 1].tile.id;
      const el = document.querySelector<HTMLElement>(`[data-tile-id="${id}"]`);
      if (el) {
        landTile(el, takeFlight(id));
        sparkleAtElement(el, { count: 14, spread: 60 });
      } else {
        sfxTileClack();
        const felt = document.querySelector(".felt-3d");
        if (felt) {
          const r = felt.getBoundingClientRect();
          sparkleBurst(r.left + r.width / 2, r.top + r.height * 0.52, { count: 18, spread: 80 });
        }
      }
    }
    lastDiscardCount.current = discardCount;
  }, [discardCount, view.discards]);

  // Every move gets its sparkles: a drawn tile, a claimed set, a win.
  const handCount = view.hand.length;
  const lastHandCount = useRef(handCount);
  useEffect(() => {
    if (handCount > lastHandCount.current && stage === "ready" && view.discards.length > 0) {
      sparkleAtElement(document.querySelector(".hand-rack"), { count: 10, spread: 50, size: 14 });
    }
    lastHandCount.current = handCount;
  }, [handCount, stage, view.discards.length]);
  const meldTotal = view.players.reduce((n, p) => n + p.melds.length, 0);
  const lastMeldTotal = useRef(meldTotal);
  useEffect(() => {
    if (meldTotal > lastMeldTotal.current) {
      const felt = document.querySelector(".felt-3d, .felt-wrap");
      if (felt) {
        const r = felt.getBoundingClientRect();
        sparkleBurst(r.left + r.width / 2, r.top + r.height * 0.5, { count: 28, spread: 130, size: 20 });
      }
    }
    lastMeldTotal.current = meldTotal;
  }, [meldTotal]);
  const isResult = view.phase.t === "result";
  useEffect(() => {
    if (isResult) sparkleShower();
  }, [isResult]);

  const doChow = () => {
    if (activeChows.length === 0) return;
    if (activeChows.length > 1) setChowPick(true);
    else {
      const c = activeChows[0];
      onAction({
        type: "claim",
        seat: you,
        kind: "chow",
        chowTileIds: c ? [c.tiles[0].id, c.tiles[1].id] : undefined,
      });
    }
  };

  // Keyboard shortcuts (desktop): D draw, Enter discard selected tile,
  // C chow, P pong, K kang, M mahjong, Space pass, Esc clear selection.
  // Buttons keep their own Enter/Space behaviour, so those keys are ignored
  // while a button has focus to avoid double actions.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target;
      if (t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const onButton = t instanceof HTMLButtonElement;
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (k === "Escape") {
        onSelect(null);
        setChowPick(false);
        return;
      }
      if (k === "d" && yourTurnDraw) {
        e.preventDefault();
        onAction({ type: "draw", seat: you });
        return;
      }
      if (k === "Enter" && !onButton && yourTurnDiscard && selectedId) {
        e.preventDefault();
        doDiscard(selectedId);
        return;
      }
      if (k === " " && !onButton && claiming) {
        e.preventDefault();
        onAction({ type: "pass", seat: you });
        return;
      }
      if (k === "c" && has("chow")) doChow();
      else if (k === "p" && has("pung")) onAction({ type: "claim", seat: you, kind: "pung" });
      else if (k === "k" && has("kong")) onAction({ type: "claim", seat: you, kind: "kong" });
      else if (k === "m" && has("mahjong")) onAction({ type: "claim", seat: you, kind: "mahjong" });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <div className="table-shell">
      <header className="table-hud">
        <div className="hud-left">
          {tableName ? <p className="hud-table">{tableName}{view.jokerMode ? <em>Joker table</em> : null}</p> : null}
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
          {onToggleAuto ? (
            <button type="button" className={`auto-btn${autoOn ? " is-on" : ""}`} onClick={onToggleAuto} aria-pressed={!!autoOn}>
              {autoOn ? "Auto on · tap to play" : "Auto: hold my seat"}
            </button>
          ) : null}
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

      <div className="table-stage">
      <div className="table-main">
      <div className={cn("felt-wrap", mode3d && "is-3d")}>
        <button type="button" className="mode-toggle" onClick={toggleMode}>
          {mode3d ? "Flat view" : "3D view"}
        </button>
        {mode3d ? (
          <button type="button" className="mode-toggle layout-toggle" onClick={togglePortraits}>
            {portraits ? "Classic layout" : "Portrait layout"}
          </button>
        ) : null}
        {mode3d ? (
          <div className="felt-3d">
            <Table3D
              view={view}
              seatOf={{ south: you, north: byRel.north, west: byRel.west, east: byRel.east }}
              moods={moods}
              selectedId={selectedId}
              onHandTile={onHandTile}
              portraits={portraits}
              handsReady={stage === "ready"}
              dealing={stage === "dealing"}
              flowering={stage === "flowers"}
              counting={stage === "counting"}
              castWhere={castWhere}
              drawFly={drawFly}
              onDrawFlyDone={finishDrawFly}
              onMagnify={(kind, x, y) => setMagnify(kind ? { kind, x, y } : null)}
              peekHands={xrayHands && xray ? xrayHands : undefined}
            />
            {stage === "choosing" || stage === "dealing" || stage === "counting" || stage === "flowers" ? (
              <button type="button" className="mode-toggle deal-skip" onClick={() => setStage("ready")}>
                Skip deal
              </button>
            ) : null}
          </div>
        ) : null}
        {view.jokerMode && view.joker && (jokerShown === roundKey || (stage === "ready" && dealSeen.current !== roundKey)) ? (
          <div className="joker-badge" title="Joker: this tile can stand for any tile that completes your hand">
            <span>Joker</span>
            <MahjongTile tile={{ id: "joker-badge", kind: view.joker } as Tile} size="tiny" />
          </div>
        ) : null}
        <PayTable jokerMode={view.jokerMode} />
        <CoinMagic view={view} byRel={byRel} />
        {mode3d ? null : (<>
        <SeatRack view={view} seat={byRel.north} where="north" reaction={moods[byRel.north]} showFlowers={stage === "ready"} />
        <SeatRack view={view} seat={byRel.west} where="west" reaction={moods[byRel.west]} showFlowers={stage === "ready"} />
        <SeatRack view={view} seat={byRel.east} where="east" reaction={moods[byRel.east]} showFlowers={stage === "ready"} />

        <div className="felt-center">
          <div className="discard-grid">
            {view.discards.map((d, i) => (
              <MahjongTile
                key={d.tile.id}
                tile={d.tile}
                size="discard"
                dataId={d.tile.id}
                dimmed={i < view.discards.length - 1 && view.phase.t === "claims"}
              />
            ))}
            {view.discards.length === 0 ? (
              <p className="discard-empty">Discards fall here</p>
            ) : null}
          </div>
        </div>
        </>)}
        {stage === "choosing" && view.manoDraw ? (
          <ManoRoll
            draw={view.manoDraw}
            players={view.players}
            onDone={() => setStage(mode3d ? "rising" : "rolling")}
          />
        ) : null}
        {jokerFlash && view.joker ? (
          <div className="joker-reveal" aria-live="polite">
            <span>The Joker is</span>
            <MahjongTile tile={{ id: "joker-reveal", kind: view.joker } as Tile} size="hand" />
            <small>It can be any tile that completes your hand.</small>
          </div>
        ) : null}
        {stage === "joker" && view.jokerDice ? (
          <>
            <p className="joker-caption">{view.players[view.dealer]?.name ?? "The mano"} rolls for the Joker…</p>
            <DiceRoll
              key={`joker-${roundKey}`}
              seed={view.seed + 7919}
              round={view.round}
              values={view.jokerDice}
              onDone={() => {
                sparkleAtElement(document.querySelector(".dice-tray"), { count: 40, spread: 140, size: 22 });
                setJokerShown(roundKey);
                setJokerFlash(true);
                window.setTimeout(() => setJokerFlash(false), 3200);
                setStage("ready");
              }}
            />
          </>
        ) : null}
        {rolling ? (
          <DiceRoll
            key={`${view.round}-${view.seed}`}
            seed={view.seed}
            round={view.round}
            values={view.dice}
            onDone={() => {
              sparkleAtElement(document.querySelector(".dice-tray"), { count: 26, spread: 120, size: 20 });
              setStage(mode3d && view.dice ? "counting" : "ready");
            }}
          />
        ) : null}
      </div>

      {magnify ? (
        <div
          className="tile-magnifier"
          style={{
            left: Math.min(magnify.x + 22, (typeof window !== "undefined" ? window.innerWidth : 1200) - 150),
            top: Math.max(8, magnify.y - 190),
          }}
          aria-hidden
        >
          <div className="tile-magnifier-tile">
            <MahjongTile tile={{ id: "magnifier", kind: magnify.kind } as Tile} size="hand" />
          </div>
          <span className="tile-magnifier-label">{labelKind(magnify.kind)}</span>
        </div>
      ) : null}

      <div className={cn("player-panel", mode3d && "is-3d-bar")}>
        <div className="player-meta">
          <div
            className={cn("seat-id", (yourTurnDraw || yourTurnDiscard) && "is-turn", moods[you].dance && "is-dancing")}
            onClick={xrayHands ? () => { setXray((v) => !v); setMagnify(null); } : undefined}
          >
            <PlayerAvatar name={yours.name} mood={moods[you].mood} talking={moods[you].talking} size={52} say={moods[you].say} />
          </div>
          <div>
            <p className="seat-name">
              {yours.name}
              {view.dealer === you ? <span className="seat-mano">Mano</span> : null}
              {view.players[you]?.auto ? <span className="score-auto">Auto</span> : null}
            </p>
            <p className="chips-line tabular-nums">{yours.chips} chips</p>
          </div>
          {yours.flowers.length && stage === "ready" ? (
            <div className="flower-row mine">
              {yours.flowers.map((t) => (
                <MahjongTile key={t.id} tile={t} size="tiny" />
              ))}
            </div>
          ) : (
            <p className="muted-note">{stage === "ready" ? "No flowers" : ""}</p>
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

        {/* On the 3D table your rack sits below the picture, so the hand is drawn here once the deal is done. */}
        <div className={cn("hand-rack", drag && "is-dragging")} aria-label="Your hand" ref={rackRef}>
          {(mode3d && stage !== "ready" ? [] : arranged).map((t) => {
            const others = drag ? arranged.filter((x) => x.id !== drag.id) : [];
            const dropBefore = drag && others[drag.target]?.id === t.id;
            const dropAfter = drag && drag.target >= others.length && others[others.length - 1]?.id === t.id;
            const hint = hints.find((h) => h.id === t.id);
            const style: Record<string, string | number> = {};
            if (hint) style["--jr"] = hint.jump;
            if (drag?.id === t.id) {
              style.transform = `translate(${drag.dx}px, ${drag.dy}px) scale(1.12)`;
              style.zIndex = 40;
              style.transition = "none";
            }
            return (
            <MahjongTile
              key={t.id}
              tile={t}
              size="hand"
              dataId={t.id}
              selected={selectedId === t.id}
              onPointerDown={(e) => onTilePointerDown(e, t.id)}
              style={style as React.CSSProperties}
              className={cn(
                houses.ids.has(t.id) && "in-house",
                houses.starts.has(t.id) && "crown-start",
                (houses.starts.has(t.id) || houses.afters.has(t.id)) && "house-gap",
                drag?.id === t.id && "dragging",
                dropBefore && "drop-before",
                dropAfter && "drop-after",
                claiming && chowCandKinds.has(t.kind as string) && chowOff.includes(t.kind as string) && "claim-off",
                claimUse.has(t.id) && (houses.ids.has(t.id) ? "claim-use claim-warn" : "claim-use"),
                hints.some((h) => h.id === t.id) && "tile-hint",
                hints.some((h) => h.id === t.id && h.best) && "best",
                drawFly?.id === t.id && "invisible",
                justIn === t.id && "tile-pop",
              )}
              onClick={() => {
                if (drawFly || suppressClick.current) return;
                if (claiming && chowCandKinds.has(t.kind as string)) {
                  toggleChowKind(t.kind as string);
                  return;
                }
                if (!yourTurnDiscard) {
                  onSelect(selectedId === t.id ? null : t.id);
                  return;
                }
                if (selectedId === t.id) doDiscard(t.id);
                else onSelect(t.id);
              }}
              title={labelKind(t.kind)}
            />
            );
          })}
        </div>
        {houses.groups.length || arrangement ? (
          <div className="rack-note">
            {houses.groups.length ? <span>{houses.groups.length} complete {houses.groups.length === 1 ? "set" : "sets"}</span> : null}
            <span className="rack-tip">Drag tiles to arrange your hand</span>
            {arrangement ? (
              <button type="button" className="rack-sort" onClick={() => setArrangement(null)}>
                Sort
              </button>
            ) : null}
          </div>
        ) : null}

        <div className="call-bar">
          {yourTurnDraw && stage === "ready" ? (
            <Button size="lg" className="claim-blink" onClick={() => onAction({ type: "draw", seat: you })}>
              {view.phase.t === "draw" && view.phase.replacement ? "Bunot again (flower wall)" : "Bunot (draw)"}
            </Button>
          ) : null}
          {yourTurnDiscard ? (
            <Button
              size="lg"
              disabled={!selectedId}
              onClick={() => selectedId && doDiscard(selectedId)}
            >
              Discard
            </Button>
          ) : null}
          {claiming && claimBreaksHouse ? (
            <span className="discard-hint">The wiggling tiles are already in a complete set. You may want to pass.</span>
          ) : null}
          {yourTurnDiscard && hints.length ? (
            <span className="discard-hint">Glowing tiles are the smartest discards</span>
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
            <div className="claim-group">
              {has("chow") ? (
                <Button variant="claim" className={cn(claiming && stage === "ready" && "claim-blink")} onClick={doChow}>
                  Chow
                </Button>
              ) : null}
              {has("pung") ? (
                <Button
                  variant="claim"
                  className={cn(claiming && stage === "ready" && "claim-blink")}
                  onClick={() => onAction({ type: "claim", seat: you, kind: "pung" })}
                >
                  Pong
                </Button>
              ) : null}
              {has("kong") ? (
                <Button
                  variant="claim"
                  className={cn(claiming && stage === "ready" && "claim-blink")}
                  onClick={() => onAction({ type: "claim", seat: you, kind: "kong" })}
                >
                  Kang
                </Button>
              ) : null}
              {has("mahjong") ? (
                <Button
                  variant="mahjong"
                  className={cn(claiming && stage === "ready" && "claim-blink")}
                  onClick={() => onAction({ type: "claim", seat: you, kind: "mahjong" })}
                >
                  Mahjong
                </Button>
              ) : null}
              {claiming ? (
                <Button variant="ghost" onClick={() => onAction({ type: "pass", seat: you })}>
                  Pass
                </Button>
              ) : null}
            </div>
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
            {activeChows.map((c, i) => (
              <button
                key={i}
                type="button"
                className={cn("chow-option", c.breaksHouse && "chow-warn")}
                title={c.breaksHouse ? "Uses a tile from a complete set" : "Chow with these tiles"}
                onClick={() => {
                  onAction({
                    type: "claim",
                    seat: you,
                    kind: "chow",
                    chowTileIds: [c.tiles[0].id, c.tiles[1].id],
                  });
                  setChowPick(false);
                }}
              >
                {c.tiles.map((t) => (
                  <MahjongTile key={t.id} tile={t} size="meld" />
                ))}
                {claimTile ? <MahjongTile tile={claimTile} size="meld" /> : null}
              </button>
            ))}
          </div>
        ) : null}
      </div>
      </div>

      <aside className="table-side" aria-label="Scoreboard and keys">
        <p className="hud-kicker">Scores</p>
        <ol className="score-list">
          {view.players.map((p) => {
            const active =
              (view.phase.t === "draw" || view.phase.t === "discard") && view.phase.seat === p.seat;
            return (
              <li key={p.seat} className={cn(active && "is-active", p.seat === you && "is-you")}>
                <span className="score-name">
                  <PlayerAvatar name={p.name} mood={moods[p.seat].mood} talking={moods[p.seat].talking} size={26} />
                  {p.name}
                  {view.dealer === p.seat ? <span className="seat-mano">Mano</span> : null}
                  {p.auto ? <span className="score-auto">Auto</span> : null}
                </span>
                <span className="tabular-nums">
                  {p.chips}
                  <small className={cn("score-net", p.chips - 500 > 0 && "text-win", p.chips - 500 < 0 && "text-danger")}>
                    {p.chips - 500 > 0 ? "+" : ""}
                    {p.chips - 500}
                  </small>
                </span>
              </li>
            );
          })}
        </ol>
        <details className="ledger" open>
          <summary className="hud-kicker">Balance by round</summary>
          <table>
            <thead>
              <tr>
                <th>Rd</th>
                {view.players.map((p) => (
                  <th key={p.seat}>{p.name.slice(0, 5)}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {view.ledger.slice(-8).map((row) => (
                <tr key={row.round}>
                  <td>{row.round}</td>
                  {row.delta.map((d, i) => (
                    <td key={i} className={cn(d > 0 && "text-win", d < 0 && "text-danger")}>
                      {d > 0 ? "+" : ""}
                      {d}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td>Bal</td>
                {view.players.map((p) => (
                  <td key={p.seat}>{p.chips}</td>
                ))}
              </tr>
            </tfoot>
          </table>
        </details>
        <dl className="side-facts">
          <div>
            <dt>Round</dt>
            <dd className="tabular-nums">{view.round}</dd>
          </div>
          <div>
            <dt>Wall left</dt>
            <dd className="tabular-nums">{view.wallLeft}</dd>
          </div>
          <div>
            <dt>Discards</dt>
            <dd className="tabular-nums">{view.discards.length}</dd>
          </div>
        </dl>
        <div className="side-keys">
          <p className="hud-kicker">Keys</p>
          <dl>
            <div><dt>D</dt><dd>Bunot (draw)</dd></div>
            <div><dt>Enter</dt><dd>Discard selected</dd></div>
            <div><dt>C / P / K / M</dt><dd>Chow, pong, kang, mahjong</dd></div>
            <div><dt>Space</dt><dd>Pass</dd></div>
            <div><dt>Esc</dt><dd>Clear selection</dd></div>
          </dl>
        </div>
      </aside>
      </div>

      {view.phase.t === "result" ? (
        <DelayedResult key={`res-${view.round}`} view={view} onNext={() => onAction({ type: "next_round" })} onLeave={onLeave} />
      ) : null}
    </div>
  );
}

/** A win gets its celebration (balloon, dance and tune) to itself; the result card waits until it is over. */
const CELEBRATION_MS = 7800;
function DelayedResult({ view, onNext, onLeave }: { view: ClientView; onNext: () => void; onLeave: () => void }) {
  const won = view.phase.t === "result" && view.phase.result.winner != null;
  const [show, setShow] = useState(!won);
  useEffect(() => {
    if (show) return;
    const id = window.setTimeout(() => setShow(true), CELEBRATION_MS);
    return () => window.clearTimeout(id);
  }, [show]);
  if (show) return <ResultOverlay view={view} onNext={onNext} onLeave={onLeave} />;
  return (
    <button type="button" className="result-skip" onClick={() => setShow(true)}>
      Show result
    </button>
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
        {r.joker ? (
          <div className="result-roof" aria-label="This house has a roof: the joker completed the hand">
            <svg viewBox="0 0 300 70" className="result-roof-svg" aria-hidden="true">
              <polygon points="6,66 150,6 294,66" fill="#b5532f" stroke="#ffd98a" strokeWidth="4" strokeLinejoin="round" />
              <polygon points="40,66 150,20 260,66" fill="#c9683f" opacity=".55" />
            </svg>
            <span className="result-roof-joker">
              <MahjongTile tile={{ id: "roof-joker", kind: r.joker } as Tile} size="meld" />
            </span>
          </div>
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


const PAY_ROWS: { title: string; rows: [string, string][]; jokerOnly?: boolean }[] = [
  {
    title: "Paid at once (each opponent pays)",
    rows: [
      ["Open kang (claimed discard)", "1"],
      ["Secret kang (all four drawn)", "2"],
      ["Sagasa (4th tile added to a pung)", "2"],
      ["Dealt no flowers, or all 13 flowers", "1"],
      ["All four jokers in hand", "1"],
    ],
  },
  {
    title: "Win (each of the three pays the same)",
    rows: [
      ["Win by discard", "2"],
      ["Bunot (self-drawn)", "4"],
      ["Bunot with a joker in the hand", "6"],
    ],
  },
  {
    title: "Added to the win",
    rows: [
      ["Before the 5th discard", "+2"],
      ["No joker used", "+1"],
      ["Bunot joker (last tile is the joker)", "+2"],
      ["Single wait on the joker", "+2"],
      ["Single wait (pair, paningit, edge)", "+1"],
      ["All up, all down, all chow, no flowers", "+1 each"],
      ["Hardest (last tile of its kind)", "+2"],
      ["Eskalera, siete pares, all pung, flush, bisaklat", "+4 each"],
      ["Dealer's break dice were doubles", "x2"],
    ],
  },
];

/** A hover tab on the right edge that opens the payout chart (numbers only). */
function PayTable({ jokerMode }: { jokerMode: boolean }) {
  return (
    <div className="paytable" tabIndex={0} aria-label="Pay table">
      <span className="paytable-tab">Paytable</span>
      <div className="paytable-panel">
        {PAY_ROWS.map((g) => (
          <section key={g.title}>
            <h4>{g.title}</h4>
            <ul>
              {g.rows
                .filter(([name]) => jokerMode || !/joker/i.test(name))
                .map(([name, n]) => (
                  <li key={name}>
                    <span>{name}</span>
                    <b>{n}</b>
                  </li>
                ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}


type CoinBurst = { id: number; from: [number, number]; to: [number, number]; amount: number; n: number };
const SEAT_XY: Record<"north" | "south" | "east" | "west", [number, number]> = {
  north: [50, 14],
  south: [50, 84],
  west: [8, 50],
  east: [92, 50],
};

/**
 * Coin magic: whenever chips change hands (an instant bonus or a win), gold coins fly from each
 * payer to the player who collects, with a sparkle and a "+n" where they land, plus a coin chink.
 */
function CoinMagic({ view, byRel }: { view: ClientView; byRel: { north: Seat; east: Seat; west: Seat; south: Seat } }) {
  const prev = useRef<number[] | null>(null);
  const prevRound = useRef(view.round);
  const [bursts, setBursts] = useState<CoinBurst[]>([]);
  const nextId = useRef(1);
  const chipsKey = view.players.map((p) => p.chips).join(",");
  useEffect(() => {
    const now = view.players.map((p) => p.chips);
    const before = prev.current;
    prev.current = now;
    if (!before || before.length !== now.length) return;
    const rel = (seat: Seat): keyof typeof SEAT_XY =>
      byRel.south === seat ? "south" : byRel.north === seat ? "north" : byRel.west === seat ? "west" : "east";
    const deltas = now.map((c, i) => c - before[i]);
    const winners = deltas.map((d, i) => (d > 0 ? i : -1)).filter((i) => i >= 0);
    if (!winners.length) return;
    const fresh: CoinBurst[] = [];
    for (const w of winners) {
      for (let i = 0; i < deltas.length; i++) {
        if (deltas[i] >= 0) continue;
        const share = Math.min(-deltas[i], deltas[w]);
        fresh.push({
          id: nextId.current++,
          from: SEAT_XY[rel(i as Seat)],
          to: SEAT_XY[rel(w as Seat)],
          amount: share,
          n: Math.max(4, Math.min(12, 3 + share * 2)),
        });
      }
    }
    if (!fresh.length) return;
    setBursts((b) => [...b, ...fresh]);
    sfxCoins(Math.max(...fresh.map((f) => f.n)));
    const ids = new Set(fresh.map((f) => f.id));
    const t = window.setTimeout(() => setBursts((b) => b.filter((x) => !ids.has(x.id))), 2600);
    prevRound.current = view.round;
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chipsKey]);
  if (!bursts.length) return null;
  return (
    <div className="coin-layer" aria-hidden="true">
      {bursts.map((b) => (
        <div key={b.id}>
          {Array.from({ length: b.n }, (_, i) => (
            <span
              key={i}
              className="coin"
              style={{
                left: `${b.from[0]}%`,
                top: `${b.from[1]}%`,
                ["--dx" as string]: `${(b.to[0] - b.from[0]) * 1}vw`,
                ["--dy" as string]: `${(b.to[1] - b.from[1]) * 0.9}vh`,
                animationDelay: `${i * 70}ms`,
              }}
            />
          ))}
          <span className="coin-plus" style={{ left: `${b.to[0]}%`, top: `${b.to[1]}%` }}>
            +{b.amount}
          </span>
        </div>
      ))}
    </div>
  );
}
