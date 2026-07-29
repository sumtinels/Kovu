import { render, screen, fireEvent } from "@testing-library/react";
import { MascotSprite } from "./MascotSprite";
import { LEVEL_UP_SPRITE_SHEETS } from "./mascotSpriteSheets";

describe("MascotSprite", () => {
  it("renders with the stage and mood reflected in data attributes", () => {
    render(<MascotSprite stage="cub" mood="energetic" />);
    const sprite = screen.getByTestId("mascot-sprite");
    expect(sprite).toHaveAttribute("data-stage", "cub");
    expect(sprite).toHaveAttribute("data-mood", "energetic");
  });

  it("shows the mascot emoji", () => {
    render(<MascotSprite stage="young_lion" mood="sleepy" />);
    expect(screen.getByTestId("mascot-sprite")).toHaveTextContent("🦁");
  });

  it("does not play a pop animation by default", () => {
    render(<MascotSprite stage="cub" mood="content" />);
    expect(screen.getByTestId("mascot-sprite")).not.toHaveClass("mascot-pop");
  });

  it("plays a one-shot pop animation when reacting is true", () => {
    render(<MascotSprite stage="cub" mood="content" reacting />);
    expect(screen.getByTestId("mascot-sprite")).toHaveClass("mascot-pop");
  });

  it("plays a one-shot pop animation when a levelUpSheet is provided", () => {
    render(
      <MascotSprite stage="young_lion" mood="content" levelUpSheet={LEVEL_UP_SPRITE_SHEETS.young_lion} />,
    );
    expect(screen.getByTestId("mascot-sprite")).toHaveClass("mascot-pop");
  });

  it("calls onTap when clicked", () => {
    const onTap = jest.fn();
    render(<MascotSprite stage="cub" mood="content" onTap={onTap} />);
    fireEvent.click(screen.getByTestId("mascot-sprite"));
    expect(onTap).toHaveBeenCalledTimes(1);
  });
});
