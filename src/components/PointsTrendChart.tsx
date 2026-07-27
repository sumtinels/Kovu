"use client";

import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

export interface DailyPoints {
  date: string;
  points: number;
}

const PIXEL_TICK_STYLE = { fontFamily: "var(--font-pixel), monospace", fontSize: 9, fill: "#1a1224" };

export function PointsTrendChart({ data }: { data: DailyPoints[] }) {
  return (
    <ResponsiveContainer width="100%" height={240}>
      <LineChart data={data}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e0a548" />
        <XAxis dataKey="date" tick={PIXEL_TICK_STYLE} />
        <YAxis tick={PIXEL_TICK_STYLE} />
        <Tooltip
          contentStyle={{
            fontFamily: "var(--font-pixel), monospace",
            fontSize: 10,
            border: "3px solid #1a1224",
            boxShadow: "3px 3px 0 #1a1224",
            background: "#f4e8c8",
          }}
        />
        <Line type="monotone" dataKey="points" stroke="#c4652b" strokeWidth={3} dot={{ r: 3 }} />
      </LineChart>
    </ResponsiveContainer>
  );
}
