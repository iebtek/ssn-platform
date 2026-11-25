// Kiranism/next-shadcn-dashboard-starter · src/features/overview/components/area-graph.tsx
"use client";

import { Area, AreaChart, CartesianGrid, XAxis } from "recharts";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./_ui/card";
import {
  type ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@ssn/ui/components/chart";
import React from "react";

import { formatRupiah } from "@ssn/domain";
import { purchases } from "../demo-data";
const chartData = purchases;

const chartConfig = {
  fromOrder: {
    label: "Dari PO",
    color: "var(--chart-1)",
  },
  direct: {
    label: "Tanpa PO",
    color: "var(--chart-2)",
  },
} satisfies ChartConfig;

export function AreaGraph() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Pembelian 30 hari</CardTitle>
        <CardDescription>Nilai Faktur Pembelian harian</CardDescription>
      </CardHeader>
      <CardContent>
        <ChartContainer config={chartConfig}>
          <AreaChart accessibilityLayer data={chartData}>
            <CartesianGrid vertical={false} strokeDasharray="3 3" />
            <XAxis
              tick={{ fill: "var(--muted-foreground)" }}
              dataKey="label"
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              minTickGap={24}
            />
            <ChartTooltip cursor={false} content={<ChartTooltipContent numberFormatter={formatRupiah} />} />
            <defs>
              <DottedBackgroundPattern config={chartConfig} />
            </defs>
            <Area
              dataKey="direct"
              type="natural"
              fill="url(#dotted-background-pattern-direct)"
              fillOpacity={0.4}
              stroke="var(--color-direct)"
              stackId="a"
              strokeWidth={0.8}
            />
            <Area
              dataKey="fromOrder"
              type="natural"
              fill="url(#dotted-background-pattern-fromOrder)"
              fillOpacity={0.4}
              stroke="var(--color-fromOrder)"
              stackId="a"
              strokeWidth={0.8}
            />
          </AreaChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}

const DottedBackgroundPattern = ({ config }: { config: ChartConfig }) => {
  const items = Object.fromEntries(Object.entries(config).map(([key, value]) => [key, value.color]));
  return (
    <>
      {Object.entries(items).map(([key, value]) => (
        <pattern
          key={key}
          id={`dotted-background-pattern-${key}`}
          x="0"
          y="0"
          width="7"
          height="7"
          patternUnits="userSpaceOnUse"
        >
          <circle cx="5" cy="5" r="1.5" fill={value} opacity={0.5}></circle>
        </pattern>
      ))}
    </>
  );
};
