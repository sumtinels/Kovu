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
});
