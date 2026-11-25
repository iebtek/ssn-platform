// satnaing/shadcn-admin · src/features/dashboard/components/overview.tsx
"use client";
import { formatRupiah } from "@ssn/domain";
import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis } from "recharts";

import { purchases } from "../demo-data";

export function Overview() {
  return (
    <ResponsiveContainer width="100%" height={350}>
      <BarChart data={purchases}>
        <XAxis
          dataKey="label"
          stroke="var(--muted-foreground)"
          fontSize={12}
          tickLine={false}
          axisLine={false}
        />
        <YAxis
          width={76}
          direction="ltr"
          stroke="var(--muted-foreground)"
          fontSize={12}
          tickLine={false}
          axisLine={false}
          tickFormatter={(value) => formatRupiah(value / 1000000) + " jt"}
        />
        <Bar dataKey="amount" fill="currentColor" radius={[4, 4, 0, 0]} className="fill-primary" />
      </BarChart>
    </ResponsiveContainer>
  );
}
