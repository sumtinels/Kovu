"use client";

import { useEffect, useState } from "react";

interface BonusCountdownProps {
  deadline: string; // ISO datetime
  now?: () => number; // injectable clock for testing; defaults to Date.now
}

function formatRemaining(ms: number): string {
  if (ms <= 0) return "Expired";
  const totalMinutes = Math.floor(ms / 60000);
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const minutes = totalMinutes % 60;
  if (days > 0) return `${days}d ${hours}h left`;
  if (hours > 0) return `${hours}h ${minutes}m left`;
  return `${minutes}m left`;
}

export function BonusCountdown({ deadline, now = Date.now }: BonusCountdownProps) {
  const [remainingMs, setRemainingMs] = useState(() => new Date(deadline).getTime() - now());

  useEffect(() => {
    const interval = setInterval(() => {
      setRemainingMs(new Date(deadline).getTime() - now());
    }, 1000);
    return () => clearInterval(interval);
  }, [deadline, now]);

  return <span data-testid="bonus-countdown">{formatRemaining(remainingMs)}</span>;
}
