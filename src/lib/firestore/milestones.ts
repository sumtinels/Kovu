import { collection, doc, getDocs, setDoc } from "firebase/firestore";
import { getFirestoreClient } from "@/lib/firebase/client";
import type { Milestone, MilestoneType } from "@/lib/types";

const MILESTONES_COLLECTION = "milestones";

export interface CreateMilestoneInput {
  name: string;
  type: MilestoneType;
  habitIds: string[];
  targetStreak: number;
}

export async function createMilestone(input: CreateMilestoneInput): Promise<Milestone> {
  const db = getFirestoreClient();
  const ref = doc(collection(db, MILESTONES_COLLECTION));
  const milestone: Milestone = { id: ref.id, achievedAt: null, ...input };
  await setDoc(ref, milestone);
  return milestone;
}

export async function listMilestones(): Promise<Milestone[]> {
  const db = getFirestoreClient();
  const snap = await getDocs(collection(db, MILESTONES_COLLECTION));
  return snap.docs.map((d) => d.data() as Milestone);
}

export async function markMilestoneAchieved(milestoneId: string, date: string): Promise<void> {
  const db = getFirestoreClient();
  const ref = doc(db, MILESTONES_COLLECTION, milestoneId);
  await setDoc(ref, { achievedAt: date }, { merge: true });
}
