import { render, screen, fireEvent } from "@testing-library/react";
import { AddHabitForm } from "./AddHabitForm";

describe("AddHabitForm", () => {
  it("submits a habit with the entered name, default icon, category, kind, and point value", () => {
    const onSubmit = jest.fn();
    render(<AddHabitForm onSubmit={onSubmit} />);

    fireEvent.change(screen.getByLabelText("Habit name"), { target: { value: "Drink water" } });
    fireEvent.click(screen.getByRole("button", { name: /add habit/i }));

    expect(onSubmit).toHaveBeenCalledWith({
      categoryId: "health",
      questId: null,
      name: "Drink water",
      icon: "💧",
      kind: "positive",
      pointValue: 10,
      reminderTime: null,
    });
  });

  it("submits the selected icon, category, and avoidance kind", () => {
    const onSubmit = jest.fn();
    render(<AddHabitForm onSubmit={onSubmit} />);

    fireEvent.change(screen.getByLabelText("Habit name"), { target: { value: "Skip late snacks" } });
    fireEvent.click(screen.getByLabelText("Icon 🌱"));
    fireEvent.change(screen.getByLabelText("Category"), { target: { value: "hygiene" } });
    fireEvent.click(screen.getByLabelText("Avoidance"));
    fireEvent.change(screen.getByLabelText("Point value"), { target: { value: "20" } });
    fireEvent.click(screen.getByRole("button", { name: /add habit/i }));

    expect(onSubmit).toHaveBeenCalledWith({
      categoryId: "hygiene",
      questId: null,
      name: "Skip late snacks",
      icon: "🌱",
      kind: "avoidance",
      pointValue: 20,
      reminderTime: null,
    });
  });

  it("shows an error and does not submit when the name is empty", () => {
    const onSubmit = jest.fn();
    render(<AddHabitForm onSubmit={onSubmit} />);

    fireEvent.click(screen.getByRole("button", { name: /add habit/i }));

    expect(screen.getByRole("alert")).toHaveTextContent(/name/i);
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("submits the selected quest", () => {
    const onSubmit = jest.fn();
    render(<AddHabitForm onSubmit={onSubmit} />);

    fireEvent.change(screen.getByLabelText("Habit name"), { target: { value: "Drink water" } });
    fireEvent.change(screen.getByLabelText("Quest"), { target: { value: "morning_ritual" } });
    fireEvent.click(screen.getByRole("button", { name: /add habit/i }));

    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({ questId: "morning_ritual" })
    );
  });
});
