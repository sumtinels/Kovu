import { useEffect, useState } from "react";

const TALLY_DURATION_MS = 900;
const TALLY_STEP_MS = 40;

// Counts up to `target` over TALLY_DURATION_MS when `animate` is true (the
// level-up celebration beat). When `animate` is false, `target` is returned
// directly — no interval, no extra render.
export function usePointsTally(target: number, animate: boolean): number {
  const [tally, setTally] = useState(0);

  useEffect(() => {
    if (!animate) return;

    const steps = Math.max(1, Math.round(TALLY_DURATION_MS / TALLY_STEP_MS));
    const increment = target / steps;
    let current = 0;
    let stepsTaken = 0;

    const intervalId = window.setInterval(() => {
      stepsTaken += 1;
      current = stepsTaken >= steps ? target : current + increment;
      setTally(Math.round(current));
      if (stepsTaken >= steps) window.clearInterval(intervalId);
    }, TALLY_STEP_MS);

    return () => window.clearInterval(intervalId);
  }, [target, animate]);

  return animate ? tally : target;
}
