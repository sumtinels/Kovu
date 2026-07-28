import type { ButtonHTMLAttributes } from "react";

type PixelButtonVariant = "primary" | "success";

interface PixelButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: PixelButtonVariant;
}

export function PixelButton({ variant = "primary", className = "", ...rest }: PixelButtonProps) {
  const variantClass = variant === "success" ? "pixel-btn--success" : "";
  return <button {...rest} className={`pixel-btn ${variantClass} ${className}`.trim()} />;
}
