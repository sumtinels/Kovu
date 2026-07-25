import { render, screen, act } from "@testing-library/react";
import { BonusCountdown } from "./BonusCountdown";

describe("BonusCountdown", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date("2026-07-25T12:00:00.000Z"));
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("shows days and hours left for a far-future deadline", () => {
    render(<BonusCountdown deadline="2026-07-28T18:00:00.000Z" />);
    expect(screen.getByTestId("bonus-countdown")).toHaveTextContent("3d 6h left");
  });

  it("shows minutes left for a deadline under an hour away", () => {
    render(<BonusCountdown deadline="2026-07-25T12:45:00.000Z" />);
    expect(screen.getByTestId("bonus-countdown")).toHaveTextContent("45m left");
  });

  it("shows Expired once the deadline has passed", () => {
    render(<BonusCountdown deadline="2026-07-25T11:00:00.000Z" />);
    expect(screen.getByTestId("bonus-countdown")).toHaveTextContent("Expired");
  });

  it("updates live as time advances past the deadline", () => {
    render(<BonusCountdown deadline="2026-07-25T12:00:01.000Z" />);
    expect(screen.getByTestId("bonus-countdown")).toHaveTextContent("0m left");

    act(() => {
      jest.advanceTimersByTime(1000);
    });

    expect(screen.getByTestId("bonus-countdown")).toHaveTextContent("Expired");
  });
});
