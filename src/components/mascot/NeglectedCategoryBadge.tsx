import type { CategoryId } from "@/lib/types";
import { CATEGORY_SEED } from "@/lib/seed/categories";
import { CATEGORY_COLORS, dimCategoryColor } from "@/lib/design/categoryColors";

const BADGE_DOTS: { x: number; y: number }[] = [
  { x: 2, y: 0 },
  { x: 1, y: 1 },
  { x: 3, y: 1 },
  { x: 2, y: 2 },
];

interface NeglectedCategoryBadgeProps {
  categoryId: CategoryId | null;
  size?: number;
}

export function NeglectedCategoryBadge({ categoryId, size = 14 }: NeglectedCategoryBadgeProps) {
  if (categoryId === null) {
    return null;
  }

  const categoryName = CATEGORY_SEED.find((category) => category.id === categoryId)?.name ?? categoryId;
  const color = dimCategoryColor(CATEGORY_COLORS[categoryId]);

  return (
    <svg
      data-testid="neglected-category-badge"
      data-category={categoryId}
      role="img"
      aria-label={`${categoryName} could use some attention.`}
      className="neglected-category-badge"
      width={size}
      height={size}
      viewBox="0 0 5 4"
      shapeRendering="crispEdges"
    >
      {BADGE_DOTS.map((dot, i) => (
        <rect key={i} x={dot.x} y={dot.y} width={1} height={1} fill={color} />
      ))}
    </svg>
  );
}
