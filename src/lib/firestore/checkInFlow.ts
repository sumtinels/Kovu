import { collection, doc, getDocs, setDoc } from "firebase/firestore";
import { getFirestoreClient } from "@/lib/firebase/client";
import { checkInHabit, checkOutHabit } from "./habits";
import { listMilestones, markMilestoneAchieved } from "./milestones";
import { getUserProgress, saveUserProgress } from "./userProgress";
import { getDailyBoost, getOrCreateDailyBoost } from "./dailyBoost";
import { computeMilestoneProgress } from "@/lib/gamification/milestones";
import { applyCheckInPoints, levelForPoints } from "@/lib/gamification/points";
import { BOOST_MULTIPLIER } from "@/lib/gamification/dailyBoost";
import type { Badge, Habit, UserProgress } from "@/lib/types";

const HABITS_COLLECTION = "habits";
const BADGES_COLLECTION = "badges";
const MILESTONE_BONUS_POINTS = 50;

async function loadAllHabitsById(): Promise<Record<string, Habit>> {
  const db = getFirestoreClient();
  const snap = await getDocs(collection(db, HABITS_COLLECTION));
  const habitsById: Record<string, Habit> = {};
  snap.docs.forEach((d) => {
    const habit = d.data() as Habit;
    habitsById[habit.id] = habit;
  });
  return habitsById;
}

export async function performCheckIn(
  habitId: string,
  date: string
): Promise<{ habit: Habit; newlyAwardedBadges: Badge[]; progress: UserProgress }> {
  const startingProgress = await getUserProgress();

  const checkInResult = await checkInHabit(habitId, date, startingProgress.streakFreezes);
  const { habit, freezeConsumed, freezesRemaining, alreadyCheckedIn } = checkInResult;

  if (alreadyCheckedIn) {
    // Idempotent no-op: this habit was already checked in for `date`, so
    // points/milestones were already evaluated on the first call. Return
    // the current state as-is rather than awarding anything a second time.
    return { habit, newlyAwardedBadges: [], progress: startingProgress };
  }

  const habitsById = await loadAllHabitsById();
  habitsById[habit.id] = habit;

  const boost = await getOrCreateDailyBoost(date, Object.values(habitsById));
  const effectivePointValue =
    boost.habitId === habit.id ? habit.pointValue * BOOST_MULTIPLIER : habit.pointValue;

  let progress = applyCheckInPoints(startingProgress, habit.categoryId, effectivePointValue);
  if (freezeConsumed) {
    progress = { ...progress, streakFreezes: freezesRemaining };
  }

  const milestones = await listMilestones();
  const db = getFirestoreClient();
  const newlyAwardedBadges: Badge[] = [];

  for (const milestone of milestones) {
    if (milestone.achievedAt) continue;
    const involvesThisHabit =
      milestone.type === "overall" || milestone.habitIds.includes(habitId);
    if (!involvesThisHabit) continue;

    const milestoneProgress = computeMilestoneProgress(milestone, habitsById);
    if (milestoneProgress.achieved) {
      await markMilestoneAchieved(milestone.id, date);
      const badgeRef = doc(collection(db, BADGES_COLLECTION));
      const badge: Badge = { id: badgeRef.id, milestoneId: milestone.id, awardedAt: date };
      await setDoc(badgeRef, badge);
      newlyAwardedBadges.push(badge);
      // A completed milestone banks a bonus-points reward and one streak freeze.
      const totalPoints = progress.totalPoints + MILESTONE_BONUS_POINTS;
      progress = {
        ...progress,
        totalPoints,
        overallLevel: levelForPoints(totalPoints),
        streakFreezes: progress.streakFreezes + 1,
      };
    }
  }

  await saveUserProgress(progress);

  return { habit, newlyAwardedBadges, progress };
}

// Undoes a same-day check-in (habit was tapped by mistake, or the user
// wants to keep working on it before locking it in). Reverses the points
// that check-in awarded; leaves any badges/freezes already banked today
// alone (see checkOutHabit's comment for why).
export async function performCheckOut(
  habitId: string,
  date: string
): Promise<{ habit: Habit; progress: UserProgress }> {
  const { habit, removed } = await checkOutHabit(habitId, date);

  if (!removed) {
    const progress = await getUserProgress();
    return { habit, progress };
  }

  const startingProgress = await getUserProgress();
  const boost = await getDailyBoost(date);
  const effectivePointValue =
    boost?.habitId === habit.id ? habit.pointValue * BOOST_MULTIPLIER : habit.pointValue;
  const progress = applyCheckInPoints(startingProgress, habit.categoryId, -effectivePointValue);
  await saveUserProgress(progress);

  return { habit, progress };
}
