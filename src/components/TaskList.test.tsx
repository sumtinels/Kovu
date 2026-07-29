import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { TaskList } from "./TaskList";
import { createHabit } from "@/lib/firestore/habits";
import { createTaskItem } from "@/lib/firestore/tasks";

jest.mock("@/lib/firebase/client", () => ({ getFirestoreClient: jest.fn() }));
jest.mock("@/lib/firebase/ensureAnonymousAuth", () => ({
  ensureAnonymousAuth: jest.fn().mockResolvedValue(undefined),
}));
jest.mock("firebase/firestore", () => ({
  collection: jest.fn(),
  getDocs: jest.fn().mockResolvedValue({ docs: [] }),
}));
jest.mock("@/lib/firestore/tasks", () => ({
  createTaskItem: jest.fn().mockResolvedValue(undefined),
  toggleTaskDone: jest.fn().mockResolvedValue(undefined),
}));
jest.mock("@/lib/firestore/habits", () => ({
  createHabit: jest.fn().mockResolvedValue(undefined),
}));
jest.mock("./AddTaskForm", () => ({
  AddTaskForm: ({ onSubmit }: { onSubmit: (input: unknown) => void }) => (
    <button onClick={() => onSubmit({ categoryId: "projects", name: "New task" })}>
      submit-task-form
    </button>
  ),
}));
jest.mock("./AddHabitForm", () => ({
  AddHabitForm: ({ onSubmit }: { onSubmit: (input: unknown) => void }) => (
    <button
      onClick={() =>
        onSubmit({
          categoryId: "health",
          name: "New habit",
          icon: "💧",
          kind: "positive",
          pointValue: 10,
          reminderTime: null,
        })
      }
    >
      submit-habit-form
    </button>
  ),
}));

describe("TaskList", () => {
  it("shows the task form by default", () => {
    render(<TaskList />);
    expect(screen.getByText("submit-task-form")).toBeInTheDocument();
    expect(screen.queryByText("submit-habit-form")).not.toBeInTheDocument();
  });

  it("switches to the habit form when the Habit toggle is clicked", () => {
    render(<TaskList />);
    fireEvent.click(screen.getByRole("button", { name: "Habit" }));
    expect(screen.getByText("submit-habit-form")).toBeInTheDocument();
    expect(screen.queryByText("submit-task-form")).not.toBeInTheDocument();
  });

  it("switches back to the task form when the Task toggle is clicked", () => {
    render(<TaskList />);
    fireEvent.click(screen.getByRole("button", { name: "Habit" }));
    fireEvent.click(screen.getByRole("button", { name: "Task" }));
    expect(screen.getByText("submit-task-form")).toBeInTheDocument();
  });

  it("calls createTaskItem when a task is submitted from the task form", async () => {
    render(<TaskList />);
    fireEvent.click(screen.getByText("submit-task-form"));
    await waitFor(() =>
      expect(createTaskItem).toHaveBeenCalledWith({ categoryId: "projects", name: "New task" })
    );
  });

  it("calls createHabit when a habit is submitted from the habit form", async () => {
    render(<TaskList />);
    fireEvent.click(screen.getByRole("button", { name: "Habit" }));
    fireEvent.click(screen.getByText("submit-habit-form"));
    await waitFor(() =>
      expect(createHabit).toHaveBeenCalledWith({
        categoryId: "health",
        name: "New habit",
        icon: "💧",
        kind: "positive",
        pointValue: 10,
        reminderTime: null,
      })
    );
  });
});
