"use client";

// Adapted for a single series and SSN theme tokens from Tremor Raw AreaChart.
// https://www.tremor.so/docs/visualizations/area-chart
// Apache-2.0. See ../../LICENSE-tremor.txt.

import { useId } from "react";
import { Area, AreaChart as RechartsAreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

type ChartPoint = { date: string; amount: number };

export function AreaChart({
  data,
  formatValue,
  formatTick,
}: {
  data: ChartPoint[];
  formatValue: (value: number) => string;
  formatTick: (value: number) => string;
}) {
  const fill = useId();
  const dateTicks = data.filter((_, index) => [0, 7, 14, 21, data.length - 1].includes(index));

  return (
    <div className="h-full min-w-0 text-muted-foreground" data-chart="pembelian">
      <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 480, height: 200 }}>
        <RechartsAreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          <defs>
            <linearGradient id={fill} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="var(--brand)" stopOpacity={0.24} />
              <stop offset="100%" stopColor="var(--brand)" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke="var(--line)" strokeDasharray="4 4" />
          <XAxis
            dataKey="date"
            ticks={dateTicks.map((point) => point.date)}
            tickLine={false}
            axisLine={false}
            tick={{ fill: "var(--muted-ink)", fontSize: "var(--small-size)" }}
            tickMargin={10}
          />
          <YAxis
            domain={[0, 3000000]}
            ticks={[0, 1000000, 2000000, 3000000]}
            tickFormatter={formatTick}
            tickLine={false}
            axisLine={false}
            width={48}
            tick={{ fill: "var(--muted-ink)", fontSize: "var(--small-size)" }}
          />
          <Tooltip
            formatter={(value) => typeof value === "number" ? formatValue(value) : "—"}
            contentStyle={{
              color: "var(--ink)",
              backgroundColor: "var(--panel)",
              borderColor: "var(--control-line)",
              borderRadius: "var(--control-radius)",
            }}
          />
          <Area
            name="Pembelian"
            dataKey="amount"
            type="monotone"
            stroke="var(--brand)"
            strokeWidth={2}
            fill={`url(#${fill})`}
            isAnimationActive={false}
          />
        </RechartsAreaChart>
      </ResponsiveContainer>
    </div>
  );
}
