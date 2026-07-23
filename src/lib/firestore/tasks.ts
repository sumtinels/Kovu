import { collection, doc, getDoc, setDoc } from "firebase/firestore";
import { getFirestoreClient } from "@/lib/firebase/client";
import type { CategoryId, TaskItem } from "@/lib/types";

const TASKS_COLLECTION = "tasks";

export interface CreateTaskItemInput {
  categoryId: CategoryId | null;
  name: string;
}

export async function createTaskItem(input: CreateTaskItemInput): Promise<TaskItem> {
  const db = getFirestoreClient();
  const ref = doc(collection(db, TASKS_COLLECTION));
  const task: TaskItem = {
    id: ref.id,
    categoryId: input.categoryId,
    name: input.name,
    done: false,
    createdAt: new Date().toISOString(),
  };
  await setDoc(ref, task);
  return task;
}

export async function toggleTaskDone(taskId: string, done: boolean): Promise<TaskItem> {
  const db = getFirestoreClient();
  const ref = doc(db, TASKS_COLLECTION, taskId);
  const snap = await getDoc(ref);
  if (!snap.exists()) throw new Error(`Task ${taskId} not found`);
  const updated: TaskItem = { ...(snap.data() as TaskItem), done };
  await setDoc(ref, updated);
  return updated;
}
