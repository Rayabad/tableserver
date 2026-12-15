import {
  hasEscalera,
  isAllChows,
  isAllPungs,
  isFlush,
  isSevenPairsPattern,
  isWinningHand,
  winningTiles,
} from "./win";
import type { Kind, Player, RoundResult, Seat, Tile } from "./types";

/**
 * The dollar payout chart. `points` is what EACH opponent pays the winner, whoever discarded:
 * base $2 (win by discard), $4 (bunot) or $6 (bunot with a joker in the hand), plus the bonuses below,
 * doubled when the mano's break dice were doubles.
 */
export function scoreWin(opts: {
  player: Player;
  concealed: Tile[];
  winTile: Tile | null;
  way: RoundResult["way"];
  discardCount: number;
  dealer: Seat;
  from: Seat | null;
  joker?: Kind | null;
  jokerMode?: boolean;
  doubles?: boolean;
  /** How many tiles of the winning kind are accounted for (own hand, melds, discards). */
  winKindSeen?: number;
}): { points: number; patterns: string[]; jokerUsed: boolean } {
  const { player, concealed, way, discardCount } = opts;
  const exposed = player.melds;
  const joker = opts.joker ?? null;
  const patterns: string[] = ["Mahjong"];
  const noJokerWin = isWinningHand(concealed, exposed, null);
  const jokerUsed = !!joker && !noJokerWin;
  let points = 2;

  if (way === "bunot" || way === "bisaklat") {
    points = jokerUsed ? 6 : 4;
    patterns.push(way === "bunot" ? (jokerUsed ? "Bunot with joker" : "Bunot") : "Bisaklat");
  }
  if (way === "bisaklat") {
    points += 4;
  }
  if (discardCount < 5 && way !== "bisaklat") {
    points += 2;
    patterns.push("Before the fifth");
  }
  if (opts.jokerMode && joker) {
    if (noJokerWin) {
      points += 1;
      patterns.push("No joker");
    }
    if (way === "bunot" && opts.winTile?.kind === joker) {
      points += 2;
      patterns.push("Bunot joker");
    }
  }
  if (player.flowers.length === 0) {
    points += 1;
    patterns.push("No flowers");
  }
  if (exposed.length === 0) {
    points += 1;
    patterns.push("All up");
  }
  if (concealed.length <= 2 && exposed.length >= 5) {
    points += 1;
    patterns.push("All down");
  }
  if (isAllChows(concealed, exposed)) {
    points += 1;
    patterns.push("All chow");
  }
  if (isAllPungs(concealed, exposed)) {
    points += 4;
    patterns.push("All pung");
  }
  if (isFlush(concealed, exposed)) {
    points += 4;
    patterns.push("Flush");
  }
  if (hasEscalera(concealed, exposed)) {
    points += 4;
    patterns.push("Eskalera");
  }
  if (isSevenPairsPattern(concealed, exposed)) {
    points += 4;
    patterns.push("Siete pares");
  }
  if (way !== "bisaklat" && opts.winTile) {
    const without = concealed.filter((t) => t.id !== opts.winTile?.id);
    const waits = winningTiles(without, exposed, joker);
    if (waits.length === 1) {
      if (opts.jokerMode && joker && waits[0] === joker) {
        points += 2;
        patterns.push("Single wait on the joker");
      } else {
        points += 1;
        patterns.push("Single wait");
      }
    }
    if ((opts.winKindSeen ?? 0) >= 4) {
      points += 2;
      patterns.push("Hardest");
    }
  }
  if (opts.doubles) {
    points *= 2;
    patterns.push("Doubles");
  }
  if (player.seat === opts.dealer) patterns.push("Mano");
  return { points, patterns, jokerUsed };
}

/** Everyone pays the winner the same amount, whoever discarded. */
export function settlePayments(opts: {
  winner: Seat;
  points: number;
  way: RoundResult["way"];
  from: Seat | null;
  dealer: Seat;
}): [number, number, number, number] {
  const pay: [number, number, number, number] = [0, 0, 0, 0];
  for (let s = 0; s < 4; s++) {
    if (s === opts.winner) continue;
    pay[s] -= opts.points;
    pay[opts.winner] += opts.points;
  }
  return pay;
}
