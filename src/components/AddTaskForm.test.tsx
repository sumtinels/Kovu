import { render, screen, fireEvent } from "@testing-library/react";
import { AddTaskForm } from "./AddTaskForm";

describe("AddTaskForm", () => {
  it("submits a plain task with the entered name and category", () => {
    const onSubmit = jest.fn();
    render(<AddTaskForm onSubmit={onSubmit} />);

    fireEvent.change(screen.getByLabelText("Task name"), { target: { value: "Buy strings" } });
    fireEvent.change(screen.getByLabelText("Category"), { target: { value: "projects" } });
    fireEvent.click(screen.getByRole("button", { name: /add task/i }));

    expect(onSubmit).toHaveBeenCalledWith({ categoryId: "projects", name: "Buy strings" });
  });

  it("shows an error and does not submit when bonus is checked without a category", () => {
    const onSubmit = jest.fn();
    render(<AddTaskForm onSubmit={onSubmit} />);

    fireEvent.change(screen.getByLabelText("Task name"), { target: { value: "Mix the track" } });
    fireEvent.click(screen.getByLabelText(/bonus task/i));
    fireEvent.change(screen.getByLabelText("Deadline"), {
      target: { value: "2026-08-01T12:00" },
    });
    fireEvent.click(screen.getByRole("button", { name: /add task/i }));

    expect(screen.getByRole("alert")).toHaveTextContent(/category/i);
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("submits a bonus task with difficulty and deadline when valid", () => {
    const onSubmit = jest.fn();
    render(<AddTaskForm onSubmit={onSubmit} />);

    fireEvent.change(screen.getByLabelText("Task name"), { target: { value: "Master the single" } });
    fireEvent.change(screen.getByLabelText("Category"), { target: { value: "projects" } });
    fireEvent.click(screen.getByLabelText(/bonus task/i));
    fireEvent.change(screen.getByLabelText("Difficulty"), { target: { value: "large" } });
    fireEvent.change(screen.getByLabelText("Deadline"), {
      target: { value: "2026-08-01T12:00" },
    });
    fireEvent.click(screen.getByRole("button", { name: /add task/i }));

    expect(onSubmit).toHaveBeenCalledWith({
      categoryId: "projects",
      name: "Master the single",
      bonus: true,
      difficulty: "large",
      deadline: new Date("2026-08-01T12:00").toISOString(),
    });
  });
});
