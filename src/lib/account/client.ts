export type Me = { name: string; email: string };

async function call(body?: unknown): Promise<{ ok: boolean; status: number; data: { account?: Me | null; error?: string } }> {
  const res = await fetch("/api/account", {
    method: body ? "POST" : "GET",
    headers: body ? { "content-type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
    credentials: "same-origin",
  });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, data };
}

export async function fetchMe(): Promise<Me | null> {
  try {
    return (await call()).data.account ?? null;
  } catch {
    return null;
  }
}
export async function signUp(name: string, email: string, password: string) {
  return call({ op: "signup", name, email, password });
}
export async function logIn(email: string, password: string) {
  return call({ op: "login", email, password });
}
export async function logOut() {
  await call({ op: "logout" });
}
