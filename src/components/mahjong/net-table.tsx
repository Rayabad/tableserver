import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { streetFromCode } from "@/lib/multiplayer/streets";
import { MahjongTable } from "@/components/mahjong/table";
import { Button } from "@/components/ui/button";
import { pickAiAction } from "@/lib/mahjong/ai";
import { chimeClaim, chimeDiscard, chimeDraw, chimeWin, unlockAudio } from "@/lib/mahjong/audio";
import { createMatch, drawMano, isBot, nextDealInfo, reduce, selectView } from "@/lib/mahjong/engine";
import { fetchWallPlan } from "@/lib/mahjong/wall-client";
import type { ClientAction, ClientView, MatchState, Seat } from "@/lib/mahjong/types";
import { HOUSE_NAMES, HOUSE_NAMES_JOKER } from "@/lib/mahjong/types";
import { useP2PRoom } from "@/lib/multiplayer/use-p2p-room";
import { Copy, Check } from "lucide-react";

type Wire =
  | { t: "hello"; name: string }
  | { t: "roster"; seats: { id: string; name: string; seat: Seat; kind: "human" | "ai" | "remote" }[] }
  | { t: "sync"; view: ClientView }
  | { t: "action"; action: ClientAction };

function isWire(v: unknown): v is Wire {
  return !!v && typeof v === "object" && "t" in v && typeof (v as { t: unknown }).t === "string";
}

export function NetTable({
  code,
  role,
  joker,
  name,
  muted,
  onToggleMute,
  onLeave,
  onHelp,
}: {
  code: string;
  role: "host" | "guest";
  /** The host chose a Joker table: a wild tile each round, with Victor and Orlan as house players. */
  joker?: boolean;
  name: string;
  muted: boolean;
  onToggleMute: () => void;
  onLeave: () => void;
  onHelp: () => void;
}) {
  // The host's table is listed in the lobby until the first deal.
  const openRef = useRef<() => false | "standard" | "joker">(() => false);
  const p2p = useP2PRoom({ room: `mesa-${code}`, name, isOpen: () => openRef.current() });
  const [match, setMatch] = useState<MatchState | null>(null);
  const [view, setView] = useState<ClientView | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [roster, setRoster] = useState<{ id: string; name: string; seat: Seat }[]>([]);
  const matchRef = useRef<MatchState | null>(null);
  openRef.current = () => (role === "host" && !matchRef.current ? (joker ? "joker" : "standard") : false);
  // Secret only the host holds; the server gives the stored wall to whoever shows it.
  const wallKey = useRef(
    typeof crypto !== "undefined" && crypto.randomUUID
      ? crypto.randomUUID().replace(/-/g, "") + crypto.randomUUID().replace(/-/g, "")
      : String(Math.random()).slice(2) + String(Date.now()) + "0000000000000000",
  );
  const dealing = useRef(false);
  const seatByPeer = useRef(new Map<string, Seat>());
  const p2pRef = useRef(p2p);
  p2pRef.current = p2p;
  matchRef.current = match;

  const connected = p2p.peers.filter((p) => p.connectionState === "connected");

  const pushViews = useCallback(
    (state: MatchState) => {
      const hostView = selectView(state, 0);
      setView(hostView);
      for (const [peerId, seat] of seatByPeer.current) {
        p2pRef.current.send({ t: "sync", view: selectView(state, seat) } satisfies Wire, peerId);
      }
    },
    [],
  );

  const applyHost = useCallback(
    (action: ClientAction, planFetched = false) => {
      const cur = matchRef.current;
      if (!cur) return;
      if (action.type === "next_round" && !planFetched) {
        // The next wall comes from the database; a guest can never supply one.
        if (cur.phase.t !== "result" || dealing.current) return;
        dealing.current = true;
        const { round, dealer } = nextDealInfo(cur);
        void fetchWallPlan(`mesa-${code}`, wallKey.current, round, dealer).then((plan) => {
          dealing.current = false;
          applyHost(plan ? { type: "next_round", plan } : { type: "next_round" }, true);
        });
        return;
      }
      const prev = cur.phase.t;
      const next = reduce(cur, action, performance.now());
      if (next === cur) return;
      if (action.type === "claim") chimeClaim();
    if (action.type === "draw") chimeDraw();
    if (action.type === "discard") chimeDiscard();
      if (next.phase.t === "result" && prev !== "result" && next.phase.result.winner != null) chimeWin();
      matchRef.current = next;
      setMatch(next);
      setSelectedId(null);
      pushViews(next);
    },
    [pushViews, code],
  );

  useEffect(() => {
    return p2p.onMessage((from, data) => {
      if (!isWire(data)) return;
      if (role === "host") {
        if (data.t === "hello") {
          const used = new Set(seatByPeer.current.values());
          const seat = ([1, 2, 3] as Seat[]).find((s) => !used.has(s));
          if (seat == null) return;
          seatByPeer.current.set(from, seat);
          setRoster((r) => {
            const next = r.filter((x) => x.id !== from).concat({ id: from, name: data.name, seat });
            const seats = [
              { id: p2p.selfId, name, seat: 0 as Seat, kind: "human" as const },
              ...next.map((g) => ({
                id: g.id,
                name: g.name,
                seat: g.seat,
                kind: "remote" as const,
              })),
            ];
            for (const peer of p2pRef.current.peers) {
              p2pRef.current.send({ t: "roster", seats } satisfies Wire, peer.id);
            }
            return next.sort((a, b) => a.seat - b.seat);
          });
        }
        if (data.t === "action") {
          const seat = seatByPeer.current.get(from);
          if (seat == null || data.action.type === "deal") return;
          if ("seat" in data.action && data.action.seat !== seat) return;
          // Walls come only from the server through the host, never from a guest.
          const { plan: _ignored, ...safe } = data.action as ClientAction & { plan?: unknown };
          applyHost(safe as ClientAction);
        }
      } else {
        if (data.t === "sync") {
          setView(data.view);
          setSelectedId(null);
        }
        if (data.t === "roster") setRoster(data.seats.map((s) => ({ id: s.id, name: s.name, seat: s.seat })));
      }
    });
  }, [p2p, role, name, applyHost]);

  useEffect(() => {
    if (role !== "guest" || !p2p.joined) return;
    const timer = window.setTimeout(() => {
      p2p.send({ t: "hello", name } satisfies Wire);
    }, 400);
    return () => window.clearTimeout(timer);
  }, [role, p2p, name, p2p.joined, connected.length]);

  useEffect(() => {
    if (role !== "host" || !match) return;
    const id = window.setInterval(() => {
      const now = performance.now();
      const cur = matchRef.current;
      if (cur && !animating.current) {
        const phase = cur.phase;
        // No timers for people: claims wait for Pass or a call, and each player draws (Bunot) when they press it.
        if (phase.t === "draw" && isBot(cur.players[phase.seat]) && now >= phase.thinkUntil) {
          applyHost({ type: "draw", seat: phase.seat });
        } else if (
          phase.t === "discard" &&
          isBot(cur.players[phase.seat]) &&
          now >= phase.thinkUntil
        ) {
          const action = pickAiAction(cur, phase.seat);
          if (action) applyHost(action);
        }
      }
    }, 150);
    return () => window.clearInterval(id);
  }, [role, match, applyHost]);

  const animating = useRef(false);
  const onAnimating = useCallback((b: boolean) => {
    animating.current = b;
  }, []);

  async function deal(fillHouse: boolean) {
    if (dealing.current) return;
    dealing.current = true;
    unlockAudio();
    const seed = (Date.now() ^ (Math.random() * 0xffff)) >>> 0;
    const plan = await fetchWallPlan(`mesa-${code}`, wallKey.current, 1, drawMano(seed).winner);
    dealing.current = false;
    const extras = [1, 2, 3].map((s) => {
      const seat = s as Seat;
      const guest = roster.find((r) => r.seat === seat);
      if (guest) return { id: guest.id, name: guest.name, kind: "remote" as const };
      return {
        id: `ai-${seat}`,
        name: (joker ? HOUSE_NAMES_JOKER : HOUSE_NAMES)[seat - 1],
        kind: fillHouse || true ? ("ai" as const) : ("ai" as const),
      };
    });
    const now = performance.now();
    const dealt = reduce(
      createMatch({ seed, humanName: name, now, extras, joker: !!joker }),
      plan ? { type: "deal", plan } : { type: "deal" },
      now,
    );
    matchRef.current = dealt;
    setMatch(dealt);
    pushViews(dealt);
  }

  const guestAction = (action: ClientAction) => {
    p2p.send({ t: "action", action } satisfies Wire);
  };

  const seats = useMemo(() => {
    const names: string[] = [name, "—", "—", "—"];
    names[0] = role === "host" ? name : names[0];
    for (const r of roster) names[r.seat] = r.name;
    if (role === "guest") names[0] = roster.find((r) => r.seat === 0)?.name ?? "Host";
    return names;
  }, [roster, name, role]);

  if (!view) {
    return (
      <div className="wait-room">
        <p className="lobby-kicker">{joker ? "Joker table" : "Table"} {streetFromCode(code) ?? code}</p>
        <h1 className="lobby-title">Four chairs</h1>
        <p className="lobby-lede">
          {role === "host"
            ? "Your table is listed in the lobby, and friends can join with the code. Empty chairs become house players when you deal."
            : p2p.joined
              ? "Waiting for the host to deal."
              : "Finding the table…"}
        </p>
        <div className="code-pill">
          <span className="tabular-nums">{code}</span>
          <button
            type="button"
            className="icon-btn"
            aria-label="Copy table code"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(code);
                setCopied(true);
                setTimeout(() => setCopied(false), 1200);
              } catch {
                /* ignore */
              }
            }}
          >
            {copied ? <Check size={16} /> : <Copy size={16} />}
          </button>
        </div>
        <div className="invite-row">
          <Button
            variant="outline"
            onClick={async () => {
              const link = `${window.location.origin}/?join=${encodeURIComponent(code)}`;
              const text = `Join my Magic Mahjong table "${streetFromCode(code) ?? code}". Tap the link, or type the code ${code}: ${link}`;
              try {
                if (navigator.share) await navigator.share({ title: "Magic Mahjong", text });
                else {
                  await navigator.clipboard.writeText(text);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1500);
                }
              } catch {
                /* the person closed the share sheet */
              }
            }}
          >
            Text this to a friend
          </Button>
          <a className="text-link" href={`sms:?&body=${encodeURIComponent(`Join my Magic Mahjong table. Code: ${code} ${typeof window !== "undefined" ? window.location.origin : ""}/?join=${encodeURIComponent(code)}`)}`}>
            Open Messages
          </a>
        </div>
        <ul className="chair-list">
          {seats.map((n, i) => (
            <li key={i}>
              <span className="chair-wind">{["Mano", "South", "West", "North"][i]}</span>
              <span>{n}</span>
            </li>
          ))}
        </ul>
        <p className="muted-note">
          {connected.length} connected · {p2p.peers.filter((p) => p.connectionState === "failed").length} failed
        </p>
        <div className="lobby-actions">
          {role === "host" ? (
            <Button size="lg" onClick={() => deal(true)}>
              Deal — fill empty chairs
            </Button>
          ) : null}
          <Button variant="ghost" onClick={onLeave}>
            Leave
          </Button>
        </div>
      </div>
    );
  }

  return (
    <MahjongTable
      tableName={streetFromCode(code) ?? code}
      autoOn={!!view.players[view.you]?.auto}
      onToggleAuto={() =>
        (role === "host" ? applyHost : guestAction)({ type: "set_auto", seat: view.you, on: !view.players[view.you]?.auto })
      }
      onAnimating={onAnimating}
      view={view}
      selectedId={selectedId}
      onSelect={setSelectedId}
      onAction={role === "host" ? applyHost : guestAction}
      onLeave={onLeave}
      onHelp={onHelp}
      muted={muted}
      onToggleMute={onToggleMute}
    />
  );
}
