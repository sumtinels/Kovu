import { render, screen, fireEvent } from "@testing-library/react";
import { MascotSprite } from "./MascotSprite";
import { MASCOT_SPRITE_SHEETS } from "./mascotSpriteSheets";

describe("MascotSprite", () => {
  it("renders with the stage and mood reflected in data attributes", () => {
    render(<MascotSprite stage="cub" mood="energetic" />);
    const sprite = screen.getByTestId("mascot-sprite");
    expect(sprite).toHaveAttribute("data-stage", "cub");
    expect(sprite).toHaveAttribute("data-mood", "energetic");
  });

  it("uses the idle sprite sheet for the given stage/mood by default", () => {
    render(<MascotSprite stage="young_lion" mood="sleepy" />);
    const sprite = screen.getByTestId("mascot-sprite");
    expect(sprite).toHaveStyle({
      backgroundImage: `url(${MASCOT_SPRITE_SHEETS.young_lion.sleepy.idle.src})`,
    });
  });

  it("switches to the reaction sprite sheet when reacting is true", () => {
    render(<MascotSprite stage="cub" mood="content" reacting />);
    const sprite = screen.getByTestId("mascot-sprite");
    expect(sprite).toHaveStyle({
      backgroundImage: `url(${MASCOT_SPRITE_SHEETS.cub.content.reaction.src})`,
    });
  });

  it("applies pixelated image rendering", () => {
    render(<MascotSprite stage="cub" mood="content" />);
    expect(screen.getByTestId("mascot-sprite")).toHaveStyle({ imageRendering: "pixelated" });
  });

  it("calls onTap when clicked", () => {
    const onTap = jest.fn();
    render(<MascotSprite stage="cub" mood="content" onTap={onTap} />);
    fireEvent.click(screen.getByTestId("mascot-sprite"));
    expect(onTap).toHaveBeenCalledTimes(1);
  });
});
