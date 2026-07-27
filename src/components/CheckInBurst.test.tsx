import { render, screen, act } from "@testing-library/react";
import { CheckInBurst } from "./CheckInBurst";

describe("CheckInBurst", () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("renders nothing when burstKey is 0", () => {
    render(<CheckInBurst points={5} burstKey={0} />);
    expect(screen.queryByTestId("checkin-burst")).not.toBeInTheDocument();
  });

  it("renders square particles and a points pop when burstKey is non-zero", () => {
    render(<CheckInBurst points={5} burstKey={1} />);
    expect(screen.getByTestId("checkin-burst")).toBeInTheDocument();
    expect(screen.getAllByTestId("burst-particle").length).toBeGreaterThan(0);
    expect(screen.getByTestId("points-pop")).toHaveTextContent("+5 pts");
  });

  it("re-triggers when burstKey changes", () => {
    const { rerender } = render(<CheckInBurst points={5} burstKey={1} />);
    act(() => {
      jest.advanceTimersByTime(700);
    });
    expect(screen.queryByTestId("checkin-burst")).not.toBeInTheDocument();

    rerender(<CheckInBurst points={5} burstKey={2} />);
    expect(screen.getByTestId("checkin-burst")).toBeInTheDocument();
  });

  it("clears itself after the burst duration", () => {
    render(<CheckInBurst points={5} burstKey={1} />);
    act(() => {
      jest.advanceTimersByTime(700);
    });
    expect(screen.queryByTestId("checkin-burst")).not.toBeInTheDocument();
  });
});
