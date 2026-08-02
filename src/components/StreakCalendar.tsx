"use client";

import { useEffect, useState } from "react";
import { collection, getDocs } from "firebase/firestore";
import { getFirestoreClient } from "@/lib/firebase/client";
import { ensureAnonymousAuth } from "@/lib/firebase/ensureAnonymousAuth";
import { HeatmapGrid } from "./HeatmapGrid";
import type { HabitCheckIn } from "@/lib/types";

export function StreakCalendar() {
  const [checkIns, setCheckIns] = useState<HabitCheckIn[]>([]);

  useEffect(() => {
    (async () => {
      await ensureAnonymousAuth();
      const db = getFirestoreClient();
      const snap = await getDocs(collection(db, "checkIns"));
      setCheckIns(snap.docs.map((d) => d.data() as HabitCheckIn));
    })();
  }, []);

  const today = new Date();
  // A full year of columns squeezes each day down to a few px — squares
  // that small don't read as anything at a glance. 5 weeks keeps the same
  // color scale but each square renders large enough to actually see.
  const recentStart = new Date();
  recentStart.setDate(today.getDate() - 34);

  return <HeatmapGrid checkIns={checkIns} startDate={recentStart} endDate={today} />;
}
