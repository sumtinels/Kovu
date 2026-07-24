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
  const yearAgo = new Date();
  yearAgo.setFullYear(today.getFullYear() - 1);

  return <HeatmapGrid checkIns={checkIns} startDate={yearAgo} endDate={today} />;
}
