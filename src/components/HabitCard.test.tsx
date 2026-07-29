import { render, screen, fireEvent } from "@testing-library/react";
import { HabitCard } from "./HabitCard";
import type { Habit } from "@/lib/types";

const habit: Habit = {
  id: "h1", categoryId: "health", name: "Drink water", icon: "💧", kind: "positive",
  pointValue: 5, reminderTime: null, currentStreak: 3, longestStreak: 5,
  createdAt: "2026-01-01T00:00:00.000Z",
};

describe("HabitCard", () => {
  it("shows the habit name and current streak", () => {
    render(<HabitCard habit={habit} onCheckIn={() => {}} onCheckOut={() => {}} />);
    expect(screen.getByText("Drink water")).toBeInTheDocument();
    expect(screen.getByText(/3/)).toBeInTheDocument();
  });

  it("calls onCheckIn with the habit id when the check-in button is clicked", () => {
    const onCheckIn = jest.fn();
    render(<HabitCard habit={habit} onCheckIn={onCheckIn} onCheckOut={() => {}} />);
    fireEvent.click(screen.getByRole("button", { name: /check in/i }));
    expect(onCheckIn).toHaveBeenCalledWith("h1");
  });

  it("calls onCheckOut with the habit id when the checked-in button is clicked", () => {
    const onCheckOut = jest.fn();
    render(
      <HabitCard habit={habit} onCheckIn={() => {}} onCheckOut={onCheckOut} checkedInToday />
    );
    fireEvent.click(screen.getByRole("button", { name: /checked in/i }));
    expect(onCheckOut).toHaveBeenCalledWith("h1");
  });

  it("passes the habit's point value to the check-in button", () => {
    render(<HabitCard habit={habit} onCheckIn={() => {}} onCheckOut={() => {}} />);
    fireEvent.click(screen.getByRole("button", { name: /check in/i }));
    expect(screen.getByTestId("points-pop")).toHaveTextContent("+5 pts");
  });

  it("shows a streak flame icon instead of an emoji", () => {
    render(<HabitCard habit={habit} onCheckIn={() => {}} onCheckOut={() => {}} />);
    expect(screen.getByTestId("streak-flame")).toBeInTheDocument();
    expect(screen.queryByText(/🔥/)).not.toBeInTheDocument();
  });

  it("wraps content in a PixelCard", () => {
    const { container } = render(<HabitCard habit={habit} onCheckIn={() => {}} onCheckOut={() => {}} />);
    expect(container.querySelector(".pixel-card")).toBeInTheDocument();
  });

  it("shows the habit's icon on its category color", () => {
    render(<HabitCard habit={habit} onCheckIn={() => {}} onCheckOut={() => {}} />);
    const icon = screen.getByTestId("habit-icon");
    expect(icon).toHaveTextContent("💧");
    expect(icon).toHaveStyle({ background: "#5b7b3c" });
  });

  it("shows the habit's category name in a chip", () => {
    render(<HabitCard habit={habit} onCheckIn={() => {}} onCheckOut={() => {}} />);
    expect(screen.getByTestId("habit-category-chip")).toHaveTextContent("Health");
  });
});
