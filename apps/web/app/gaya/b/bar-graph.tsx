// Kiranism/next-shadcn-dashboard-starter · src/features/overview/components/bar-graph.tsx
"use client";

import { Bar, BarChart, XAxis } from "recharts";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./_ui/card";
import {
  type ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@ssn/ui/components/chart";

import { formatRupiah } from "@ssn/domain";
import { purchases } from "../demo-data";
const attendanceData = [
  [15, 2],
  [16, 1],
  [17, 2],
  [15, 1],
  [16, 2],
  [17, 1],
  [16, 2],
].map(([onTime, late], i) => ({ label: 20 + i + " Nov", onTime, late }));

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

export function BarGraph({ attendance = false }: { attendance?: boolean }) {
  const first = attendance ? "onTime" : "fromOrder";
  const second = attendance ? "late" : "direct";
  const config: ChartConfig = attendance
    ? {
        onTime: { label: "Tepat waktu", color: "var(--chart-1)" },
        late: { label: "Terlambat", color: "var(--chart-2)" },
      }
    : chartConfig;
  return (
    <Card>
      <CardHeader>
        <CardTitle>{attendance ? "Kehadiran tim" : "Pembelian dari PO dan tanpa PO"}</CardTitle>
        <CardDescription>
          {attendance ? "Tepat waktu dan terlambat · 20–26 November" : "28 Oktober – 26 November 2026"}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ChartContainer config={config}>
          <BarChart<{ label: string; [key: string]: string | number }>
            accessibilityLayer
            data={attendance ? attendanceData : purchases}
          >
            <rect x="0" y="0" width="100%" height="85%" fill="url(#default-multiple-pattern-dots)" />
            <defs>
              <DottedBackgroundPattern />
            </defs>
            <XAxis
              tick={{ fill: "var(--muted-foreground)" }}
              dataKey="label"
              tickLine={false}
              tickMargin={10}
              axisLine={false}
              minTickGap={24}
            />
            <ChartTooltip
              cursor={false}
              content={
                <ChartTooltipContent
                  numberFormatter={attendance ? undefined : formatRupiah}
                  indicator="dashed"
                  hideLabel
                />
              }
            />
            <Bar
              dataKey={first}
              color="var(--chart-1)"
              fill="var(--chart-1)"
              shape={<CustomHatchedBar isHatched={false} />}
              radius={4}
            />
            <Bar dataKey={second} fill="var(--chart-2)" shape={<CustomHatchedBar />} radius={4} />
          </BarChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}

const CustomHatchedBar = (
  props: React.SVGProps<SVGRectElement> & {
    dataKey?: string;
    isHatched?: boolean;
  },
) => {
  const { fill, x, y, width, height, dataKey } = props;

  const isHatched = props.isHatched ?? true;

  return (
    <>
      <rect
        rx={4}
        x={x}
        y={y}
        width={width}
        height={height}
        stroke="none"
        fill={isHatched ? `url(#hatched-bar-pattern-${dataKey})` : fill}
      />
      <defs>
        <pattern
          key={dataKey}
          id={`hatched-bar-pattern-${dataKey}`}
          x="0"
          y="0"
          width="5"
          height="5"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(-45)"
        >
          <rect width="10" height="10" opacity={0.5} fill={fill}></rect>
          <rect width="1" height="10" fill={fill}></rect>
        </pattern>
      </defs>
    </>
  );
};
const DottedBackgroundPattern = () => {
  return (
    <pattern
      id="default-multiple-pattern-dots"
      x="0"
      y="0"
      width="10"
      height="10"
      patternUnits="userSpaceOnUse"
    >
      <circle className="dark:text-muted/40 text-muted" cx="2" cy="2" r="1" fill="currentColor" />
    </pattern>
  );
};
