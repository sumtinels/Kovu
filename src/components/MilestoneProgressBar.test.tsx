import { render, screen } from "@testing-library/react";
import { MilestoneProgressBar } from "./MilestoneProgressBar";

describe("MilestoneProgressBar", () => {
  it("renders the milestone name and streak progress", () => {
    render(<MilestoneProgressBar name="100 days meditating" currentStreak={42} targetStreak={100} />);
    expect(screen.getByText("100 days meditating")).toBeInTheDocument();
    expect(screen.getByText("42 / 100")).toBeInTheDocument();
  });

  it("renders 10 segment chunks, filling the proportional number", () => {
    render(<MilestoneProgressBar name="Half done" currentStreak={5} targetStreak={10} />);
    const chunks = screen.getAllByTestId("progress-chunk");
    expect(chunks).toHaveLength(10);
    const filled = chunks.filter((c) => c.classList.contains("pixel-progress-chunk--filled"));
    expect(filled).toHaveLength(5);
  });

  it("caps filled chunks at 10 when streak overshoots the target", () => {
    render(<MilestoneProgressBar name="Overshoot test" currentStreak={150} targetStreak={100} />);
    const filled = screen
      .getAllByTestId("progress-chunk")
      .filter((c) => c.classList.contains("pixel-progress-chunk--filled"));
    expect(filled).toHaveLength(10);
  });
});
