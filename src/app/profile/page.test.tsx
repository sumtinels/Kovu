import { render, screen } from "@testing-library/react";
import ProfilePage from "./page";

jest.mock("@/components/StreakCalendar", () => ({
  StreakCalendar: () => <div data-testid="streak-calendar" />,
}));

describe("ProfilePage", () => {
  it("renders the consistency heading and streak calendar", () => {
    render(<ProfilePage />);
    expect(screen.getByText("Consistency")).toBeInTheDocument();
    expect(screen.getByTestId("streak-calendar")).toBeInTheDocument();
  });
});
