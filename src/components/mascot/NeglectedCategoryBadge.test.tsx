import { render, screen } from "@testing-library/react";
import { NeglectedCategoryBadge } from "./NeglectedCategoryBadge";
import { CATEGORY_COLORS, dimCategoryColor } from "@/lib/design/categoryColors";

describe("NeglectedCategoryBadge", () => {
  it("renders nothing when categoryId is null", () => {
    render(<NeglectedCategoryBadge categoryId={null} />);
    expect(screen.queryByTestId("neglected-category-badge")).not.toBeInTheDocument();
  });

  it("renders a badge with an informational aria-label naming the category", () => {
    render(<NeglectedCategoryBadge categoryId="spirituality" />);
    const badge = screen.getByTestId("neglected-category-badge");
    expect(badge).toHaveAttribute("aria-label", "Spirituality could use some attention.");
    expect(badge.textContent).toBe("");
  });

  it("tints the badge with the dimmed category color", () => {
    render(<NeglectedCategoryBadge categoryId="learning" />);
    const badge = screen.getByTestId("neglected-category-badge");
    const dot = badge.querySelector("rect");
    expect(dot).toHaveAttribute("fill", dimCategoryColor(CATEGORY_COLORS.learning));
  });

  it("exposes the category via a data attribute", () => {
    render(<NeglectedCategoryBadge categoryId="hygiene" />);
    expect(screen.getByTestId("neglected-category-badge")).toHaveAttribute("data-category", "hygiene");
  });
});
