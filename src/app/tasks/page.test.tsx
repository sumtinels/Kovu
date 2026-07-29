import { render, screen } from "@testing-library/react";
import TasksPage from "./page";

jest.mock("@/components/TaskList", () => ({
  TaskList: () => <div data-testid="task-list" />,
}));

describe("TasksPage", () => {
  it("renders the task list", () => {
    render(<TasksPage />);
    expect(screen.getByTestId("task-list")).toBeInTheDocument();
  });
});
