"use client";

import { useState, type FormEvent } from "react";
import type { CategoryId, HabitKind } from "@/lib/types";
import type { CreateHabitInput } from "@/lib/firestore/habits";
import { CATEGORY_SEED } from "@/lib/seed/categories";

const ICONS = ["💧", "📖", "🧘", "🌱", "🚶", "😴", "🍎", "✍️", "🏋️", "🎨"];

interface AddHabitFormProps {
  onSubmit: (input: CreateHabitInput) => void;
}

export function AddHabitForm({ onSubmit }: AddHabitFormProps) {
  const [name, setName] = useState("");
  const [icon, setIcon] = useState(ICONS[0]);
  const [categoryId, setCategoryId] = useState<CategoryId>(CATEGORY_SEED[0].id);
  const [kind, setKind] = useState<HabitKind>("positive");
  const [pointValue, setPointValue] = useState(10);
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      setError("Give the habit a name.");
      return;
    }
    setError(null);

    onSubmit({
      categoryId,
      name: name.trim(),
      icon,
      kind,
      pointValue,
      reminderTime: null,
    });

    setName("");
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-2">
      <input
        aria-label="Habit name"
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="New habit"
      />
      <div role="group" aria-label="Icon" className="flex flex-wrap gap-1">
        {ICONS.map((emoji) => (
          <button
            key={emoji}
            type="button"
            aria-label={`Icon ${emoji}`}
            aria-pressed={icon === emoji}
            onClick={() => setIcon(emoji)}
          >
            {emoji}
          </button>
        ))}
      </div>
      <select
        aria-label="Category"
        value={categoryId}
        onChange={(e) => setCategoryId(e.target.value as CategoryId)}
      >
        {CATEGORY_SEED.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
      </select>
      <div role="group" aria-label="Habit kind">
        <label>
          <input
            type="radio"
            name="kind"
            checked={kind === "positive"}
            onChange={() => setKind("positive")}
          />
          Positive
        </label>
        <label>
          <input
            type="radio"
            name="kind"
            checked={kind === "avoidance"}
            onChange={() => setKind("avoidance")}
          />
          Avoidance
        </label>
      </div>
      <input
        aria-label="Point value"
        type="number"
        min={1}
        value={pointValue}
        onChange={(e) => setPointValue(Number(e.target.value))}
      />
      {error && <p role="alert">{error}</p>}
      <button type="submit">Add habit</button>
    </form>
  );
}
