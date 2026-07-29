import { render, screen, waitFor } from "@testing-library/react";
import Home from "./page";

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
  it("renders the mascot hero", () => {
    render(<Home />);
    expect(screen.getByTestId("mascot-sprite")).toBeInTheDocument();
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

  it("shows the current level and points once progress loads", async () => {
    render(<Home />);
    expect(await screen.findByTestId("home-progress-summary")).toHaveTextContent("Level 5");
    expect(screen.getByTestId("home-progress-summary")).toHaveTextContent("450 pts");
  });

  it("links to Habits, Tasks, and the Kovu screen", () => {
    render(<Home />);
    expect(screen.getByRole("link", { name: /today's habits/i })).toHaveAttribute("href", "/habits");
    expect(screen.getByRole("link", { name: /one-off tasks/i })).toHaveAttribute("href", "/tasks");
    expect(screen.getByRole("link", { name: /view kovu/i })).toHaveAttribute("href", "/kovu");
  });
});
