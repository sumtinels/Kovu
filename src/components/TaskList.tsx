"use client";

import { useEffect, useState } from "react";
import { collection, getDocs } from "firebase/firestore";
import { getFirestoreClient } from "@/lib/firebase/client";
import { ensureAnonymousAuth } from "@/lib/firebase/ensureAnonymousAuth";
import { createTaskItem, toggleTaskDone, type CreateTaskItemInput } from "@/lib/firestore/tasks";
import { isBonusExpired } from "@/lib/gamification/bonusTasks";
import { AddTaskForm } from "./AddTaskForm";
import { BonusCountdown } from "./BonusCountdown";
import { PixelCard } from "./pixel/PixelCard";
import { PixelCheckbox } from "./pixel/PixelCheckbox";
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

  async function handleCreate(input: CreateTaskItemInput) {
    await createTaskItem(input);
    await reload();
  }

  return (
    <div className="flex flex-col gap-4">
      <AddTaskForm onSubmit={handleCreate} />
      <ul className="flex flex-col gap-2">
        {tasks.map((task) => {
          const active =
            Boolean(task.bonus) && !isBonusExpired(task, new Date().toISOString()) && !task.done;
          return (
            <li key={task.id}>
              <PixelCard>
                <PixelCheckbox checked={task.done} onChange={() => handleToggle(task)} label={task.name} />
                {active && task.deadline && (
                  <p className="text-xs text-amber-600">
                    ⭐ {task.bonusPoints} pts · <BonusCountdown deadline={task.deadline} />
                  </p>
                )}
              </PixelCard>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
