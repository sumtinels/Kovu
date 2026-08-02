"use client";

import { Suspense, useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import { PixelCard } from "@/components/pixel/PixelCard";
import { PixelButton } from "@/components/pixel/PixelButton";

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}

function LoginForm() {
  const searchParams = useSearchParams();
  const [passcode, setPasscode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);

    const response = await fetch("/api/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ passcode }),
    });

    if (!response.ok) {
      const body = await response.json().catch(() => null);
      setError(body?.error ?? "Something went wrong.");
      setSubmitting(false);
      return;
    }

    // A hard navigation, not router.push(): Next's client router can have
    // this route's RSC payload cached from before login (when it was still
    // redirecting to /login), and would render that stale response instead
    // of refetching. A full page load always asks the server fresh, with
    // the cookie the browser just received from the login response.
    window.location.href = searchParams.get("next") || "/";
  }

  return (
    <main className="w-full max-w-sm mx-auto p-6 pt-24 flex flex-col gap-6">
      <div className="text-center">
        <span className="text-5xl">🦁</span>
        <h1 className="text-2xl font-semibold mt-2">Kovu</h1>
      </div>
      <PixelCard className="p-6">
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <label htmlFor="passcode" className="text-sm text-gray-500">
            Enter passcode
          </label>
          <input
            id="passcode"
            type="password"
            inputMode="text"
            autoFocus
            autoComplete="current-password"
            value={passcode}
            onChange={(event) => setPasscode(event.target.value)}
            className="pixel-border px-3 py-2 text-lg"
          />
          {error ? <p className="text-sm text-red-500">{error}</p> : null}
          <PixelButton type="submit" disabled={submitting || !passcode}>
            {submitting ? "Checking…" : "Enter"}
          </PixelButton>
        </form>
      </PixelCard>
    </main>
  );
}
