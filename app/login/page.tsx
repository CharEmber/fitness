"use client";

import { useState } from "react";
import { buttonClass, cardClass, inputClass } from "@/lib/ui";

export default function LoginPage() {
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (res.ok) {
        const next = new URLSearchParams(window.location.search).get("next") ?? "/";
        window.location.href = next.startsWith("/") && !next.startsWith("//") ? next : "/";
        return;
      }
      const body = await res.json().catch(() => ({ error: "Something went wrong." }));
      setError(body.error ?? "Something went wrong.");
    } catch {
      setError("Couldn't reach the server. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="max-w-sm mx-auto mt-16">
      <form onSubmit={handleSubmit} className={`${cardClass} flex flex-col gap-4`}>
        <h1 className="text-xl font-bold">Fitness</h1>
        <p className="text-sm text-zinc-500">Enter the app password to continue.</p>
        <label className="flex flex-col gap-1 text-sm">
          Password
          <input type="password" autoFocus autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} className={inputClass} />
        </label>
        {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
        <button type="submit" disabled={busy} className={buttonClass}>
          {busy ? "Checking…" : "Sign in"}
        </button>
      </form>
    </div>
  );
}
