import { render, screen } from "@testing-library/react";
import { BottomNav } from "./BottomNav";

const mockUsePathname = jest.fn();
jest.mock("next/navigation", () => ({
  usePathname: () => mockUsePathname(),
}));
jest.mock("next/link", () => {
  return function MockLink({
    href,
    children,
    ...props
  }: React.ComponentProps<"a"> & { href: string }) {
    return (
      <a href={href} {...props}>
        {children}
      </a>
    );
  };
});

describe("BottomNav", () => {
  it("renders all seven tabs with correct hrefs", () => {
    mockUsePathname.mockReturnValue("/");
    render(<BottomNav />);
    expect(screen.getByRole("link", { name: /home/i })).toHaveAttribute("href", "/");
    expect(screen.getByRole("link", { name: /habits/i })).toHaveAttribute("href", "/habits");
    expect(screen.getByRole("link", { name: /progress/i })).toHaveAttribute("href", "/progress");
    expect(screen.getByRole("link", { name: /dashboard/i })).toHaveAttribute("href", "/dashboard");
    expect(screen.getByRole("link", { name: /kovu/i })).toHaveAttribute("href", "/kovu");
    expect(screen.getByRole("link", { name: /profile/i })).toHaveAttribute("href", "/profile");
    expect(screen.getByRole("link", { name: /settings/i })).toHaveAttribute("href", "/settings");
  });

  it("marks the tab matching the current pathname as the active page", () => {
    mockUsePathname.mockReturnValue("/dashboard");
    render(<BottomNav />);
    expect(screen.getByRole("link", { name: /dashboard/i })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: /home/i })).not.toHaveAttribute("aria-current");
  });
});
