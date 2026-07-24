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

  it("shows the mood-specific thought bubble icon after tapping the sprite", () => {
    render(<MascotCompanion stage="cub" mood="sleepy" />);
    fireEvent.click(screen.getByTestId("mascot-sprite"));
    expect(screen.getByTestId("mascot-thought-bubble")).toHaveTextContent("💤");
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

  it("resets the hide timer when tapped again before the first timeout fires", () => {
    render(<MascotCompanion stage="cub" mood="energetic" />);

    // First tap at t=0
    fireEvent.click(screen.getByTestId("mascot-sprite"));
    expect(screen.getByTestId("mascot-thought-bubble")).toBeInTheDocument();

    // Advance to t=1500ms (before first timeout would fire at 2000ms)
    act(() => {
      jest.advanceTimersByTime(1500);
    });
    expect(screen.getByTestId("mascot-thought-bubble")).toBeInTheDocument();

    // Second tap at t=1500ms — this should clear the first timeout and schedule a new one
    fireEvent.click(screen.getByTestId("mascot-sprite"));
    expect(screen.getByTestId("mascot-thought-bubble")).toBeInTheDocument();

    // Advance to t=2100ms (past the original timeout at 2000ms)
    // Bubble should still be visible because the first timeout was cleared and replaced
    act(() => {
      jest.advanceTimersByTime(600);
    });
    expect(screen.getByTestId("mascot-thought-bubble")).toBeInTheDocument();

    // Advance to t=3500ms (2000ms after the second tap at 1500ms)
    // Now the second timeout should fire
    act(() => {
      jest.advanceTimersByTime(1400);
    });
    expect(screen.queryByTestId("mascot-thought-bubble")).not.toBeInTheDocument();
  });
});
