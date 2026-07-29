import { render, screen } from "@testing-library/react";
import HabitsPage from "./page";

jest.mock("@/components/HabitList", () => ({
  HabitList: () => <div data-testid="habit-list" />,
}));

describe("HabitsPage", () => {
  it("renders the habit list", () => {
    render(<HabitsPage />);
    expect(screen.getByTestId("habit-list")).toBeInTheDocument();
  });
});
