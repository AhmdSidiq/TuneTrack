"use client";

import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

const data = [
  { month: "Jan", hours: 18 },
  { month: "Feb", hours: 25 },
  { month: "Mar", hours: 21 },
  { month: "Apr", hours: 32 },
  { month: "May", hours: 28 },
  { month: "Jun", hours: 41 },
  { month: "Jul", hours: 35 },
  { month: "Aug", hours: 47 },
  { month: "Sep", hours: 52 },
];

export default function ListeningChart() {
  return (
    <div className="h-[320px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data}>
          <defs>
            <linearGradient id="listeningGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#22c55e" stopOpacity={0.35} />
              <stop offset="100%" stopColor="#22c55e" stopOpacity={0} />
            </linearGradient>
          </defs>

          <CartesianGrid stroke="#27272a" strokeDasharray="3 3" vertical={false} />

          <XAxis dataKey="month" stroke="#71717a" tickLine={false} axisLine={false} />

          <YAxis stroke="#71717a" tickLine={false} axisLine={false} unit="h" />

          <Tooltip
            contentStyle={{
              backgroundColor: "#18181b",
              border: "1px solid #27272a",
              borderRadius: "12px",
              color: "#fff",
            }}
            formatter={(value) => [`${value} hours`, "Listening"]}
          />

          <Area type="monotone" dataKey="hours" stroke="#22c55e" strokeWidth={2} fill="url(#listeningGradient)" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
