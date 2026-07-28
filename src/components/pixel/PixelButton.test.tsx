import { render, screen, fireEvent } from "@testing-library/react";
import { PixelButton } from "./PixelButton";

describe("PixelButton", () => {
  it("renders its children and the base pixel-btn class", () => {
    render(<PixelButton>Check In</PixelButton>);
    const button = screen.getByRole("button", { name: "Check In" });
    expect(button).toHaveClass("pixel-btn");
  });

  it("applies the success variant class when variant is success", () => {
    render(<PixelButton variant="success">Done</PixelButton>);
    expect(screen.getByRole("button", { name: "Done" })).toHaveClass("pixel-btn--success");
  });

  it("calls onClick when clicked", () => {
    const onClick = jest.fn();
    render(<PixelButton onClick={onClick}>Tap</PixelButton>);
    fireEvent.click(screen.getByRole("button", { name: "Tap" }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});
