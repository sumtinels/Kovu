import { render, screen, waitFor } from "@testing-library/react";
import Home from "./page";

jest.mock("@/components/HabitList", () => ({
  HabitList: () => <div data-testid="habit-list" />,
}));
jest.mock("@/lib/firebase/client", () => ({ getFirestoreClient: jest.fn() }));
jest.mock("@/lib/firebase/ensureAnonymousAuth", () => ({ ensureAnonymousAuth: jest.fn().mockResolvedValue(undefined) }));
jest.mock("firebase/firestore", () => ({
  collection: jest.fn(),
  getDocs: jest.fn().mockResolvedValue({
    docs: [
      { data: () => ({ id: "a", categoryId: "health", currentStreak: 10 }) },
      { data: () => ({ id: "b", categoryId: "learning", currentStreak: 8 }) },
    ],
  }),
}));
jest.mock("@/lib/firestore/userProgress", () => ({
  getUserProgress: jest.fn().mockResolvedValue({
    totalPoints: 450,
    overallLevel: 5,
    pointsByCategory: {},
    levelByCategory: {},
    streakFreezes: 0,
  }),
}));

describe("Home", () => {
  it("renders the mascot hero above the habits section", () => {
    render(<Home />);
    const sprite = screen.getByTestId("mascot-sprite");
    const habits = screen.getByTestId("habit-list");

    expect(sprite.compareDocumentPosition(habits) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("shows the neglected-category badge on the hero mascot once habits load", async () => {
    render(<Home />);
    const badge = await screen.findByTestId("neglected-category-badge");
    expect(badge).toHaveAttribute("data-category", "learning");
  });

  it("derives the mascot's stage and mood from real progress and habit data, not hardcoded values", async () => {
    render(<Home />);
    await waitFor(() => {
      expect(screen.getByTestId("mascot-sprite")).toHaveAttribute("data-stage", "young_lion");
    });
    expect(screen.getByTestId("mascot-sprite")).toHaveAttribute("data-mood", "energetic");
  });

  it("links to the dedicated Kovu screen", () => {
    render(<Home />);
    expect(screen.getByRole("link", { name: /view kovu/i })).toHaveAttribute("href", "/kovu");
  });
});
