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
jest.mock("@/lib/firebase/client", () => ({ getFirestoreClient: jest.fn() }));
jest.mock("@/lib/firebase/ensureAnonymousAuth", () => ({ ensureAnonymousAuth: jest.fn().mockResolvedValue(undefined) }));
jest.mock("firebase/firestore", () => ({
  collection: jest.fn(),
  getDocs: jest.fn().mockResolvedValue({
    docs: [
      { data: () => ({ id: "a", categoryId: "health", currentStreak: 10 }) },
      { data: () => ({ id: "b", categoryId: "learning", currentStreak: 0 }) },
    ],
  }),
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

  it("shows the neglected-category badge on the hero mascot once habits load", async () => {
    render(<Home />);
    const badge = await screen.findByTestId("neglected-category-badge");
    expect(badge).toHaveAttribute("data-category", "learning");
  });
});
