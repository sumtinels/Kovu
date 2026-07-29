"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ensureAnonymousAuth } from "@/lib/firebase/ensureAnonymousAuth";
import { getUserProgress } from "@/lib/firestore/userProgress";
import type { UserProgress } from "@/lib/types";

export function AppHeader() {
  const [progress, setProgress] = useState<UserProgress | null>(null);

  useEffect(() => {
    (async () => {
      await ensureAnonymousAuth();
      setProgress(await getUserProgress());
    })();
  }, []);

  return (
    <header className="app-header">
      <Link href="/" className="app-header-logo">
        KOVU
      </Link>
      {progress && (
        <span className="app-header-stats" data-testid="app-header-stats">
          <span>LV{progress.overallLevel}</span>
          <span className="app-header-points">.{progress.totalPoints}</span>
        </span>
      )}
    </header>
  );
}
