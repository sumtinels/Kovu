import { BOOST_MULTIPLIER, pickBoostedHabit } from "./dailyBoost";
import type { Habit } from "@/lib/types";

function habit(overrides: Partial<Habit> = {}): Habit {
  return {
    id: "h1",
    categoryId: "health",
    name: "Walk",
    icon: "🐾",
    kind: "positive",
    pointValue: 5,
    reminderTime: null,
    currentStreak: 0,
    longestStreak: 0,
    createdAt: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

// Deterministic PRNG (mulberry32) so weighting tests are reproducible
// instead of relying on real Math.random.
function seededRandom(seed: number): () => number {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

describe("BOOST_MULTIPLIER", () => {
  it("is 2x", () => {
    expect(BOOST_MULTIPLIER).toBe(2);
  });
});

describe("pickBoostedHabit", () => {
  it("throws for an empty habit list", () => {
    expect(() => pickBoostedHabit([])).toThrow();
  });

  it("picks the only habit when there is exactly one", () => {
    const h = habit({ id: "only" });
    expect(pickBoostedHabit([h])).toBe("only");
  });

  it("picks the lowest-weighted-roll habit deterministically given an injected random function", () => {
    // habitA: streak 0 -> weight 1; habitB: streak 9 -> weight 0.1; total 1.1
    const habitA = habit({ id: "a", currentStreak: 0 });
    const habitB = habit({ id: "b", currentStreak: 9 });

    // random() = 0 lands in habitA's slice (rolls 0 <= weightA).
    expect(pickBoostedHabit([habitA, habitB], () => 0)).toBe("a");
    // random() near 1 lands past habitA's slice, into habitB's.
    expect(pickBoostedHabit([habitA, habitB], () => 0.999999)).toBe("b");
  });

  it("weights selection toward lower-streak (more neglected) habits over many trials", () => {
    const neglected = habit({ id: "neglected", currentStreak: 0 }); // weight 1
    const consistent = habit({ id: "consistent", currentStreak: 9 }); // weight 0.1
    const random = seededRandom(42);

    let neglectedCount = 0;
    const trials = 2000;
    for (let i = 0; i < trials; i++) {
      if (pickBoostedHabit([neglected, consistent], random) === "neglected") neglectedCount++;
    }

    // Expected ratio ~ 1 / 1.1 ≈ 0.909; allow a wide but meaningful tolerance.
    const ratio = neglectedCount / trials;
    expect(ratio).toBeGreaterThan(0.8);
    expect(ratio).toBeLessThan(0.98);
  });
});
