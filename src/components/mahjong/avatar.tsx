import { useEffect, useRef, useState } from "react";
import type { ClientView, Seat } from "@/lib/mahjong/types";
import { isMuted } from "@/lib/mahjong/audio";
import { labelKind } from "@/lib/mahjong/tiles";
import { EXPRESSIONS, pickLine, type ExpressionKey, type Face, type GestureName } from "@/lib/mahjong/expressions";

/**
 * Cartoon player avatars. Each face is drawn from SVG shapes; its skin, hair,
 * shirt and glasses come from the player's name, so every device shows the same
 * avatar for the same player. The face animates with CSS: eyes blink (each
 * player blinks at a different moment), the head sways, the mouth moves while
 * the player is talking, and the face changes with the game (see useSeatMoods).
 */

export type Mood = "calm" | "happy" | "excited" | "sad";
export type Say = { text: string; id: number };
export type Reaction = { talking: boolean; mood: Mood; say?: Say; dance?: boolean; face?: Face; gesture?: { name: GestureName; id: number } };

/** What the avatar says for each call. Filipino terms as the players use them. */
export const CALL_TEXT = {
  pung: "Pong!",
  chow: "Chow!",
  kong: "Kong!",
  mahjong: "Mahjong!",
  bunot: "Bunot!",
  siete: "Syete pares!",
} as const;

const SKIN = ["#f3d2b3", "#e8b98f", "#c98e62", "#9b6540", "#6d4428"];
const HAIR = ["#1f1a17", "#3b2a1e", "#6b4a2b", "#a8741f", "#2a2a2a"];
const SHIRT = ["#b5483b", "#2f6f8f", "#4d8a4a", "#7a4fa0", "#c9892b"];

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const BROWS: Record<Mood, string> = {
  calm: "M37 37 L44 37 M56 37 L63 37",
  happy: "M37 37 Q40 35 44 37 M56 37 Q60 35 63 37",
  excited: "M37 34 Q40 30 44 33 M56 33 Q60 30 63 34",
  sad: "M37 35 L44 39 M56 39 L63 35",
};

const MOUTH: Record<Mood, string> = {
  calm: "M43 67 Q50 69 57 67",
  happy: "M42 65 Q50 74 58 65",
  excited: "M40 63 Q50 78 60 63 Z",
  sad: "M43 70 Q50 64 57 70",
};

export function PlayerAvatar({
  name,
  mood = "calm",
  talking = false,
  size = 44,
  say,
}: {
  name: string;
  mood?: Mood;
  talking?: boolean;
  size?: number;
  say?: Say;
}) {
  const h = hash(name);
  const skin = SKIN[h % SKIN.length];
  const hair = HAIR[(h >>> 3) % HAIR.length];
  const shirt = SHIRT[(h >>> 6) % SHIRT.length];
  const hairStyle = (h >>> 9) % 3;
  const glasses = (h >>> 12) % 4 === 0;
  const blinkDelay = `-${(h % 37) / 10}s`;
  const showCheeks = mood === "happy" || mood === "excited";

  return (
    <span className="av-wrap">
    {say ? (
      <span key={say.id} className="av-say" aria-live="polite">
        {say.text}
      </span>
    ) : null}
    <span
      className={`av${mood === "excited" ? " is-excited" : ""}`}
      style={{ width: size, height: size, ["--av-delay" as string]: blinkDelay }}
      role="img"
      aria-label={`${name}${mood === "happy" ? ", happy" : mood === "sad" ? ", sad" : mood === "excited" ? ", excited" : ""}`}
    >
      <svg viewBox="0 0 100 100" aria-hidden>
        <path d="M14 100 Q16 80 40 78 L60 78 Q84 80 86 100 Z" fill={shirt} />
        <rect x="43" y="70" width="14" height="10" fill={skin} />
        <g className="av-head">
          {hairStyle === 2 ? (
            <path
              d="M22 40 Q18 14 50 15 Q82 14 78 40 L80 80 Q70 84 66 74 L34 74 Q30 84 20 80 Z"
              fill={hair}
            />
          ) : null}
          <ellipse cx="50" cy="50" rx="26" ry="30" fill={skin} stroke="rgba(0,0,0,0.25)" strokeWidth="1" />
          {hairStyle === 1 ? <circle cx="50" cy="16" r="9" fill={hair} /> : null}
          <path
            d="M23 47 Q20 18 50 18 Q80 18 77 47 Q72 33 50 31 Q28 33 23 47 Z"
            fill={hair}
          />
          <path d={BROWS[mood]} stroke={hair} strokeWidth="2.6" strokeLinecap="round" fill="none" />
          <g className="av-eyes">
            <ellipse cx="40" cy="50" rx="3.2" ry="4.2" fill="#201a17" />
            <ellipse cx="60" cy="50" rx="3.2" ry="4.2" fill="#201a17" />
            <circle cx="41.2" cy="48.4" r="1.1" fill="#fff" />
            <circle cx="61.2" cy="48.4" r="1.1" fill="#fff" />
          </g>
          {glasses ? (
            <g stroke="#222" strokeWidth="1.6" fill="rgba(255,255,255,0.08)">
              <circle cx="40" cy="50" r="7" />
              <circle cx="60" cy="50" r="7" />
              <path d="M47 50 L53 50" />
            </g>
          ) : null}
          {showCheeks ? (
            <g fill="#ff7a6e" opacity="0.4">
              <circle cx="33" cy="60" r="4" />
              <circle cx="67" cy="60" r="4" />
            </g>
          ) : null}
          {talking ? (
            <ellipse className="av-mouth-talk" cx="50" cy="68" rx="5" ry="3.6" fill="#5a1f1f" />
          ) : (
            <path d={MOUTH[mood]} stroke="#5a1f1f" strokeWidth="2" strokeLinecap="round" fill={mood === "excited" ? "#7a2626" : "none"} />
          )}
        </g>
      </svg>
    </span>
    </span>
  );
}

/**
 * Speaks a call out loud with the browser's voice. Filipino voice if the device
 * has one, else English. Each player gets a slightly different pitch so the
 * table sounds like different people. Respects the mute button.
 */
const SPOKEN_CALLS = false; // v16: calls show as a balloon only, no voice
function speakCall(text: string, name: string) {
  if (!SPOKEN_CALLS || typeof window === "undefined" || !("speechSynthesis" in window) || isMuted()) return;
  const synth = window.speechSynthesis;
  const voices = synth.getVoices();
  const voice = voices.find((v) => v.lang.toLowerCase().startsWith("fil")) ?? voices.find((v) => v.lang.toLowerCase().startsWith("en")) ?? null;
  const u = new SpeechSynthesisUtterance(text);
  if (voice) {
    u.voice = voice;
    u.lang = voice.lang;
  } else {
    u.lang = "en-US";
  }
  u.rate = 1.05;
  u.pitch = 0.8 + (hash(name) % 10) / 10; // 0.8 to 1.7, different for each player
  synth.speak(u);
}

const TALK_MS = 900;
const EXCITE_MS = 1600;
const WIN_MS = 4000;
const SAY_MS = 2800;
const DANCE_MS = 7000; // the length of the celebration tune

/**
 * Works out how each seat's face should look from changes in the table:
 * discarding makes a player talk, a new meld makes them excited, and winning
 * makes them happy. Each reaction fades back to calm after a short time.
 */
export function useSeatMoods(view: ClientView): Record<number, Reaction> {
  const [moods, setMoods] = useState<Reaction[]>(() =>
    view.players.map(() => ({ talking: false, mood: "calm" as Mood })),
  );
  const timers = useRef<number[]>([]);
  const prevDiscards = useRef(view.discards.length);
  const prevMelds = useRef(view.players.map((p) => p.melds.length));
  const prevPhase = useRef(view.phase.t);

  const tokens = useRef<number[]>(view.players.map(() => 0));
  const sayCounter = useRef(0);
  const lastWinner = useRef<number | null>(null);

  // Each reaction gets a token; a timer only resets the face if no newer reaction started.
  const flash = (seat: Seat, patch: Partial<Reaction>, ms: number) => {
    const token = (tokens.current[seat] ?? 0) + 1;
    tokens.current[seat] = token;
    setMoods((cur) => cur.map((r, i) => (i === seat ? { ...r, ...patch } : r)));
    const id = window.setTimeout(() => {
      if (tokens.current[seat] !== token) return;
      setMoods((cur) =>
        cur.map((r, i) => (i === seat ? { talking: false, mood: "calm" as Mood } : r)),
      );
    }, ms);
    timers.current.push(id);
  };

  const say = (seat: Seat, text: string) => {
    sayCounter.current += 1;
    flash(seat, { say: { text, id: sayCounter.current } }, SAY_MS);
    speakCall(text, view.players[seat]?.name ?? String(seat));
  };

  const later = (ms: number, fn: () => void) => {
    timers.current.push(window.setTimeout(fn, ms));
  };
  /** Show an entry of the expression table on a seat: its face, hand gesture, mood and balloon (alternating Tagalog / English). */
  const emote = (seat: Seat, key: ExpressionKey, opts: { force?: boolean; prefix?: string; ms?: number } = {}) => {
    const ex = EXPRESSIONS[key];
    const line = pickLine(key, opts.force);
    if (line === null) return false;
    sayCounter.current += 1;
    const id = sayCounter.current;
    const exm = ex as { face?: Face; gesture?: GestureName; mood?: Mood };
    flash(
      seat,
      { talking: true, mood: exm.mood ?? "calm", face: exm.face, gesture: exm.gesture ? { name: exm.gesture, id } : undefined, say: { text: (opts.prefix ?? "") + line, id } },
      opts.ms ?? SAY_MS,
    );
    const tk = tokens.current[seat];
    later(TALK_MS, () => {
      if (tokens.current[seat] !== tk) return;
      setMoods((cur) => cur.map((r, i) => (i === seat ? { ...r, talking: false } : r)));
    });
    return true;
  };
  const roundSeen = useRef(-1);
  const meldsSaid = useRef(new Set<number>());
  const flowersSeen = useRef(view.players.map((p) => p.flowers.length));
  const roundStart = useRef(Date.now());
  const lastWinnerSeat = useRef<number | null>(null);
  const turnKey = view.phase.t === "draw" || view.phase.t === "discard" ? `${view.phase.t}-${view.phase.seat}-${view.discards.length}` : "";

  // A new round: the mano calls the table to order; after a loss the loser asks for a rematch.
  useEffect(() => {
    if (roundSeen.current === view.round) return;
    const first = roundSeen.current === -1 && view.round <= 1;
    roundSeen.current = view.round;
    meldsSaid.current.clear();
    roundStart.current = Date.now();
    flowersSeen.current = view.players.map((p) => p.flowers.length);
    later(1500, () => emote(view.dealer, "gameStart", { force: true }));
    if (!first && lastWinnerSeat.current !== null) {
      const losers = view.players.map((p) => p.seat).filter((s) => s !== lastWinnerSeat.current && s !== view.you && s !== view.dealer);
      if (losers.length) later(4200, () => emote(losers[Math.floor(Math.random() * losers.length)], "rematch", { force: true }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view.round]);

  // Each turn: a drawing seat sometimes narrates; a thinking seat sometimes muses; and if the table waits on you too long, the others nag.
  useEffect(() => {
    if (!turnKey) return;
    const ph = view.phase;
    if (ph.t !== "draw" && ph.t !== "discard") return;
    const seat = ph.seat;
    if (Date.now() - roundStart.current < 14000) return; // let the deal finish first
    if (seat !== view.you) {
      if (ph.t === "draw") emote(seat, "draw");
      else if (!emote(seat, "chooseDiscard")) emote(seat, "thinking");
    } else {
      const others = view.players.map((p) => p.seat).filter((s) => s !== view.you);
      const id = window.setTimeout(() => {
        const right = others[Math.floor(Math.random() * others.length)];
        emote(right, Math.random() < 0.5 ? "hurryRight" : "hurryLeft", { force: true });
      }, 16000);
      timers.current.push(id);
      return () => window.clearTimeout(id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [turnKey]);

  // A bonus flower declared in the middle of play.
  useEffect(() => {
    view.players.forEach((p, i) => {
      if (p.flowers.length > (flowersSeen.current[i] ?? 0) && Date.now() - roundStart.current > 14000 && p.seat !== view.you) emote(p.seat, "flower", { force: true });
      flowersSeen.current[i] = p.flowers.length;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view.players.map((p) => p.flowers.length).join(",")]);

  useEffect(() => {
    if (view.discards.length > prevDiscards.current) {
      const last = view.discards[view.discards.length - 1];
      const from = last.from;
      // Every discard is called out in a balloon, like a real table ("Three dots", "Red dragon"); the mouth moves briefly.
      say(from, labelKind(last.tile.kind));
      if (from !== view.you) {
        const thrownBefore = view.discards.slice(0, -1).some((d) => d.tile.kind === last.tile.kind);
        later(1700, () => {
          if (thrownBefore) emote(from, "safeDiscard");
          else emote(from, "discardTap");
        });
      }
      setMoods((cur) => cur.map((r, i) => (i === from ? { ...r, talking: true } : r)));
      const tk = tokens.current[from];
      timers.current.push(
        window.setTimeout(() => {
          if (tokens.current[from] !== tk) return;
          setMoods((cur) => cur.map((r, i) => (i === from ? { ...r, talking: false } : r)));
        }, TALK_MS),
      );
    }
    prevDiscards.current = view.discards.length;

    view.players.forEach((p, i) => {
      if (p.melds.length > (prevMelds.current[i] ?? 0)) {
        const newest = p.melds[p.melds.length - 1];
        flash(p.seat, { mood: "excited" }, EXCITE_MS);
        say(p.seat, CALL_TEXT[newest.type]);
        // The call word comes first; then the table's reaction: finger raised, or a laugh at the gift.
        later(1200, () => {
          if (!emote(p.seat, "feedGift", { ms: 2400 })) emote(p.seat, "callTile", { ms: 2400 });
        });
        if (newest.type === "kong") {
          const others = view.players.map((q) => q.seat).filter((s) => s !== p.seat && s !== view.you);
          if (others.length) later(900, () => emote(others[Math.floor(Math.random() * others.length)], "surprise", { force: true }));
        }
        if (p.melds.length >= 3 && !meldsSaid.current.has(p.seat) && p.seat !== view.you) {
          meldsSaid.current.add(p.seat);
          later(4200, () => emote(p.seat, "almostOut", { force: true }));
        }
      }
      prevMelds.current[i] = p.melds.length;
    });

    // A discard opens the claims stage, even when a claim takes the tile off the pile
    // before the pile is seen, so the discarder still talks.
    if (view.phase.t === "claims" && prevPhase.current !== "claims") {
      flash(view.phase.from, { talking: true }, TALK_MS);
    }

    if (view.phase.t === "result" && prevPhase.current !== "result") {
      const winner = view.phase.result.winner;
      if (winner !== null && winner !== undefined) {
        const res = view.phase.result;
        const back = lastWinner.current === winner;
        lastWinner.current = winner;
        const parts: string[] = [];
        if (back) parts.push("Back to back!");
        if (res.patterns.includes("Siete pares")) parts.push(CALL_TEXT.siete);
        if (res.way === "bunot") parts.push(CALL_TEXT.bunot);
        if (res.way === "bisaklat") parts.push("Bisaklat!");
        if (!parts.length) parts.push(CALL_TEXT.mahjong);
        lastWinnerSeat.current = winner;
        say(winner, parts.join(" "));
        // The seated dance: bobs and sways on the beat of the celebration tune (150 bpm), then settles.
        flash(winner, { mood: "excited", dance: true, face: "laugh", gesture: { name: "cheer", id: sayCounter.current } }, DANCE_MS);
        // Then the winner's taunt, and the losers' reactions.
        later(2200, () => {
          sayCounter.current += 1;
          const line = pickLine("win", true) ?? "";
          setMoods((cur) => cur.map((r, i) => (i === winner ? { ...r, say: { text: line, id: sayCounter.current } } : r)));
        });
        const losers = view.players.map((p) => p.seat).filter((s) => s !== winner && s !== view.you);
        const sudden = res.way === "bunot" || res.way === "bisaklat" || res.patterns.includes("Siete pares");
        if (losers.length) {
          const pickA = losers[Math.floor(Math.random() * losers.length)];
          later(1400, () => emote(pickA, sudden ? "surprise" : "lose", { force: true, ms: 4200 }));
          if (sudden && losers.length > 1) {
            const pickB = losers.find((s) => s !== pickA)!;
            later(2800, () => emote(pickB, "lose", { force: true, ms: 3600 }));
          }
        }
      } else {
        lastWinner.current = null;
      }
    }
    prevPhase.current = view.phase.t;
    // flash is stable enough for this effect: it only uses setMoods and refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view.discards.length, view.players, view.phase.t]);

  useEffect(() => {
    const list = timers.current;
    return () => list.forEach((id) => window.clearTimeout(id));
  }, []);

  return Object.fromEntries(moods.map((r, i) => [i, r]));
}
