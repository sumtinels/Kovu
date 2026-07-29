import { render, screen, fireEvent, act } from "@testing-library/react";
import { MascotCompanion } from "./MascotCompanion";

describe("MascotCompanion", () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("does not show a thought bubble before any tap", () => {
    render(<MascotCompanion stage="cub" mood="energetic" />);
    expect(screen.queryByTestId("mascot-thought-bubble")).not.toBeInTheDocument();
  });

  it("shows a mood icon (not text) in the thought bubble after tapping the sprite", () => {
    render(<MascotCompanion stage="cub" mood="sleepy" />);
    fireEvent.click(screen.getByTestId("mascot-sprite"));
    const bubble = screen.getByTestId("mascot-thought-bubble");
    expect(bubble.querySelector('[data-testid="mood-icon"]')).toHaveAttribute("data-mood", "sleepy");
  });

  it("hides the thought bubble again after the visible duration elapses", () => {
    render(<MascotCompanion stage="cub" mood="content" />);
    fireEvent.click(screen.getByTestId("mascot-sprite"));
    expect(screen.getByTestId("mascot-thought-bubble")).toBeInTheDocument();
    act(() => {
      jest.advanceTimersByTime(2100);
    });
    expect(screen.queryByTestId("mascot-thought-bubble")).not.toBeInTheDocument();
  });

  it("shows a level-up banner when justLeveledUp is true", () => {
    render(<MascotCompanion stage="young_lion" mood="content" justLeveledUp />);
    expect(screen.getByTestId("mascot-levelup-banner")).toHaveTextContent("Kovu is now a Young Lion!");
  });

  it("does not show a level-up banner by default", () => {
    render(<MascotCompanion stage="young_lion" mood="content" />);
    expect(screen.queryByTestId("mascot-levelup-banner")).not.toBeInTheDocument();
  });

  it("plays a one-shot pop animation on the sprite when justLeveledUp is true", () => {
    render(<MascotCompanion stage="young_lion" mood="content" justLeveledUp />);
    expect(screen.getByTestId("mascot-sprite")).toHaveClass("mascot-pop");
  });

  it("does not play a pop animation by default", () => {
    render(<MascotCompanion stage="young_lion" mood="content" />);
    expect(screen.getByTestId("mascot-sprite")).not.toHaveClass("mascot-pop");
  });

  it("renders the neglected-category badge when a category is provided", () => {
    render(<MascotCompanion stage="cub" mood="content" neglectedCategory="spirituality" />);
    expect(screen.getByTestId("neglected-category-badge")).toHaveAttribute("data-category", "spirituality");
  });

  it("does not render the neglected-category badge when omitted", () => {
    render(<MascotCompanion stage="cub" mood="content" />);
    expect(screen.queryByTestId("neglected-category-badge")).not.toBeInTheDocument();
  });

  it("does not render the neglected-category badge when explicitly null", () => {
    render(<MascotCompanion stage="cub" mood="content" neglectedCategory={null} />);
    expect(screen.queryByTestId("neglected-category-badge")).not.toBeInTheDocument();
  });
});
