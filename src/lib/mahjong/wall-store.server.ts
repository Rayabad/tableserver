/**
 * Stored walls. The server shuffles and rolls the dice, saves the result in
 * MySQL/MariaDB (table mesa_walls) and hands it only to the host of the room.
 * One wall per room and round: asking again returns the same wall, so a retry
 * can never re-roll. Without MYSQL_HOST (local dev) walls are kept in memory.
 *
 * Environment (cPanel Node.js app only, never commit): MYSQL_HOST,
 * MYSQL_DATABASE, MYSQL_USER, MYSQL_PASSWORD.
 */
import { createHash, randomInt, timingSafeEqual } from "node:crypto";
import mysql from "mysql2/promise";
import { z } from "zod";
import { breakFor, isValidPlan, planFromRandom } from "./wall-plan";
import type { WallPlan } from "./wall-plan";
import type { Seat } from "./types";

const ID = z.string().regex(/^[a-zA-Z0-9_-]{1,64}$/);
const KEY = z.string().regex(/^[a-zA-Z0-9_-]{16,128}$/);
const bodySchema = z.object({
  room: ID,
  key: KEY,
  round: z.number().int().min(1).max(10_000),
  dealer: z.number().int().min(0).max(3),
});

interface Row {
  keyHash: string;
  plan: WallPlan;
}

const memory = new Map<string, Row>();
let pool: mysql.Pool | null = null;
let schemaReady: Promise<void> | null = null;

function getPool(): mysql.Pool {
  if (!pool) {
    pool = mysql.createPool({
      host: process.env.MYSQL_HOST,
      database: process.env.MYSQL_DATABASE,
      user: process.env.MYSQL_USER,
      password: process.env.MYSQL_PASSWORD,
      connectionLimit: 3,
      waitForConnections: true,
      charset: "utf8mb4",
    });
  }
  return pool;
}

function ensureSchema(): Promise<void> {
  if (!schemaReady) {
    schemaReady = getPool()
      .query(
        `CREATE TABLE IF NOT EXISTS mesa_walls (
          room VARCHAR(64) NOT NULL,
          round_no INT NOT NULL,
          dealer TINYINT NOT NULL,
          key_hash CHAR(64) NOT NULL,
          die1 TINYINT NOT NULL,
          die2 TINYINT NOT NULL,
          wall_seat TINYINT NOT NULL,
          break_index SMALLINT NOT NULL,
          tile_order TEXT NOT NULL,
          created_ms BIGINT NOT NULL,
          PRIMARY KEY (room, round_no),
          KEY mesa_walls_created (created_ms)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
      )
      .then(() => undefined)
      .catch((error) => {
        schemaReady = null;
        throw error;
      });
  }
  return schemaReady;
}

const hashKey = (key: string) => createHash("sha256").update(key).digest("hex");
const sameHash = (a: string, b: string) =>
  a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

function secureRandom(): () => number {
  return () => randomInt(0, 2 ** 32) / 2 ** 32;
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });
}

async function load(room: string, round: number): Promise<Row | null> {
  if (!process.env.MYSQL_HOST) return memory.get(`${room}:${round}`) ?? null;
  await ensureSchema();
  const [rows] = await getPool().query<mysql.RowDataPacket[]>(
    "SELECT key_hash, die1, die2, tile_order FROM mesa_walls WHERE room = ? AND round_no = ?",
    [room, round],
  );
  const r = rows[0];
  if (!r) return null;
  return {
    keyHash: r.key_hash,
    plan: { order: JSON.parse(r.tile_order), dice: [r.die1, r.die2] },
  };
}

async function save(room: string, round: number, dealer: Seat, keyHash: string, plan: WallPlan) {
  if (!process.env.MYSQL_HOST) {
    memory.set(`${room}:${round}`, { keyHash, plan });
    if (memory.size > 200) memory.delete(memory.keys().next().value as string);
    return;
  }
  await ensureSchema();
  const b = breakFor(plan.dice, dealer);
  await getPool().query(
    `INSERT IGNORE INTO mesa_walls
      (room, round_no, dealer, key_hash, die1, die2, wall_seat, break_index, tile_order, created_ms)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [room, round, dealer, keyHash, plan.dice[0], plan.dice[1], b.wallSeat, b.breakIndex, JSON.stringify(plan.order), Date.now()],
  );
}

export async function handleWall(request: Request): Promise<Response> {
  if (request.method !== "POST") return json({ error: "method not allowed" }, 405);
  let parsed;
  try {
    parsed = bodySchema.safeParse(await request.json());
  } catch {
    return json({ error: "bad json" }, 400);
  }
  if (!parsed.success) return json({ error: "bad request" }, 400);
  const { room, key, round, dealer } = parsed.data;
  const keyHash = hashKey(key);
  try {
    let row = await load(room, round);
    if (!row) {
      await save(room, round, dealer as Seat, keyHash, planFromRandom(secureRandom()));
      row = await load(room, round);
    }
    if (!row || !isValidPlan(row.plan)) return json({ error: "wall unavailable" }, 500);
    if (!sameHash(row.keyHash, keyHash)) return json({ error: "forbidden" }, 403);
    return json({ plan: row.plan });
  } catch (error) {
    console.error("wall store failed", error instanceof Error ? error.message : error);
    return json({ error: "wall store unavailable" }, 503);
  }
}
