import { render, screen } from "@testing-library/react";
import Home from "./page";

jest.mock("@/components/StreakCalendar", () => ({
  StreakCalendar: () => <div data-testid="streak-calendar" />,
}));
jest.mock("@/components/HabitList", () => ({
  HabitList: () => <div data-testid="habit-list" />,
}));
jest.mock("@/components/TaskList", () => ({
  TaskList: () => <div data-testid="task-list" />,
}));

describe("Home", () => {
  it("renders the mascot hero above the habits and tasks sections", () => {
    render(<Home />);
    const sprite = screen.getByTestId("mascot-sprite");
    const habits = screen.getByTestId("habit-list");
    const tasks = screen.getByTestId("task-list");

    expect(sprite.compareDocumentPosition(habits) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(habits.compareDocumentPosition(tasks) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
});
