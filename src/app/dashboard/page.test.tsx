import { render, screen } from "@testing-library/react";
import DashboardPage from "./page";

jest.mock("@/lib/firebase/client", () => ({ getFirestoreClient: jest.fn() }));
jest.mock("@/lib/firebase/ensureAnonymousAuth", () => ({ ensureAnonymousAuth: jest.fn().mockResolvedValue(undefined) }));
jest.mock("firebase/firestore", () => ({
  collection: jest.fn(),
  getDocs: jest.fn().mockResolvedValue({ docs: [] }),
}));

describe("DashboardPage", () => {
  it("renders a mini mascot status indicator in a header strip above the heatmap", async () => {
    render(<DashboardPage />);
    const sprite = await screen.findByTestId("mascot-sprite");
    const heading = screen.getByText("Consistency");
    expect(sprite.compareDocumentPosition(heading) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
});
