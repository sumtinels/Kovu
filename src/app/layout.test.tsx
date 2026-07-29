import { render } from "@testing-library/react";
import RootLayout from "./layout";

jest.mock("@/components/FirebaseAuthBootstrap", () => ({
  FirebaseAuthBootstrap: () => null,
}));
jest.mock("@/components/BottomNav", () => ({
  BottomNav: () => null,
}));
jest.mock("@/components/AppHeader", () => ({
  AppHeader: () => null,
}));
jest.mock("@serwist/turbopack/react", () => ({
  SerwistProvider: ({ children }: { children: React.ReactNode }) => children,
}));

describe("RootLayout", () => {
  it("applies the press-start-2p font variable class to the html element", () => {
    const { container } = render(
      <RootLayout>
        <div>content</div>
      </RootLayout>
    );
    const html = container.closest("html") ?? document.documentElement;
    expect(html.className).toMatch(/font-press-start-2p/);
  });
});
