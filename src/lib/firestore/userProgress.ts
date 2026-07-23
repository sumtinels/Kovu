import { doc, getDoc, setDoc } from "firebase/firestore";
import { getFirestoreClient } from "@/lib/firebase/client";
import type { CategoryId, UserProgress } from "@/lib/types";

const PROGRESS_COLLECTION = "userProgress";
const SINGLETON_DOC_ID = "singleton";

const ZERO_CATEGORY_RECORD: Record<CategoryId, number> = {
  health: 0, learning: 0, workflow: 0, hygiene: 0, mental_health: 0,
  spirituality: 0, relationships: 0, career_outreach: 0, projects: 0,
};

function defaultProgress(): UserProgress {
  return {
    totalPoints: 0,
    overallLevel: 1,
    pointsByCategory: { ...ZERO_CATEGORY_RECORD },
    levelByCategory: {
      health: 1, learning: 1, workflow: 1, hygiene: 1, mental_health: 1,
      spirituality: 1, relationships: 1, career_outreach: 1, projects: 1,
    },
    streakFreezes: 0,
  };
}

export async function getUserProgress(): Promise<UserProgress> {
  const db = getFirestoreClient();
  const ref = doc(db, PROGRESS_COLLECTION, SINGLETON_DOC_ID);
  const snap = await getDoc(ref);
  if (!snap.exists()) return defaultProgress();
  return snap.data() as UserProgress;
}

export async function saveUserProgress(progress: UserProgress): Promise<void> {
  const db = getFirestoreClient();
  const ref = doc(db, PROGRESS_COLLECTION, SINGLETON_DOC_ID);
  await setDoc(ref, progress);
}
