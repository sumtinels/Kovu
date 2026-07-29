import { render, screen } from "@testing-library/react";
import SettingsPage from "./page";

describe("SettingsPage", () => {
  it("renders the settings heading", () => {
    render(<SettingsPage />);
    expect(screen.getByText("Settings")).toBeInTheDocument();
  });
});
