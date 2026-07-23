import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  setDoc,
  where,
} from "firebase/firestore";
import { getFirestoreClient } from "@/lib/firebase/client";
import { computeStreakUpdate } from "@/lib/gamification/streak";
import type { Habit, HabitCheckIn, CategoryId, HabitKind } from "@/lib/types";

const HABITS_COLLECTION = "habits";
const CHECKINS_COLLECTION = "checkIns";

export interface CreateHabitInput {
  categoryId: CategoryId;
  name: string;
  kind: HabitKind;
  pointValue: number;
  reminderTime: string | null;
}

export async function createHabit(input: CreateHabitInput): Promise<Habit> {
  const db = getFirestoreClient();
  const ref = doc(collection(db, HABITS_COLLECTION));
  const habit: Habit = {
    id: ref.id,
    categoryId: input.categoryId,
    name: input.name,
    kind: input.kind,
    pointValue: input.pointValue,
    reminderTime: input.reminderTime,
    currentStreak: 0,
    longestStreak: 0,
    createdAt: new Date().toISOString(),
  };
  await setDoc(ref, habit);
  return habit;
}

export interface CheckInHabitResult {
  habit: Habit;
  freezeConsumed: boolean;
  freezesRemaining: number;
}

export async function checkInHabit(
  habitId: string,
  date: string,
  availableFreezes = 0
): Promise<CheckInHabitResult> {
  const db = getFirestoreClient();
  const habitRef = doc(db, HABITS_COLLECTION, habitId);
  const habitSnap = await getDoc(habitRef);
  if (!habitSnap.exists()) throw new Error(`Habit ${habitId} not found`);
  const habit = habitSnap.data() as Habit;

  const checkInRef = doc(collection(db, CHECKINS_COLLECTION));
  const checkIn: HabitCheckIn = { id: checkInRef.id, habitId, date, completed: true };
  await setDoc(checkInRef, checkIn);

  const historySnap = await getDocs(
    query(collection(db, CHECKINS_COLLECTION), where("habitId", "==", habitId))
  );
  const checkIns = historySnap.docs.map((d) => d.data() as HabitCheckIn);

  const streakResult = computeStreakUpdate({ checkIns, today: date, availableFreezes });

  const updatedHabit: Habit = {
    ...habit,
    currentStreak: streakResult.currentStreak,
    longestStreak: streakResult.longestStreak,
  };
  await setDoc(habitRef, updatedHabit);
  return {
    habit: updatedHabit,
    freezeConsumed: streakResult.freezeConsumed,
    freezesRemaining: streakResult.freezesRemaining,
  };
}
