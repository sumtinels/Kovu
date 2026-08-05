"use client";

import { useState, type FormEvent } from "react";
import type { CategoryId, HabitKind, QuestId } from "@/lib/types";
import type { CreateHabitInput } from "@/lib/firestore/habits";
import { CATEGORY_SEED } from "@/lib/seed/categories";
import { QUEST_SEED } from "@/lib/seed/quests";

const ICONS = ["💧", "📖", "🧘", "🌱", "🚶", "😴", "🍎", "✍️", "🏋️", "🎨"];

interface AddHabitFormProps {
  onSubmit: (input: CreateHabitInput) => void;
}

export function AddHabitForm({ onSubmit }: AddHabitFormProps) {
  const [name, setName] = useState("");
  const [icon, setIcon] = useState(ICONS[0]);
  const [categoryId, setCategoryId] = useState<CategoryId>(CATEGORY_SEED[0].id);
  const [questId, setQuestId] = useState<QuestId | null>(null);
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
      questId,
      name: name.trim(),
      icon,
      kind,
      pointValue,
      reminderTime: null,
    });

    setName("");
  }

  return (
    <form onSubmit={handleSubmit} className="pixel-card pixel-border flex flex-col gap-3">
      <h2 className="pixel-font text-sm uppercase">New Habit</h2>
      <label className="pixel-font text-xs uppercase opacity-80" htmlFor="habit-name-input">
        Name
      </label>
      <input
        id="habit-name-input"
        aria-label="Habit name"
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="e.g. Feed the cat"
        className="pixel-border-sm px-2 py-2"
        style={{ background: "var(--kovu-bone)" }}
      />
      <p className="pixel-font text-xs uppercase opacity-80">Icon</p>
      <div role="group" aria-label="Icon" className="flex flex-wrap gap-2">
        {ICONS.map((emoji) => (
          <button
            key={emoji}
            type="button"
            aria-label={`Icon ${emoji}`}
            aria-pressed={icon === emoji}
            onClick={() => setIcon(emoji)}
            className="pixel-border-sm flex items-center justify-center"
            style={{
              width: 34,
              height: 34,
              fontSize: 16,
              background: icon === emoji ? "var(--kovu-gold)" : "var(--kovu-bone)",
            }}
          >
            {emoji}
          </button>
        ))}
      </div>
      <p className="pixel-font text-xs uppercase opacity-80">Category</p>
      <select
        aria-label="Category"
        value={categoryId}
        onChange={(e) => setCategoryId(e.target.value as CategoryId)}
        className="pixel-border-sm px-2 py-2"
        style={{ background: "var(--kovu-bone)" }}
      >
        {CATEGORY_SEED.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
      </select>
      <p className="pixel-font text-xs uppercase opacity-80">Quest</p>
      <select
        aria-label="Quest"
        value={questId ?? ""}
        onChange={(e) => setQuestId((e.target.value || null) as QuestId | null)}
        className="pixel-border-sm px-2 py-2"
        style={{ background: "var(--kovu-bone)" }}
      >
        <option value="">None</option>
        {QUEST_SEED.map((q) => (
          <option key={q.id} value={q.id}>
            {q.name}
          </option>
        ))}
      </select>
      <div role="group" aria-label="Habit kind" className="pixel-font text-xs flex gap-4">
        <label className="flex items-center gap-1">
          <input
            type="radio"
            name="kind"
            checked={kind === "positive"}
            onChange={() => setKind("positive")}
          />
          Positive
        </label>
        <label className="flex items-center gap-1">
          <input
            type="radio"
            name="kind"
            checked={kind === "avoidance"}
            onChange={() => setKind("avoidance")}
          />
          Avoidance
        </label>
      </div>
      <p className="pixel-font text-xs uppercase opacity-80">Point value</p>
      <input
        aria-label="Point value"
        type="number"
        min={1}
        value={pointValue}
        onChange={(e) => setPointValue(Number(e.target.value))}
        className="pixel-border-sm px-2 py-2"
        style={{ background: "var(--kovu-bone)" }}
      />
      {error && (
        <p role="alert" className="pixel-font text-xs" style={{ color: "var(--kovu-feedback-danger)" }}>
          {error}
        </p>
      )}
      <button type="submit" className="pixel-btn pixel-btn--success w-full">
        Add habit
      </button>
    </form>
  );
}
