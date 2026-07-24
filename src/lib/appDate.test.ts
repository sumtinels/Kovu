import { getCurrentAppDate } from "./appDate";

describe("getCurrentAppDate", () => {
  it("returns the calendar date as-is once past the 3am cutoff", () => {
    expect(getCurrentAppDate(new Date(2026, 6, 24, 9, 0))).toBe("2026-07-24");
    expect(getCurrentAppDate(new Date(2026, 6, 24, 3, 0))).toBe("2026-07-24");
  });

  it("rolls back to the previous calendar date before the 3am cutoff", () => {
    expect(getCurrentAppDate(new Date(2026, 6, 24, 1, 30))).toBe("2026-07-23");
    expect(getCurrentAppDate(new Date(2026, 6, 24, 0, 0))).toBe("2026-07-23");
  });

  it("handles a month boundary correctly", () => {
    expect(getCurrentAppDate(new Date(2026, 6, 1, 2, 0))).toBe("2026-06-30");
  });
});
