import { render, screen, fireEvent } from "@testing-library/react";
import { PawCheckButton } from "./PawCheckButton";

describe("PawCheckButton", () => {
  it("calls onCheckIn when unchecked and clicked", () => {
    const onCheckIn = jest.fn();
    render(<PawCheckButton checked={false} pointValue={5} onCheckIn={onCheckIn} onCheckOut={() => {}} />);
    fireEvent.click(screen.getByRole("button"));
    expect(onCheckIn).toHaveBeenCalledTimes(1);
  });

  it("calls onCheckOut when checked and clicked", () => {
    const onCheckOut = jest.fn();
    render(<PawCheckButton checked pointValue={5} onCheckIn={() => {}} onCheckOut={onCheckOut} />);
    fireEvent.click(screen.getByRole("button"));
    expect(onCheckOut).toHaveBeenCalledTimes(1);
  });

  it("shows a CheckInBurst with the button's point value after checking in", () => {
    render(<PawCheckButton checked={false} pointValue={7} onCheckIn={() => {}} onCheckOut={() => {}} />);
    fireEvent.click(screen.getByRole("button"));
    expect(screen.getByTestId("points-pop")).toHaveTextContent("+7 pts");
  });
});
