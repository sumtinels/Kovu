/**
 * @jest-environment node
 *
 * Firestore's client SDK uses @grpc/grpc-js under the hood, which needs
 * real Node globals (e.g. setImmediate) that jsdom (the project's default
 * test environment) does not provide. Run this suite in the Node
 * environment instead.
 */
import { createTaskItem, toggleTaskDone } from "./tasks";
import { getUserProgress } from "./userProgress";
import { computeBonusPoints } from "@/lib/gamification/bonusTasks";
import { resetEmulatorProject } from "./testUtils/emulator";

describe("tasks Firestore module", () => {
  beforeAll(async () => {
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID = "demo-kovu-tasks";
    process.env.FIRESTORE_EMULATOR_HOST = "localhost:8088";
    await resetEmulatorProject("demo-kovu-tasks");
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

  it("creates a bonus task with a computed bonusPoints value", async () => {
    const createdBefore = Date.now();
    const deadline = new Date(createdBefore + 3 * 24 * 60 * 60 * 1000).toISOString();
    const task = await createTaskItem({
      categoryId: "projects",
      name: "Master the single",
      bonus: true,
      difficulty: "medium",
      deadline,
    });
    expect(task.bonus).toBe(true);
    expect(task.difficulty).toBe("medium");
    expect(task.deadline).toBe(deadline);
    expect(task.bonusPoints).toBe(computeBonusPoints("medium", task.createdAt, deadline));
    expect(task.bonusPointsAwarded).toBe(false);
  });

  it("throws when creating a bonus task without a category", async () => {
    await expect(
      createTaskItem({
        categoryId: null,
        name: "Uncategorized bonus",
        bonus: true,
        difficulty: "small",
        deadline: new Date().toISOString(),
      })
    ).rejects.toThrow(/category/i);
  });

  it("throws when creating a bonus task without difficulty or deadline", async () => {
    await expect(
      createTaskItem({ categoryId: "projects", name: "Missing fields", bonus: true })
    ).rejects.toThrow();
  });

  it("awards bonus points when completing a bonus task before its deadline", async () => {
    const before = await getUserProgress();
    const deadline = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
    const task = await createTaskItem({
      categoryId: "projects",
      name: "Finish the mix",
      bonus: true,
      difficulty: "small",
      deadline,
    });

    const completed = await toggleTaskDone(task.id, true);
    expect(completed.bonusPointsAwarded).toBe(true);

    const after = await getUserProgress();
    expect(after.totalPoints).toBe(before.totalPoints + task.bonusPoints!);
    expect(after.pointsByCategory.projects).toBe(before.pointsByCategory.projects + task.bonusPoints!);
  });

  it("does not award points when completing a bonus task after its deadline", async () => {
    const before = await getUserProgress();
    // Deadline already in the past relative to "now" at completion time.
    const task = await createTaskItem({
      categoryId: "projects",
      name: "Missed the window",
      bonus: true,
      difficulty: "small",
      deadline: "2020-01-01T00:00:00.000Z",
    });

    const completed = await toggleTaskDone(task.id, true);
    expect(completed.bonusPointsAwarded).toBe(false);

    const after = await getUserProgress();
    expect(after.totalPoints).toBe(before.totalPoints);
  });

  it("reverses bonus points when un-completing a bonus task that had been awarded", async () => {
    const before = await getUserProgress();
    const deadline = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
    const task = await createTaskItem({
      categoryId: "health",
      name: "Hit the gym 3x",
      bonus: true,
      difficulty: "small",
      deadline,
    });

    await toggleTaskDone(task.id, true);
    const uncompleted = await toggleTaskDone(task.id, false);
    expect(uncompleted.bonusPointsAwarded).toBe(false);

    const after = await getUserProgress();
    expect(after.totalPoints).toBe(before.totalPoints);
    expect(after.pointsByCategory.health).toBe(before.pointsByCategory.health);
  });
});
