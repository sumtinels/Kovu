import { render, screen, fireEvent } from "@testing-library/react";
import { QuestCard } from "./QuestCard";
import type { Habit, Quest } from "@/lib/types";

const quest: Quest = { id: "morning_ritual", name: "Morning Ritual", glyph: "🌅", order: 0 };

function makeHabit(overrides: Partial<Habit>): Habit {
  return {
    id: "h1",
    categoryId: "health",
    questId: "morning_ritual",
    name: "Drink water",
    icon: "💧",
    kind: "positive",
    pointValue: 5,
    reminderTime: null,
    currentStreak: 0,
    longestStreak: 0,
    createdAt: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

describe("QuestCard", () => {
  it("shows the quest name and glyph", () => {
    render(
      <QuestCard
        quest={quest}
        habits={[]}
        progress={{ checkedInCount: 0, totalHabits: 0, ratio: 0 }}
        expanded={false}
        onToggle={jest.fn()}
        checkedInTodayIds={new Set()}
        onCheckIn={jest.fn()}
        onCheckOut={jest.fn()}
      />
    );
    expect(screen.getByText("Morning Ritual")).toBeInTheDocument();
    expect(screen.getByText("🌅")).toBeInTheDocument();
  });

  it("does not render habits when collapsed", () => {
    render(
      <QuestCard
        quest={quest}
        habits={[makeHabit({})]}
        progress={{ checkedInCount: 0, totalHabits: 1, ratio: 0 }}
        expanded={false}
        onToggle={jest.fn()}
        checkedInTodayIds={new Set()}
        onCheckIn={jest.fn()}
        onCheckOut={jest.fn()}
      />
    );
    expect(screen.queryByText("Drink water")).not.toBeInTheDocument();
  });

  it("renders its habits when expanded", () => {
    render(
      <QuestCard
        quest={quest}
        habits={[makeHabit({})]}
        progress={{ checkedInCount: 0, totalHabits: 1, ratio: 0 }}
        expanded={true}
        onToggle={jest.fn()}
        checkedInTodayIds={new Set()}
        onCheckIn={jest.fn()}
        onCheckOut={jest.fn()}
      />
    );
    expect(screen.getByText("Drink water")).toBeInTheDocument();
  });

  it("calls onToggle when the header is clicked", () => {
    const onToggle = jest.fn();
    render(
      <QuestCard
        quest={quest}
        habits={[makeHabit({})]}
        progress={{ checkedInCount: 0, totalHabits: 1, ratio: 0 }}
        expanded={false}
        onToggle={onToggle}
        checkedInTodayIds={new Set()}
        onCheckIn={jest.fn()}
        onCheckOut={jest.fn()}
      />
    );
    fireEvent.click(screen.getByTestId("quest-card-header"));
    expect(onToggle).toHaveBeenCalled();
  });

  it("is not clickable when the quest has zero habits", () => {
    render(
      <QuestCard
        quest={quest}
        habits={[]}
        progress={{ checkedInCount: 0, totalHabits: 0, ratio: 0 }}
        expanded={false}
        onToggle={jest.fn()}
        checkedInTodayIds={new Set()}
        onCheckIn={jest.fn()}
        onCheckOut={jest.fn()}
      />
    );
    expect(screen.getByTestId("quest-card-header")).toBeDisabled();
  });
});
