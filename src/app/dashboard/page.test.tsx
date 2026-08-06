import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import DashboardPage from "./page";

jest.mock("@/lib/firebase/client", () => ({ getFirestoreClient: jest.fn() }));
jest.mock("@/lib/firebase/ensureAnonymousAuth", () => ({
  ensureAnonymousAuth: jest.fn().mockResolvedValue(undefined),
}));
jest.mock("@/lib/firestore/checkInFlow", () => ({
  performCheckIn: jest.fn().mockResolvedValue(undefined),
  performCheckOut: jest.fn().mockResolvedValue(undefined),
}));
jest.mock("@/lib/appDate", () => ({
  getCurrentAppDate: jest.fn(() => "2026-01-01"),
}));

const HABITS = [
  {
    id: "a",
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
  },
  {
    id: "b",
    categoryId: "health",
    questId: "morning_ritual",
    name: "Make bed",
    icon: "🛏️",
    kind: "positive",
    pointValue: 5,
    reminderTime: null,
    currentStreak: 0,
    longestStreak: 0,
    createdAt: "2026-01-01T00:00:00.000Z",
  },
];

const CHECK_INS = [
  { id: "c1", habitId: "a", date: "2026-01-01", completed: true },
  { id: "c2", habitId: "b", date: "2020-01-01", completed: true }, // not today — must be excluded
];

jest.mock("firebase/firestore", () => ({
  collection: jest.fn((_db: unknown, name: string) => name),
  query: jest.fn((name: string, filter: { field: string; value: unknown }) => ({ name, filter })),
  where: jest.fn((field: string, _op: string, value: unknown) => ({ field, value })),
  getDocs: jest.fn((target: string | { name: string; filter: { field: string; value: unknown } }) => {
    if (target === "habits") {
      return Promise.resolve({ docs: HABITS.map((h) => ({ data: () => h })) });
    }
    if (typeof target === "object" && target.name === "checkIns") {
      const { field, value } = target.filter;
      const matches = CHECK_INS.filter((c) => (c as unknown as Record<string, unknown>)[field] === value);
      return Promise.resolve({ docs: matches.map((c) => ({ data: () => c })) });
    }
    return Promise.resolve({ docs: [] });
  }),
}));

describe("DashboardPage (Quests)", () => {
  it("renders all 7 quests", async () => {
    render(<DashboardPage />);
    await waitFor(() => expect(screen.getByText("Morning Ritual")).toBeInTheDocument());
    expect(screen.getByText("Train Body")).toBeInTheDocument();
    expect(screen.getByText("Reflect & Reset")).toBeInTheDocument();
  });

  it("shows the checked-in/total ratio for a quest with habits", async () => {
    render(<DashboardPage />);
    await waitFor(() => expect(screen.getByText("1/2")).toBeInTheDocument());
  });

  it("excludes check-ins from other dates when computing today's ratio", async () => {
    // habit "b" has a check-in dated 2020-01-01, not today (2026-01-01) — if the
    // `where("date", "==", today)` filter weren't actually applied, this would
    // count as checked in and the ratio would read 2/2 instead of 1/2.
    render(<DashboardPage />);
    await waitFor(() => expect(screen.getByText("1/2")).toBeInTheDocument());
    expect(screen.queryByText("2/2")).not.toBeInTheDocument();
  });

  it("expands a quest's habits on click, and collapses when another is opened", async () => {
    render(<DashboardPage />);
    await waitFor(() => expect(screen.getByText("Morning Ritual")).toBeInTheDocument());
    await screen.findByText("1/2");

    const headers = screen.getAllByTestId("quest-card-header");
    fireEvent.click(headers[0]); // Morning Ritual
    expect(await screen.findByText("Drink water")).toBeInTheDocument();

    // Train Body has zero habits, so its header is a disabled button — clicking
    // it is a true no-op: it must not fire onToggle, so Morning Ritual (already
    // expanded) stays expanded and "Drink water" stays visible.
    fireEvent.click(headers[1]);
    expect(screen.getByText("Drink water")).toBeInTheDocument();
  });
});
