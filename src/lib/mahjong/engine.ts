import { scoreWin, settlePayments } from "./scoring";
import {
  countKinds,
  isBonus,
  isSuited,
  labelKind,
  rankOf,
  removeIds,
  sortHand,
  suitOf,
  tilesOfKind,
} from "./tiles";
import type {
  Claim,
  ClaimKind,
  ClientAction,
  ClientView,
  Kind,
  ManoDraw,
  MatchState,
  Player,
  PublicPlayer,
  RoundResult,
  Seat,
  Tile,
} from "./types";
import { HOUSE_NAMES, HOUSE_NAMES_JOKER, STARTING_CHIPS } from "./types";
import { isWinningHand, winningTiles } from "./win";
import { mulberry32, suitedKind, SUITS } from "./tiles";
import { dealFromPlan, isValidPlan, planFromSeed } from "./wall-plan";
import type { WallPlan } from "./wall-plan";

const AI_THINK_MS = 720;
const CLAIM_HUMAN_MS = 8000;
const CLAIM_AI_MS = 380;

function seatOf(n: number): Seat {
  return (((n % 4) + 4) % 4) as Seat;
}

function clone<T>(v: T): T {
  return structuredClone(v);
}

function pushLog(state: MatchState, text: string) {
  state.logSeq += 1;
  state.log = [...state.log.slice(-36), { id: state.logSeq, text }];
}

/** The house plays this seat: a house player, or a friend who handed their seat over. */
export function isBot(player: Player): boolean {
  return player.kind === "ai" || !!player.auto;
}

function thinkUntil(now: number, player: Player): number {
  return isBot(player) ? now + AI_THINK_MS : now;
}

export function findChowOptions(hand: Tile[], discard: Tile): [Tile, Tile][] {
  if (!isSuited(discard.kind)) return [];
  const suit = suitOf(discard.kind);
  const r = rankOf(discard.kind);
  const pool = hand.filter((t) => isSuited(t.kind) && suitOf(t.kind) === suit);
  const options: [Tile, Tile][] = [];
  const take = (a: number, b: number) => {
    const ta = pool.find((t) => rankOf(t.kind) === a);
    if (!ta) return;
    const tb = pool.find((t) => t.id !== ta.id && rankOf(t.kind) === b);
    if (ta && tb) options.push([ta, tb]);
  };
  if (r >= 3) take(r - 2, r - 1);
  if (r >= 2 && r <= 8) take(r - 1, r + 1);
  if (r <= 7) take(r + 1, r + 2);
  return options;
}

export function collectClaims(player: Player, discard: Tile, from: Seat, joker?: Kind | null): Claim[] {
  if (player.seat === from) return [];
  const claims: Claim[] = [];
  const hand = player.hand;
  if (isWinningHand([...hand, discard], player.melds, joker)) {
    claims.push({ seat: player.seat, kind: "mahjong" });
  }
  const n = hand.filter((t) => t.kind === discard.kind).length;
  if (n >= 3) claims.push({ seat: player.seat, kind: "kong" });
  if (n >= 2) claims.push({ seat: player.seat, kind: "pung" });
  if (player.seat === seatOf(from + 1)) {
    for (const pair of findChowOptions(hand, discard)) {
      claims.push({ seat: player.seat, kind: "chow", chowTiles: pair });
    }
  }
  return claims;
}

function bestClaim(queued: Claim[], from: Seat): Claim | null {
  const dist = (s: Seat) => seatOf(s - from + 4) || 4;
  const pick = (kind: ClaimKind) =>
    queued
      .filter((c) => c.kind === kind)
      .sort((a, b) => dist(a.seat) - dist(b.seat))[0];
  return pick("mahjong") ?? pick("kong") ?? pick("pung") ?? pick("chow") ?? null;
}

function drawFrom(state: MatchState, dead: boolean): Tile | null {
  if (dead) {
    if (state.dead.length) return state.dead.pop() ?? null;
    if (state.wall.length) return state.wall.pop() ?? null;
    return null;
  }
  if (state.wall.length) return state.wall.pop() ?? null;
  return null;
}

function payEach(state: MatchState, to: Seat, amount: number, reason: string) {
  for (let s = 0; s < 4; s++) {
    if (s === to) continue;
    state.players[s as Seat].chips -= amount;
    state.players[to].chips += amount;
  }
  pushLog(state, reason);
}

function replaceFlowersFor(state: MatchState, seat: Seat) {
  const p = state.players[seat];
  let guard = 0;
  while (guard++ < 24) {
    const bonus = p.hand.filter((t) => isBonus(t.kind));
    if (!bonus.length) break;
    p.hand = p.hand.filter((t) => !isBonus(t.kind));
    p.flowers.push(...bonus);
    for (const f of bonus) {
      const repl = drawFrom(state, true);
      if (repl) p.hand.push(repl);
    }
    if (p.flowers.length >= 13 && p.flowers.length - bonus.length < 13) {
      payEach(state, seat, 1, `${p.name} collects all 13 flowers.`);
    }
  }
  p.hand = sortHand(p.hand);
}

/**
 * The deal, as in real play: in each round every player lays down all the flowers in their hand at
 * once and takes the same number of replacements from the flower wall. A replacement that is itself
 * a flower is laid in the next round, again by everyone together, until nobody holds a flower.
 */
function replaceAllFlowers(state: MatchState) {
  state.flowerPasses = [[], [], [], []];
  // Dealt no flowers at all: every opponent pays $1.
  for (let s = 0; s < 4; s++) {
    const p = state.players[s as Seat];
    if (!p.hand.some((t) => isBonus(t.kind))) payEach(state, s as Seat, 1, `${p.name} was dealt no flowers.`);
  }
  for (let round = 0; round < 8; round++) {
    let any = false;
    for (let s = 0; s < 4; s++) {
      const p = state.players[s as Seat];
      const bonus = p.hand.filter((t) => isBonus(t.kind));
      if (!bonus.length) continue;
      any = true;
      const before = p.flowers.length;
      p.hand = p.hand.filter((t) => !isBonus(t.kind));
      p.flowers.push(...bonus);
      state.flowerPasses[s].push(bonus.length);
      for (let i = 0; i < bonus.length; i++) {
        const repl = drawFrom(state, true);
        if (repl) p.hand.push(repl);
      }
      if (p.flowers.length >= 13 && before < 13) payEach(state, s as Seat, 1, `${p.name} collects all 13 flowers.`);
    }
    if (!any) break;
  }
  for (const p of state.players) p.hand = sortHand(p.hand);
}

function finishWin(
  state: MatchState,
  winner: Seat,
  way: RoundResult["way"],
  from: Seat | null,
  tile: Tile | null,
): MatchState {
  const player = state.players[winner];
  const winKind = tile?.kind;
  let seen = 0;
  if (winKind) {
    seen += player.hand.filter((t) => t.kind === winKind).length;
    for (const pl of state.players) for (const m of pl.melds) seen += m.tiles.filter((t) => t.kind === winKind).length;
    seen += state.discards.filter((d) => d.tile.kind === winKind).length;
  }
  const { points, patterns, jokerUsed } = scoreWin({
    player,
    concealed: player.hand,
    winTile: tile,
    way,
    discardCount: state.discards.length,
    dealer: state.dealer,
    from,
    joker: state.joker ?? null,
    jokerMode: !!state.jokerMode,
    doubles: !!state.roll && state.roll.dice[0] === state.roll.dice[1],
    winKindSeen: seen,
  });
  const payments = settlePayments({
    winner,
    points,
    way,
    from,
    dealer: state.dealer,
  });
  for (let s = 0; s < 4; s++) state.players[s as Seat].chips += payments[s];
  const result: RoundResult = {
    winner,
    way,
    from,
    tile,
    patterns,
    points,
    payments,
    hand: player.hand.slice(),
    melds: player.melds.slice(),
    flowers: player.flowers.slice(),
    joker: jokerUsed ? state.joker ?? null : null,
  };
  pushLog(
    state,
    `${player.name} — Mahjong! ${patterns.filter((p) => p !== "Mahjong").join(" · ") || way}`,
  );
  recordRound(state);
  state.phase = { t: "result", result };
  return state;
}

/** Adds the finished round to the running ledger: each seat's gain or loss, and their balance after it. */
function recordRound(state: MatchState) {
  const start = state.roundStart ?? state.players.map(() => STARTING_CHIPS);
  const total = state.players.map((p) => p.chips);
  state.ledger = [...(state.ledger ?? []), { round: state.round, delta: total.map((c, i) => c - start[i]), total }];
}

function goDraw(state: MatchState, seat: Seat, now: number, replacement = false): MatchState {
  if (state.wall.length === 0 && !(replacement && state.dead.length > 0)) {
    pushLog(state, "The wall is gone. Draw.");
    recordRound(state);
    state.phase = {
      t: "result",
      result: {
        winner: null,
        way: "draw",
        from: null,
        tile: null,
        patterns: ["Patay"],
        points: 0,
        payments: [0, 0, 0, 0],
        hand: [],
        melds: [],
        flowers: [],
      },
    };
    return state;
  }
  state.phase = { t: "draw", seat, thinkUntil: thinkUntil(now, state.players[seat]), ...(replacement ? { replacement: true } : {}) };
  return state;
}

function goDiscard(state: MatchState, seat: Seat, now: number): MatchState {
  state.phase = { t: "discard", seat, thinkUntil: thinkUntil(now, state.players[seat]) };
  return state;
}

function enterClaims(state: MatchState, from: Seat, tile: Tile, now: number): MatchState {
  const queued: Claim[] = [];
  const humanSeats: Seat[] = [];
  for (let s = 0; s < 4; s++) {
    const seat = s as Seat;
    if (seat === from) continue;
    const p = state.players[seat];
    const cs = collectClaims(p, tile, from, state.joker ?? null);
    if (!cs.length) continue;
    if (isBot(p)) {
      const picked = pickQueuedAiClaim(cs, p);
      if (picked) queued.push(picked);
    } else {
      humanSeats.push(seat);
    }
  }
  if (humanSeats.length) {
    state.phase = {
      t: "claims",
      from,
      tile,
      deadline: now + CLAIM_HUMAN_MS,
      queued,
      humanSeats,
    };
    return state;
  }
  return resolveQueued(state, from, tile, queued, now);
}

function pickQueuedAiClaim(cs: Claim[], player: Player): Claim | null {
  const mj = cs.find((c) => c.kind === "mahjong");
  if (mj) return mj;
  const kong = cs.find((c) => c.kind === "kong");
  if (kong) return kong;
  const pung = cs.find((c) => c.kind === "pung");
  if (pung) return pung;
  const chow = cs.find((c) => c.kind === "chow");
  if (!chow?.chowTiles) return null;
  const counts = countKinds(player.hand);
  if (chow.chowTiles.some((t) => (counts.get(t.kind) ?? 0) >= 3)) return null;
  return chow;
}

function resolveQueued(
  state: MatchState,
  from: Seat,
  tile: Tile,
  queued: Claim[],
  now: number,
): MatchState {
  const claim = bestClaim(queued, from);
  if (!claim) return goDraw(state, seatOf(from + 1), now);
  const p = state.players[claim.seat];
  if (claim.kind === "mahjong") {
    p.hand = sortHand([...p.hand, tile]);
    state.discards = state.discards.filter((d) => d.tile.id !== tile.id);
    return finishWin(state, claim.seat, "discard", from, tile);
  }
  state.discards = state.discards.filter((d) => d.tile.id !== tile.id);
  if (claim.kind === "pung") {
    const taken = tilesOfKind(p.hand, tile.kind, 2);
    p.hand = removeIds(p.hand, taken.map((t) => t.id));
    p.melds.push({ type: "pung", tiles: [...taken, tile], concealed: false, from });
    pushLog(state, `${p.name} pongs.`);
    return goDiscard(state, claim.seat, now);
  }
  if (claim.kind === "kong") {
    const taken = tilesOfKind(p.hand, tile.kind, 3);
    p.hand = removeIds(p.hand, taken.map((t) => t.id));
    p.melds.push({ type: "kong", tiles: [...taken, tile], concealed: false, from });
    pushLog(state, `${p.name} kangs.`);
    payEach(state, claim.seat, 1, `${p.name} — exposed kang.`);
    // A kang earns one more bunot, taken from the flower wall.
    p.hand = sortHand(p.hand);
    return goDraw(state, claim.seat, now, true);
  }
  const pair = claim.chowTiles;
  if (!pair) return goDraw(state, seatOf(from + 1), now);
  p.hand = removeIds(p.hand, [pair[0].id, pair[1].id]);
  p.melds.push({ type: "chow", tiles: sortHand([pair[0], pair[1], tile]), concealed: false, from });
  pushLog(state, `${p.name} chows.`);
  return goDiscard(state, claim.seat, now);
}

/** Round number and mano the next deal will use (for fetching a stored wall). */
export function nextDealInfo(state: MatchState): { round: number; dealer: Seat } {
  if (state.phase.t !== "result") return { round: state.round, dealer: state.dealer };
  const winner = state.phase.result.winner;
  const dealer = winner != null && winner !== state.dealer ? seatOf(state.dealer + 1) : state.dealer;
  return { round: state.round + 1, dealer };
}

function dealWall(state: MatchState, now: number, given?: WallPlan): MatchState {
  state.roundStart = state.players.map((p) => p.chips);
  const plan = isValidPlan(given) ? given : planFromSeed(state.seed + state.round * 997);
  const dealt = dealFromPlan(plan, state.dealer);
  state.dead = dealt.dead;
  state.roll = { dice: plan.dice, wallSeat: dealt.breakInfo.wallSeat, reversed: dealt.breakInfo.reversed };
  state.wall = dealt.wall;
  state.discards = [];
  state.joker = null;
  state.jokerDice = null;
  for (const p of state.players) {
    p.hand = [];
    p.flowers = [];
    p.melds = [];
  }
  for (const p of state.players) p.hand = dealt.hands[p.seat];
  const extra = dealt.hands[state.dealer][dealt.hands[state.dealer].length - 1];
  pushLog(
    state,
    `${state.players[state.dealer].name} rolls ${dealt.breakInfo.total} and counts from the ${dealt.breakInfo.reversed ? "left" : "right"} end of ${dealt.breakInfo.wallSeat === state.dealer ? "their own" : `${state.players[dealt.breakInfo.wallSeat].name}'s`} wall.`,
  );
  replaceAllFlowers(state);
  for (const p of state.players) p.hand = sortHand(p.hand);

  if (state.jokerMode) {
    // After the deal and the flowers, the mano rolls two dice and counts into the flower wall;
    // the first suited tile from there is turned up and its kind is the joker. The roll is seeded
    // so every device agrees.
    const r = mulberry32((state.seed ^ (state.round * 0x45d9f3b)) >>> 0);
    const dice: [number, number] = [1 + Math.floor(r() * 6), 1 + Math.floor(r() * 6)];
    const n = state.dead.length;
    let kind: Kind | null = null;
    for (let i = 0; i < n && n > 0; i++) {
      const t = state.dead[(dice[0] + dice[1] - 1 + i) % n];
      if (isSuited(t.kind)) {
        kind = t.kind;
        break;
      }
    }
    state.jokerDice = dice;
    state.joker = kind ?? suitedKind(SUITS[dice[0] % 3], dice[1] + 2);
    for (const p of state.players) {
      if (p.hand.filter((t) => t.kind === state.joker).length >= 4) payEach(state, p.seat, 1, `${p.name} holds all four jokers.`);
    }
  }

  // The mano's turn starts now, so any flower held from the deal is laid and replaced right away.
  replaceFlowersFor(state, state.dealer);

  const dealer = state.players[state.dealer];
  if (isWinningHand(dealer.hand, dealer.melds, state.joker ?? null)) {
    pushLog(state, `${dealer.name} — Bisaklat!`);
    return finishWin(state, state.dealer, "bisaklat", null, extra ?? null);
  }
  if (state.joker) pushLog(state, `Joker this round: ${labelKind(state.joker)} — it can be any tile that completes your hand.`);
  pushLog(state, `Round ${state.round}. ${dealer.name} is mano.`);
  return goDiscard(state, state.dealer, now);
}

/** Everyone rolls two dice; the highest total is mano. Ties roll again. Pure and seeded. */
export function drawMano(seed: number): ManoDraw {
  const rnd = mulberry32((seed ^ 0x9e3779b9) >>> 0);
  const die = () => 1 + Math.floor(rnd() * 6);
  const passes: ManoDraw["passes"] = [];
  let seats: Seat[] = [0, 1, 2, 3];
  for (let i = 0; i < 8 && seats.length > 1; i++) {
    const pass = seats.map((seat) => ({ seat, dice: [die(), die()] as [number, number] }));
    passes.push(pass);
    const top = Math.max(...pass.map((r) => r.dice[0] + r.dice[1]));
    seats = pass.filter((r) => r.dice[0] + r.dice[1] === top).map((r) => r.seat);
  }
  return { passes, winner: seats[0] };
}

export function createMatch(opts: {
  seed: number;
  humanName: string;
  now?: number;
  extras?: { id: string; name: string; kind: Player["kind"] }[];
  /** Joker table: a wild tile each round, with Victor in Arnold's seat and Orlan in Danny's. */
  joker?: boolean;
}): MatchState {
  const extras = opts.extras ?? [];
  const make = (seat: Seat): Player => {
    if (seat === 0) {
      return {
        id: "you",
        name: opts.humanName || "You",
        kind: "human",
        seat,
        hand: [],
        flowers: [],
        melds: [],
        chips: STARTING_CHIPS,
      };
    }
    const extra = extras[seat - 1];
    const names = opts.joker ? HOUSE_NAMES_JOKER : HOUSE_NAMES;
    const house = names[(seat - 1) % names.length];
    return {
      id: extra?.id ?? `ai-${seat}`,
      name: extra?.name ?? house,
      kind: extra?.kind ?? "ai",
      seat,
      hand: [],
      flowers: [],
      melds: [],
      chips: STARTING_CHIPS,
    };
  };
  const players: MatchState["players"] = [make(0), make(1), make(2), make(3)];
  const manoDraw = drawMano(opts.seed);
  return {
    seed: opts.seed,
    manoDraw,
    wall: [],
    dead: [],
    discards: [],
    players,
    dealer: manoDraw.winner,
    round: 1,
    phase: { t: "idle" },
    log: [],
    logSeq: 0,
    startedAt: opts.now ?? 0,
    humanSeat: 0,
    roll: null,
    jokerMode: !!opts.joker,
    joker: null,
  };
}

export function reduce(state: MatchState, action: ClientAction, now: number): MatchState {
  const next = clone(state);
  const phase = next.phase;

  if (action.type === "deal") {
    if (phase.t !== "idle" && phase.t !== "result") return state;
    if (phase.t === "result") {
      /* next_round handles this */
    }
    if (phase.t === "idle") return dealWall(next, now, action.plan);
    return state;
  }

  if (action.type === "next_round") {
    if (phase.t !== "result") return state;
    const winner = phase.result.winner;
    if (winner != null && winner !== next.dealer) next.dealer = seatOf(next.dealer + 1);
    next.round += 1;
    next.seed = (next.seed + 17 + next.round * 13) >>> 0;
    return dealWall(next, now, action.plan);
  }

  if (action.type === "draw") {
    if (phase.t !== "draw" || phase.seat !== action.seat) return state;
    const p = next.players[action.seat];
    // A flower that came as a replacement in the deal is laid now, on this player's turn.
    if (!phase.replacement && p.hand.some((t) => isBonus(t.kind))) {
      pushLog(next, `${p.name} lays down the flower held from the deal.`);
      replaceFlowersFor(next, action.seat);
    }
    const tile = drawFrom(next, !!phase.replacement);
    if (!tile) return goDraw(next, action.seat, now, !!phase.replacement);
    if (isBonus(tile.kind)) {
      // A flower: lay it aside and bunot again, this time from the flower wall.
      p.flowers.push(tile);
      pushLog(next, `${p.name} draws a flower and bunots again.`);
      if (p.flowers.length === 13) payEach(next, action.seat, 20, `${p.name} collects 13 flowers.`);
      if (p.flowers.length === 16) payEach(next, action.seat, 20, `${p.name} collects 16 flowers.`);
      return goDraw(next, action.seat, now, true);
    }
    p.hand.push(tile);
    p.hand = sortHand(p.hand);
    return goDiscard(next, action.seat, now);
  }

  if (action.type === "discard") {
    if (phase.t !== "discard" || phase.seat !== action.seat) return state;
    const p = next.players[action.seat];
    const tile = p.hand.find((t) => t.id === action.tileId);
    if (!tile) return state;
    p.hand = sortHand(removeIds(p.hand, [tile.id]));
    next.discards.push({ tile, from: action.seat });
    pushLog(next, `${p.name} discards ${labelShort(tile)}.`);
    return enterClaims(next, action.seat, tile, now);
  }

  if (action.type === "set_auto") {
    const p = next.players[action.seat];
    if (!p || p.kind === "ai" || !!p.auto === action.on) return state;
    p.auto = action.on;
    pushLog(next, action.on ? `${p.name} handed the seat to the house.` : `${p.name} is back.`);
    if (action.on) {
      if ((phase.t === "draw" || phase.t === "discard") && phase.seat === action.seat) {
        next.phase = { ...phase, thinkUntil: now + AI_THINK_MS };
      }
      // An open claim window: the house passes for them, so nobody waits.
      if (phase.t === "claims" && phase.humanSeats.includes(action.seat)) {
        return reduce(next, { type: "pass", seat: action.seat }, now);
      }
    }
    return next;
  }

  if (action.type === "pass") {
    if (phase.t !== "claims") return state;
    if (!phase.humanSeats.includes(action.seat)) return state;
    const left = phase.humanSeats.filter((s) => s !== action.seat);
    if (left.length) {
      next.phase = { ...phase, humanSeats: left };
      return next;
    }
    return resolveQueued(next, phase.from, phase.tile, phase.queued, now);
  }

  if (action.type === "claim") {
    if (action.kind === "mahjong" && phase.t === "discard" && phase.seat === action.seat) {
      const p = next.players[action.seat];
      if (!isWinningHand(p.hand, p.melds, next.joker ?? null)) return state;
      return finishWin(next, action.seat, "bunot", null, p.hand[p.hand.length - 1] ?? null);
    }
    if (phase.t !== "claims") return state;
    if (!phase.humanSeats.includes(action.seat)) return state;
    const p = next.players[action.seat];
    const legal = collectClaims(p, phase.tile, phase.from, next.joker ?? null);
    let match = legal.find((c) => {
      if (c.kind !== action.kind) return false;
      if (c.kind === "chow") {
        if (!action.chowTileIds || !c.chowTiles) return true;
        // Any two copies from the hand will do, as long as their kinds make the same run.
        const want = action.chowTileIds.map((id) => p.hand.find((t) => t.id === id));
        if (want.length !== 2 || !want[0] || !want[1] || want[0].id === want[1].id) return false;
        const kinds = [want[0].kind, want[1].kind].sort().join();
        return [c.chowTiles[0].kind, c.chowTiles[1].kind].sort().join() === kinds;
      }
      return true;
    });
    if (match && match.kind === "chow" && action.chowTileIds && match.chowTiles) {
      const a = p.hand.find((t) => t.id === action.chowTileIds![0]);
      const b = p.hand.find((t) => t.id === action.chowTileIds![1]);
      if (a && b) match = { ...match, chowTiles: [a, b] };
    }
    if (!match) return state;
    const queued = [...phase.queued, match];
    return resolveQueued(next, phase.from, phase.tile, queued, now);
  }

  if (action.type === "secret_kong") {
    if (phase.t !== "discard" || phase.seat !== action.seat) return state;
    const p = next.players[action.seat];
    const taken = tilesOfKind(p.hand, action.kind, 4);
    if (taken.length < 4) return state;
    p.hand = removeIds(p.hand, taken.map((t) => t.id));
    p.melds.push({ type: "kong", tiles: taken, concealed: true, from: null });
    pushLog(next, `${p.name} — secret kang.`);
    payEach(next, action.seat, 2, `${p.name} collects for a secret kang.`);
    p.hand = sortHand(p.hand);
    return goDraw(next, action.seat, now, true);
  }

  if (action.type === "sagasa") {
    if (phase.t !== "discard" || phase.seat !== action.seat) return state;
    const p = next.players[action.seat];
    const meld = p.melds[action.meldIndex];
    if (!meld || meld.type !== "pung") return state;
    const kind = meld.tiles[0]?.kind;
    const extra = p.hand.find((t) => t.kind === kind);
    if (!extra || !kind) return state;
    p.hand = removeIds(p.hand, [extra.id]);
    meld.type = "kong";
    meld.tiles = [...meld.tiles, extra];
    pushLog(next, `${p.name} — sagasa.`);
    payEach(next, action.seat, 2, `${p.name} collects for sagasa.`);
    p.hand = sortHand(p.hand);
    return goDraw(next, action.seat, now, true);
  }

  return state;
}

function labelShort(tile: Tile): string {
  if (tile.kind.startsWith("dots-")) return `${tile.kind.slice(5)} balls`;
  if (tile.kind.startsWith("bams-")) return `${tile.kind.slice(5)} bamboo`;
  if (tile.kind.startsWith("cracks-")) return `${tile.kind.slice(7)} characters`;
  return tile.kind;
}

export function selectView(state: MatchState, you: Seat): ClientView {
  const p = state.players[you];
  const legalClaims =
    state.phase.t === "claims" && state.phase.humanSeats.includes(you)
      ? collectClaims(p, state.phase.tile, state.phase.from, state.joker ?? null)
      : state.phase.t === "discard" &&
          state.phase.seat === you &&
          isWinningHand(p.hand, p.melds, state.joker ?? null)
        ? [{ seat: you, kind: "mahjong" as const }]
        : [];

  const canSecretKong: Kind[] = [];
  const canSagasa: number[] = [];
  if (state.phase.t === "discard" && state.phase.seat === you) {
    const c = countKinds(p.hand);
    for (const [kind, n] of c) if (n >= 4) canSecretKong.push(kind);
    p.melds.forEach((m, i) => {
      if (m.type === "pung" && p.hand.some((t) => t.kind === m.tiles[0]?.kind)) canSagasa.push(i);
    });
  }

  const players: PublicPlayer[] = state.players.map((pl) => ({
    id: pl.id,
    name: pl.name,
    kind: pl.kind,
    auto: !!pl.auto,
    seat: pl.seat,
    handCount: pl.hand.length,
    flowers: pl.flowers,
    melds: pl.melds,
    chips: pl.chips,
  }));

  return {
    you,
    players,
    hand: p.hand,
    discards: state.discards,
    phase: state.phase,
    wallLeft: state.wall.length,
    deadLeft: state.dead.length,
    dice: state.roll?.dice ?? null,
    breakSeat: state.roll?.wallSeat ?? null,
    breakReversed: state.roll?.reversed ?? false,
    log: state.log,
    round: state.round,
    seed: state.seed,
    dealer: state.dealer,
    manoDraw: state.round === 1 ? (state.manoDraw ?? null) : null,
    legalClaims,
    canSecretKong,
    canSagasa,
    waiting:
      (state.phase.t === "draw" ||
        (state.phase.t === "discard" && state.phase.seat !== you)) &&
      winningTiles(p.hand, p.melds, state.joker ?? null).length > 0,
    joker: state.joker ?? null,
    jokerDice: state.jokerDice ?? null,
    flowerPasses: state.flowerPasses ?? [[], [], [], []],
    ledger: state.ledger ?? [],
    jokerMode: !!state.jokerMode,
  };
}

export function secretKongKinds(hand: Tile[]): Kind[] {
  const c = countKinds(hand);
  const out: Kind[] = [];
  for (const [kind, n] of c) if (n >= 4) out.push(kind);
  return out;
}
