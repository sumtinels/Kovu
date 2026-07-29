"use client";

import { useEffect, useState } from "react";
import { collection, getDocs } from "firebase/firestore";
import { getFirestoreClient } from "@/lib/firebase/client";
import { ensureAnonymousAuth } from "@/lib/firebase/ensureAnonymousAuth";
import { createTaskItem, toggleTaskDone, type CreateTaskItemInput } from "@/lib/firestore/tasks";
import { createHabit, type CreateHabitInput } from "@/lib/firestore/habits";
import { isBonusExpired } from "@/lib/gamification/bonusTasks";
import { AddTaskForm } from "./AddTaskForm";
import { AddHabitForm } from "./AddHabitForm";
import { BonusCountdown } from "./BonusCountdown";
import { PixelButton } from "./pixel/PixelButton";
import { PixelCard } from "./pixel/PixelCard";
import { PixelCheckbox } from "./pixel/PixelCheckbox";
import type { TaskItem } from "@/lib/types";

type AddMode = "task" | "habit";

export function TaskList() {
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [mode, setMode] = useState<AddMode>("task");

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

  async function handleCreateTask(input: CreateTaskItemInput) {
    await createTaskItem(input);
    await reload();
  }

  async function handleCreateHabit(input: CreateHabitInput) {
    await createHabit(input);
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex gap-2" role="group" aria-label="What to add">
        <PixelButton type="button" aria-pressed={mode === "task"} onClick={() => setMode("task")}>
          Task
        </PixelButton>
        <PixelButton type="button" aria-pressed={mode === "habit"} onClick={() => setMode("habit")}>
          Habit
        </PixelButton>
      </div>
      {mode === "task" ? (
        <AddTaskForm onSubmit={handleCreateTask} />
      ) : (
        <AddHabitForm onSubmit={handleCreateHabit} />
      )}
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
