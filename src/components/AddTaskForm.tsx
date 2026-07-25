"use client";

import { useState, type FormEvent } from "react";
import type { CategoryId } from "@/lib/types";
import type { CreateTaskItemInput } from "@/lib/firestore/tasks";
import type { BonusDifficulty } from "@/lib/gamification/bonusTasks";

const CATEGORIES: { id: CategoryId; name: string }[] = [
  { id: "health", name: "Health" },
  { id: "learning", name: "Learning" },
  { id: "workflow", name: "Workflow" },
  { id: "hygiene", name: "Hygiene" },
  { id: "mental_health", name: "Mental Health" },
  { id: "spirituality", name: "Spirituality" },
  { id: "relationships", name: "Relationships" },
  { id: "career_outreach", name: "Career & Outreach" },
  { id: "projects", name: "Projects" },
];

const DIFFICULTIES: BonusDifficulty[] = ["small", "medium", "large"];

interface AddTaskFormProps {
  onSubmit: (input: CreateTaskItemInput) => void;
}

export function AddTaskForm({ onSubmit }: AddTaskFormProps) {
  const [name, setName] = useState("");
  const [categoryId, setCategoryId] = useState<CategoryId | "">("");
  const [bonus, setBonus] = useState(false);
  const [difficulty, setDifficulty] = useState<BonusDifficulty>("small");
  const [deadline, setDeadline] = useState("");
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;

    if (bonus && !categoryId) {
      setError("Bonus tasks need a category so their points have somewhere to go.");
      return;
    }
    if (bonus && !deadline) {
      setError("Bonus tasks need a deadline.");
      return;
    }
    setError(null);

    const input: CreateTaskItemInput = bonus
      ? {
          categoryId: categoryId as CategoryId,
          name: name.trim(),
          bonus: true,
          difficulty,
          deadline: new Date(deadline).toISOString(),
        }
      : { categoryId: categoryId || null, name: name.trim() };

    onSubmit(input);

    setName("");
    setDeadline("");
    setBonus(false);
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-2">
      <input
        aria-label="Task name"
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="New task"
      />
      <select
        aria-label="Category"
        value={categoryId}
        onChange={(e) => setCategoryId(e.target.value as CategoryId | "")}
      >
        <option value="">No category</option>
        {CATEGORIES.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
      </select>
      <label>
        <input type="checkbox" checked={bonus} onChange={(e) => setBonus(e.target.checked)} />
        Bonus task
      </label>
      {bonus && (
        <>
          <select
            aria-label="Difficulty"
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value as BonusDifficulty)}
          >
            {DIFFICULTIES.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
          <input
            aria-label="Deadline"
            type="datetime-local"
            value={deadline}
            onChange={(e) => setDeadline(e.target.value)}
          />
        </>
      )}
      {error && <p role="alert">{error}</p>}
      <button type="submit">Add task</button>
    </form>
  );
}
