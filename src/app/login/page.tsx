"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const [passcode, setPasscode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const res = await fetch("/api/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ passcode }),
    });
    if (res.ok) {
      router.push("/");
    } else {
      setError("Incorrect passcode — try again.");
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center">
      <form onSubmit={handleSubmit} className="flex flex-col gap-4 w-64">
        <h1 className="text-xl font-semibold">Kovu</h1>
        <input
          type="password"
          value={passcode}
          onChange={(e) => setPasscode(e.target.value)}
          placeholder="Passcode"
          className="border rounded px-3 py-2"
          autoFocus
        />
        {error && <p className="text-sm text-amber-600">{error}</p>}
        <button type="submit" className="bg-black text-white rounded px-3 py-2">
          Enter
        </button>
      </form>
    </main>
  );
}
