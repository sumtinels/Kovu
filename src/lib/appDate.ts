// Kovu's "day" for check-in/streak purposes rolls over at DAY_START_HOUR
// local time, not midnight — so something logged at 1am still counts
// against the day that's ending, and the check-in buttons only reset once
// you're actually into the next day.
const DAY_START_HOUR = 3;

export function getCurrentAppDate(now: Date = new Date()): string {
  const effective = new Date(now);
  if (now.getHours() < DAY_START_HOUR) {
    effective.setDate(effective.getDate() - 1);
  }
  const year = effective.getFullYear();
  const month = String(effective.getMonth() + 1).padStart(2, "0");
  const day = String(effective.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}
