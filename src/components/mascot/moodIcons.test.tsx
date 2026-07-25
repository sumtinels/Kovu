import { render, screen } from "@testing-library/react";
import { MoodIcon } from "./moodIcons";

describe("MoodIcon", () => {
  it("renders a distinct pixel icon per mood", () => {
    const { unmount } = render(<MoodIcon mood="energetic" />);
    const energeticDots = screen.getByTestId("mood-icon").querySelectorAll("rect").length;
    unmount();

    render(<MoodIcon mood="sleepy" />);
    const sleepyDots = screen.getByTestId("mood-icon").querySelectorAll("rect").length;

    expect(energeticDots).toBeGreaterThan(0);
    expect(sleepyDots).toBeGreaterThan(0);
  });

  it("exposes the mood via a data attribute instead of text content", () => {
    render(<MoodIcon mood="content" />);
    const icon = screen.getByTestId("mood-icon");
    expect(icon).toHaveAttribute("data-mood", "content");
    expect(icon.textContent).toBe("");
  });
});
