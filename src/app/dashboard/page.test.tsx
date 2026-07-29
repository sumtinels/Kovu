import { render, screen } from "@testing-library/react";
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
          { data: () => ({ id: "b", categoryId: "learning", currentStreak: 0 }) },
        ],
      });
    }
    return Promise.resolve({ docs: [] });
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
});
