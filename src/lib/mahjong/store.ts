import { create } from "zustand";
import { aiMayMove } from "@/lib/mahjong/ai-hold";
import { pickAiAction } from "./ai";
import { createMatch, reduce, selectView } from "./engine";
import { chimeClaim, chimeDiscard, chimeDraw, chimeWin, unlockAudio } from "./audio";
import type { ClientAction, ClientView, MatchState, Seat } from "./types";
import { runWinSelfTest } from "./win";

let tested = false;
function ensureTests() {
  if (tested) return;
  tested = true;
  const fails = runWinSelfTest();
  if (fails.length) console.warn("[mesa] win self-test", fails);
}

type Screen = "lobby" | "table";

interface MahjongStore {
  screen: Screen;
  name: string;
  match: MatchState | null;
  view: ClientView | null;
  selectedId: string | null;
  muted: boolean;
  roomCode: string | null;
  setName: (name: string) => void;
  sitVsHouse: (joker?: boolean) => void;
  dispatch: (action: ClientAction) => void;
  selectTile: (id: string | null) => void;
  tick: (now: number) => void;
  leave: () => void;
}

function loadName() {
  if (typeof window === "undefined") return "You";
  return localStorage.getItem("mesa:name") || "You";
}

function derive(match: MatchState, you: Seat): ClientView {
  return selectView(match, you);
}

export const useMahjong = create<MahjongStore>((set, get) => ({
  screen: "lobby",
  name: "You",
  match: null,
  view: null,
  selectedId: null,
  muted: false,
  roomCode: null,
  setName: (name) => {
    const trimmed = name.slice(0, 18);
    if (typeof window !== "undefined") localStorage.setItem("mesa:name", trimmed);
    set({ name: trimmed });
  },
  sitVsHouse: (joker = false) => {
    ensureTests();
    unlockAudio();
    const now = performance.now();
    const match = reduce(
      createMatch({ seed: (Date.now() ^ (Math.random() * 0xffff)) >>> 0, humanName: get().name || "You", now, joker }),
      { type: "deal" },
      now,
    );
    set({
      screen: "table",
      match,
      view: derive(match, match.humanSeat),
      selectedId: null,
      roomCode: null,
    });
  },
  dispatch: (action) => {
    const { match } = get();
    if (!match) return;
    const prevPhase = match.phase.t;
    const next = reduce(match, action, performance.now());
    if (next === match) return;
    if (action.type === "claim") chimeClaim();
    if (action.type === "draw") chimeDraw();
    if (action.type === "discard") chimeDiscard();
    if (next.phase.t === "result" && prevPhase !== "result" && next.phase.result.winner != null) chimeWin();
    set({ match: next, view: derive(next, next.humanSeat), selectedId: null });
  },
  selectTile: (id) => set({ selectedId: id }),
  tick: (now) => {
    const { match } = get();
    if (!match) return;
    const phase = match.phase;
    // No timers for people: a claim waits for your Pass or call, and you draw (Bunot) when you press it.
    // Only the house players move on their own.
    if (!aiMayMove(now)) return;
    if (phase.t === "draw" && match.players[phase.seat].kind === "ai" && now >= phase.thinkUntil) {
      get().dispatch({ type: "draw", seat: phase.seat });
      return;
    }
    if (phase.t === "discard" && match.players[phase.seat].kind === "ai" && now >= phase.thinkUntil) {
      const action = pickAiAction(match, phase.seat);
      if (action) get().dispatch(action);
    }
  },
  leave: () => set({ screen: "lobby", match: null, view: null, selectedId: null, roomCode: null }),
}));

export function hydrateName() {
  useMahjong.setState({ name: loadName() });
}
