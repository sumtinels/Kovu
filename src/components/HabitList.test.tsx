import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { HabitList } from "./HabitList";
import { createHabit } from "@/lib/firestore/habits";

jest.mock("@/lib/firebase/client", () => ({ getFirestoreClient: jest.fn() }));
jest.mock("@/lib/firebase/ensureAnonymousAuth", () => ({
  ensureAnonymousAuth: jest.fn().mockResolvedValue(undefined),
}));
jest.mock("firebase/firestore", () => ({
  collection: jest.fn(),
  query: jest.fn(),
  where: jest.fn(),
  getDocs: jest.fn().mockResolvedValue({ docs: [] }),
}));
jest.mock("@/lib/firestore/checkInFlow", () => ({
  performCheckIn: jest.fn().mockResolvedValue(undefined),
  performCheckOut: jest.fn().mockResolvedValue(undefined),
}));
jest.mock("@/lib/firestore/habits", () => ({
  createHabit: jest.fn().mockResolvedValue(undefined),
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

describe("HabitList", () => {
  it("shows the add-habit form above the list", () => {
    render(<HabitList />);
    expect(screen.getByText("submit-habit-form")).toBeInTheDocument();
  });

  it("calls createHabit when a habit is submitted from the form", async () => {
    render(<HabitList />);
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
