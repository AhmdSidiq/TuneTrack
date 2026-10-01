"use client";

import { useEffect, useState } from "react";

import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

type ListeningActivity = {
  month: string;
  listeningHours: number;
};

const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function parseMonth(month: string) {
  const [year, monthNumber] = month.split("-");

  return {
    year,
    monthNumber: Number(monthNumber),
  };
}

function formatMonth(month: string) {
  const { year, monthNumber } = parseMonth(month);

  return `${MONTH_NAMES[monthNumber - 1]} ${year}`;
}

function formatShortMonth(month: string) {
  const { year, monthNumber } = parseMonth(month);

  return `${MONTH_NAMES[monthNumber - 1]} ${year.slice(-2)}`;
}

export default function ListeningChart() {
  const [data, setData] = useState<ListeningActivity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchActivity() {
      try {
        setLoading(true);
        setError(null);

        const response = await fetch("/api/dashboard/listening-activity", {
          cache: "no-store",
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(result.error || "Failed to load listening activity");
        }

        setData(result.activity ?? []);
      } catch (error) {
        console.error("Failed to fetch listening activity:", error);

        setError(error instanceof Error ? error.message : "Failed to load listening activity");
      } finally {
        setLoading(false);
      }
    }

    fetchActivity();
  }, []);

  if (loading) {
    return (
      <div className="flex h-[300px] items-center justify-center">
        <div className="flex items-center gap-3 text-sm text-zinc-500">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-zinc-700 border-t-zinc-300" />
          Loading listening activity...
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex h-[300px] items-center justify-center">
        <p className="text-sm text-red-400">Failed to load listening activity</p>
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <div className="flex h-[300px] items-center justify-center">
        <p className="text-sm text-zinc-500">No listening activity yet.</p>
      </div>
    );
  }

  return (
    <div className="h-[300px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart
          data={data}
          margin={{
            top: 10,
            right: 10,
            left: 0,
            bottom: 0,
          }}
        >
          <defs>
            <linearGradient id="listeningGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#22c55e" stopOpacity={0.35} />

              <stop offset="100%" stopColor="#22c55e" stopOpacity={0} />
            </linearGradient>
          </defs>

          <CartesianGrid strokeDasharray="3 3" stroke="#27272a" vertical={false} />

          <XAxis
            dataKey="month"
            tickFormatter={formatShortMonth}
            tick={{
              fill: "#71717a",
              fontSize: 12,
            }}
            axisLine={false}
            tickLine={false}
            minTickGap={24}
          />

          <YAxis
            tick={{
              fill: "#71717a",
              fontSize: 12,
            }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(value) => `${value}h`}
            width={45}
          />

          <Tooltip
            contentStyle={{
              backgroundColor: "#18181b",
              border: "1px solid #27272a",
              borderRadius: "12px",
              color: "#fff",
            }}
            labelStyle={{
              color: "#a1a1aa",
              marginBottom: "4px",
            }}
            formatter={(value) => [`${Number(value).toFixed(2)}h`, "Listened"]}
            labelFormatter={(label) => formatMonth(String(label))}
          />

          <Area
            type="monotone"
            dataKey="listeningHours"
            stroke="#22c55e"
            strokeWidth={2}
            fill="url(#listeningGradient)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
