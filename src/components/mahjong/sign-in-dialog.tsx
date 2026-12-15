import { useState } from "react";
import { Button } from "@/components/ui/button";
import { logIn, signUp, type Me } from "@/lib/account/client";

/** Sign in or make an account (email + password) before opening or joining an online room. */
export function SignInDialog({ onDone, onCancel }: { onDone: (me: Me) => void; onCancel: () => void }) {
  const [mode, setMode] = useState<"in" | "up">("in");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const r = mode === "up" ? await signUp(name, email, password) : await logIn(email, password);
      if (r.ok && r.data.account) onDone(r.data.account);
      else setError(r.data.error ?? "Could not sign in.");
    } catch {
      setError("Could not reach the server.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="signin-backdrop" role="dialog" aria-modal="true" aria-label="Sign in to play online">
      <form className="signin-card" onSubmit={submit}>
        <h2>{mode === "in" ? "Sign in to play online" : "Make your account"}</h2>
        <p className="signin-note">Online rooms need an account so friends know who is at the table.</p>
        {mode === "up" ? (
          <label>
            Your name at the table
            <input value={name} onChange={(e) => setName(e.target.value)} maxLength={18} required autoComplete="nickname" />
          </label>
        ) : null}
        <label>
          Email
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
        </label>
        <label>
          Password {mode === "up" ? "(at least 8 characters)" : ""}
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={mode === "up" ? 8 : 1}
            autoComplete={mode === "up" ? "new-password" : "current-password"}
          />
        </label>
        {error ? <p className="signin-error" role="alert">{error}</p> : null}
        <div className="signin-actions">
          <Button type="submit" disabled={busy}>{busy ? "Please wait…" : mode === "in" ? "Sign in" : "Create account"}</Button>
          <Button type="button" variant="ghost" onClick={onCancel}>Cancel</Button>
        </div>
        <button type="button" className="signin-switch" onClick={() => { setMode(mode === "in" ? "up" : "in"); setError(""); }}>
          {mode === "in" ? "New here? Make an account" : "Have an account? Sign in"}
        </button>
      </form>
    </div>
  );
}
