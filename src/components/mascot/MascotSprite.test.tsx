import { render, screen, fireEvent } from "@testing-library/react";
import { MascotSprite } from "./MascotSprite";

describe("MascotSprite", () => {
  it("renders an svg with the stage and mood reflected in data attributes", () => {
    render(<MascotSprite stage="cub" mood="energetic" />);
    const svg = screen.getByTestId("mascot-sprite");
    expect(svg).toHaveAttribute("data-stage", "cub");
    expect(svg).toHaveAttribute("data-mood", "energetic");
  });

  it("applies the mood-specific animation class", () => {
    render(<MascotSprite stage="young_lion" mood="sleepy" />);
    expect(screen.getByTestId("mascot-sprite")).toHaveClass("mascot-anim-sleepy");
  });

  it("calls onTap when clicked", () => {
    const onTap = jest.fn();
    render(<MascotSprite stage="cub" mood="content" onTap={onTap} />);
    fireEvent.click(screen.getByTestId("mascot-sprite"));
    expect(onTap).toHaveBeenCalledTimes(1);
  });

  it("renders more pixels for the maned_adult stage than the cub stage", () => {
    const { unmount } = render(<MascotSprite stage="cub" mood="content" />);
    const cubPixelCount = screen.getByTestId("mascot-sprite").querySelectorAll("rect").length;
    unmount();
    render(<MascotSprite stage="maned_adult" mood="content" />);
    const adultPixelCount = screen.getByTestId("mascot-sprite").querySelectorAll("rect").length;
    expect(adultPixelCount).toBeGreaterThan(cubPixelCount);
  });
});
