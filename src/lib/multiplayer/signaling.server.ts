/**
 * WebRTC signaling kept in memory on the Node server. Only rendezvous traffic
 * passes through here (roster + SDP/ICE relay while a mesh forms); game data
 * then flows peer-to-peer. State is per process and resets on restart, which is
 * fine for short-lived table rendezvous.
 */
import { z } from "zod";
import type { PeerRow, RtcPollResponse, SignalRow } from "./p2p";
import { handleSignalingMysql, listOpenRoomsMysql, mysqlConfigured } from "./signaling-mysql.server";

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

type Peer = { name: string; lastSeen: number; open: 0 | 1 | 2 };
type Signal = { id: number; from: string; kind: SignalRow["kind"]; payload: unknown; at: number };

const peers = new Map<string, Map<string, Peer>>(); // room -> peerId -> peer
const inbox = new Map<string, Signal[]>(); // `${room}|${peerId}` -> queued signals
let nextSignalId = 1;

function prune(now: number) {
  for (const [room, byPeer] of peers) {
    for (const [id, p] of byPeer) if (now - p.lastSeen > PEER_TTL_MS) byPeer.delete(id);
    if (byPeer.size === 0) peers.delete(room);
  }
  for (const [key, list] of inbox) {
    const fresh = list.filter((s) => now - s.at <= SIGNAL_TTL_MS);
    if (fresh.length === 0) inbox.delete(key);
    else inbox.set(key, fresh);
  }
}

function roster(room: string): PeerRow[] {
  const byPeer = peers.get(room);
  if (!byPeer) return [];
  return [...byPeer.entries()]
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .slice(0, MAX_PEERS_PER_ROOM)
    .map(([id, p]) => ({ id, name: p.name }));
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });
}

function handleGet(url: URL): Response {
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

  const now = Date.now();
  prune(now);

  let byPeer = peers.get(room);
  if (!byPeer) {
    byPeer = new Map();
    peers.set(room, byPeer);
  }
  byPeer.set(peer, { name, lastSeen: now, open: url.searchParams.get("open") === "2" ? 2 : url.searchParams.get("open") === "1" ? 1 : 0 });

  const queued = inbox.get(`${room}|${peer}`) ?? [];
  const signals = queued
    .filter((s) => s.id > since)
    .slice(0, MAX_SIGNALS_PER_POLL)
    .map((s) => ({ id: s.id, from: s.from, kind: s.kind, payload: s.payload }));

  const body: RtcPollResponse = { peers: roster(room), signals };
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
  const now = Date.now();

  if (msg.op === "signal") {
    const key = `${msg.room}|${msg.to}`;
    const list = inbox.get(key) ?? [];
    list.push({
      id: nextSignalId++,
      from: msg.from,
      kind: msg.kind,
      payload: msg.payload,
      at: now,
    });
    inbox.set(key, list.slice(-MAX_SIGNALS_PER_POLL));
  } else {
    peers.get(msg.room)?.delete(msg.peer);
  }
  return json({ ok: true });
}

/** Tables that are open and waiting for players (a host who has not dealt yet, fewer than four people). */
export async function listOpenRooms(): Promise<{ room: string; players: number; joker: boolean }[]> {
  if (mysqlConfigured()) return listOpenRoomsMysql();
  prune(Date.now());
  const out: { room: string; players: number; joker: boolean }[] = [];
  for (const [room, byPeer] of peers) {
    const open = [...byPeer.values()].some((p) => p.open);
    if (open && byPeer.size < 4) out.push({ room, players: byPeer.size, joker: [...byPeer.values()].some((p) => p.open === 2) });
  }
  return out;
}

export async function handleSignaling(request: Request): Promise<Response> {
  if (mysqlConfigured()) return handleSignalingMysql(request);
  try {
    if (request.method === "GET") return handleGet(new URL(request.url));
    if (request.method === "POST") return await handlePost(request);
    return json({ error: "method not allowed" }, 405);
  } catch (error) {
    console.error("[rtc] signaling error:", error);
    return json({ error: "signaling failed" }, 500);
  }
}
