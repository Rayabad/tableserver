/**
 * WebRTC signaling stored in MySQL/MariaDB (cPanel). Used when MYSQL_HOST is
 * set; otherwise signaling.server.ts keeps state in memory for local dev.
 *
 * Because state lives in the database, players can join from any device or
 * browser (including Meta Quest) as long as they reach the same server.
 *
 * Environment (set in the cPanel Node.js app; never commit these):
 *   MYSQL_HOST       e.g. localhost (same cPanel account) or server144.web-hosting.com
 *   MYSQL_DATABASE   e.g. wildztpb_mendra_mahjong
 *   MYSQL_USER       e.g. wildztpb_lagalag
 *   MYSQL_PASSWORD   the database user's password
 */
import mysql from "mysql2/promise";
import { z } from "zod";
import type { PeerRow, RtcPollResponse, SignalRow } from "./p2p";

const ID = z.string().regex(/^[a-zA-Z0-9_-]{1,64}$/);
const signalSchema = z.object({
  op: z.literal("signal"),
  room: ID,
  from: ID,
  to: ID,
  kind: z.enum(["offer", "answer", "ice"]),
  payload: z.unknown().refine((v) => v !== undefined && JSON.stringify(v).length <= 32_768, {
    message: "payload too large",
  }),
});
const leaveSchema = z.object({ op: z.literal("leave"), room: ID, peer: ID });
const postSchema = z.discriminatedUnion("op", [signalSchema, leaveSchema]);

const PEER_TTL_MS = 30_000;
const SIGNAL_TTL_MS = 60_000;
const MAX_PEERS_PER_ROOM = 32;
const MAX_SIGNALS_PER_POLL = 200;

let pool: mysql.Pool | null = null;
let schemaReady: Promise<void> | null = null;

function getPool(): mysql.Pool {
  if (!pool) {
    pool = mysql.createPool({
      host: process.env.MYSQL_HOST,
      database: process.env.MYSQL_DATABASE,
      user: process.env.MYSQL_USER,
      password: process.env.MYSQL_PASSWORD,
      connectionLimit: 5,
      waitForConnections: true,
      charset: "utf8mb4",
    });
  }
  return pool;
}

async function ensureSchema(): Promise<void> {
  if (!schemaReady) {
    schemaReady = (async () => {
      const db = getPool();
      await db.query(`
        CREATE TABLE IF NOT EXISTS rtc_peers (
          room VARCHAR(64) NOT NULL,
          peer VARCHAR(64) NOT NULL,
          name VARCHAR(64) NOT NULL DEFAULT '',
          last_seen BIGINT NOT NULL,
          open_table TINYINT NOT NULL DEFAULT 0,
          PRIMARY KEY (room, peer),
          KEY rtc_peers_seen (last_seen)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
      `);
      // Tables made before the lobby list existed lack this column.
      await db.query("ALTER TABLE rtc_peers ADD COLUMN IF NOT EXISTS open_table TINYINT NOT NULL DEFAULT 0");
      await db.query(`
        CREATE TABLE IF NOT EXISTS rtc_signals (
          id BIGINT NOT NULL AUTO_INCREMENT,
          room VARCHAR(64) NOT NULL,
          to_peer VARCHAR(64) NOT NULL,
          from_peer VARCHAR(64) NOT NULL,
          kind VARCHAR(16) NOT NULL,
          payload LONGTEXT NOT NULL,
          at_ms BIGINT NOT NULL,
          PRIMARY KEY (id),
          KEY rtc_signals_inbox (room, to_peer, id),
          KEY rtc_signals_at (at_ms)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
      `);
    })().catch((error) => {
      schemaReady = null; // retry on the next request
      throw error;
    });
  }
  return schemaReady;
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });
}

async function handleGet(url: URL): Promise<Response> {
  const parsed = z
    .object({
      room: ID,
      peer: ID,
      name: z.string().max(64).default(""),
      since: z.coerce.number().int().min(0).default(0),
    })
    .safeParse({
      room: url.searchParams.get("room"),
      peer: url.searchParams.get("peer"),
      name: url.searchParams.get("name") ?? "",
      since: url.searchParams.get("since") ?? 0,
    });
  if (!parsed.success) return json({ error: "invalid query" }, 400);
  const { room, peer, name, since } = parsed.data;

  await ensureSchema();
  const db = getPool();
  const now = Date.now();

  await db.query("DELETE FROM rtc_peers WHERE last_seen < ?", [now - PEER_TTL_MS]);
  await db.query("DELETE FROM rtc_signals WHERE at_ms < ?", [now - SIGNAL_TTL_MS]);
  await db.query(
    `INSERT INTO rtc_peers (room, peer, name, last_seen, open_table) VALUES (?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE name = VALUES(name), last_seen = VALUES(last_seen), open_table = VALUES(open_table)`,
    [room, peer, name, now, url.searchParams.get("open") === "2" ? 2 : url.searchParams.get("open") === "1" ? 1 : 0],
  );

  const [peerRows] = await db.query<mysql.RowDataPacket[]>(
    "SELECT peer, name FROM rtc_peers WHERE room = ? ORDER BY peer LIMIT ?",
    [room, MAX_PEERS_PER_ROOM],
  );
  const roster: PeerRow[] = peerRows.map((r) => ({ id: String(r.peer), name: String(r.name) }));

  const [signalRows] = await db.query<mysql.RowDataPacket[]>(
    `SELECT id, from_peer, kind, payload FROM rtc_signals
     WHERE room = ? AND to_peer = ? AND id > ? ORDER BY id LIMIT ?`,
    [room, peer, since, MAX_SIGNALS_PER_POLL],
  );
  const signals: SignalRow[] = signalRows.map((r) => ({
    id: Number(r.id),
    from: String(r.from_peer),
    kind: r.kind as SignalRow["kind"],
    payload: JSON.parse(String(r.payload)),
  }));

  const body: RtcPollResponse = { peers: roster, signals };
  return json(body);
}

async function handlePost(request: Request): Promise<Response> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ error: "invalid JSON" }, 400);
  }
  const parsed = postSchema.safeParse(body);
  if (!parsed.success) return json({ error: "invalid request" }, 400);
  const msg = parsed.data;

  await ensureSchema();
  const db = getPool();

  if (msg.op === "signal") {
    await db.query(
      `INSERT INTO rtc_signals (room, to_peer, from_peer, kind, payload, at_ms)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [msg.room, msg.to, msg.from, msg.kind, JSON.stringify(msg.payload), Date.now()],
    );
  } else {
    await db.query("DELETE FROM rtc_peers WHERE room = ? AND peer = ?", [msg.room, msg.peer]);
  }
  return json({ ok: true });
}

export async function handleSignalingMysql(request: Request): Promise<Response> {
  try {
    if (request.method === "GET") return await handleGet(new URL(request.url));
    if (request.method === "POST") return await handlePost(request);
    return json({ error: "method not allowed" }, 405);
  } catch (error) {
    console.error("[rtc] mysql signaling error:", error);
    return json({ error: "signaling failed" }, 500);
  }
}

export function mysqlConfigured(): boolean {
  return Boolean(process.env.MYSQL_HOST && process.env.MYSQL_DATABASE && process.env.MYSQL_USER);
}

export async function listOpenRoomsMysql(): Promise<{ room: string; players: number; joker: boolean }[]> {
  await ensureSchema();
  const [rows] = await getPool().query<mysql.RowDataPacket[]>(
    `SELECT room, COUNT(*) AS players, MAX(open_table) AS is_open FROM rtc_peers
     WHERE last_seen > ? GROUP BY room HAVING is_open >= 1 AND players < 4 LIMIT 50`,
    [Date.now() - PEER_TTL_MS],
  );
  return rows.map((r) => ({ room: String(r.room), players: Number(r.players), joker: Number(r.is_open) === 2 }));
}
