import { render, screen } from "@testing-library/react";
import { PixelCard } from "./PixelCard";

describe("PixelCard", () => {
  it("renders children inside a pixel-bordered panel", () => {
    render(
      <PixelCard>
        <p>Morning Pages</p>
      </PixelCard>
    );
    expect(screen.getByText("Morning Pages")).toBeInTheDocument();
  });

  it("applies the pixel-card class", () => {
    render(<PixelCard data-testid="card">content</PixelCard>);
    expect(screen.getByTestId("card")).toHaveClass("pixel-card");
  });
});
