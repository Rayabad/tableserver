import {
  hasEscalera,
  isAllChows,
  isAllPungs,
  isFlush,
  isSevenPairsPattern,
  winningTiles,
} from "./win";
import type { Kind, Player, RoundResult, Seat, Tile } from "./types";

export function scoreWin(opts: {
  player: Player;
  concealed: Tile[];
  winTile: Tile | null;
  way: RoundResult["way"];
  discardCount: number;
  dealer: Seat;
  from: Seat | null;
  joker?: Kind | null;
}): { points: number; patterns: string[] } {
  const { player, concealed, way, discardCount } = opts;
  const exposed = player.melds;
  const patterns: string[] = ["Mahjong"];
  let points = 20;

  if (way === "bunot") {
    points += 10;
    patterns.push("Bunot");
  }
  if (way === "bisaklat") {
    points += 40;
    patterns.push("Bisaklat");
  }
  if (discardCount < 5 && way !== "bisaklat") {
    points += 50;
    patterns.push("Before the fifth");
  }
  if (player.flowers.length === 0) {
    points += 25;
    patterns.push("No flowers");
  }
  if (exposed.length === 0) {
    points += 25;
    patterns.push("All up");
  }
  if (concealed.length <= 2 && exposed.length >= 5) {
    points += 25;
    patterns.push("All down");
  }
  if (isAllChows(concealed, exposed)) {
    points += 25;
    patterns.push("All chow");
  }
  if (isAllPungs(concealed, exposed)) {
    points += 25;
    patterns.push("All pung");
  }
  if (isFlush(concealed, exposed)) {
    points += 25;
    patterns.push("Flush");
  }
  if (hasEscalera(concealed, exposed)) {
    points += 50;
    patterns.push("Eskalera");
  }
  if (isSevenPairsPattern(concealed, exposed)) {
    points += 25;
    patterns.push("Siete pares");
  }
  if (way !== "bisaklat" && opts.winTile) {
    const without = concealed.filter((t) => t.id !== opts.winTile?.id);
    const waits = winningTiles(without, exposed, opts.joker ?? null);
    if (waits.length === 1) {
      points += 10;
      patterns.push("Single wait");
    }
  }
  if (player.seat === opts.dealer) patterns.push("Mano");
  return { points, patterns };
}

export function settlePayments(opts: {
  winner: Seat;
  points: number;
  way: RoundResult["way"];
  from: Seat | null;
  dealer: Seat;
}): [number, number, number, number] {
  const pay: [number, number, number, number] = [0, 0, 0, 0];
  const { winner, points, way, from, dealer } = opts;
  const involved = (seat: Seat) => (seat === dealer || winner === dealer ? 2 : 1);

  if (way === "bunot" || way === "bisaklat" || from == null) {
    for (let s = 0; s < 4; s++) {
      if (s === winner) continue;
      const amt = points * involved(s as Seat);
      pay[s] -= amt;
      pay[winner] += amt;
    }
  } else {
    const amt = points * 2 * involved(from);
    pay[from] -= amt;
    pay[winner] += amt;
  }
  return pay;
}
