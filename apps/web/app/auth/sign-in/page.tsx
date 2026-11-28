"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabase-browser";

export default function SignIn() {
  const router = useRouter();
  const [mode, setMode] = useState<"otp" | "password">("otp");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [sent, setSent] = useState(false);
  const [token, setToken] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function sendOtp(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError(null);
    const { error } = await supabaseBrowser().auth.signInWithOtp({
      email, options: { emailRedirectTo: `${location.origin}/auth/callback` },
    });
    setBusy(false);
    if (error) setError(error.message);
    else setSent(true);
  }

  async function verify(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError(null);
    const { error } = await supabaseBrowser().auth.verifyOtp({ email, token, type: "email" });
    setBusy(false);
    if (error) setError(error.message);
    else router.replace("/discover");
  }

  async function signInWithPassword(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError(null);
    const { error } = await supabaseBrowser().auth.signInWithPassword({ email, password });
    setBusy(false);
    if (error) setError(error.message);
    else router.replace("/discover");
  }

  async function google() {
    await supabaseBrowser().auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${location.origin}/auth/callback` },
    });
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-6">
      <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-accent">Kithra</p>
      <h1 className="mt-2 text-lg font-semibold">Welcome in</h1>
      <p className="mt-2 text-sm text-muted">One account, a hundred someone&apos;s. Adults only (18+), AI personas.</p>

      {mode === "password" ? (
        <form onSubmit={signInWithPassword} className="mt-6 space-y-4">
          <div>
            <label htmlFor="email-pw" className="block text-sm font-medium">Email</label>
            <input
              id="email-pw" type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com" autoComplete="email"
              className="mt-1.5 min-h-11 w-full rounded-md bg-surface px-3 text-base outline-none focus-visible:ring-2 focus-visible:ring-accent"
            />
          </div>
          <div>
            <label htmlFor="password" className="block text-sm font-medium">Password</label>
            <input
              id="password" type="password" required value={password} onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              className="mt-1.5 min-h-11 w-full rounded-md bg-surface px-3 text-base outline-none focus-visible:ring-2 focus-visible:ring-accent"
            />
          </div>
          <button type="submit" disabled={busy}
            className="min-h-11 w-full rounded-md bg-accent font-semibold text-on-accent hover:opacity-90 disabled:opacity-40">
            {busy ? "Signing in…" : "Sign in"}
          </button>
          <button type="button" onClick={() => { setMode("otp"); setError(null); }}
            className="w-full text-sm text-muted underline-offset-2 hover:underline">
            Use a sign-in link instead
          </button>
        </form>
      ) : !sent ? (
        <form onSubmit={sendOtp} className="mt-6 space-y-4">
          <div>
            <label htmlFor="email" className="block text-sm font-medium">Email</label>
            <input
              id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com" autoComplete="email"
              className="mt-1.5 min-h-11 w-full rounded-md bg-surface px-3 text-base outline-none focus-visible:ring-2 focus-visible:ring-accent"
            />
          </div>
          <button type="submit" disabled={busy}
            className="min-h-11 w-full rounded-md bg-accent font-semibold text-on-accent hover:opacity-90 disabled:opacity-40">
            {busy ? "Sending…" : "Send me a sign-in link"}
          </button>
          <div className="flex items-center gap-3 text-xs text-muted">
            <span className="h-px flex-1 bg-border" /> or <span className="h-px flex-1 bg-border" />
          </div>
          <button type="button" onClick={google}
            className="min-h-11 w-full rounded-md bg-surface-2 font-medium hover:opacity-90">
            Continue with Google
          </button>
          <button type="button" onClick={() => { setMode("password"); setError(null); }}
            className="w-full text-sm text-muted underline-offset-2 hover:underline">
            Use a password instead
          </button>
        </form>
      ) : (
        <form onSubmit={verify} className="mt-6 space-y-4">
          <p className="text-sm text-muted">
            We sent a sign-in link to <strong>{email}</strong>. Open it on this device and you&apos;re in.
            If your email shows a 6-digit code instead, paste it below.
          </p>
          <div>
            <label htmlFor="code" className="block text-sm font-medium">6-digit code</label>
            <input
              id="code" inputMode="numeric" autoComplete="one-time-code" required value={token}
              onChange={(e) => setToken(e.target.value.replace(/\D/g, "").slice(0, 6))}
              className="mt-1.5 min-h-11 w-full rounded-md bg-surface px-3 text-center text-lg tracking-widest outline-none focus-visible:ring-2 focus-visible:ring-accent"
            />
          </div>
          <button type="submit" disabled={busy}
            className="min-h-11 w-full rounded-md bg-accent font-semibold text-on-accent hover:opacity-90 disabled:opacity-40">
            {busy ? "Checking…" : "Verify"}
          </button>
        </form>
      )}
      {error ? <p role="alert" className="mt-4 text-sm text-danger">{error}</p> : null}
    </main>
  );
}
