import type { HTMLAttributes } from "react";

export function PixelCard({ className = "", ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div {...rest} className={`pixel-card pixel-border ${className}`.trim()} />;
}
