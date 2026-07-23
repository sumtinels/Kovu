/**
 * @jest-environment node
 *
 * Firestore's client SDK uses @grpc/grpc-js under the hood, which needs
 * real Node globals (e.g. setImmediate) that jsdom (the project's default
 * test environment) does not provide. Run this suite in the Node
 * environment instead.
 */
import { createTaskItem, toggleTaskDone } from "./tasks";

describe("tasks Firestore module", () => {
  beforeAll(() => {
    process.env.FIRESTORE_EMULATOR_HOST = "localhost:8080";
  });

  it("creates a task item that starts undone", async () => {
    const task = await createTaskItem({ categoryId: "projects", name: "Publish the EP" });
    expect(task.done).toBe(false);
    expect(task.id).toBeTruthy();
  });

  it("toggles a task item to done", async () => {
    const task = await createTaskItem({ categoryId: "career_outreach", name: "Send outreach email" });
    const updated = await toggleTaskDone(task.id, true);
    expect(updated.done).toBe(true);
  });
});
