import { render, screen, fireEvent } from "@testing-library/react";
import { PixelCheckbox } from "./PixelCheckbox";

describe("PixelCheckbox", () => {
  it("renders the label and reflects checked state via aria-checked", () => {
    render(<PixelCheckbox checked={false} onChange={() => {}} label="Book dentist" />);
    expect(screen.getByText("Book dentist")).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: "Book dentist" })).toHaveAttribute("aria-checked", "false");
  });

  it("calls onChange when clicked", () => {
    const onChange = jest.fn();
    render(<PixelCheckbox checked={false} onChange={onChange} label="Renew passport" />);
    fireEvent.click(screen.getByRole("checkbox"));
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it("calls onChange on Enter/Space keypress", () => {
    const onChange = jest.fn();
    render(<PixelCheckbox checked={false} onChange={onChange} label="Task" />);
    fireEvent.keyDown(screen.getByRole("checkbox"), { key: "Enter" });
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it("strikes through the label when checked", () => {
    render(<PixelCheckbox checked label="Done task" onChange={() => {}} />);
    expect(screen.getByText("Done task")).toHaveClass("pixel-checkbox-label--done");
  });
});
