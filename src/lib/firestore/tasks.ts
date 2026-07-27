import { collection, doc, getDoc, setDoc } from "firebase/firestore";
import { getFirestoreClient } from "@/lib/firebase/client";
import { computeBonusPoints, isBonusExpired, type BonusDifficulty } from "@/lib/gamification/bonusTasks";
import { applyCheckInPoints } from "@/lib/gamification/points";
import { getUserProgress, saveUserProgress } from "./userProgress";
import type { CategoryId, TaskItem } from "@/lib/types";

const TASKS_COLLECTION = "tasks";

export interface CreateTaskItemInput {
  categoryId: CategoryId | null;
  name: string;
  bonus?: boolean;
  difficulty?: BonusDifficulty;
  deadline?: string; // ISO datetime, required when bonus is true
}

export async function createTaskItem(input: CreateTaskItemInput): Promise<TaskItem> {
  const bonus = input.bonus ?? false;

  if (bonus && !input.categoryId) {
    throw new Error("Bonus tasks require a category so their points have somewhere to go.");
  }
  if (bonus && (!input.difficulty || !input.deadline)) {
    throw new Error("Bonus tasks require a difficulty and a deadline.");
  }

  const db = getFirestoreClient();
  const ref = doc(collection(db, TASKS_COLLECTION));
  const createdAt = new Date().toISOString();

  const task: TaskItem = {
    id: ref.id,
    categoryId: input.categoryId,
    name: input.name,
    done: false,
    createdAt,
    bonus,
    difficulty: bonus ? input.difficulty! : null,
    deadline: bonus ? input.deadline! : null,
    bonusPoints: bonus ? computeBonusPoints(input.difficulty!, createdAt, input.deadline!) : null,
    bonusPointsAwarded: false,
  };
  await setDoc(ref, task);
  return task;
}

export async function toggleTaskDone(taskId: string, done: boolean): Promise<TaskItem> {
  const db = getFirestoreClient();
  const ref = doc(db, TASKS_COLLECTION, taskId);
  const snap = await getDoc(ref);
  if (!snap.exists()) throw new Error(`Task ${taskId} not found`);
  const task = snap.data() as TaskItem;

  let bonusPointsAwarded = task.bonusPointsAwarded ?? false;

  if (task.bonus && done && !task.done) {
    const now = new Date().toISOString();
    if (!isBonusExpired(task, now) && task.bonusPoints != null && task.categoryId) {
      const progress = await getUserProgress();
      await saveUserProgress(applyCheckInPoints(progress, task.categoryId, task.bonusPoints));
      bonusPointsAwarded = true;
    }
  } else if (task.bonus && !done && task.done && bonusPointsAwarded && task.categoryId) {
    const progress = await getUserProgress();
    await saveUserProgress(applyCheckInPoints(progress, task.categoryId, -(task.bonusPoints ?? 0)));
    bonusPointsAwarded = false;
  }

  const updated: TaskItem = { ...task, done, bonusPointsAwarded };
  await setDoc(ref, updated);
  return updated;
}
