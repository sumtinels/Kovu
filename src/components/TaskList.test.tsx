import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { TaskList } from "./TaskList";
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
jest.mock("./AddTaskForm", () => ({
  AddTaskForm: ({ onSubmit }: { onSubmit: (input: unknown) => void }) => (
    <button onClick={() => onSubmit({ categoryId: "projects", name: "New task" })}>
      submit-task-form
    </button>
  ),
}));

describe("TaskList", () => {
  it("shows the task form", () => {
    render(<TaskList />);
    expect(screen.getByText("submit-task-form")).toBeInTheDocument();
  });

  it("calls createTaskItem when a task is submitted", async () => {
    render(<TaskList />);
    fireEvent.click(screen.getByText("submit-task-form"));
    await waitFor(() =>
      expect(createTaskItem).toHaveBeenCalledWith({ categoryId: "projects", name: "New task" })
    );
  });
});
