import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  setDoc,
  where,
} from "firebase/firestore";
import { getFirestoreClient } from "@/lib/firebase/client";
import { computeStreakUpdate } from "@/lib/gamification/streak";
import type { Habit, HabitCheckIn, CategoryId, HabitKind, QuestId } from "@/lib/types";

const HABITS_COLLECTION = "habits";
const CHECKINS_COLLECTION = "checkIns";
const DEFAULT_HABIT_ICON = "⭐";

export interface CreateHabitInput {
  categoryId: CategoryId;
  questId?: QuestId | null;
  name: string;
  icon?: string;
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
    questId: input.questId ?? null,
    name: input.name,
    icon: input.icon ?? DEFAULT_HABIT_ICON,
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
  /**
   * True when this habit already had a check-in for `date` before this call
   * — the call was a no-op (no new checkIns doc, no streak recompute). Used
   * by callers (e.g. performCheckIn) to skip re-awarding points/milestones.
   */
  alreadyCheckedIn: boolean;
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

  const existingForTodaySnap = await getDocs(
    query(
      collection(db, CHECKINS_COLLECTION),
      where("habitId", "==", habitId),
      where("date", "==", date)
    )
  );

  if (!existingForTodaySnap.empty) {
    // Idempotent no-op: already checked in for this date. Don't create a
    // duplicate checkIns doc, don't recompute the streak, and let the
    // caller know so it can skip awarding points/milestones again.
    return {
      habit,
      freezeConsumed: false,
      freezesRemaining: availableFreezes,
      alreadyCheckedIn: true,
    };
  }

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
    alreadyCheckedIn: false,
  };
}

export interface CheckOutHabitResult {
  habit: Habit;
  /** True when a check-in for `date` actually existed and was removed. */
  removed: boolean;
}

// Undoes a same-day check-in — deletes today's checkIns doc(s) for this
// habit and recomputes the streak from the remaining history. Does not
// touch badges or streak freezes already awarded for a milestone completed
// earlier today; those stay banked (a known, accepted limitation — reversing
// them would need to re-derive "would this milestone still be achieved"
// across every other habit too, which isn't worth the complexity for an
// accidental-tap undo button).
export async function checkOutHabit(habitId: string, date: string): Promise<CheckOutHabitResult> {
  const db = getFirestoreClient();
  const habitRef = doc(db, HABITS_COLLECTION, habitId);
  const habitSnap = await getDoc(habitRef);
  if (!habitSnap.exists()) throw new Error(`Habit ${habitId} not found`);
  const habit = habitSnap.data() as Habit;

  const todaysCheckInsSnap = await getDocs(
    query(
      collection(db, CHECKINS_COLLECTION),
      where("habitId", "==", habitId),
      where("date", "==", date)
    )
  );

  if (todaysCheckInsSnap.empty) {
    return { habit, removed: false };
  }

  await Promise.all(todaysCheckInsSnap.docs.map((d) => deleteDoc(d.ref)));

  const historySnap = await getDocs(
    query(collection(db, CHECKINS_COLLECTION), where("habitId", "==", habitId))
  );
  const checkIns = historySnap.docs.map((d) => d.data() as HabitCheckIn);
  const streakResult = computeStreakUpdate({ checkIns, today: date, availableFreezes: 0 });

  const updatedHabit: Habit = {
    ...habit,
    currentStreak: streakResult.currentStreak,
    longestStreak: streakResult.longestStreak,
  };
  await setDoc(habitRef, updatedHabit);
  return { habit: updatedHabit, removed: true };
}
