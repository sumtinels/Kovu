import { doc, getDoc, setDoc } from "firebase/firestore";
import { getFirestoreClient } from "@/lib/firebase/client";
import { pickBoostedHabit } from "@/lib/gamification/dailyBoost";
import type { DailyBoost, Habit } from "@/lib/types";

const DAILY_BOOSTS_COLLECTION = "dailyBoosts";

export async function getDailyBoost(date: string): Promise<DailyBoost | null> {
  const db = getFirestoreClient();
  const ref = doc(db, DAILY_BOOSTS_COLLECTION, date);
  const snap = await getDoc(ref);
  return snap.exists() ? (snap.data() as DailyBoost) : null;
}

export async function getOrCreateDailyBoost(date: string, habits: Habit[]): Promise<DailyBoost> {
  const existing = await getDailyBoost(date);
  if (existing) return existing;

  const db = getFirestoreClient();
  const ref = doc(db, DAILY_BOOSTS_COLLECTION, date);
  const boost: DailyBoost = { date, habitId: pickBoostedHabit(habits) };
  await setDoc(ref, boost);
  return boost;
}
