import { render, screen } from "@testing-library/react";
import { PixelRing } from "./PixelRing";

describe("PixelRing", () => {
  it("renders with a data-ratio attribute reflecting the given ratio", () => {
    render(<PixelRing ratio={0.5} />);
    expect(screen.getByTestId("pixel-ring")).toHaveAttribute("data-ratio", "0.5");
  });

  it("clamps ratios above 1 down to 1", () => {
    render(<PixelRing ratio={1.5} />);
    expect(screen.getByTestId("pixel-ring")).toHaveAttribute("data-ratio", "1");
  });

  it("clamps negative ratios up to 0", () => {
    render(<PixelRing ratio={-0.2} />);
    expect(screen.getByTestId("pixel-ring")).toHaveAttribute("data-ratio", "0");
  });

  it("renders an optional center label", () => {
    render(<PixelRing ratio={1} label="2/2" />);
    expect(screen.getByText("2/2")).toBeInTheDocument();
  });
});
