/**
 * Player accounts for online rooms: email + password, stored in the same MySQL/MariaDB database as
 * the signalling (cPanel). Passwords are hashed with scrypt and never stored or logged; a login is a
 * random session token kept in an HttpOnly cookie (only its SHA-256 is stored). With no MYSQL_HOST
 * (local dev) accounts live in memory.
 */
import { createHash, randomBytes, scrypt as scryptCb, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import mysql from "mysql2/promise";
import { z } from "zod";

const scrypt = promisify(scryptCb) as (pw: string, salt: Buffer, len: number) => Promise<Buffer>;

export type Account = { id: string; name: string; email: string };

const COOKIE = "mj_session";
const SESSION_MS = 30 * 24 * 3600 * 1000;

const signupSchema = z.object({
  op: z.literal("signup"),
  name: z.string().trim().min(1).max(18),
  email: z.string().trim().toLowerCase().email().max(120),
  password: z.string().min(8).max(200),
});
const loginSchema = z.object({
  op: z.literal("login"),
  email: z.string().trim().toLowerCase().email().max(120),
  password: z.string().min(1).max(200),
});
const logoutSchema = z.object({ op: z.literal("logout") });
const bodySchema = z.discriminatedUnion("op", [signupSchema, loginSchema, logoutSchema]);

// ---- storage -------------------------------------------------------------------------------

type UserRow = Account & { hash: string };
const memUsers = new Map<string, UserRow>(); // by email
const memSessions = new Map<string, { userId: string; exp: number }>(); // by token hash

const useDb = () => Boolean(process.env.MYSQL_HOST);
let pool: mysql.Pool | null = null;
let ready: Promise<void> | null = null;

function db(): mysql.Pool {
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

async function ensureSchema() {
  if (!useDb()) return;
  if (!ready) {
    ready = (async () => {
      await db().query(`CREATE TABLE IF NOT EXISTS mj_users (
        id CHAR(32) NOT NULL PRIMARY KEY,
        email VARCHAR(120) NOT NULL,
        name VARCHAR(40) NOT NULL,
        pw_hash VARCHAR(300) NOT NULL,
        created_at BIGINT NOT NULL,
        UNIQUE KEY mj_users_email (email)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
      await db().query(`CREATE TABLE IF NOT EXISTS mj_sessions (
        token_hash CHAR(64) NOT NULL PRIMARY KEY,
        user_id CHAR(32) NOT NULL,
        expires_at BIGINT NOT NULL,
        KEY mj_sessions_exp (expires_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
    })();
  }
  await ready;
}

async function hashPassword(pw: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await scrypt(pw, salt, 32);
  return `s1$${salt.toString("hex")}$${key.toString("hex")}`;
}

async function checkPassword(pw: string, stored: string): Promise<boolean> {
  const [v, saltHex, keyHex] = stored.split("$");
  if (v !== "s1" || !saltHex || !keyHex) return false;
  const key = await scrypt(pw, Buffer.from(saltHex, "hex"), 32);
  const want = Buffer.from(keyHex, "hex");
  return want.length === key.length && timingSafeEqual(want, key);
}

const sha = (s: string) => createHash("sha256").update(s).digest("hex");

async function findByEmail(email: string): Promise<(UserRow) | null> {
  if (!useDb()) return memUsers.get(email) ?? null;
  const [rows] = await db().query<mysql.RowDataPacket[]>("SELECT id, email, name, pw_hash FROM mj_users WHERE email = ? LIMIT 1", [email]);
  const r = rows[0];
  return r ? { id: r.id, email: r.email, name: r.name, hash: r.pw_hash } : null;
}

async function createUser(u: UserRow): Promise<boolean> {
  if (!useDb()) {
    if (memUsers.has(u.email)) return false;
    memUsers.set(u.email, u);
    return true;
  }
  try {
    await db().query("INSERT INTO mj_users (id, email, name, pw_hash, created_at) VALUES (?,?,?,?,?)", [u.id, u.email, u.name, u.hash, Date.now()]);
    return true;
  } catch (e) {
    if ((e as { code?: string }).code === "ER_DUP_ENTRY") return false;
    throw e;
  }
}

async function newSession(userId: string): Promise<string> {
  const token = randomBytes(32).toString("hex");
  const exp = Date.now() + SESSION_MS;
  if (!useDb()) memSessions.set(sha(token), { userId, exp });
  else {
    await db().query("INSERT INTO mj_sessions (token_hash, user_id, expires_at) VALUES (?,?,?)", [sha(token), userId, exp]);
    await db().query("DELETE FROM mj_sessions WHERE expires_at < ?", [Date.now()]);
  }
  return token;
}

async function dropSession(token: string) {
  if (!useDb()) memSessions.delete(sha(token));
  else await db().query("DELETE FROM mj_sessions WHERE token_hash = ?", [sha(token)]);
}

function readCookie(request: Request): string | null {
  const m = /(?:^|;\s*)mj_session=([a-f0-9]{64})/.exec(request.headers.get("cookie") ?? "");
  return m ? m[1] : null;
}

/** The signed-in player for this request, or null. */
export async function currentAccount(request: Request): Promise<Account | null> {
  const token = readCookie(request);
  if (!token) return null;
  await ensureSchema();
  if (!useDb()) {
    const s = memSessions.get(sha(token));
    if (!s || s.exp < Date.now()) return null;
    for (const u of memUsers.values()) if (u.id === s.userId) return { id: u.id, name: u.name, email: u.email };
    return null;
  }
  const [rows] = await db().query<mysql.RowDataPacket[]>(
    "SELECT u.id, u.name, u.email FROM mj_sessions s JOIN mj_users u ON u.id = s.user_id WHERE s.token_hash = ? AND s.expires_at > ? LIMIT 1",
    [sha(token), Date.now()],
  );
  const r = rows[0];
  return r ? { id: r.id, name: r.name, email: r.email } : null;
}

// ---- tiny rate limit for sign-in attempts (per address, in memory) -------------------------------
const attempts = new Map<string, { n: number; reset: number }>();
function tooMany(key: string): boolean {
  const now = Date.now();
  const a = attempts.get(key);
  if (!a || a.reset < now) {
    attempts.set(key, { n: 1, reset: now + 10 * 60_000 });
    return false;
  }
  a.n += 1;
  return a.n > 12;
}

function json(body: unknown, status = 200, extra?: HeadersInit): Response {
  const h = new Headers({ "content-type": "application/json", "cache-control": "no-store" });
  new Headers(extra).forEach((v, k) => h.append(k, v));
  return new Response(JSON.stringify(body), { status, headers: h });
}

function cookieHeader(request: Request, token: string, maxAgeSec: number): string {
  const secure = new URL(request.url).protocol === "https:" || request.headers.get("x-forwarded-proto") === "https";
  return `${COOKIE}=${token}; Path=/; Max-Age=${maxAgeSec}; HttpOnly; SameSite=Lax${secure ? "; Secure" : ""}`;
}

export async function handleAccount(request: Request): Promise<Response> {
  try {
    await ensureSchema();
    if (request.method === "GET") {
      const me = await currentAccount(request);
      return json({ account: me ? { name: me.name, email: me.email } : null });
    }
    if (request.method !== "POST") return json({ error: "Method not allowed" }, 405);
    if (!(request.headers.get("content-type") ?? "").includes("application/json")) return json({ error: "Bad request" }, 415);
    const parsed = bodySchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) {
      const pw = parsed.error.issues.some((i) => i.path[0] === "password");
      return json({ error: pw ? "Use a password of at least 8 characters." : "Please check your name and email." }, 400);
    }
    const b = parsed.data;
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
    if (b.op === "logout") {
      const t = readCookie(request);
      if (t) await dropSession(t);
      return json({ ok: true }, 200, { "set-cookie": cookieHeader(request, "", 0) });
    }
    if (tooMany(`${ip}|${b.email}`)) return json({ error: "Too many tries. Please wait a few minutes." }, 429);
    if (b.op === "signup") {
      const user: UserRow = { id: randomBytes(16).toString("hex"), email: b.email, name: b.name, hash: await hashPassword(b.password) };
      if (!(await createUser(user))) return json({ error: "That email already has an account. Please sign in." }, 409);
      const token = await newSession(user.id);
      return json({ account: { name: user.name, email: user.email } }, 200, { "set-cookie": cookieHeader(request, token, SESSION_MS / 1000) });
    }
    const user = await findByEmail(b.email);
    const ok = user ? await checkPassword(b.password, user.hash) : (await hashPassword(b.password), false);
    if (!user || !ok) return json({ error: "Wrong email or password." }, 401);
    const token = await newSession(user.id);
    return json({ account: { name: user.name, email: user.email } }, 200, { "set-cookie": cookieHeader(request, token, SESSION_MS / 1000) });
  } catch (e) {
    console.error("account error", (e as Error).message);
    return json({ error: "Something went wrong. Please try again." }, 500);
  }
}
