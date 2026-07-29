"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ensureAnonymousAuth } from "@/lib/firebase/ensureAnonymousAuth";
import { getUserProgress } from "@/lib/firestore/userProgress";
import { MascotCompanion } from "@/components/mascot/MascotCompanion";
import { stageForLevel } from "@/lib/mascot/mascotState";
import type { UserProgress } from "@/lib/types";

const LAST_SEEN_LEVEL_KEY = "kovu:lastSeenLevel";

export default function KovuPage() {
  const [progress, setProgress] = useState<UserProgress | null>(null);
  const [justLeveledUp, setJustLeveledUp] = useState(false);

  useEffect(() => {
    (async () => {
      await ensureAnonymousAuth();
      const fetched = await getUserProgress();

      const raw = window.localStorage.getItem(LAST_SEEN_LEVEL_KEY);
      const lastSeen = raw === null ? fetched.overallLevel : Number(raw);
      if (fetched.overallLevel > lastSeen) {
        setJustLeveledUp(true);
      }
      window.localStorage.setItem(LAST_SEEN_LEVEL_KEY, String(fetched.overallLevel));

      setProgress(fetched);
    })();
  }, []);

  if (!progress) return null;

  const stage = stageForLevel(progress.overallLevel);

  return (
    <main className="w-full max-w-2xl mx-auto p-6 flex flex-col items-center gap-6 pb-24">
      <Link href="/" className="pixel-font text-xs self-start underline">
        ← Home
      </Link>
      <MascotCompanion stage={stage} mood="content" size={256} justLeveledUp={justLeveledUp} />
      <div className="pixel-font text-center flex flex-col gap-2">
        <p data-testid="kovu-level">Level {progress.overallLevel}</p>
        <p data-testid="kovu-points">{progress.totalPoints} pts</p>
      </div>
    </main>
  );
}
