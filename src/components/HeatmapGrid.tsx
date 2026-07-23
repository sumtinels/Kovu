"use client";

import CalendarHeatmap from "react-calendar-heatmap";
import "react-calendar-heatmap/dist/styles.css";
import type { HabitCheckIn } from "@/lib/types";

interface HeatmapGridProps {
  checkIns: HabitCheckIn[];
  startDate: Date;
  endDate: Date;
}

export function HeatmapGrid({ checkIns, startDate, endDate }: HeatmapGridProps) {
  const countByDate: Record<string, number> = {};
  checkIns.forEach((c) => {
    if (!c.completed) return;
    countByDate[c.date] = (countByDate[c.date] ?? 0) + 1;
  });

  const values = Object.entries(countByDate).map(([date, count]) => ({ date, count }));

  return (
    <CalendarHeatmap
      startDate={startDate}
      endDate={endDate}
      values={values}
      classForValue={(value) => {
        if (!value || !value.count) return "color-empty";
        if (value.count >= 4) return "color-scale-4";
        return `color-scale-${value.count}`;
      }}
    />
  );
}
