/**
 * @jest-environment node
 *
 * Firestore's client SDK uses @grpc/grpc-js under the hood, which needs
 * real Node globals (e.g. setImmediate) that jsdom (the project's default
 * test environment) does not provide. Run this suite in the Node
 * environment instead.
 */
import { getUserProgress, saveUserProgress } from "./userProgress";

describe("UserProgress persistence", () => {
  beforeAll(() => {
    process.env.FIRESTORE_EMULATOR_HOST = "localhost:8080";
  });

  it("returns a zeroed default when no progress doc exists yet", async () => {
    const progress = await getUserProgress();
    expect(progress.totalPoints).toBe(0);
    expect(progress.streakFreezes).toBe(0);
    expect(progress.pointsByCategory.health).toBe(0);
  });

  it("persists and reloads updated progress", async () => {
    const progress = await getUserProgress();
    progress.totalPoints = 42;
    progress.streakFreezes = 2;
    await saveUserProgress(progress);

    const reloaded = await getUserProgress();
    expect(reloaded.totalPoints).toBe(42);
    expect(reloaded.streakFreezes).toBe(2);
  });
});
