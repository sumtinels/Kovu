import { render, screen } from "@testing-library/react";
import { MilestoneProgressBar } from "./MilestoneProgressBar";

describe("MilestoneProgressBar", () => {
  it("renders the milestone name and streak progress", () => {
    render(
      <MilestoneProgressBar name="100 days meditating" currentStreak={42} targetStreak={100} />
    );
    expect(screen.getByText("100 days meditating")).toBeInTheDocument();
    expect(screen.getByText("42 / 100")).toBeInTheDocument();
  });

  it("fills the bar proportionally, capped at 100%", () => {
    render(<MilestoneProgressBar name="Overshoot test" currentStreak={150} targetStreak={100} />);
    const bar = screen.getByTestId("progress-bar-fill");
    expect(bar).toHaveStyle({ width: "100%" });
  });
});
