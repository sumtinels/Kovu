import { render, screen } from "@testing-library/react";
import KovuPage from "./page";

jest.mock("@/lib/firebase/ensureAnonymousAuth", () => ({
  ensureAnonymousAuth: jest.fn().mockResolvedValue(undefined),
}));

const mockGetUserProgress = jest.fn();
jest.mock("@/lib/firestore/userProgress", () => ({
  getUserProgress: () => mockGetUserProgress(),
}));

describe("KovuPage", () => {
  beforeEach(() => {
    window.localStorage.clear();
    mockGetUserProgress.mockReset();
  });

  it("shows the mascot's stage, level, and points from real progress data", async () => {
    mockGetUserProgress.mockResolvedValue({
      totalPoints: 450,
      overallLevel: 5,
      pointsByCategory: {},
      levelByCategory: {},
      streakFreezes: 0,
    });

    render(<KovuPage />);

    const sprite = await screen.findByTestId("mascot-sprite");
    expect(sprite).toHaveAttribute("data-stage", "young_lion");
    expect(screen.getByTestId("kovu-level")).toHaveTextContent("Level 5");
    expect(screen.getByTestId("kovu-points")).toHaveTextContent("450 pts");
  });

  it("does not show a level-up celebration on a first-ever visit", async () => {
    mockGetUserProgress.mockResolvedValue({
      totalPoints: 0,
      overallLevel: 1,
      pointsByCategory: {},
      levelByCategory: {},
      streakFreezes: 0,
    });

    render(<KovuPage />);

    await screen.findByTestId("mascot-sprite");
    expect(screen.queryByTestId("mascot-levelup-banner")).not.toBeInTheDocument();
  });

  it("shows a level-up celebration when the fetched level is higher than the last seen level", async () => {
    window.localStorage.setItem("kovu:lastSeenLevel", "4");
    mockGetUserProgress.mockResolvedValue({
      totalPoints: 500,
      overallLevel: 5,
      pointsByCategory: {},
      levelByCategory: {},
      streakFreezes: 0,
    });

    render(<KovuPage />);

    expect(await screen.findByTestId("mascot-levelup-banner")).toBeInTheDocument();
  });

  it("does not show a level-up celebration when the level matches what was last seen", async () => {
    window.localStorage.setItem("kovu:lastSeenLevel", "5");
    mockGetUserProgress.mockResolvedValue({
      totalPoints: 500,
      overallLevel: 5,
      pointsByCategory: {},
      levelByCategory: {},
      streakFreezes: 0,
    });

    render(<KovuPage />);

    await screen.findByTestId("mascot-sprite");
    expect(screen.queryByTestId("mascot-levelup-banner")).not.toBeInTheDocument();
  });
});
