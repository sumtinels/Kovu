import { render, screen, waitFor } from "@testing-library/react";
import DashboardPage from "./page";

jest.mock("@/lib/firebase/client", () => ({ getFirestoreClient: jest.fn() }));
jest.mock("@/lib/firebase/ensureAnonymousAuth", () => ({ ensureAnonymousAuth: jest.fn().mockResolvedValue(undefined) }));
jest.mock("firebase/firestore", () => ({
  collection: jest.fn((_db: unknown, name: string) => name),
  getDocs: jest.fn((name: string) => {
    if (name === "habits") {
      return Promise.resolve({
        docs: [
          { data: () => ({ id: "a", categoryId: "health", currentStreak: 10 }) },
          { data: () => ({ id: "b", categoryId: "learning", currentStreak: 8 }) },
        ],
      });
    }
    return Promise.resolve({ docs: [] });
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

describe("DashboardPage", () => {
  it("renders a mini mascot status indicator in a header strip above the milestones", async () => {
    render(<DashboardPage />);
    const sprite = await screen.findByTestId("mascot-sprite");
    const heading = screen.getByText("Milestones");
    expect(sprite.compareDocumentPosition(heading) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("passes the neglected category to the mascot as a badge", async () => {
    render(<DashboardPage />);
    const badge = await screen.findByTestId("neglected-category-badge");
    expect(badge).toHaveAttribute("data-category", "learning");
  });

  it("derives the mascot's stage and mood from real progress and habit data, not hardcoded values", async () => {
    render(<DashboardPage />);
    await waitFor(() => {
      expect(screen.getByTestId("mascot-sprite")).toHaveAttribute("data-stage", "young_lion");
    });
    expect(screen.getByTestId("mascot-sprite")).toHaveAttribute("data-mood", "energetic");
  });

  it("links to one-off tasks, now that Tasks is off the main nav", () => {
    render(<DashboardPage />);
    expect(screen.getByRole("link", { name: /one-off tasks/i })).toHaveAttribute("href", "/tasks");
  });
});
