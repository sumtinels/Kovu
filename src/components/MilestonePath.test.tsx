import { render, screen } from "@testing-library/react";
import { MilestonePath } from "./MilestonePath";

describe("MilestonePath", () => {
  it("renders the milestone name and streak progress", () => {
    render(<MilestonePath name="100 days meditating" currentStreak={42} targetStreak={100} />);
    expect(screen.getByText("100 days meditating")).toBeInTheDocument();
    expect(screen.getByText("42 / 100")).toBeInTheDocument();
  });

  it("renders 10 trail tiles with checkpoints every 5th tile", () => {
    render(<MilestonePath name="Trail test" currentStreak={0} targetStreak={10} />);
    const tiles = screen.getAllByTestId("trail-tile");
    expect(tiles).toHaveLength(10);
    expect(tiles[4]).toHaveAttribute("data-tile-kind", "checkpoint");
    expect(tiles[9]).toHaveAttribute("data-tile-kind", "flag");
    expect(tiles[0]).toHaveAttribute("data-tile-kind", "grass");
  });

  it("places the paw marker at the tile matching current progress", () => {
    render(<MilestonePath name="Halfway" currentStreak={5} targetStreak={10} />);
    const marker = screen.getByTestId("trail-marker");
    expect(marker).toHaveAttribute("data-position", "5");
  });

  it("caps the marker position at the final tile when streak overshoots the target", () => {
    render(<MilestonePath name="Overshoot" currentStreak={20} targetStreak={10} />);
    expect(screen.getByTestId("trail-marker")).toHaveAttribute("data-position", "10");
  });
});
