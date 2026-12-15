import type { WallPlan } from "./wall-plan";
export type Suit = "dots" | "bams" | "cracks";
export type BonusSuit = "wind" | "dragon" | "flower" | "season";
export type Seat = 0 | 1 | 2 | 3;
export type PlayerKind = "human" | "ai" | "remote";

export type Kind = string;

export interface Tile {
  id: string;
  kind: Kind;
}

export type MeldType = "chow" | "pung" | "kong";

export interface Meld {
  type: MeldType;
  tiles: Tile[];
  concealed: boolean;
  from: Seat | null;
}

export type ClaimKind = "chow" | "pung" | "kong" | "mahjong";

export interface Claim {
  seat: Seat;
  kind: ClaimKind;
  /** Two tiles from hand that complete a chow with the discard. */
  chowTiles?: [Tile, Tile];
}

export interface Player {
  id: string;
  name: string;
  kind: PlayerKind;
  seat: Seat;
  hand: Tile[];
  flowers: Tile[];
  melds: Meld[];
  chips: number;
  /** A friend stepped away: the house plays this seat until they come back. */
  auto?: boolean;
}

export type Phase =
  | { t: "idle" }
  | { t: "draw"; seat: Seat; thinkUntil: number; /** A bunot from the flower wall: after a kang, or after a flower was drawn. */ replacement?: boolean }
  | { t: "discard"; seat: Seat; thinkUntil: number }
  | {
      t: "claims";
      from: Seat;
      tile: Tile;
      deadline: number;
      queued: Claim[];
      humanSeats: Seat[];
    }
  | { t: "result"; result: RoundResult };

export interface RoundResult {
  winner: Seat | null;
  way: "discard" | "bunot" | "bisaklat" | "draw";
  from: Seat | null;
  tile: Tile | null;
  patterns: string[];
  points: number;
  payments: [number, number, number, number];
  hand: Tile[];
  melds: Meld[];
  flowers: Tile[];
  /** The joker kind, when the winning hand used it as a wild tile (shows the roof). */
  joker?: Kind | null;
}

export interface LedgerRow {
  round: number;
  delta: number[];
  total: number[];
}

export interface LogLine {
  id: number;
  text: string;
}

export interface MatchState {
  seed: number;
  wall: Tile[];
  dead: Tile[];
  discards: { tile: Tile; from: Seat }[];
  players: [Player, Player, Player, Player];
  dealer: Seat;
  round: number;
  phase: Phase;
  log: LogLine[];
  logSeq: number;
  startedAt: number;
  humanSeat: Seat;
  /** The mano's stored dice roll for this round, and the wall it broke. */
  roll: { dice: [number, number]; wallSeat: Seat; reversed: boolean } | null;
  /** Round 1 only: the roll-off that chose the first mano. */
  manoDraw?: ManoDraw;
  /** Joker table: one suited tile kind is wild each round (it can stand for any tile that completes the hand). */
  jokerMode?: boolean;
  joker?: Kind | null;
  /** The mano's roll that found the joker: counted into the flower wall to the first suited tile. */
  jokerDice?: [number, number] | null;
  /** For the deal animation: per seat, how many flowers were laid in each replacement round. */
  flowerPasses?: number[][];
  /** Chips each seat held when this round was dealt. */
  roundStart?: number[];
  /** One row per finished round: what each seat won or lost, and the running balance after it. */
  ledger?: LedgerRow[];
}

/** Each pass is the seats still in the roll-off with their dice; the last pass has one winner. */
export interface ManoDraw {
  passes: { seat: Seat; dice: [number, number] }[][];
  winner: Seat;
}

export type ClientAction =
  | { type: "deal"; plan?: WallPlan }
  | { type: "draw"; seat: Seat }
  | { type: "discard"; seat: Seat; tileId: string }
  | { type: "claim"; seat: Seat; kind: ClaimKind; chowTileIds?: [string, string] }
  | { type: "pass"; seat: Seat }
  | { type: "secret_kong"; seat: Seat; kind: Kind }
  | { type: "sagasa"; seat: Seat; meldIndex: number }
  | { type: "set_auto"; seat: Seat; on: boolean }
  | { type: "next_round"; plan?: WallPlan };

export interface PublicPlayer {
  id: string;
  name: string;
  kind: PlayerKind;
  seat: Seat;
  handCount: number;
  flowers: Tile[];
  melds: Meld[];
  chips: number;
  auto?: boolean;
}

export interface ClientView {
  you: Seat;
  players: PublicPlayer[];
  hand: Tile[];
  discards: { tile: Tile; from: Seat }[];
  phase: Phase;
  wallLeft: number;
  deadLeft: number;
  dice: [number, number] | null;
  breakSeat: Seat | null;
  /** True when the count started at the left end of the broken wall and the draw runs clockwise. */
  breakReversed: boolean;
  log: LogLine[];
  round: number;
  seed: number;
  dealer: Seat;
  manoDraw: ManoDraw | null;
  legalClaims: Claim[];
  canSecretKong: Kind[];
  canSagasa: number[];
  waiting: boolean;
  /** The wild tile kind this round, or null when the table has no joker. */
  joker: Kind | null;
  jokerDice: [number, number] | null;
  flowerPasses: number[][];
  ledger: LedgerRow[];
  jokerMode: boolean;
}

export const SEAT_WIND = ["East", "South", "West", "North"] as const;
export const SEAT_LABEL = ["Mano", "South", "West", "North"] as const;
export const STARTING_CHIPS = 500;
export const HOUSE_NAMES = ["Danny", "Arnold", "Mendra"] as const;
/** At the Joker table Victor sits where Arnold does, and Orlan where Danny does. */
export const HOUSE_NAMES_JOKER = ["Orlan", "Victor", "Mendra"] as const;
