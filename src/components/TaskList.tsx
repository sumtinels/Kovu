"use client";

import { useEffect, useState } from "react";
import { collection, getDocs } from "firebase/firestore";
import { getFirestoreClient } from "@/lib/firebase/client";
import { ensureAnonymousAuth } from "@/lib/firebase/ensureAnonymousAuth";
import { toggleTaskDone } from "@/lib/firestore/tasks";
import type { TaskItem } from "@/lib/types";

export function TaskList() {
  const [tasks, setTasks] = useState<TaskItem[]>([]);

  async function reload() {
    const db = getFirestoreClient();
    const snap = await getDocs(collection(db, "tasks"));
    setTasks(snap.docs.map((d) => d.data() as TaskItem));
  }

  useEffect(() => {
    (async () => {
      await ensureAnonymousAuth();
      await reload();
    })();
  }, []);

  async function handleToggle(task: TaskItem) {
    await toggleTaskDone(task.id, !task.done);
    await reload();
  }

  return (
    <ul className="flex flex-col gap-2">
      {tasks.map((task) => (
        <li key={task.id} className="flex items-center gap-2">
          <input type="checkbox" checked={task.done} onChange={() => handleToggle(task)} />
          <span className={task.done ? "line-through text-gray-400" : ""}>{task.name}</span>
        </li>
      ))}
    </ul>
  );
}
