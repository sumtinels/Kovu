import { render, screen } from "@testing-library/react";
import { StreakFlameIcon } from "./StreakFlameIcon";

describe("StreakFlameIcon", () => {
  it("renders tier 1 for a short streak", () => {
    render(<StreakFlameIcon streak={3} />);
    expect(screen.getByTestId("streak-flame")).toHaveAttribute("data-tier", "1");
  });

  it("renders tier 2 for a week-plus streak", () => {
    render(<StreakFlameIcon streak={10} />);
    expect(screen.getByTestId("streak-flame")).toHaveAttribute("data-tier", "2");
  });

  it("renders tier 3 for a 30-day-plus streak", () => {
    render(<StreakFlameIcon streak={45} />);
    expect(screen.getByTestId("streak-flame")).toHaveAttribute("data-tier", "3");
  });

  it("renders more pixels at higher tiers", () => {
    const { unmount } = render(<StreakFlameIcon streak={3} />);
    const tier1Dots = screen.getByTestId("streak-flame").querySelectorAll("rect").length;
    unmount();

    render(<StreakFlameIcon streak={45} />);
    const tier3Dots = screen.getByTestId("streak-flame").querySelectorAll("rect").length;

    expect(tier3Dots).toBeGreaterThan(tier1Dots);
  });
});
